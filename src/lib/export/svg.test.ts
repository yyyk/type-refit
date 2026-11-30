import { describe, expect, it } from "vitest"
import type { PathCommand } from "vector-path-tools"
import { defaultDoc } from "@/state/document"
import { toSvgPath } from "@/lib/svg-path"
import { shapesToSvg } from "./svg"

const square: PathCommand[] = [
  { type: "moveTo", x: 0, y: -2 },
  { type: "lineTo", x: 10.123456, y: -2 },
  { type: "lineTo", x: 10.123456, y: 2 },
  { type: "lineTo", x: 0, y: 2 },
  { type: "close" },
]
const shape = { commands: square }
const appearance = { ...defaultDoc.appearance, edgeWidth: 1 }

/** The value of every `name="…"` in the svg, in order. */
const values = (svg: string, name: string) =>
  [...svg.matchAll(new RegExp(` ${name}="([^"]*)"`, "g"))].map((m) => m[1])

describe("shapesToSvg", () => {
  it("fills the shapes, with the edge, sized to fit", () => {
    const svg = shapesToSvg([shape], appearance)
    expect(svg).not.toBeNull()
    // grown by half the 1 px edge
    expect(values(svg!, "viewBox")).toEqual(["-0.5 -2.5 11.123 5"])
    // no background: only the shape is filled
    expect(values(svg!, "fill")).toEqual([appearance.color])
    expect(svg).not.toContain("<rect")
    expect(values(svg!, "stroke")).toEqual([appearance.edge])
    expect(values(svg!, "d")).toEqual([toSvgPath(square, 3)])
  })

  it("has a path per shape, and none for a shape that draws nothing", () => {
    const svg = shapesToSvg([shape, { commands: [] }, shape], appearance)!
    expect(values(svg, "d")).toHaveLength(2)
  })

  it("puts the background under the shapes when asked", () => {
    const svg = shapesToSvg([shape], appearance, "#123456")!
    // the rectangle covers the whole drawing, before (under) the shapes
    expect(svg).toContain(
      '<rect x="-0.5" y="-2.5" width="11.123" height="5" fill="#123456"/>',
    )
    expect(svg.indexOf("<rect")).toBeLessThan(svg.indexOf("<path"))
  })

  it("leaves the edge out when it has no width", () => {
    const svg = shapesToSvg([shape], { ...appearance, edgeWidth: 0 })!
    expect(values(svg, "stroke")).toEqual([])
    expect(values(svg, "viewBox")).toEqual(["0 -2 10.123 4"])
  })

  it("escapes colours, so a colour can't break the markup", () => {
    const svg = shapesToSvg(
      [shape],
      { ...appearance, color: '"/><script>' },
      '"/><script>',
    )!
    expect(svg).not.toContain("<script>")
    expect(values(svg, "fill")[1]).toBe("&quot;/&gt;&lt;script&gt;")
  })

  it("is null when there's nothing to draw", () => {
    expect(shapesToSvg([], appearance)).toBeNull()
  })
})
