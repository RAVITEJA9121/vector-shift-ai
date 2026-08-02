type Props = {
  id: string
  label: string
  value: string
  placeholder?: string
  help?: string
  required?: boolean
  onChange: (value: string) => void
}

export function TextField({
  id,
  label,
  value,
  placeholder,
  help,
  required,
  onChange,
}: Props) {
  const invalid = Boolean(required && !String(value).trim())
  return (
    <label className={`field ${invalid ? 'field--invalid' : ''}`} htmlFor={id}>
      <span className="field__label">{label}</span>
      {help ? <span className="field__help">{help}</span> : null}
      <input
        id={id}
        className="field__control"
        type="text"
        value={value}
        placeholder={placeholder}
        aria-invalid={invalid}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
