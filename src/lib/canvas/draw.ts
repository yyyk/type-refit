import type { PathCommand, Point } from "vector-path-tools"
import type { Appearance } from "@/state/document"
import type { Shape } from "./bounds"
import { toScreen, type ScreenTransform } from "./screen"

/** The original outlines, the samples and the anchor points: on any fill colour */
const GHOST = "rgb(255 45 85 / 0.8)"
const POINT = "#ff2d55"
const ANCHOR_FILL = "#ffffff"
const ANCHOR_EDGE = "#0078ff"

/** The commands as a Path2D, built directly rather than from an SVG string. */
export function toPath2D(commands: readonly PathCommand[]): Path2D {
  const path = new Path2D()
  for (const c of commands) {
    switch (c.type) {
      case "moveTo":
        path.moveTo(c.x, c.y)
        break
      case "lineTo":
        path.lineTo(c.x, c.y)
        break
      case "quadTo":
        path.quadraticCurveTo(c.cx, c.cy, c.x, c.y)
        break
      case "cubicTo":
        path.bezierCurveTo(c.c1x, c.c1y, c.c2x, c.c2y, c.x, c.y)
        break
      case "close":
        path.closePath()
        break
      default: {
        const unhandled: never = c
        throw new Error(`Unknown command: ${JSON.stringify(unhandled)}`)
      }
    }
  }
  return path
}

export interface DrawOptions {
  appearance: Appearance
  /** device px: a line that's 1 px on screen (the ghost's, the dots' size) */
  hairline: number
  /** The outlines before they're rebuilt, as thin lines over the shapes */
  ghost?: readonly Shape[]
  /** The samples the shapes are fitted through, as dots */
  points?: readonly (readonly Point[])[]
  /** The anchor points: where the shapes' cubics meet, as small squares */
  anchors?: boolean
}

/**
 * Draws the shapes on `ctx`, whose transform must be the identity: `view`
 * takes the document to device px. Each is filled with the colour (nonzero)
 * and, with an edge, stroked with it. The canvas and the PNG export both draw
 * with this, so they match.
 */
export function drawShapes(
  ctx: CanvasRenderingContext2D,
  shapes: readonly Shape[],
  view: ScreenTransform,
  {
    appearance,
    hairline,
    ghost = [],
    points = [],
    anchors = false,
  }: DrawOptions,
) {
  const path = (commands: readonly PathCommand[]) =>
    toPath2D(toScreen(commands, view, null))
  const screen = (p: Point) => ({
    x: p.x * view.scale + view.x,
    y: p.y * view.scale + view.y,
  })

  for (const shape of shapes) {
    const outline = path(shape.commands)
    ctx.fillStyle = appearance.color
    ctx.fill(outline) // nonzero is the canvas default
    if (appearance.edgeWidth > 0) {
      ctx.strokeStyle = appearance.edge
      ctx.lineWidth = appearance.edgeWidth * view.scale
      ctx.lineJoin = "miter"
      ctx.stroke(outline)
    }
  }

  if (ghost.length) {
    ctx.strokeStyle = GHOST
    ctx.lineWidth = hairline
    ctx.lineJoin = "miter"
    for (const shape of ghost) ctx.stroke(path(shape.commands))
  }

  if (points.length) {
    ctx.fillStyle = POINT
    const r = 2 * hairline
    for (const contour of points) {
      for (const p of contour) {
        const s = screen(p)
        ctx.beginPath()
        ctx.arc(s.x, s.y, r, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
  }

  if (anchors) {
    const half = 2.5 * hairline
    ctx.fillStyle = ANCHOR_FILL
    ctx.strokeStyle = ANCHOR_EDGE
    ctx.lineWidth = hairline
    for (const shape of shapes) {
      for (const c of shape.commands) {
        if (c.type !== "moveTo" && c.type !== "cubicTo") continue
        const s = screen(c)
        ctx.fillRect(s.x - half, s.y - half, 2 * half, 2 * half)
        ctx.strokeRect(s.x - half, s.y - half, 2 * half, 2 * half)
      }
    }
  }
}
