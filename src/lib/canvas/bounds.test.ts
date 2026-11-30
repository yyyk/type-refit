import { describe, expect, it } from "vitest"
import type { PathCommand } from "vector-path-tools"
import { shapesBounds } from "./bounds"

const square = (x: number, y: number, side: number): PathCommand[] => [
  { type: "moveTo", x, y },
  { type: "lineTo", x: x + side, y },
  { type: "lineTo", x: x + side, y: y + side },
  { type: "lineTo", x, y: y + side },
  { type: "close" },
]

describe("shapesBounds", () => {
  it("measures a shape by its outline, grown by half the edge", () => {
    const shape = { commands: square(0, -2, 4) }
    expect(shapesBounds([shape])).toEqual({
      minX: 0,
      minY: -2,
      maxX: 4,
      maxY: 2,
    })
    expect(shapesBounds([shape], 2)).toEqual({
      minX: -1,
      minY: -3,
      maxX: 5,
      maxY: 3,
    })
  })

  it("joins the shapes, and skips ones that draw nothing", () => {
    const a = { commands: square(0, 0, 10) }
    const b = { commands: square(20, 5, 10) }
    const empty = { commands: [] }
    expect(shapesBounds([a, empty, b])).toEqual({
      minX: 0,
      minY: 0,
      maxX: 30,
      maxY: 15,
    })
  })

  it("is null for nothing", () => {
    expect(shapesBounds([])).toBeNull()
    expect(shapesBounds([{ commands: [] }])).toBeNull()
  })
})
