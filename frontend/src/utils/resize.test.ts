import { describe, expect, it } from 'vitest'

import { TEXT_NODE_BOUNDS, clampSize, estimateTextSize } from './resize'

describe('clampSize', () => {
  it('clamps to bounds', () => {
    expect(clampSize(10, 10)).toEqual({
      width: TEXT_NODE_BOUNDS.minWidth,
      height: TEXT_NODE_BOUNDS.minHeight,
    })
    expect(clampSize(9999, 9999)).toEqual({
      width: TEXT_NODE_BOUNDS.maxWidth,
      height: TEXT_NODE_BOUNDS.maxHeight,
    })
  })
})

describe('estimateTextSize', () => {
  it('grows with content but stays within bounds', () => {
    const small = estimateTextSize('hi')
    const large = estimateTextSize('x'.repeat(80) + '\n'.repeat(20))
    expect(small.width).toBeLessThanOrEqual(large.width)
    expect(large.width).toBeLessThanOrEqual(TEXT_NODE_BOUNDS.maxWidth)
    expect(large.height).toBeLessThanOrEqual(TEXT_NODE_BOUNDS.maxHeight)
  })
})
