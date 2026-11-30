import { readFileSync } from "node:fs"
import { beforeAll, describe, expect, it } from "vitest"
import { Font, initText } from "text-shape"
import { defaultDoc, type Doc } from "@/state/document"
import { buildRefit, layoutText } from "."

// the real engine, as the app loads it, but from disk
let font: Font
beforeAll(async () => {
  await initText(
    readFileSync("node_modules/text-shape/wasm/text_shape_bg.wasm"),
  )
  font = Font.fromBytes(readFileSync("public/fonts/Roboto-Regular.ttf"))
})

const doc = (patch: Partial<Doc> = {}): Doc => ({
  ...defaultDoc,
  text: "Hi",
  ...patch,
})

describe("layoutText", () => {
  it("gives a glyph per letter that draws, spaces left out", () => {
    expect(layoutText(font, doc({ text: "Hi" }))).toHaveLength(2)
    expect(layoutText(font, doc({ text: "H i" }))).toHaveLength(2)
    expect(layoutText(font, doc({ text: "" }))).toHaveLength(0)
  })
})

describe("buildRefit", () => {
  it("is the same every time for the same document", () => {
    expect(buildRefit(doc(), font)).toEqual(buildRefit(doc(), font))
  })

  it("rebuilds every glyph, as cubics", () => {
    const built = buildRefit(doc({ text: "Hello" }), font)
    expect(built.refit).toHaveLength(built.glyphs.length)
    expect(built.refit.map((r) => r.glyph)).toEqual(
      built.glyphs.map((g) => g.index),
    )
    for (const r of built.refit) {
      expect(r.commands.length).toBeGreaterThan(0)
      expect(
        r.commands.every((c) =>
          ["moveTo", "cubicTo", "close"].includes(c.type),
        ),
      ).toBe(true)
    }
  })

  it("keeps the glyphs as they are: the original outlines", () => {
    const a = buildRefit(doc(), font)
    const b = buildRefit(
      doc({ refit: { ...defaultDoc.refit, sampleStep: 60, pointJitter: 10 } }),
      font,
    )
    expect(b.glyphs).toEqual(a.glyphs)
    expect(b.refit).not.toEqual(a.refit)
  })
})
