import type { FieldDef, FieldValue } from '../types'
import { isFieldVisible } from '../types'

export function filterVisibleFields(
  fields: FieldDef[],
  values: Record<string, FieldValue>,
): FieldDef[] {
  return fields.filter((field) => isFieldVisible(field, values))
}

export function splitPrimaryAdvanced(fields: FieldDef[]): {
  primary: FieldDef[]
  advanced: FieldDef[]
} {
  return {
    primary: fields.filter((f) => !f.advanced),
    advanced: fields.filter((f) => f.advanced),
  }
}
