import type { FieldDef, FieldValue, KeyValuePair } from '../types'
import { KeyValueField } from './KeyValueField'
import { NumberField } from './NumberField'
import { PasswordField } from './PasswordField'
import { SelectField } from './SelectField'
import { TextAreaField } from './TextAreaField'
import { TextField } from './TextField'
import { ToggleField } from './ToggleField'

type Props = {
  nodeId: string
  field: FieldDef
  value: FieldValue
  autoResize?: boolean
  onChange: (value: FieldValue) => void
  onResize?: (size: { width: number; height: number }) => void
}

function asKeyValue(value: FieldValue): KeyValuePair[] {
  if (Array.isArray(value)) return value
  return [{ key: '', value: '' }]
}

export function FieldRenderer({
  nodeId,
  field,
  value,
  autoResize,
  onChange,
  onResize,
}: Props) {
  const id = `${nodeId}-${field.key}`

  switch (field.type) {
    case 'text':
      return (
        <TextField
          id={id}
          label={field.label}
          value={String(value ?? '')}
          placeholder={field.placeholder}
          help={field.help}
          required={field.required}
          onChange={onChange}
        />
      )
    case 'password':
      return (
        <PasswordField
          id={id}
          label={field.label}
          value={String(value ?? '')}
          placeholder={field.placeholder}
          help={field.help}
          required={field.required}
          onChange={onChange}
        />
      )
    case 'textarea':
      return (
        <TextAreaField
          id={id}
          label={field.label}
          value={String(value ?? '')}
          placeholder={field.placeholder}
          help={field.help}
          rows={field.rows}
          autoResize={autoResize}
          onChange={onChange}
          onResize={onResize}
        />
      )
    case 'select':
      return (
        <SelectField
          id={id}
          label={field.label}
          value={String(value ?? '')}
          options={field.options ?? []}
          help={field.help}
          onChange={onChange}
        />
      )
    case 'number':
      return (
        <NumberField
          id={id}
          label={field.label}
          value={Number(value ?? 0)}
          min={field.min}
          max={field.max}
          step={field.step}
          help={field.help}
          required={field.required}
          onChange={onChange}
        />
      )
    case 'toggle':
      return (
        <ToggleField
          id={id}
          label={field.label}
          value={Boolean(value)}
          help={field.help}
          onChange={onChange}
        />
      )
    case 'keyValue':
      return (
        <KeyValueField
          id={id}
          label={field.label}
          value={asKeyValue(value)}
          help={field.help}
          onChange={onChange}
        />
      )
    default:
      return null
  }
}
