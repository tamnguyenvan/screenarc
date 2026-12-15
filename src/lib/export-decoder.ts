// A single iterator lets WebCodecs reuse decoded frames across consecutive timestamps.
export async function* decodeExportFrames(webcam: boolean, times: Iterable<number>) {
  if (typeof VideoDecoder === 'undefined') return
  const { CustomSource, Input, MP4, WEBM, MATROSKA, QTFF, VideoSampleSink } = await import('mediabunny')
  const input = new Input({
    formats: [MP4, WEBM, MATROSKA, QTFF],
    source: new CustomSource({
      getSize: () => window.electronAPI.exportSourceSize(webcam),
      read: (start, end) => window.electronAPI.readExportSource(webcam, start, end),
      prefetchProfile: 'network',
    }),
  })
  try {
    const track = await input.getPrimaryVideoTrack()
    if (!track || (await track.getRotation()) !== 0 || !(await track.canDecode())) return
    const sink = new VideoSampleSink(track)
    for await (const sample of sink.samplesAtTimestamps(times)) {
      if (!sample) {
        yield null
        continue
      }
      try {
        const frame = sample.toVideoFrame()
        try {
          yield frame
        } finally {
          frame.close()
        }
      } finally {
        sample.close()
      }
    }
  } finally {
    input.dispose()
  }
}
