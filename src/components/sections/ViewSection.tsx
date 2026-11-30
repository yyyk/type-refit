import { ColorField } from "@/components/ColorField"
import { PanelSection } from "@/components/PanelSection"
import { SwitchField } from "@/components/SwitchField"
import type { Update } from "@/hooks/useDocument"
import type { Doc } from "@/state/document"
import type { ViewOptions } from "@/state/view"

/**
 * How the canvas shows the work: its colour (saved with the document, but
 * not in the SVG) and the view switches.
 */
export function ViewSection({
  doc,
  update,
  view,
  onViewChange,
}: {
  doc: Doc
  update: Update
  view: ViewOptions
  onViewChange: (patch: Partial<ViewOptions>) => void
}) {
  return (
    <PanelSection title="View">
      <ColorField
        label="Canvas"
        value={doc.appearance.background}
        onChange={(background) => update("appearance", { background })}
      />
      <SwitchField
        label="Original outlines"
        hint="The letters before they're rebuilt"
        checked={view.ghost}
        onChange={(ghost) => onViewChange({ ghost })}
      />
      <SwitchField
        label="Sampled points"
        hint="Taken along the original outline"
        checked={view.points}
        onChange={(points) => onViewChange({ points })}
      />
      <SwitchField
        label="Anchor points"
        hint="Where the new curves meet"
        checked={view.anchors}
        onChange={(anchors) => onViewChange({ anchors })}
      />
    </PanelSection>
  )
}
