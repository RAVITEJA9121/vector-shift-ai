type Props = {
  id: string
  label: string
  value: boolean
  help?: string
  onChange: (value: boolean) => void
}

export function ToggleField({ id, label, value, help, onChange }: Props) {
  return (
    <label className="field field--toggle" htmlFor={id}>
      <div className="field__toggle-copy">
        <span className="field__label">{label}</span>
        {help ? <span className="field__help">{help}</span> : null}
      </div>
      <input
        id={id}
        className="field__toggle"
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}
