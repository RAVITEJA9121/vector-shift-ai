import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { KeyValueField } from './KeyValueField'

describe('KeyValueField', () => {
  it('adds and removes rows', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(
      <KeyValueField
        id="headers"
        label="Headers"
        value={[{ key: 'Accept', value: 'application/json' }]}
        onChange={onChange}
      />,
    )

    await user.click(screen.getByRole('button', { name: '+ Add row' }))
    expect(onChange).toHaveBeenCalledWith([
      { key: 'Accept', value: 'application/json' },
      { key: '', value: '' },
    ])

    rerender(
      <KeyValueField
        id="headers"
        label="Headers"
        value={[
          { key: 'Accept', value: 'application/json' },
          { key: 'X-Test', value: '1' },
        ]}
        onChange={onChange}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Remove Headers row 2' }))
    expect(onChange).toHaveBeenLastCalledWith([
      { key: 'Accept', value: 'application/json' },
    ])
  })
})
