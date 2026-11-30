import { NumberInput } from "@/components/NumberInput"
import { PanelSection } from "@/components/PanelSection"
import { SeedField } from "@/components/SeedField"
import type { SetDoc, Update } from "@/hooks/useDocument"
import { MAX_STEP_JITTER } from "@/lib/pipeline/refit"
import type { Doc } from "@/state/document"

/**
 * Random changes to where the samples fall, from the seed: each contour's
 * start, each gap between samples, and each sample's place. The seed is here,
 * as only the jitters use it.
 */
export function JitterSection({
  doc,
  setDoc,
  update,
}: {
  doc: Doc
  setDoc: SetDoc
  update: Update
}) {
  return (
    <PanelSection title="Jitter">
      <SeedField doc={doc} setDoc={setDoc} />
      <NumberInput
        label="Phase"
        value={doc.refit.phaseJitter}
        min={0}
        max={1}
        step={0.01}
        onChange={(v) => update("refit", { phaseJitter: v })}
      />
      <NumberInput
        label="Step"
        value={doc.refit.stepJitter}
        min={0}
        max={MAX_STEP_JITTER}
        unit="%"
        onChange={(v) => update("refit", { stepJitter: v })}
      />
      <NumberInput
        label="Point"
        value={doc.refit.pointJitter}
        min={0}
        max={50}
        step={0.5}
        unit="px"
        onChange={(v) => update("refit", { pointJitter: v })}
      />
    </PanelSection>
  )
}
