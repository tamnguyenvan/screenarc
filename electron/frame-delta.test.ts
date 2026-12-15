import { expect, it } from 'vitest'
import { applyFrame, packFrame } from './frame-delta'

it('reconstructs unchanged, sparse and full frames including the last partial block', () => {
  const original = new Uint32Array(2051).fill(0xff224466)
  const sparse = original.slice()
  sparse[0] = 0x11223344
  sparse[900] = 1
  sparse[2050] = 0xffffffff
  const full = new Uint32Array(original.length).fill(0x55555555)
  const size = original.byteLength
  let previous: Uint32Array | undefined
  let decoded: Uint8Array | undefined
  for (const pixels of [original, original, sparse, sparse, full]) {
    const update = structuredClone(packFrame(pixels, previous))
    if (pixels === previous) expect(update.bytes.length).toBe(0)
    decoded = applyFrame(update, decoded, size)
    expect(decoded).toEqual(new Uint8Array(pixels.buffer))
    previous = pixels
  }
})

it('rejects updates without a complete first frame', () => {
  expect(applyFrame(packFrame(new Uint32Array(1)), undefined, 16)).toBeUndefined()
  const pixels = new Uint32Array(4)
  expect(applyFrame(packFrame(pixels, pixels), undefined, 16)).toBeUndefined()
})
