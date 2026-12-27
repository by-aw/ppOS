# Chat scrolling / keyboard investigation — 2026-11-05

The curvature scroll listener deferred to rAF, then queried and measured every
incoming bubble and wrote every inset on each update. Its cost grew with history
length, including messages completely offscreen. Keyboard frames reused bubble
geometry but still measured history/footer rectangles after animation writes.
Opening the keyboard also recreated the corner controller, leaving the running
keyboard animation holding the old controller, and rerendered every message SVG.

Changes:
- Cache bubble positions in scroll-content coordinates at layout boundaries.
- Binary-search the bottom corner region and update changed visible insets only.
- Paint directly from the passive scroll listener without another rAF delay.
- Preserve the corner controller across keyboard toggles.
- Cache footer geometry at gesture/layout boundaries; derive animated cover from
  keyboard progress. Convert scaled DOM coordinates back to local CSS units.
- Memoize message bubbles and skip unchanged footer-fade writes.

Verification: `node --test investigations/messages-scroll/motion.test.mjs
investigations/message-bubbles/bubble-path.test.ts` and `npx tsc -b --pretty false`.
The deterministic DOM fixture records zero bounding-rectangle reads and 168 style
changes across 120 scroll events with 240 incoming bubbles. Keyboard drag and
animation frame tests record zero rectangle reads after preparation. Tests also
cover scaled geometry, left/right curves, large scroll jumps, keyboard offsets,
resize, cleanup, interrupted dragging, and controller continuity.

These are operation counts and geometry checks, not browser presentation FPS.
Chrome automation timed out and native Safari capture failed, so visual smoothness
and GPU costs remain unverified. The chat also has masked scrolling, five-layer
progressive backdrop blurs at both ends, and filtered outgoing bubble artwork;
those remain possible rendering costs and were left visually unchanged.
Scoped ESLint is blocked by the existing TypeScript 7 / typescript-eslint mismatch.
No production rebuild was run.

The optional `/investigations/messages-scroll/` page mounts the real app with an
isolated 240-message Avery fixture. Open Messages → Avery and press “measure chat
scroll”. It reports React commits, rectangle reads, corner-property writes and rAF
intervals for a three-second programmatic scroll. It does not inject fixture
messages into persisted user state or reproduce native inertial scrolling.
