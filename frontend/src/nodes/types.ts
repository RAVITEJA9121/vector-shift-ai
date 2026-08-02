export type NodeCategory = 'io' | 'ai' | 'logic'

export type FieldType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'number'
  | 'toggle'
  | 'password'
  | 'keyValue'

export type KeyValuePair = {
  key: string
  value: string
}

export type FieldValue = string | number | boolean | KeyValuePair[]

export type HandleDef = {
  id: string
  label: string
  position?: 'left' | 'right' | 'top' | 'bottom'
  help?: string
}

export type FieldOption = {
  label: string
  value: string
}

export type VisibleWhen = {
  field: string
  equals?: string | number | boolean
  in?: Array<string | number | boolean>
}

export type FieldDef = {
  key: string
  label: string
  type: FieldType
  defaultValue?: FieldValue
  placeholder?: string
  help?: string
  options?: FieldOption[]
  required?: boolean
  min?: number
  max?: number
  step?: number
  rows?: number
  visibleWhen?: VisibleWhen
  advanced?: boolean
}

export type NodeConfig = {
  type: string
  title: string
  description?: string
  category: NodeCategory
  icon: string
  inputs: HandleDef[]
  outputs: HandleDef[]
  fields: FieldDef[]
  /** When set, inputs are derived from {{variables}} in that field */
  dynamicInputsFromField?: string
  minWidth?: number
}

export type PipelineNodeData = {
  configType: string
  values: Record<string, FieldValue>
  dynamicInputs?: HandleDef[]
  width?: number
  height?: number
  [key: string]: unknown
}

export function isFieldVisible(
  field: FieldDef,
  values: Record<string, FieldValue>,
): boolean {
  const rule = field.visibleWhen
  if (!rule) return true
  const current = values[rule.field]
  if (rule.in) {
    return rule.in.includes(current as string | number | boolean)
  }
  if (rule.equals !== undefined) {
    return current === rule.equals
  }
  return true
}
