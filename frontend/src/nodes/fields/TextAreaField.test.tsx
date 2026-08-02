import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { TextAreaField } from './TextAreaField'

describe('TextAreaField auto-resize', () => {
  it('does not call onResize repeatedly when size is unchanged', () => {
    const onResize = vi.fn()
    const { rerender } = render(
      <TextAreaField
        id="t1"
        label="Template"
        value="hello"
        autoResize
        onChange={() => undefined}
        onResize={onResize}
      />,
    )

    const initialCalls = onResize.mock.calls.length
    expect(initialCalls).toBeLessThanOrEqual(1)

    // New onResize identity must not re-trigger when value/size unchanged
    const onResize2 = vi.fn()
    rerender(
      <TextAreaField
        id="t1"
        label="Template"
        value="hello"
        autoResize
        onChange={() => undefined}
        onResize={onResize2}
      />,
    )
    expect(onResize2).not.toHaveBeenCalled()

    rerender(
      <TextAreaField
        id="t1"
        label="Template"
        value="hello"
        autoResize
        onChange={() => undefined}
        onResize={onResize2}
      />,
    )
    expect(onResize2).not.toHaveBeenCalled()
  })
})
