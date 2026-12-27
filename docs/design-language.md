# PepperOS design language

PepperOS uses a curved design language: content bends around the device's rounded corners. Apply corner insets where content meets the physical screen edge. When the keyboard is open, content above it follows the keyboard's flat edge instead.

Corner clearance follows each item's current position relative to the physical display, including scrolling and device scaling. Never attach a fixed corner inset to a particular message. `useDeviceCornerInsets` measures opted-in items and updates their horizontal placement as they enter or leave the bottom corner. Edges already handled by a footer stay exempt: Messages applies this to incoming bubbles on the left, while outgoing bubbles on the right retain their normal alignment beside the footer.

Avatars share the home-grid icons' layered material language. Preserve each highlight, gloss, and rim layer's blend mode; avoid flattening the finish under a shared opacity. Placeholder initials use Google Sans Flex with the rounded, expanded settings from Figma.

Use the shared `ScreenStack` for drill-down screens. Back navigation starts from the leftmost 24 design pixels: the current screen follows the finger while its live predecessor moves from a 28% left offset beneath it. The overlapping screen casts a shadow and dims the predecessor; release distance and velocity decide whether to complete or cancel. Back buttons use the same pop transition. Root screens have no edge-back action.
