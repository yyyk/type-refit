import { download } from "@/lib/export/download"
import { shapesToPng } from "@/lib/export/png"
import { shapesToSvg } from "@/lib/export/svg"
import type { Built } from "@/lib/pipeline"
import type { Doc } from "@/state/document"
import type { Notify } from "./useNotice"

/**
 * Export, as the document's export settings say: copy or download, SVG or
 * PNG, of the rebuilt letters. The PNG is drawn as the canvas is.
 */
export function useExport(doc: Doc, { refit }: Built, notify: Notify) {
  const drawn = refit
  const isSvg = doc.export.format === "svg"
  const background = (on: boolean) => (on ? doc.appearance.background : null)

  const svg = () =>
    shapesToSvg(refit, doc.appearance, background(doc.export.svgBackground))
  const png = () =>
    shapesToPng(
      refit,
      doc.appearance,
      doc.export.scale,
      background(doc.export.pngBackground),
    )

  const copy = async () => {
    const text = isSvg ? svg() : null
    if (isSvg ? !text : !drawn.length) {
      notify("export", "Nothing to copy.", true)
      return
    }
    try {
      if (text) {
        await navigator.clipboard.writeText(text)
      } else {
        // the PNG as a promise, as Safari needs: the copy has to start
        // straight from the click, before the PNG is made
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": png() }),
        ])
      }
      notify("export", `Copied as ${isSvg ? "SVG" : "PNG"}.`)
    } catch (e) {
      notify("export", `Couldn't copy: ${(e as Error).message}`, true)
    }
  }

  const save = async () => {
    const text = isSvg ? svg() : null
    if (isSvg ? !text : !drawn.length) {
      notify("export", "Nothing to download.", true)
      return
    }
    if (text) {
      download("type-refit.svg", text, "image/svg+xml")
      return
    }
    try {
      download(`type-refit@${doc.export.scale}x.png`, await png())
    } catch (e) {
      notify("export", `Couldn't make the PNG: ${(e as Error).message}`, true)
    }
  }

  return { copy, download: save }
}
