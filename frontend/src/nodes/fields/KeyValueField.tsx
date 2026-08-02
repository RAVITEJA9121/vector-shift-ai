import type { KeyValuePair } from '../types'

type Props = {
  id: string
  label: string
  value: KeyValuePair[]
  help?: string
  keyPlaceholder?: string
  valuePlaceholder?: string
  onChange: (value: KeyValuePair[]) => void
}

export function KeyValueField({
  id,
  label,
  value,
  help,
  keyPlaceholder = 'Key',
  valuePlaceholder = 'Value',
  onChange,
}: Props) {
  const rows = value.length > 0 ? value : [{ key: '', value: '' }]

  const updateRow = (index: number, patch: Partial<KeyValuePair>) => {
    const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row))
    onChange(next)
  }

  const addRow = () => onChange([...rows, { key: '', value: '' }])

  const removeRow = (index: number) => {
    const next = rows.filter((_, i) => i !== index)
    onChange(next.length > 0 ? next : [{ key: '', value: '' }])
  }

  return (
    <div className="field field--keyvalue" id={id}>
      <span className="field__label">{label}</span>
      {help ? <span className="field__help">{help}</span> : null}
      <div className="keyvalue-rows">
        {rows.map((row, index) => (
          <div className="keyvalue-row" key={`${id}-${index}`}>
            <input
              className="field__control"
              aria-label={`${label} key ${index + 1}`}
              placeholder={keyPlaceholder}
              value={row.key}
              onChange={(e) => updateRow(index, { key: e.target.value })}
            />
            <input
              className="field__control"
              aria-label={`${label} value ${index + 1}`}
              placeholder={valuePlaceholder}
              value={row.value}
              onChange={(e) => updateRow(index, { value: e.target.value })}
            />
            <button
              type="button"
              className="keyvalue-row__remove"
              aria-label={`Remove ${label} row ${index + 1}`}
              onClick={() => removeRow(index)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <button type="button" className="keyvalue-add" onClick={addRow}>
        + Add row
      </button>
    </div>
  )
}
