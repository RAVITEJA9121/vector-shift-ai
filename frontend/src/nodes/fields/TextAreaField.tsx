import { useEffect, useRef } from 'react'

import { TEXT_NODE_BOUNDS, clampSize } from '../../utils/resize'

type Props = {
  id: string
  label: string
  value: string
  placeholder?: string
  help?: string
  rows?: number
  autoResize?: boolean
  onChange: (value: string) => void
  onResize?: (size: { width: number; height: number }) => void
}

export function TextAreaField({
  id,
  label,
  value,
  placeholder,
  help,
  rows = 3,
  autoResize = false,
  onChange,
  onResize,
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const onResizeRef = useRef(onResize)
  const lastSizeRef = useRef<{ width: number; height: number } | null>(null)

  useEffect(() => {
    onResizeRef.current = onResize
  }, [onResize])

  useEffect(() => {
    if (!autoResize || !ref.current) return
    const el = ref.current
    el.style.height = 'auto'
    el.style.width = '100%'
    const next = clampSize(
      Math.max(TEXT_NODE_BOUNDS.minWidth, el.scrollWidth + 48),
      Math.max(TEXT_NODE_BOUNDS.minHeight, el.scrollHeight + 88),
      TEXT_NODE_BOUNDS,
    )
    el.style.height = `${Math.min(TEXT_NODE_BOUNDS.maxHeight - 88, el.scrollHeight)}px`

    const prev = lastSizeRef.current
    if (prev && prev.width === next.width && prev.height === next.height) {
      return
    }
    lastSizeRef.current = next
    onResizeRef.current?.(next)
  }, [value, autoResize])

  return (
    <label className="field" htmlFor={id}>
      <span className="field__label">{label}</span>
      {help ? <span className="field__help">{help}</span> : null}
      <textarea
        ref={ref}
        id={id}
        className={`field__control field__control--textarea ${autoResize ? 'field__control--autoresize' : ''}`}
        value={value}
        placeholder={placeholder}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
