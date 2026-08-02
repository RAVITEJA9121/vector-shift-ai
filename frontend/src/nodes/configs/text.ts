import type { NodeConfig } from '../types'

export const textConfig: NodeConfig = {
  type: 'text',
  title: 'Text',
  description:
    'Prompt / template. Use {{variable}} to create live input ports automatically.',
  category: 'ai',
  icon: 'txt',
  minWidth: 260,
  inputs: [],
  outputs: [
    {
      id: 'output',
      label: 'output',
      help: 'Rendered template text after variables are filled.',
    },
  ],
  fields: [
    {
      key: 'name',
      label: 'Label',
      type: 'text',
      defaultValue: 'template',
      help: 'Optional display name for this template block.',
      advanced: true,
    },
    {
      key: 'template',
      label: 'Template',
      type: 'textarea',
      defaultValue: '',
      placeholder: 'Summarize {{document}} in the tone of {{persona}}',
      rows: 4,
      help: 'Each unique {{identifier}} becomes an input handle on the left.',
    },
  ],
  dynamicInputsFromField: 'template',
}
