# Safari icon-hover investigation — 2026-11-02

Open http://localhost:5173/investigations/safari-icon-hover/ with Vite running.
The probe imports the actual HomeGrid/AppIcon components. Production source files
were not changed during this investigation.

## Confirmed: repeated CSS transform transitions behave differently

Tested native Safari 27.0 / AppleWebKit 605.1.15 and native Arc running Chromium
156. Google Chrome is not installed here; Arc provides the Chromium comparison.

1. Click **minimal reversal** in Safari. It drives just the current grid.
2. The pointer starts at Phone, moves toward Messages, then returns.
3. Read the results below the grids: rendered scale, inline target scale,
   transition keyframe `from`/`to`, and outer icon x translation.
4. Run the same test in Chromium.

Recorded Safari run (internal surface scale; rest = 0.8):

| Time (ms) | Transition from | Target | Computed scale | Outer x |
| --- | --- | --- | --- | --- |
| 204 | 0.814529 | 0.895384 | 0.8145 | -0.506 |
| 308 | 0.814529 | 0.842239 | 0.8145 | -0.506 |
| 400 | 0.814529 | 0.812182 | 0.8145 | -0.506 |
| 500 | 0.811152 | 0.809661 | 0.8112 | -5.302 |
| 600 | 0.811152 | 0.843052 | 0.8112 | -5.302 |
| 700 | 0.811152 | 0.885558 | 0.8112 | -5.302 |
| 800 | 0.811152 | 0.918931 | 0.8112 | -5.302 |
| 901 | 0.811152 | 0.928000 | 0.8305 | -4.423 |
| 1104 | 0.811152 | 0.928000 | 0.9210 | -0.317 |

Safari reused the starting transform while retargeting the transition. Motion
resumed once the pointer stopped changing the target. Chromium's computed scale
and translation progressed during movement. A single stationary hover interpolated
in both browsers; the failure appeared under frequent retargeting.

This matches WebKit bug 304741, including the maintainer's observation that the
transition keeps its old from-value:
https://bugs.webkit.org/show_bug.cgi?id=304741#c3

Relevant source: `src/index.css` (`.icon-hover-motion`, `.icon-parallax`) and
`src/os/icons/icon-art.tsx` (500/700 ms transform/filter transitions), continuously
retargeted by `src/os/system/home/home-grid.tsx`.

**Recommended next implementation:** drive continuous hover interpolation explicitly
and stop repeatedly retargeting native CSS transitions for hover transforms and
glyph filters. Preserve press transitions, reduced motion, and launch/return motion.
Do not shorten the existing easing or add compositor hints as a substitute.

## Reflection experiments: no confirmed fix

**reverse** and **sweep** drive four copies together:

- **current:** current production styles.
- **promoted:** `will-change: transform` on blended reflection images.
- **no-filters:** glyph/image filters disabled.
- **no-transitions:** CSS transitions disabled throughout each icon.

Permanent reflection promotion and removing filters did not remove the stale
transform behavior. Disabling transitions made targets track directly, with no
smoothing; this is a diagnostic control, not the proposed final UX.

**composite at rest** starts constant-transform animations on the current grid to
compare animated and idle rendering without intentionally changing its geometry.
Reset with **rest** before subsequent tests.

Settled screenshots and these timing probes did not establish the cause of the
reported neighboring reflection flicker or top-left/bottom-right brightening.
Those visual symptoms remain unresolved. The stale outer translation is a plausible
contributor to perceived neighbor jumps; that is an inference, not a confirmed
explanation of reflection brightness.

The explicit circular clip remains in place. No square clipping failure occurred
in the observed snapshots; this does not prove the intermittent bug is eliminated.

## Measurement limits

The probe dispatches synthetic mouse pointer events through the actual React
handlers. It does not reproduce native pointer sampling/coalescing. Computed style
reads can affect WebKit animation scheduling. The four-grid run is intentionally
heavier than the app, so use minimal reversal for the focused reproduction.

An initial 240-frame sweep on the original Safari page yielded 17 ms median,
18 ms p95, max 34 ms, and two intervals above 25 ms. This measures rAF cadence,
not GPU presentation, and does not establish frame drops as the user's complaint.
The user's observed difference concerns hover behavior.

A temporary explicit-WAAPI-retarget experiment also advanced the other panels'
CSS transitions, apparently through forced style synchronization. It was removed
because that cross-panel interference prevents a clean fix claim.

No production build or lint was run: the deliverable is this standalone diagnostic,
not a production patch. Existing launch/gesture edits were left untouched.

## Follow-up fixes

The hover now uses explicit `HoverMotion` interpolation. Native Safari reversal
samples advanced continuously (scale 0.869 at 112 ms, 0.891 at 200 ms, 0.842 at
413 ms), and the user confirmed the hover fix. Five regression checks cover
continuous retargeting, refresh-rate independence, reversal, gaze, and reduced
motion: `node --test investigations/safari-icon-hover/hover-motion.test.ts`.

