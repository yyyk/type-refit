import {
  fit,
  measure,
  subpaths,
  type PathCommand,
  type Point,
} from "vector-path-tools"
import type { GlyphOutline } from "./glyphs"
import { between, createRng, deriveSeed, RandomStream } from "./random"

export interface RefitOptions {
  /** px: the distance between samples along each contour */
  sampleStep: number
  /** px: how far a sample may be from the new outline (fit's tolerance) */
  fitError: number
  /** 0–1, of a step: where along each contour its first sample is */
  phase: number
  /** 0–1, of a step: each contour's first sample moved by up to ± this */
  phaseJitter: number
  /** %: each gap between samples longer or shorter by up to ± this */
  stepJitter: number
  /** px: each sample moved by up to this, in any direction */
  pointJitter: number
}

/** px: the smallest sample step and fit error used, whatever the options say */
export const MIN_SAMPLE_STEP = 1
export const MIN_FIT_ERROR = 0.05
/** %: the largest step jitter used, so every gap stays longer than 0 */
export const MAX_STEP_JITTER = 90

/**
 * The options in the range the refit works with: an opened file can hold any
 * number (sampleStep 0 would mean endless samples, fitError 0 a RangeError).
 */
function clamped(o: RefitOptions): RefitOptions {
  const clamp = (v: number, min: number, max = Infinity) =>
    Math.min(Math.max(v, min), max)
  return {
    sampleStep: clamp(o.sampleStep, MIN_SAMPLE_STEP),
    fitError: clamp(o.fitError, MIN_FIT_ERROR),
    phase: o.phase,
    phaseJitter: clamp(o.phaseJitter, 0),
    stepJitter: clamp(o.stepJitter, 0, MAX_STEP_JITTER),
    pointJitter: clamp(o.pointJitter, 0),
  }
}

/** A glyph rebuilt from samples of its outline. */
export interface RefitGlyph {
  /** The glyph's index (GlyphOutline.index) */
  glyph: number
  /** The new outline: for each contour, a moveTo, cubicTos and a close */
  commands: PathCommand[]
  /** Each contour's samples, the points the outline is fitted through */
  points: Point[][]
}

/**
 * The glyph's outline rebuilt: each contour sampled every `sampleStep` px and
 * fitted with cubics again, within `fitError` of the samples. Contours with
 * fewer than 3 samples are left out (small dots vanish at large steps). The
 * samples follow each contour's direction, so holes stay holes.
 */
export function refitGlyph(
  glyph: GlyphOutline,
  options: RefitOptions,
  seed: number,
): RefitGlyph {
  options = clamped(options)
  const commands: PathCommand[] = []
  const points: Point[][] = []
  subpaths(glyph.commands).forEach((contour, i) => {
    const samples = sampleContour(contour, options, seed, glyph.index, i)
    if (samples.length < 3) {
      return
    }
    points.push(samples)
    commands.push(...fit(samples, options.fitError, { closed: true }))
  })
  return { glyph: glyph.index, commands, points }
}

/**
 * Points along a closed contour, about `sampleStep` apart: as many even gaps
 * as fit its length (as vector-path-tools' pointsAlong spaces them), starting
 * `phase` of a gap from its start. Each contour has its own random values
 * (by glyph and contour), so changing one glyph leaves the others as they are.
 */
export function sampleContour(
  contour: readonly PathCommand[],
  options: RefitOptions,
  seed: number,
  glyph: number,
  index: number,
): Point[] {
  options = clamped(options)
  const m = measure(contour)
  const length = m.length
  if (!(length > 0)) {
    return []
  }
  const n = Math.max(Math.round(length / options.sampleStep), 1)
  const gap = length / n
  const rng = (stream: number) =>
    createRng(deriveSeed(seed, stream, glyph, index))

  const phaseRng = rng(RandomStream.phase)
  const jitter = options.phaseJitter
  const start = (options.phase + between(phaseRng, -jitter, jitter)) * gap

  // Each gap longer or shorter, then all scaled back to the contour's length,
  // so the samples go round exactly once and stay in order
  const stepRng = rng(RandomStream.step)
  const spread = options.stepJitter / 100
  const gaps = Array.from(
    { length: n },
    () => gap * (1 + between(stepRng, -spread, spread)),
  )
  const scale = length / gaps.reduce((sum, g) => sum + g, 0)

  const pointRng = rng(RandomStream.point)
  const result: Point[] = []
  let distance = start
  for (const g of gaps) {
    const wrapped = ((distance % length) + length) % length
    const p = m.pointAtLength(wrapped)
    if (p) {
      // a random direction, and a distance up to pointJitter
      const angle = pointRng() * 2 * Math.PI
      const r = pointRng() * options.pointJitter
      result.push({
        x: p.x + Math.cos(angle) * r,
        y: p.y + Math.sin(angle) * r,
      })
    }
    distance += g * scale
  }
  return result
}
