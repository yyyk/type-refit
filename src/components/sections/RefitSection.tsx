import { NumberInput } from "@/components/NumberInput"
import { PanelSection } from "@/components/PanelSection"
import type { Update } from "@/hooks/useDocument"
import type { RefitGlyph } from "@/lib/pipeline/refit"
import type { Doc } from "@/state/document"

/**
 * How the outlines are rebuilt: sampled every Sample step px, and fitted with
 * cubics within Fit error of the samples. Below, how many of each.
 */
export function RefitSection({
  doc,
  update,
  refit,
}: {
  doc: Doc
  update: Update
  refit: readonly RefitGlyph[]
}) {
  let points = 0
  let curves = 0
  for (const r of refit) {
    for (const contour of r.points) points += contour.length
    for (const c of r.commands) if (c.type === "cubicTo") curves++
  }
  return (
    <PanelSection title="Refit">
      <NumberInput
        label="Sample step"
        value={doc.refit.sampleStep}
        min={1}
        max={200}
        unit="px"
        onChange={(v) => update("refit", { sampleStep: v })}
      />
      <NumberInput
        label="Fit error"
        value={doc.refit.fitError}
        min={0.1}
        max={50}
        step={0.1}
        unit="px"
        onChange={(v) => update("refit", { fitError: v })}
      />
      <NumberInput
        label="Phase"
        value={doc.refit.phase}
        min={0}
        max={1}
        step={0.01}
        onChange={(v) => update("refit", { phase: v })}
      />
      <p className="text-xs text-muted-foreground tabular-nums">
        {points} points → {curves} béziers
      </p>
    </PanelSection>
  )
}
