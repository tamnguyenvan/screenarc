// Blocks of 256 RGBA pixels keep a cursor update small even on a 4K canvas.
const BLOCK_PIXELS = 256
const BLOCK_BYTES = BLOCK_PIXELS * 4

export type FrameUpdate = { bytes: Uint8Array; offsets?: Uint32Array }

export function packFrame(current: Uint32Array, previous?: Uint32Array): FrameUpdate {
  const bytes = new Uint8Array(current.buffer, current.byteOffset, current.byteLength)
  if (!previous || previous.length !== current.length) return { bytes }

  const offsets = new Uint32Array(Math.ceil(current.length / BLOCK_PIXELS))
  let count = 0
  for (let start = 0; start < current.length; start += BLOCK_PIXELS) {
    const end = Math.min(start + BLOCK_PIXELS, current.length)
    for (let i = start; i < end; i++) {
      if (current[i] !== previous[i]) {
        offsets[count++] = start * 4
        break
      }
    }
    // Full-motion video is cheaper to send whole.
    if (count * 2 > offsets.length) return { bytes }
  }
  const changed = new Uint8Array(count * BLOCK_BYTES)
  for (let i = 0; i < count; i++) {
    const start = offsets[i]
    changed.set(bytes.subarray(start, start + BLOCK_BYTES), i * BLOCK_BYTES)
  }
  return { bytes: changed, offsets: offsets.slice(0, count) }
}

// The renderer waits for the preceding stdin write before submitting another update.
export function applyFrame(update: FrameUpdate, previous: Uint8Array | undefined, size: number) {
  const { bytes, offsets } = update
  if (!offsets) return bytes.length === size ? bytes : undefined
  if (!previous || bytes.length !== offsets.length * BLOCK_BYTES) return undefined
  for (let i = 0; i < offsets.length; i++) {
    const offset = offsets[i]
    if (offset >= size || offset % BLOCK_BYTES) return undefined
    const length = Math.min(BLOCK_BYTES, size - offset)
    previous.set(bytes.subarray(i * BLOCK_BYTES, i * BLOCK_BYTES + length), offset)
  }
  return previous
}
