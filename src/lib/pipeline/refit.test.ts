import { readFileSync } from "node:fs"
import { beforeAll, describe, expect, it } from "vitest"
import { Font, initText } from "text-shape"
import {
  area,
  flatten,
  subpaths,
  type PathCommand,
  type Point,
} from "vector-path-tools"
import { defaultDoc } from "@/state/document"
import type { GlyphOutline } from "./glyphs"
import { layoutText } from "."
import { refitGlyph, sampleContour, type RefitOptions } from "./refit"

let font: Font
beforeAll(async () => {
  await initText(
    readFileSync("node_modules/text-shape/wasm/text_shape_bg.wasm"),
  )
  font = Font.fromBytes(readFileSync("public/fonts/Roboto-Regular.ttf"))
})

const options = (patch: Partial<RefitOptions> = {}): RefitOptions => ({
  sampleStep: 10,
  fitError: 1,
  phase: 0,
  phaseJitter: 0,
  stepJitter: 0,
  pointJitter: 0,
  ...patch,
})

/** A square, clockwise on screen, or the other way round (a hole). */
const square = (x: number, y: number, side: number, hole = false) => {
  const corners = [
    { x, y },
    { x: x + side, y },
    { x: x + side, y: y + side },
    { x, y: y + side },
  ]
  if (hole) corners.reverse()
  return [
    { type: "moveTo" as const, ...corners[0] },
    ...corners.slice(1).map((p) => ({ type: "lineTo" as const, ...p })),
    { type: "close" as const },
  ]
}
/** A square letter "o": 100 px, with a 50 px hole */
const ring: GlyphOutline = {
  index: 0,
  cluster: 0,
  commands: [...square(0, 0, 100), ...square(25, 25, 50, true)],
}

/** The distance from p to the path, flattened: closing lines included. */
function distanceToPolyline(p: Point, commands: PathCommand[]): number {
  const segments: [Point, Point][] = []
  let start: Point = { x: 0, y: 0 }
  let last: Point = start
  for (const c of flatten(commands, 0.001)) {
    if (c.type === "moveTo") {
      start = last = { x: c.x, y: c.y }
    } else if (c.type === "close") {
      segments.push([last, start])
      last = start
    } else {
      const next = { x: c.x, y: c.y }
      segments.push([last, next])
      last = next
    }
  }
  let best = Infinity
  for (const [a, b] of segments) {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const l2 = dx * dx + dy * dy
    const t = l2
      ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2))
      : 0
    best = Math.min(best, Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t))
  }
  return best
}

const count = (r: ReturnType<typeof refitGlyph>) => ({
  points: r.points.reduce((n, c) => n + c.length, 0),
  curves: r.commands.filter((c) => c.type === "cubicTo").length,
})

