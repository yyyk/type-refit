import { describe, expect, it } from "vitest"
import { defaultDoc, type Doc } from "./document"
import { parseDoc, serializeDoc } from "./document-file"

const file = (doc: unknown, extra: object = {}) =>
  JSON.stringify({ format: "type-refit", version: 1, doc, ...extra })

describe("serializeDoc and parseDoc", () => {
  it("round-trip a document", () => {
    const doc: Doc = {
      ...defaultDoc,
      text: "Hi\nthere",
      font: "roboto-flex",
      variations: { wght: 700, wdth: 80 },
      features: { ss01: true, liga: false },
      seed: 42,
      refit: { ...defaultDoc.refit, sampleStep: 33, pointJitter: 4 },
      appearance: { ...defaultDoc.appearance, color: "#ff0000", edgeWidth: 2 },
      export: {
        format: "png",
        scale: 1,
        svgBackground: true,
        pngBackground: false,
      },
    }
    expect(parseDoc(serializeDoc(doc))).toEqual(doc)
  })

  it("fills in settings an older file doesn't have", () => {
    const doc = parseDoc(file({ text: "Old", refit: { sampleStep: 50 } }))
    expect(doc.text).toBe("Old")
    expect(doc.refit).toEqual({ ...defaultDoc.refit, sampleStep: 50 })
    expect(doc.appearance).toEqual(defaultDoc.appearance)
  })

  it("ignores values of the wrong type, and settings it doesn't know", () => {
    const doc = parseDoc(
      file({
        size: "big",
        seed: Infinity,
        refit: { sampleStep: null, fitError: 5 },
        variations: { wght: 700, wdth: "wide" },
        features: { ss01: true, liga: 1 },
        unknown: 1,
      }),
    )
    expect(doc.size).toBe(defaultDoc.size)
    expect(doc.seed).toBe(defaultDoc.seed)
    expect(doc.refit).toEqual({ ...defaultDoc.refit, fitError: 5 })
    expect(doc.variations).toEqual({ wght: 700 })
    expect(doc.features).toEqual({ ss01: true })
    expect("unknown" in doc).toBe(false)
  })

  it("takes hex colours only", () => {
    const doc = parseDoc(
      file({
        appearance: { color: "#00ff00", edge: "red", background: "#12" },
      }),
    )
    expect(doc.appearance.color).toBe("#00ff00")
    expect(doc.appearance.edge).toBe(defaultDoc.appearance.edge)
    expect(doc.appearance.background).toBe(defaultDoc.appearance.background)
  })

  it("takes only the known values for a setting with a few choices", () => {
    const doc = parseDoc(
      file({ align: "sideways", export: { format: "gif", scale: 3 } }),
    )
    expect(doc.align).toBe(defaultDoc.align)
    expect(doc.export.format).toBe(defaultDoc.export.format)
    expect(doc.export.scale).toBe(3)
  })

  it("rejects what isn't one of the app's documents", () => {
    expect(() => parseDoc("not json")).toThrow("isn't valid JSON")
    expect(() => parseDoc(JSON.stringify({ text: "x" }))).toThrow(
      "isn't a type-refit document",
    )
    expect(() => parseDoc(file([]))).toThrow("isn't a type-refit document")
    expect(() => parseDoc(file({}, { version: 99 }))).toThrow("newer version")
    // a type-shards file is another app's
    expect(() =>
      parseDoc(JSON.stringify({ format: "type-shards", version: 1, doc: {} })),
    ).toThrow("isn't a type-refit document")
  })
})
