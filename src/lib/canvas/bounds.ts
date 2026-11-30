import { bounds, type Bounds, type PathCommand } from "vector-path-tools"

/** Something drawn as a filled path: a rebuilt glyph */
export interface Shape {
  commands: PathCommand[]
}

/**
 * What the shapes draw, together: their outlines plus half the edge around
 * them (`edgeWidth`). Null when they draw nothing.
 */
export function shapesBounds(
  shapes: readonly Shape[],
  edgeWidth = 0,
): Bounds | null {
  const result = {
    minX: Infinity,
    minY: Infinity,
    maxX: -Infinity,
    maxY: -Infinity,
  }
  const grow = edgeWidth / 2
  for (const shape of shapes) {
    const b = bounds(shape.commands)
    if (!b) {
      continue
    }
    result.minX = Math.min(result.minX, b.minX - grow)
    result.minY = Math.min(result.minY, b.minY - grow)
    result.maxX = Math.max(result.maxX, b.maxX + grow)
    result.maxY = Math.max(result.maxY, b.maxY + grow)
  }
  return result.minX <= result.maxX ? result : null
}
