import { useMemo } from "react"
import type { Font } from "text-shape"
import { layoutText, refitGlyphs, type Built } from "@/lib/pipeline"
import type { Doc } from "@/state/document"

/**
 * The pipeline (src/lib/pipeline), step by step, each step redone only when
 * its input or its own settings change: moving a refit setting doesn't lay
 * the text out again.
 */
export function usePipeline(doc: Doc, font: Font): Built {
  const glyphs = useMemo(
    () =>
      layoutText(font, {
        text: doc.text,
        size: doc.size,
        letterSpacing: doc.letterSpacing,
        wordSpacing: doc.wordSpacing,
        variations: doc.variations,
        features: doc.features,
        kerning: doc.kerning,
        lineHeight: doc.lineHeight,
        align: doc.align,
        wrap: doc.wrap,
        wrapWidth: doc.wrapWidth,
      }),
    [
      font,
      doc.text,
      doc.size,
      doc.letterSpacing,
      doc.wordSpacing,
      doc.variations,
      doc.features,
      doc.kerning,
      doc.lineHeight,
      doc.align,
      doc.wrap,
      doc.wrapWidth,
    ],
  )
  const refit = useMemo(
    () => refitGlyphs(glyphs, doc.refit, doc.seed),
    [glyphs, doc.refit, doc.seed],
  )
  return { glyphs, refit }
}
