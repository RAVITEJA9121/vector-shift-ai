type Props = {
  id: string
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  help?: string
  required?: boolean
  onChange: (value: number) => void
}

export function NumberField({
  id,
  label,
  value,
  min,
  max,
  step,
  help,
  required,
  onChange,
}: Props) {
  const invalid = Boolean(required && (value === undefined || Number.isNaN(value)))
  return (
    <label className={`field ${invalid ? 'field--invalid' : ''}`} htmlFor={id}>
      <span className="field__label">{label}</span>
      {help ? <span className="field__help">{help}</span> : null}
      <input
        id={id}
        className="field__control"
        type="number"
        value={Number.isNaN(value) ? '' : value}
        min={min}
        max={max}
        step={step}
        aria-invalid={invalid}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}
