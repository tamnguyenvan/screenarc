// Contains business logic for video export.

import log from 'electron-log/main'
import { BrowserWindow, IpcMainEvent, IpcMainInvokeEvent, ipcMain } from 'electron'
import { spawn } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
import fsPromises from 'node:fs/promises'
import { applyFrame, type FrameUpdate } from '../../frame-delta'
import { appState } from '../state'
import { getFFmpegPath, calculateExportDimensions } from '../lib/utils'
import { VITE_DEV_SERVER_URL, RENDERER_DIST, PRELOAD_SCRIPT } from '../lib/constants'

const FFMPEG_PATH = getFFmpegPath()

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function startExport(event: IpcMainInvokeEvent, { projectState, exportSettings, outputPath }: any) {
  log.info('[ExportManager] Starting export process...')
  const editorWindow = BrowserWindow.fromWebContents(event.sender)
  if (!editorWindow) return

  if (appState.renderWorker) {
    throw new Error('An export is already running.')
  }
  appState.renderWorker = new BrowserWindow({
    show: false,
    width: 1280,
    height: 720,
    webPreferences: {
      preload: PRELOAD_SCRIPT,
      backgroundThrottling: false,
      webSecurity: false,
    },
  })
  if (VITE_DEV_SERVER_URL) {
    const renderUrl = `${VITE_DEV_SERVER_URL}#renderer`
    appState.renderWorker.loadURL(renderUrl)
    log.info(`[ExportManager] Loading render worker URL (Dev): ${renderUrl}`)
  } else {
    const renderPath = path.join(RENDERER_DIST, 'index.html')
    appState.renderWorker.loadFile(renderPath, { hash: 'renderer' })
    log.info(`[ExportManager] Loading render worker file (Prod): ${renderPath}#renderer`)
  }

  const { resolution, fps, format } = exportSettings
  const { width: outputWidth, height: outputHeight } = calculateExportDimensions(resolution, projectState.aspectRatio)

  const ffmpegArgs = [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'rawvideo',
    '-vcodec',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    `${outputWidth}x${outputHeight}`,
    '-r',
    fps.toString(),
    '-i',
    '-',
  ]
  if (format === 'mp4') {
    ffmpegArgs.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p')
  } else {
    ffmpegArgs.push('-vf', 'split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse')
  }
  ffmpegArgs.push(outputPath)

  log.info('[ExportManager] Spawning FFmpeg with args:', ffmpegArgs.join(' '))
  const ffmpeg = spawn(FFMPEG_PATH, ffmpegArgs)
  const worker = appState.renderWorker
  let failure: string | undefined
  let finished = false
  let cancelled = false
  const fail = (message: string) => {
    failure ??= message
    ffmpeg.kill('SIGKILL')
  }
  ffmpeg.on('error', (error) => fail(error.message))
  ffmpeg.stdin.on('error', (error) => fail(error.message))
  ffmpeg.stderr.on('data', (data) => log.error(data.toString()))
  worker.webContents.once('render-process-gone', () => fail('Export renderer stopped.'))
  worker.webContents.once('did-fail-load', () => fail('Could not load export renderer.'))

  const cancellationHandler = () => {
    cancelled = true
    log.warn('[ExportManager] Received "export:cancel". Terminating export.')
    if (ffmpeg && !ffmpeg.killed) {
      ffmpeg.kill('SIGKILL')
    }
    if (appState.renderWorker && !appState.renderWorker.isDestroyed()) {
      appState.renderWorker.close()
    }
    if (fs.existsSync(outputPath)) {
      fsPromises.unlink(outputPath).catch((err) => log.error('Failed to delete cancelled export file:', err))
    }
  }

  // Only the current worker can read the two source files selected by this export.
  const sourcePath = (event: IpcMainInvokeEvent, webcam: boolean): string => {
    if (worker.isDestroyed() || event.sender !== worker.webContents) throw new Error('Inactive export')
    return webcam ? projectState.webcamVideoPath : projectState.videoPath
  }
  ipcMain.handle('export:source-size', async (event, webcam) => (await fsPromises.stat(sourcePath(event, webcam))).size)
  ipcMain.handle('export:source-read', async (event, webcam, start: number, end: number) => {
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      end <= start ||
      end - start > 32 * 1024 * 1024
    )
      throw new Error('Invalid video byte range')
    const file = await fsPromises.open(sourcePath(event, webcam), 'r')
    try {
      const bytes = new Uint8Array(end - start)
      let offset = 0
      while (offset < bytes.length) {
        const { bytesRead } = await file.read(bytes, offset, bytes.length - offset, start + offset)
        if (!bytesRead) throw new Error('Unexpected end of video')
        offset += bytesRead
      }
      return bytes
    } finally {
      await file.close()
    }
  })

  let lastProgress = -1
  let previousFrame: Uint8Array | undefined
  ipcMain.handle('export:frame-data', (event, { frame, progress }: { frame: FrameUpdate; progress: number }) => {
    if (worker.isDestroyed() || event.sender !== worker.webContents || !ffmpeg.stdin.writable) return false
    const pixels = applyFrame(frame, previousFrame, outputWidth * outputHeight * 4)
    if (!pixels) return false
    previousFrame = pixels
    return new Promise<boolean>((resolve) => {
      ffmpeg.stdin.write(pixels, (error) => {
        if (!error && !editorWindow.isDestroyed() && Math.floor(progress) > lastProgress) {
          lastProgress = Math.floor(progress)
          editorWindow.webContents.send('export:progress', { progress, stage: 'Rendering...' })
        }
        resolve(!error)
      })
    })
  })

  const finishListener = (event: IpcMainEvent, error?: string) => {
    if (worker.isDestroyed() || event.sender !== worker.webContents) return
    if (error) return fail(error)
    finished = true
    ffmpeg.stdin.end()
  }

  ipcMain.on('export:render-finished', finishListener)
  ipcMain.once('export:cancel', cancellationHandler) // Use once to avoid multiple calls

  ffmpeg.on('close', (code) => {
    ipcMain.removeListener('render:ready', readyListener)
    log.info(`[ExportManager] FFmpeg process exited with code ${code}.`)
    if (appState.renderWorker && !appState.renderWorker.isDestroyed()) {
      appState.renderWorker.close()
    }
    appState.renderWorker = null

    // Check if the editor window still exists before sending a message
    if (editorWindow && !editorWindow.isDestroyed()) {
      if (cancelled) {
        // Cancelled by SIGKILL
        editorWindow.webContents.send('export:complete', { success: false, error: 'Export cancelled.' })
      } else if (finished && !failure && code === 0) {
        editorWindow.webContents.send('export:complete', { success: true, outputPath })
      } else {
        editorWindow.webContents.send('export:complete', {
          success: false,
          error: failure || `FFmpeg exited with code ${code}`,
        })
      }
    } else {
      log.warn('[ExportManager] Editor window was destroyed. Could not send export:complete message.')
    }

    // Clean up all listeners
    ipcMain.removeHandler('export:source-size')
    ipcMain.removeHandler('export:source-read')
    ipcMain.removeHandler('export:frame-data')
    ipcMain.removeListener('export:render-finished', finishListener)
    ipcMain.removeListener('export:cancel', cancellationHandler)
  })

  const readyListener = () => {
    log.info('[ExportManager] Worker ready. Sending project state.')
    if (appState.renderWorker && !appState.renderWorker.isDestroyed()) {
      appState.renderWorker.webContents.send('render:start', { projectState, exportSettings, frameDeltas: true })
    }
  }
  ipcMain.once('render:ready', readyListener)
}
