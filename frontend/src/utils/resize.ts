export type ResizeBounds = {
  minWidth: number
  maxWidth: number
  minHeight: number
  maxHeight: number
}

export const TEXT_NODE_BOUNDS: ResizeBounds = {
  minWidth: 220,
  maxWidth: 480,
  minHeight: 120,
  maxHeight: 420,
}

export function clampSize(
  width: number,
  height: number,
  bounds: ResizeBounds = TEXT_NODE_BOUNDS,
): { width: number; height: number } {
  return {
    width: Math.min(bounds.maxWidth, Math.max(bounds.minWidth, Math.round(width))),
    height: Math.min(bounds.maxHeight, Math.max(bounds.minHeight, Math.round(height))),
  }
}

/** Estimate content size from character count for tests / fallback. */
export function estimateTextSize(
  text: string,
  bounds: ResizeBounds = TEXT_NODE_BOUNDS,
): { width: number; height: number } {
  const lines = text.split('\n')
  const longest = lines.reduce((max, line) => Math.max(max, line.length), 0)
  const width = 40 + longest * 8
  const height = 96 + lines.length * 20
  return clampSize(width, height, bounds)
}