The newly positioned grid also changed each icon's offset parent. Launch/close
origins now use the existing root-relative layout-center helper so they include
the grid's vertical offset. The user confirmed the close-position fix.

For the subsequent Safari post-close blur report, `close-probe.ts` samples the
actual app's home filter, FOV backdrop/mask/visibility, phase, and animations.
Before the fix, the masked blur overlay was still visible at 503 ms even with
its mask at 0%, and remained visible at idle after the filters/animations were
cleared. The home filter itself reached `none`, so a retained computed blur was
not reproduced. The suspected mechanism is a masked backdrop compositing handoff;
that attribution is an inference, not a confirmed WebKit defect.

The FOV clear animation now ends with visibility hidden, and the overlay is also
hidden whenever the home screen is idle. This preserves the animated mask while
removing the inactive backdrop from rendering, including after effect cleanup.
Safari traces verify the visibility lifecycle; they do not by themselves prove
that the user's intermittent visual flash is eliminated.

Final Safari trace after both visibility changes: at 504 ms, while still closing,
FOV mask = 0%, visibility = hidden. At 602 ms and 701 ms, phase = home, home
filter = none, FOV backdrop = none, visibility = hidden, and both animation lists
were empty. Typecheck and whitespace checks passed.

## Cross-browser pulse return paths

Before the fixed-step change, the same scripted Calculator open/close from rest
produced different return keyframes before rendering: Mail began at
`translate(360.136775px, 87.006411px)` in Safari and
`translate(249.818px, -61.6565px)` in Chromium. This reproduced the different
routes around Calendar without native pointer sampling as a confounder.

`pushPulse` now advances its spring/collision simulation at fixed 240 Hz steps,
records those steps, catches up elapsed time instead of discarding long frames,
and captures hover collision geometry once before simulation. Rendering still
runs at the browser's normal rAF cadence. The collision and release models remain
in use; only their clock and geometry sampling changed.

After the fix, nine return samples each for Mail, Calendar, Health, and Wallet
matched between native Safari and Chromium within 0.001 local pixels (largest
serialization difference 0.000372 px). The paused 200 ms render placed Mail
above/left of Calendar in both browsers.

`node --test investigations/safari-icon-hover/pulse-physics.test.mjs` runs the
actual pulse module against fixed DOM fixtures. It verifies identical complete
return paths at 30/60/120 Hz, identical paths with missed frames, and exact final
grid slots for every neighbor. All three checks passed. The fixture checks do
not substitute for the native-browser comparison above.

## Production press-to-launch handoff

The original flow started the home scale/FOV/physics in `startLaunch`, then
resolved a promise so React could mount the app's entering splash. The app effects
were backdated to the earlier home start. In the production Safari trace, home
animation creation occurred at 17 ms in `launching`, FOV at 18 ms in `launching`,
and the app at 23 ms in `entering`. The first rAF observation containing the app
already reported 34 ms on all three effects.

Morph launches now mount the app before preparing home effects. `startTogether`
holds every native effect at zero during setup and starts the app, home, FOV,
and prepared JS physics from a fresh frame. Physics geometry preparation occurs
before that callback, so setup cannot consume the opening timeline. Interrupted
preparations cancel their pending frame and physics generation.

Rebuilt production Safari in Responsive Design Mode (390 x 850 CSS viewport,
3x preset) recorded app/home/FOV creation entirely in `entering`. The first app
rAF observation reported zero for all three effect times. An actual held mouse
press/release was also exercised in this mobile layout. This is desktop WebKit
with an iPhone-sized viewport, not a physical iPhone performance measurement.

`npm run build` passed. Three startup regression tests cover delayed mounting,
interrupted setup, and separate native/dev clocks; the three pulse-path regression
tests also passed. No physical iPhone was connected for verification.

## Reflection and press-scale handoff

The splash now renders the actual `AppIcon`, sharing the grid's render scale,
clipping, layer order, and Calendar artwork. Reflection fades target their images
instead of extra isolated opacity wrappers, retaining configured alpha (including
21% gloss). The grid copy stays hidden until the splash is removed. The user
confirmed the reflection flicker was fixed. Six rendering/handoff checks cover
shared artwork for Phone/Wallet/Photos/Calendar, base opacity, and visibility.

A subsequent small post-close bounce was reproduced with an actual 250 ms press
in production Safari. The original grid icon retained inline scale `0.96` while
the app was open. Once revealed after close, its scale transitioned through
0.96, 0.97044, 0.978102, 0.983694, 0.988229, and 0.99475 toward 1. The bounce was
this press-scale cleanup, not a change to the close spring.

Pulse return now normalizes that original icon to scale 1 with zero press
transition duration while it is still hidden. The handoff regression also checks
that a retained 0.96 press scale is cleared before reveal. All six handoff checks,
typecheck, and the updated production build passed.
