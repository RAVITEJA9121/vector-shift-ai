import type { NodeConfig } from '../types'

export const outputConfig: NodeConfig = {
  type: 'output',
  title: 'Output',
  description: 'Named pipeline exit point that captures a final value.',
  category: 'io',
  icon: 'out',
  inputs: [{ id: 'value', label: 'value', help: 'Value to emit from the pipeline.' }],
  outputs: [],
  fields: [
    {
      key: 'name',
      label: 'Name',
      type: 'text',
      defaultValue: 'output',
      required: true,
    },
    {
      key: 'outputType',
      label: 'Type',
      type: 'select',
      defaultValue: 'Text',
      options: [
        { label: 'Text', value: 'Text' },
        { label: 'JSON', value: 'JSON' },
        { label: 'File', value: 'File' },
      ],
    },
    {
      key: 'description',
      label: 'Description',
      type: 'text',
      defaultValue: '',
      placeholder: 'What this output represents',
      advanced: true,
    },
  ],
}
