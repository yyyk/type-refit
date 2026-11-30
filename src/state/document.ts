import type { RefitOptions } from "@/lib/pipeline/refit"

export type TextAlign = "left" | "center" | "right"

/**
 * How the rebuilt letters look (colours in hex, #rrggbb). The panel calls
 * them as Figma does: color is the Fill, edge the Stroke, edgeWidth the
 * Stroke Width (the names here are the saved ones).
 */
export interface Appearance {
  /** The letters' colour */
  color: string
  /** A line around each letter, in this colour */
  edge: string
  /** px; 0 for no edge */
  edgeWidth: number
  /** The canvas behind the letters: shown and saved, not in the SVG */
  background: string
}

export interface Doc {
  text: string
  /** A FontEntry id: a built-in font, or an uploaded one */
  font: string
  /** Variable axis values by tag, e.g. { wght: 700 }; unset axes are at their default */
  variations: Record<string, number>
  /** OpenType features turned on or off by tag; unset ones are at their default */
  features: Record<string, boolean>
  kerning: boolean
  size: number // px
  letterSpacing: number // px
  wordSpacing: number // px
  lineHeight: number // × size: baseline to baseline
  align: TextAlign
  /** Wrap lines at wrapWidth, at word breaks */
  wrap: boolean
  wrapWidth: number // px
  /** Where the jitters' random values come from */
  seed: number
  refit: RefitOptions
  appearance: Appearance
  export: ExportOptions
}

/** What Export makes, and how */
export interface ExportOptions {
  format: "svg" | "png"
  /** PNG only: px per document px (1×, 2×) */
  scale: number
  /** On the Canvas colour, or transparent: for each format */
  svgBackground: boolean
  pngBackground: boolean
}

export const defaultDoc: Doc = {
  text: "Type Refit",
  font: "bricolage-grotesque",
  variations: {},
  features: {},
  kerning: true,
  size: 200,
  letterSpacing: 7,
  wordSpacing: 0,
  lineHeight: 1.25,
  align: "left",
  wrap: false,
  wrapWidth: 1000,
  seed: 7,
  refit: {
    sampleStep: 18,
    fitError: 4,
    phase: 0,
    phaseJitter: 0,
    stepJitter: 0,
    pointJitter: 0,
  },
  appearance: {
    color: "#020020",
    edge: "#020020",
    edgeWidth: 0,
    background: "#eeeeee",
  },
  export: {
    format: "svg",
    scale: 2,
    svgBackground: false,
    pngBackground: true,
  },
}
