import { describe, expect, it } from 'vitest'

import type { FieldDef } from '../types'
import { filterVisibleFields, splitPrimaryAdvanced } from './visibility'

const bodyField: FieldDef = {
  key: 'body',
  label: 'Body',
  type: 'textarea',
  visibleWhen: { field: 'method', in: ['POST', 'PUT', 'PATCH', 'DELETE'] },
}

const urlField: FieldDef = {
  key: 'url',
  label: 'URL',
  type: 'text',
}

const timeoutField: FieldDef = {
  key: 'timeoutMs',
  label: 'Timeout',
  type: 'number',
  advanced: true,
}

describe('filterVisibleFields', () => {
  it('hides body for GET', () => {
    const visible = filterVisibleFields(
      [urlField, bodyField],
      { method: 'GET', url: 'https://example.com' },
    )
    expect(visible.map((f) => f.key)).toEqual(['url'])
  })

  it('shows body for POST', () => {
    const visible = filterVisibleFields(
      [urlField, bodyField],
      { method: 'POST', url: 'https://example.com' },
    )
    expect(visible.map((f) => f.key)).toEqual(['url', 'body'])
  })
})

describe('splitPrimaryAdvanced', () => {
  it('separates advanced fields', () => {
    const { primary, advanced } = splitPrimaryAdvanced([urlField, timeoutField])
    expect(primary.map((f) => f.key)).toEqual(['url'])
    expect(advanced.map((f) => f.key)).toEqual(['timeoutMs'])
  })
})
