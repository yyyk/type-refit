import type { Appearance } from "@/state/document"
import { shapesBounds, type Shape } from "@/lib/canvas/bounds"
import { toSvgPath } from "@/lib/svg-path"

/** Decimals kept in exported coordinates: 1/1000 px. */
const SVG_DIGITS = 3

/** A value safe inside an XML attribute. */
const attr = (value: string | number) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")

/**
 * The shapes as an SVG document, as they look on the canvas, sized to what
 * they draw: on `background` (a rectangle under the shapes), or transparent
 * with null, so pasted into Figma it's only the letters (the frame has its own
 * fill). One filled path per shape (an edge when it has a width), so the
 * letters stay separate when pasted into Figma. Null when they draw nothing.
 */
export function shapesToSvg(
  shapes: readonly Shape[],
  appearance: Appearance,
  background: string | null = null,
): string | null {
  const edge = appearance.edgeWidth
  const box = shapesBounds(shapes, edge)
  if (!box) {
    return null
  }
  const round = (v: number) => Number(v.toFixed(SVG_DIGITS))
  const x = round(box.minX)
  const y = round(box.minY)
  const width = round(box.maxX - box.minX)
  const height = round(box.maxY - box.minY)

  const stroke =
    edge > 0
      ? ` stroke="${attr(appearance.edge)}" stroke-width="${attr(edge)}"`
      : ""
  const paths = shapes
    .map((shape) => toSvgPath(shape.commands, SVG_DIGITS))
    .filter((d) => d !== "")
    .map((d) => `  <path d="${d}" fill="${attr(appearance.color)}"${stroke}/>`)
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">`,
    ...(background
      ? [
          `  <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${attr(background)}"/>`,
        ]
      : []),
    ...paths,
    "</svg>",
    "",
  ].join("\n")
}
