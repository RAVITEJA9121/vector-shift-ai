import type { HandleDef } from '../nodes/types'

/** Matches {{identifier}} where identifier is a valid JS identifier. */
const VARIABLE_PATTERN = /\{\{\s*([A-Za-z_$][\w$]*)\s*\}\}/g

export function extractTemplateVariables(text: string): string[] {
  const seen = new Set<string>()
  const ordered: string[] = []
  VARIABLE_PATTERN.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = VARIABLE_PATTERN.exec(text)) !== null) {
    const name = match[1]
    if (!seen.has(name)) {
      seen.add(name)
      ordered.push(name)
    }
  }
  return ordered
}

export function variablesToHandles(variables: string[]): HandleDef[] {
  return variables.map((name) => ({
    id: name,
    label: name,
    position: 'left' as const,
  }))
}

export function diffVariables(
  previous: string[],
  next: string[],
): { added: string[]; removed: string[] } {
  const prevSet = new Set(previous)
  const nextSet = new Set(next)
  return {
    added: next.filter((v) => !prevSet.has(v)),
    removed: previous.filter((v) => !nextSet.has(v)),
  }
}
