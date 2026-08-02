import type { NodeConfig } from '../types'

export const delayConfig: NodeConfig = {
  type: 'delay',
  title: 'Delay',
  description: 'Wait before passing data downstream.',
  category: 'logic',
  icon: 'dly',
  inputs: [{ id: 'value', label: 'value', help: 'Passthrough payload.' }],
  outputs: [{ id: 'value', label: 'value', help: 'Same payload after the wait.' }],
  fields: [
    {
      key: 'duration',
      label: 'Duration',
      type: 'number',
      defaultValue: 1,
      min: 0,
      max: 600000,
      step: 1,
      required: true,
    },
    {
      key: 'unit',
      label: 'Unit',
      type: 'select',
      defaultValue: 's',
      options: [
        { label: 'Milliseconds', value: 'ms' },
        { label: 'Seconds', value: 's' },
        { label: 'Minutes', value: 'm' },
      ],
    },
    {
      key: 'jitterMs',
      label: 'Jitter (ms)',
      type: 'number',
      defaultValue: 0,
      min: 0,
      max: 60000,
      step: 10,
      advanced: true,
      help: 'Optional random extra delay added at runtime.',
    },
  ],
}
