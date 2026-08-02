import { describe, expect, it } from 'vitest'

import {
  diffVariables,
  extractTemplateVariables,
  variablesToHandles,
} from './variables'

describe('extractTemplateVariables', () => {
  it('extracts unique JS identifiers in order', () => {
    const text = 'Summarize {{document}} as {{persona}} using {{document}}'
    expect(extractTemplateVariables(text)).toEqual(['document', 'persona'])
  })

  it('ignores invalid identifiers', () => {
    expect(extractTemplateVariables('{{123bad}} {{ok_name}} {{with-dash}}')).toEqual([
      'ok_name',
    ])
  })

  it('handles whitespace inside braces', () => {
    expect(extractTemplateVariables('Hello {{ user_name }}')).toEqual(['user_name'])
  })
})

describe('variablesToHandles', () => {
  it('maps names to left handles', () => {
    expect(variablesToHandles(['a', 'b'])).toEqual([
      { id: 'a', label: 'a', position: 'left' },
      { id: 'b', label: 'b', position: 'left' },
    ])
  })
})

describe('diffVariables', () => {
  it('reports added and removed', () => {
    expect(diffVariables(['a', 'b'], ['b', 'c'])).toEqual({
      added: ['c'],
      removed: ['a'],
    })
  })
})
