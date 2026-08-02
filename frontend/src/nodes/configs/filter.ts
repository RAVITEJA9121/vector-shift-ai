import type { NodeConfig } from '../types'

export const filterConfig: NodeConfig = {
  type: 'filter',
  title: 'Data Filter',
  description: 'Filter or reshape structured data with a declarative rule.',
  category: 'logic',
  icon: 'flt',
  minWidth: 280,
  inputs: [{ id: 'data', label: 'data', help: 'Array or object to filter.' }],
  outputs: [
    { id: 'filtered', label: 'filtered', help: 'Items / fields that matched.' },
    {
      id: 'rejected',
      label: 'rejected',
      help: 'Items that did not match (when applicable).',
    },
  ],
  fields: [
    {
      key: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'expression',
      options: [
        { label: 'Expression', value: 'expression' },
        { label: 'JSONPath', value: 'jsonPath' },
        { label: 'Pick keys', value: 'pickKeys' },
      ],
    },
    {
      key: 'rule',
      label: 'Rule',
      type: 'textarea',
      defaultValue: 'item.active == true',
      rows: 2,
      required: true,
      visibleWhen: { field: 'mode', equals: 'expression' },
      help: 'Per-item expression. Use `item` for the current element.',
    },
    {
      key: 'path',
      label: 'JSONPath',
      type: 'text',
      defaultValue: '$.items[*]',
      required: true,
      visibleWhen: { field: 'mode', equals: 'jsonPath' },
      help: 'JSONPath, e.g. $.users[?(@.active)]',
    },
    {
      key: 'keys',
      label: 'Keys to keep',
      type: 'text',
      defaultValue: 'id,name,email',
      required: true,
      visibleWhen: { field: 'mode', equals: 'pickKeys' },
      help: 'Comma-separated object keys to retain.',
    },
    {
      key: 'onEmpty',
      label: 'When empty',
      type: 'select',
      defaultValue: 'pass',
      advanced: true,
      options: [
        { label: 'Pass empty result', value: 'pass' },
        { label: 'Drop / skip', value: 'drop' },
      ],
    },
  ],
}