describe("refitGlyph", () => {
  it("rebuilds each contour as a closed run of cubics", () => {
    const r = refitGlyph(ring, options(), 1)
    const contours = subpaths(r.commands)
    expect(contours).toHaveLength(2)
    for (const c of contours) {
      expect(c[0].type).toBe("moveTo")
      expect(c[c.length - 1].type).toBe("close")
      expect(c.slice(1, -1).every((cmd) => cmd.type === "cubicTo")).toBe(true)
    }
  })

  it("passes within the fit error of every sample", () => {
    for (const fitError of [0.5, 2, 8]) {
      const r = refitGlyph(ring, options({ fitError, sampleStep: 7 }), 1)
      for (const contour of r.points) {
        for (const p of contour) {
          expect(distanceToPolyline(p, r.commands)).toBeLessThanOrEqual(
            fitError + 0.01,
          )
        }
      }
    }
  })

  it("keeps holes as holes: each contour winds as before", () => {
    const sign = (commands: PathCommand[]) =>
      subpaths(commands).map((c) => Math.sign(area(c)))
    expect(sign(refitGlyph(ring, options(), 1).commands)).toEqual(
      sign(ring.commands),
    )
    // and a real letter with a hole
    const [o] = layoutText(font, { ...defaultDoc, text: "o" })
    expect(
      sign(refitGlyph(o, options({ sampleStep: 25 }), 1).commands),
    ).toEqual(sign(o.commands))
  })

  it("samples less, and fits fewer cubics, with a larger step", () => {
    const [g] = layoutText(font, { ...defaultDoc, text: "S" })
    const fine = count(refitGlyph(g, options({ sampleStep: 5 }), 1))
    const coarse = count(refitGlyph(g, options({ sampleStep: 40 }), 1))
    expect(coarse.points).toBeLessThan(fine.points)
    expect(coarse.curves).toBeLessThanOrEqual(fine.curves)
  })

  it("leaves out contours too short for 3 samples", () => {
    const dotted: GlyphOutline = {
      ...ring,
      commands: [...square(0, 0, 100), ...square(200, 0, 4)],
    }
    const r = refitGlyph(dotted, options({ sampleStep: 20 }), 1)
    expect(r.points).toHaveLength(1)
    expect(subpaths(r.commands)).toHaveLength(1)
  })

  it("is the same every time, and for every seed without jitter", () => {
    expect(refitGlyph(ring, options(), 1)).toEqual(
      refitGlyph(ring, options(), 1),
    )
    expect(refitGlyph(ring, options(), 1)).toEqual(
      refitGlyph(ring, options(), 99),
    )
  })

  it("varies with the seed when jittered, the same for the same seed", () => {
    const jittered = options({
      phaseJitter: 0.5,
      stepJitter: 40,
      pointJitter: 3,
    })
    expect(refitGlyph(ring, jittered, 1)).toEqual(refitGlyph(ring, jittered, 1))
    expect(refitGlyph(ring, jittered, 1)).not.toEqual(
      refitGlyph(ring, jittered, 2),
    )
  })

  it("gives each glyph its own random values, by its index", () => {
    const jittered = options({ pointJitter: 3 })
    const other = { ...ring, index: 5 }
    expect(refitGlyph(other, jittered, 1).points).not.toEqual(
      refitGlyph(ring, jittered, 1).points,
    )
    // the same glyph, whatever else is in the text
    expect(refitGlyph(other, jittered, 1)).toEqual(
      refitGlyph({ ...other, cluster: 3 }, jittered, 1),
    )
  })

  it("works with any options a file could hold", () => {
    for (const patch of [
      { sampleStep: 0 },
      { sampleStep: -5 },
      { fitError: 0 },
      { stepJitter: 500 },
      { pointJitter: -1 },
    ]) {
      const r = refitGlyph(ring, options(patch), 1)
      expect(r.commands.length).toBeGreaterThan(0)
      expect(r.commands.flatMap((c) => Object.values(c))).not.toContain(NaN)
    }
  })
})

describe("sampleContour", () => {
  const outer = square(0, 0, 100)
  const sample = (patch: Partial<RefitOptions>, seed = 1) =>
    sampleContour(outer, options(patch), seed, 0, 0)

  it("spaces the samples evenly, from the contour's start", () => {
    const points = sample({ sampleStep: 25 })
    expect(points).toHaveLength(16)
    expect(points[0]).toEqual({ x: 0, y: 0 })
    expect(points[1]).toEqual({ x: 25, y: 0 })
  })

  it("starts a phase of a step along", () => {
    expect(sample({ sampleStep: 25, phase: 0.5 })[0]).toEqual({
      x: 12.5,
      y: 0,
    })
  })

  it("keeps step-jittered samples on the contour, in order", () => {
    const points = sample({ sampleStep: 10, stepJitter: 80 })
    expect(points).toHaveLength(40)
    for (const p of points) {
      expect(distanceToPolyline(p, outer)).toBeLessThan(1e-9)
    }
    // round the square once, clockwise: along the top, then down the right…
    const side = (p: Point) =>
      p.y < 1e-9 && p.x < 100
        ? p.x
        : p.x > 100 - 1e-9 && p.y < 100
          ? 100 + p.y
          : p.y > 100 - 1e-9 && p.x > 0
            ? 300 - p.x
            : 400 - p.y
    const along = points.map(side)
    expect([...along].sort((a, b) => a - b)).toEqual(along)
  })

  it("moves point-jittered samples by at most the jitter", () => {
    const plain = sample({})
    const jittered = sample({ pointJitter: 3 })
    let moved = 0
    jittered.forEach((p, i) => {
      const d = Math.hypot(p.x - plain[i].x, p.y - plain[i].y)
      expect(d).toBeLessThanOrEqual(3 + 1e-9)
      if (d > 0) moved++
    })
    expect(moved).toBeGreaterThan(plain.length / 2)
  })
})
