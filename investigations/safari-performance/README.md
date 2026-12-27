# Safari performance pass — 2026-11-03

Open `/investigations/safari-performance/` on the running Vite server.
The page mounts the actual App, including development tweaks, without StrictMode
or the Agentation clock/recorder. Buttons drive a repeatable three-second hover,
Calendar hover, idle, or Phone open/close run. Hover events are synthetic; close
uses the supported keyboard handler. This is a diagnostic, not native pointer or
GPU presentation profiling.

The page counts React Profiler commits/render time, application calls to
getComputedStyle/getBoundingClientRect, and rAF intervals. Run one measurement
at a time and keep the tested browser visible/focused. Hot reload resets results.

## Measured in native Safari

| Three-second run | Before | After |
| --- | ---: | ---: |
| Hover React commits | 90 | 0 |
| Hover React rendering time | 106 ms | 0 ms |
| Hover computed-style reads | 635 | 6 |
| Hover bounding-rect reads | 547 | 97 |
| Open/close computed-style reads | 2346 | 136 |

The open/close comparison temporarily restored only the uncached `readCircle`
loop, then restored the optimized implementation. Both runs finished at home.
The uncached and cached runs retained roughly 33 ms median / 34 ms p95 cadence.

Safari also measured 33 ms median / 34 ms p95 at idle, with zero React commits,
style reads, and rectangle reads. A Calendar run confirmed document focus and
visible state; its cadence was still 33/34 ms. macOS Low Power Mode was off for
both battery and AC power. The remaining Safari cadence difference is unresolved;
these measurements do not establish a presentation-FPS improvement.

The connected Chromium browser measured 16.7 ms median / 17.6 ms p95 during
hover and Calendar hover, zero hover commits, and no intervals above 25 ms.
Its open/close run completed at home with 130 computed-style reads.
Calendar mask/glyph authored transforms matched at every sampled frame in both
browsers. Timing can vary with focus, development tooling, and other system work.

## Changes

- HomeGrid sends interpolated motion directly to registered AppIcon painters,
  leaving React responsible for artwork/configuration and lifecycle. No hover
  React state updates. Unchanged styles and stationary poses are skipped.
- Only moving glyph/pull layers are updated. Reflection layers retain their
  existing blending, clipping, and opacity.
- Calendar's mask shares the glyph's authored transform and SVG view box,
  replacing repeated computed-style polling.
- Pulse return captures circle geometry once per icon before generating its
  65 return keyframes, replacing thousands of repeated computed-style reads.
  Spring timing, collisions, and return paths are unchanged.

Typecheck and whitespace checks passed. The existing hover, startup, physics,
and reflection/handoff suite plus a bounded-geometry-read regression pass
(18 checks). No production rebuild was needed for this pass.
