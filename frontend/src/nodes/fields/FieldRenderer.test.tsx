import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { FieldRenderer } from './index'

describe('FieldRenderer', () => {
  it('renders a text field and emits changes', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <FieldRenderer
        nodeId="input-1"
        field={{ key: 'name', label: 'Name', type: 'text', required: true }}
        value="hello"
        onChange={onChange}
      />,
    )
    expect(screen.getByLabelText('Name')).toHaveValue('hello')
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'world')
    expect(onChange).toHaveBeenCalled()
  })
})
