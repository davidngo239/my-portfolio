# Portfolio performance pass — 2026-11-14

Baseline commit: `69356c2`. Warm development page in Chrome DevTools, visible tab, 1440 × 900 CSS pixels, device-pixel ratio 1. Each view settled for at least 1.1 seconds before a 2.5-second sample. All renderers used `gl.info.autoReset = false` during sampling so postprocessing passes and the separate title canvas were counted, then restored their original per-frame reset behavior.

| View | Draw calls/frame before | Draw calls/frame after |
| --- | ---: | ---: |
| Studio | 66 | 66 |
| Space T | 66 | 66 |
| Anh Dev Capital | 67 | 67 |
| AI Automation | 131 | 68 |
| Loved gallery | 147 | 63 |
| Connect | 25 | 25 |

Idle panel attribute mutations observed over 1.2 seconds: **396 → 0**. Tests used MutationObserver scoped to `.journey-panel` attributes, after the transition had settled.

Changes:
- Combine each gallery photo, border and animated condensation into one MeshBasicMaterial surface, preserving fog, source aspect ratio, picking and the full-size modal. Geometry/material instances drop from three to one per frame in the archive.
- Batch AI nodes and data pulses into two instanced meshes instead of 66 individual meshes. Preserve the 48-node graph, 18 moving signals, colours and core interaction.
- Skip frame updates for hidden galleries, work exhibits, orbital atmosphere and studio decoration. Stop traversing static chapter materials unless their fade opacity changes.
- Write journey DOM styles/ARIA state only when progress or the active view changes. Continue updating both during transitions.

The RAF samples did not establish a consistent FPS gain across every view. Baseline views were around 33 ms/frame; after this pass Studio and Space T sampled around 16.6 ms, while the gallery and other views were still around 33 ms. Browser scheduling and GPU load affect these timings. The draw-call and DOM-write reductions are the directly verified result; they are not a promise of 60 FPS on physical devices. No resolution cap, bloom or cloud-quality reduction was introduced.

Validation: repository tests/build; browser checks for chapter navigation, archive depth, condensation animation, AI instance updates, image picking and modal, and idle DOM stability. MP3s remain local/ignored as before. The build still reports a large main bundle; this pass targets runtime work rather than changing the bundle architecture.
