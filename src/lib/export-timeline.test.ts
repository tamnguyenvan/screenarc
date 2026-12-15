import { expect, it } from 'vitest'
import { buildExportTimeline } from './utils'

const cut = { id: 'c', type: 'cut', startTime: 2, duration: 2, zIndex: 0 } as const
const speed = { id: 's', type: 'speed', startTime: 0, duration: 6, speed: 2, zIndex: 0 } as const

it('applies speed only to surviving footage and skips cuts at the boundary', () => {
  const timeline = buildExportTimeline(8, { cut }, { speed })
  expect(timeline.duration).toBe(4)
  expect([0, 0.5, 1, 1.5, 2, 3].map(timeline.sourceAt)).toEqual([0, 1, 4, 5, 6, 7])
})

it('merges overlapping cuts and clips them to the source', () => {
  const timeline = buildExportTimeline(5, { cut, other: { ...cut, startTime: 3, duration: 5 } }, {})
  expect(timeline.duration).toBe(2)
})

it('handles fully trimmed footage and a slow motion intro', () => {
  expect(buildExportTimeline(2, { cut: { ...cut, startTime: 0 } }, {}).duration).toBe(0)
  const timeline = buildExportTimeline(3, {}, { speed: { ...speed, speed: 0.5, duration: 1 } })
  expect(timeline.duration).toBe(4)
  expect(timeline.sourceAt(1)).toBe(0.5)
})
