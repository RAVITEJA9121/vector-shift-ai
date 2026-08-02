import type { NodeConfig } from '../types'

export const mathConfig: NodeConfig = {
  type: 'math',
  title: 'Math',
  description:
    'Arithmetic / aggregate. Wired a/b handles override constant fallbacks.',
  category: 'logic',
  icon: 'Σ',
  inputs: [
    {
      id: 'a',
      label: 'a (override)',
      help: 'When connected, overrides Constant A.',
    },
    {
      id: 'b',
      label: 'b (override)',
      help: 'When connected, overrides Constant B.',
    },
  ],
  outputs: [{ id: 'result', label: 'result' }],
  fields: [
    {
      key: 'operation',
      label: 'Operation',
      type: 'select',
      defaultValue: 'add',
      options: [
        { label: 'Add', value: 'add' },
        { label: 'Subtract', value: 'subtract' },
        { label: 'Multiply', value: 'multiply' },
        { label: 'Divide', value: 'divide' },
        { label: 'Power', value: 'power' },
        { label: 'Max', value: 'max' },
        { label: 'Min', value: 'min' },
        { label: 'Absolute (a)', value: 'abs' },
        { label: 'Round (a)', value: 'round' },
      ],
    },
    {
      key: 'constantA',
      label: 'Constant A',
      type: 'number',
      defaultValue: 0,
      step: 1,
      help: 'Used when the a handle is not connected.',
    },
    {
      key: 'constantB',
      label: 'Constant B',
      type: 'number',
      defaultValue: 0,
      step: 1,
      help: 'Used when the b handle is not connected (ignored for abs/round).',
      visibleWhen: {
        field: 'operation',
        in: ['add', 'subtract', 'multiply', 'divide', 'power', 'max', 'min'],
      },
    },
  ],
}
