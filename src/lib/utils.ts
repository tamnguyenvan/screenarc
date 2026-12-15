import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { CursorImage, CursorImageBitmap, CutRegion, SpeedRegion } from '../types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Formats seconds into a time string.
 * @param seconds - The total number of seconds.
 * @param showMilliseconds - Whether to include milliseconds in the output.
 * @returns A string in MM:SS or MM:SS.ms format.
 */
export function formatTime(seconds: number, showMilliseconds = false): string {
  if (isNaN(seconds) || seconds < 0) {
    return showMilliseconds ? '00:00.00' : '00:00'
  }

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  const formattedMinutes = minutes.toString().padStart(2, '0')

  if (showMilliseconds) {
    // toFixed(2) handles rounding and padding for milliseconds
    const formattedSecondsWithMs = remainingSeconds.toFixed(2).padStart(5, '0')
    return `${formattedMinutes}:${formattedSecondsWithMs}`
  }

  // Original behavior: round down and pad
  const formattedSecondsInt = Math.floor(remainingSeconds).toString().padStart(2, '0')
  return `${formattedMinutes}:${formattedSecondsInt}`
}

/**
 * Converts an RGBA string to a HEX color and an alpha value.
 * @param rgba - e.g., "rgba(255, 128, 0, 0.5)"
 * @returns An object with hex color and alpha value, e.g., { hex: '#ff8000', alpha: 0.5 }
 */
export const rgbaToHexAlpha = (rgba: string): { hex: string; alpha: number } => {
  const result = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/.exec(rgba)
  if (!result) return { hex: '#000000', alpha: 1 }

  const r = parseInt(result[1], 10)
  const g = parseInt(result[2], 10)
  const b = parseInt(result[3], 10)
  const alpha = result[4] !== undefined ? parseFloat(result[4]) : 1

  const toHex = (c: number) => ('0' + c.toString(16)).slice(-2)

  return { hex: `#${toHex(r)}${toHex(g)}${toHex(b)}`, alpha }
}

/**
 * Converts a HEX color string to an RGB object.
 * @param hex - e.g., "#ff8000"
 * @returns An object with r, g, b values, e.g., { r: 255, g: 128, b: 0 }
 */
export const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null
}

/**
 * Calculates ruler intervals based on zoom level (pixelsPerSecond).
 * This ensures the ruler is always readable and dynamically adjusts subdivisions.
 * @param pixelsPerSecond The current zoom level represented as pixels per second.
 * @returns An object with major and minor interval times in seconds.
 */
export const calculateRulerInterval = (pixelsPerSecond: number): { major: number; minor: number } => {
  // Define "nice" time intervals for the ruler (in seconds)
  const niceIntervals = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600]
  const minMajorPixelSpacing = 90 // Target minimum pixel distance between major ticks

  // 1. Find the best major interval
  const major =
    niceIntervals.find((interval) => interval * pixelsPerSecond > minMajorPixelSpacing) ||
    niceIntervals[niceIntervals.length - 1]

  // 2. Find the best number of subdivisions for minor ticks
  const minMinorPixelSpacing = 10 // Ticks closer than this are hard to see
  const possibleSubdivisions = [10, 5, 4, 2] // In order of preference (most to least dense)

  for (const sub of possibleSubdivisions) {
    const minor = major / sub
    if (minor * pixelsPerSecond > minMinorPixelSpacing) {
      // This subdivision is readable, so we use it and exit
      return { major, minor }
    }
  }

  // Fallback if no subdivision is readable (very zoomed out)
  return { major, minor: major / 2 }
}

export const prepareCursorBitmaps = async (
  cursorImages: Record<string, CursorImage>,
): Promise<Map<string, CursorImageBitmap>> => {
  const bitmapMap = new Map<string, CursorImageBitmap>()
  const promises = []

  for (const key in cursorImages) {
    const cursor = cursorImages[key]
    if (cursor.image && cursor.width > 0 && cursor.height > 0) {
      const promise = (async () => {
        try {
          const buffer = new Uint8ClampedArray(cursor.image)
          const imageData = new ImageData(buffer, cursor.width, cursor.height)
          const bitmap = await createImageBitmap(imageData)
          bitmapMap.set(key, { ...cursor, imageBitmap: bitmap })
        } catch (e) {
          //
        }
      })()
      promises.push(promise)
    }
  }

  await Promise.all(promises)
  return bitmapMap
}

// Build once per export so duration and frame mapping use the same surviving segments.
export const buildExportTimeline = (
  duration: number,
  cutRegions: Record<string, CutRegion>,
  speedRegions: Record<string, SpeedRegion>,
) => {
  const allCuts = Object.values(cutRegions)
  const allSpeeds = Object.values(speedRegions)

  // Create a sorted list of "events" (start/end of any region)
  const events = new Set([0, duration])
  allCuts.forEach((r) => {
    events.add(r.startTime)
    events.add(r.startTime + r.duration)
  })
  allSpeeds.forEach((r) => {
    events.add(r.startTime)
    events.add(r.startTime + r.duration)
  })
  const sortedEvents = Array.from(events)
    .sort((a, b) => a - b)
    .filter((t) => t >= 0 && t <= duration)

  let accumulatedExportTime = 0
  const segments: { start: number; end: number; source: number; speed: number }[] = []

  for (let i = 0; i < sortedEvents.length - 1; i++) {
    const segmentStart = sortedEvents[i]
    const segmentEnd = sortedEvents[i + 1]
    const segmentSourceDuration = segmentEnd - segmentStart
    const midpoint = segmentStart + segmentSourceDuration / 2

    // Check if this segment is inside a cut region
    const isCut = allCuts.some((r) => midpoint >= r.startTime && midpoint < r.startTime + r.duration)
    if (isCut) {
      continue
    }

    // Find the speed for this segment
    const activeSpeedRegion = allSpeeds.find((r) => midpoint >= r.startTime && midpoint < r.startTime + r.duration)
    const speed = activeSpeedRegion ? activeSpeedRegion.speed : 1

    const segmentExportDuration = segmentSourceDuration / speed
    const endOfSegmentExportTime = accumulatedExportTime + segmentExportDuration

    segments.push({ start: accumulatedExportTime, end: endOfSegmentExportTime, source: segmentStart, speed })
    accumulatedExportTime = endOfSegmentExportTime
  }

  return {
    duration: accumulatedExportTime,
    sourceAt(time: number) {
      // Half-open intervals skip directly to the first frame after a cut.
      let low = 0
      let high = segments.length
      while (low < high) {
        const mid = Math.floor((low + high) / 2)
        if (segments[mid].end <= time) low = mid + 1
        else high = mid
      }
      const segment = segments[low]
      return segment ? segment.source + (time - segment.start) * segment.speed : duration
    },
  }
}
