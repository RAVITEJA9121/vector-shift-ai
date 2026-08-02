import type { NodeConfig } from '../types'

export const conditionalConfig: NodeConfig = {
  type: 'conditional',
  title: 'Conditional',
  description: 'Route data down true/false paths based on an expression or a truthy input.',
  category: 'logic',
  icon: '?',
  minWidth: 280,
  inputs: [
    {
      id: 'value',
      label: 'value',
      help: 'Primary value. Referenced as `value` in expression mode.',
    },
    {
      id: 'condition',
      label: 'condition',
      help: 'In truthy_input mode, this boolean decides the branch. Ignored in expression mode.',
    },
  ],
  outputs: [
    { id: 'true_path', label: 'true', help: 'Taken when the condition passes.' },
    { id: 'false_path', label: 'false', help: 'Taken when the condition fails.' },
  ],
  fields: [
    {
      key: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'expression',
      options: [
        { label: 'Expression on value', value: 'expression' },
        { label: 'Truthy condition input', value: 'truthy_input' },
      ],
      help: 'Expression evaluates against the value handle; truthy_input uses the condition handle.',
    },
    {
      key: 'expression',
      label: 'Expression',
      type: 'text',
      defaultValue: 'value == true',
      placeholder: 'value > 0 && value < 100',
      required: true,
      visibleWhen: { field: 'mode', equals: 'expression' },
      help: 'Simple expression over `value`. Operators: == != > >= < <= && || !',
    },
  ],
}
