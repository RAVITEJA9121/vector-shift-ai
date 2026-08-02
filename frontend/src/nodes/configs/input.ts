import type { NodeConfig } from '../types'

export const inputConfig: NodeConfig = {
  type: 'input',
  title: 'Input',
  description: 'Named pipeline entry point.',
  category: 'io',
  icon: 'in',
  inputs: [],
  outputs: [{ id: 'value', label: 'value', help: 'Pipeline input value.' }],
  fields: [
    {
      key: 'name',
      label: 'Name',
      type: 'text',
      defaultValue: 'input',
      required: true,
      help: 'Identifier used when binding this entry point.',
    },
    {
      key: 'inputType',
      label: 'Type',
      type: 'select',
      defaultValue: 'Text',
      options: [
        { label: 'Text', value: 'Text' },
        { label: 'File', value: 'File' },
        { label: 'JSON', value: 'JSON' },
      ],
    },
    {
      key: 'required',
      label: 'Required',
      type: 'toggle',
      defaultValue: true,
      help: 'Whether a value must be provided before execution.',
    },
    {
      key: 'defaultValue',
      label: 'Default value',
      type: 'textarea',
      defaultValue: '',
      rows: 2,
      placeholder: 'Optional default when nothing is supplied',
      visibleWhen: { field: 'inputType', in: ['Text', 'JSON'] },
    },
    {
      key: 'accept',
      label: 'Accepted file types',
      type: 'text',
      defaultValue: '*/*',
      placeholder: 'application/pdf,.txt',
      help: 'MIME types or extensions for File inputs.',
      visibleWhen: { field: 'inputType', equals: 'File' },
    },
  ],
}
