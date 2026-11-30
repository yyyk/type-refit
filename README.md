# type-refit

[![CI](https://github.com/yyyk/type-refit/actions/workflows/ci.yml/badge.svg)](https://github.com/yyyk/type-refit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Type rebuilt from samples of itself: each letter's outline is sampled at
points along it, and new curves are fitted through those points. Sample
sparsely, or fit loosely, and the letters come out remixed: rounder, softer,
lumpier, or barely there. Export the result as SVG (to paste into Figma) or
PNG.

**[Open the app](https://yyyk.github.io/type-refit/)**

## How it works

1. **Text**: the text is laid out with the chosen font and settings, and each
   glyph's outline has its overlaps removed.
2. **Sample**: every contour is sampled at even steps along it, about
   **Sample step** px apart, starting **Phase** of a step from its start.
3. **Jitter**: optionally, each contour's start, each gap between samples and
   each sample's place are moved by their own seeded random amounts.
4. **Fit**: cubic Béziers are fitted through each contour's samples, as a
   closed loop, within **Fit error** px of every sample
   ([vector-path-tools](https://www.npmjs.com/package/vector-path-tools)' `fit`:
   Philip J. Schneider's curve fitting from Graphics Gems). Contours too short
   for three samples are left out, so small dots vanish at large steps.
5. **Appearance**: the new outlines are filled, with an optional stroke.

The randomness comes from one seed. The same seed and settings always give the
same result, and each jitter has its own random values, so changing one never
reshuffles another. Each letter has its own too: editing the text doesn't
reshuffle the letters that stay. With every jitter at 0, the seed changes
nothing.

## What it does

The settings are in three tabs: Text, Refit and Output.

- **Text**: any text over several lines, a built-in font (Bricolage
  Grotesque, the default; Roboto, Roboto Flex, Fraunces, Playfair Display,
  Oswald, Zen Kaku Gothic New, Jost, Outfit, Montserrat, Noto Sans) or your
  own (.ttf, .otf), size, line height, letter and word spacing, alignment and
  wrapping. **Type details** has the font's variable axes (Roboto Flex has 13)
  and its OpenType features.
- **Refit**: Sample step, Fit error and Phase, with how many samples and
  Béziers they make.
- **Jitter**: the seed (with a button to shuffle it), and Phase, Step and Point
  jitter.
- **Appearance**: fill, and a stroke with its width.
- **View**: the canvas colour; the original outlines, the sampled points and
  the anchor points (where the new curves meet), shown over the letters.
- **Canvas**: zoom and pan as in Figma: scroll or two-finger drag to pan, pinch
  or ⌘/Ctrl + scroll to zoom, Space + drag to pan; Shift+1 to fit, Shift+0 for
  100%, + and − to zoom.
- **Export**: SVG (a filled path per letter) or PNG (1× or 2×), with or without
  the background: copy or download.
- **Documents**: undo and redo (⌘Z, ⇧⌘Z), save and open as .json (⌘S, ⌘O).

## Development

Needs Node 20.19+ or 22.12+ (Vite 8's requirement).

```sh
npm install
npm run dev           # dev server
npm run build         # type-check and build into dist/
npm test              # Vitest, watching
npm run test:run      # Vitest, once
npm run lint          # oxlint
npm run format        # Prettier, write
npm run format:check  # Prettier, check only
```

VS Code formats on save with the recommended Prettier extension.

Built with React, TypeScript, Vite, Tailwind CSS and shadcn/ui (Base UI). The
geometry comes from two libraries: [text-shape](https://www.npmjs.com/package/text-shape)
(font loading and layout) and
[vector-path-tools](https://www.npmjs.com/package/vector-path-tools) (path
measuring, boolean operations and curve fitting).

## Deployment

Every push to `main` builds the app and deploys it to GitHub Pages
(`.github/workflows/pages.yml`); `BASE_PATH` sets the `/<repo>/` prefix. CI
(`.github/workflows/ci.yml`) checks formatting, lint, the tests and the build on
every push and pull request.

## License

[MIT](LICENSE). The fonts in `public/fonts` (Roboto, Roboto Flex, Fraunces,
Playfair Display, Bricolage Grotesque, Oswald, Zen Kaku Gothic New, Jost,
Outfit, Montserrat, Noto Sans) are under the SIL Open Font License, each with
its own `*-OFL.txt`.
