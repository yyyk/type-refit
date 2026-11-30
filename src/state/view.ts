/** The panel's tabs */
export type PanelTab = "text" | "refit" | "output"

/** How the canvas shows the document: not part of it (not saved) */
export interface ViewOptions {
  /** The panel's open tab */
  tab: PanelTab
  /** The glyphs' outlines before they're rebuilt, as thin lines */
  ghost: boolean
  /** The samples the outlines are fitted through, as dots */
  points: boolean
  /** The anchor points: where the new outlines' cubics meet, as small squares */
  anchors: boolean
}

export const defaultView: ViewOptions = {
  tab: "refit",
  ghost: false,
  points: false,
  anchors: false,
}
