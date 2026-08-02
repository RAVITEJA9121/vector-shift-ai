import type { FieldOption } from '../types'

type Props = {
  id: string
  label: string
  value: string
  options: FieldOption[]
  help?: string
  onChange: (value: string) => void
}

export function SelectField({ id, label, value, options, help, onChange }: Props) {
  return (
    <label className="field" htmlFor={id}>
      <span className="field__label">{label}</span>
      {help ? <span className="field__help">{help}</span> : null}
      <select
        id={id}
        className="field__control"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  )
}
