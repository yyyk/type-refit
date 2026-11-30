import { Typography, type Font } from "text-shape"
import type { Doc } from "@/state/document"
import { featureSettings } from "@/lib/fonts"
import { layoutToGlyphs, type GlyphOutline } from "./glyphs"
import { removeOverlaps } from "./overlaps"
import { refitGlyph, type RefitGlyph } from "./refit"

/*
 * The steps from the document to what's drawn, each a plain function of the
 * one before: text → glyphs → refit. The app runs them one by one
 * (usePipeline) so each is only redone when its own settings change;
 * buildRefit runs them all at once.
 */

/** The document's text settings: what the layout depends on */
export type TextSettings = Pick<
  Doc,
  | "text"
  | "size"
  | "letterSpacing"
  | "wordSpacing"
  | "variations"
  | "features"
  | "kerning"
  | "lineHeight"
  | "align"
  | "wrap"
  | "wrapWidth"
>

/** The text laid out in `font`: each glyph's outline, its overlaps removed. */
export function layoutText(font: Font, text: TextSettings): GlyphOutline[] {
  const layout = new Typography()
    .textFont(font, text.size)
    .textProperties({
      letterSpacing: text.letterSpacing,
      wordSpacing: text.wordSpacing,
      fontVariationSettings: text.variations,
      fontFeatures: featureSettings(text.features),
      fontKerning: text.kerning ? "auto" : "none",
    })
    .textLeading(text.size * text.lineHeight)
    .textAlign(text.align)
    .textWrap("word")
    .layout(text.text, 0, text.size, text.wrap ? text.wrapWidth : undefined)
  return layoutToGlyphs(layout).map((g) => ({
    ...g,
    commands: removeOverlaps(g.commands),
  }))
}

/** Every glyph's outline rebuilt from samples of it. */
export function refitGlyphs(
  glyphs: readonly GlyphOutline[],
  refit: Doc["refit"],
  seed: number,
): RefitGlyph[] {
  return glyphs.map((g) => refitGlyph(g, refit, seed))
}

/** Everything the pipeline makes, step by step. */
export interface Built {
  /** The laid-out glyphs: the canvas's "original outlines" */
  glyphs: GlyphOutline[]
  /** Each glyph rebuilt: what's drawn and exported */
  refit: RefitGlyph[]
}

/** All the steps at once, for a document: what the canvas draws. */
export function buildRefit(doc: Doc, font: Font): Built {
  const glyphs = layoutText(font, doc)
  return { glyphs, refit: refitGlyphs(glyphs, doc.refit, doc.seed) }
}
