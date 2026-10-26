# Text preset audit — 2026-10-26

All 20 presets were checked in source and exercised through the mock AE host. Browser cards were also applied individually to fresh text layers. Actual AE rendering is still a manual acceptance step; neither the mock nor the browser sketch proves the native pixel output.

## Shared corrections

- CEP Create animated text now calls the animation renderer, instead of creating unanimated text.
- Selecting a built-in restores its own phase, grouping, direction and style controls. Loop, exit, blur, frequency, cursor and other options no longer leak from the previous style. Text, typography, target and user duration remain editable.
- Gallery cards use their own style and supported grouping, even after visiting Layer animation. Saved cards retain the underlying renderer ID.
- Browser sketches now use the correct entrance/exit endpoints, steady loop visibility, easing, grouping and reverse order. They fit the sample to the card and draw rotation, blur, clipping, glow and RGB echoes. These remain illustrative; AE Preview uses the real host renderer.

## Per-preset results

| Preset | Audit and correction |
| --- | --- |
| Typewriter Reveal | Fixed early completion: typing now spans the requested duration. Cursor follows the same duration and does not split emoji surrogate pairs. Reverse, word/line/paragraph grouping and soft reveal tested. |
| Decoder / Digital Scramble | Normalized resolve order at high intensity and explicitly preserved the exact final text, including punctuation, whitespace and emoji. Preview uses the chosen alphabet and resolve order. |
| Tracking Expansion | Checked tracking endpoints and drift in every offered direction/grouping. Preview now includes both tracking-from and tracking-to. |
| Mask Reveal / Peek Up | Default enters from below. Reveal window now intersects existing masks. Preview uses a stationary clipping window and matching direction. |
| Split Title Reveal | Checked alternating sections and section count. Preview now groups sections rather than alternating individual letters, and follows the chosen axis. |
| Elastic Pop / Bounce | Verified overshoot and exact resting scale. Preview uses the same spring formula and damping, replacing the previous curve that could miss the bounce. |
| Cascade 3D Rotation | Checked X/Y/Z and explicit 2D fallback. Browser sketch now distinguishes the axes instead of treating Cascade as a vertical slide. |
| Slot Machine / Rolling Glyphs | Checked cycling and rolling direction, exact final wording at high intensity, and intersecting clipping window. Renamed to describe rolling glyphs rather than promising a geometric flip. |
| Hand-Drawn Wiggle | Checked stepped/smooth and continuous/settling variants. Preview includes position, rotation and scale, and remains visible throughout Loop timing. |
| Ransom Note / Collage | Checked deterministic position/rotation/scale. Preview uses the same seeded collage transforms. Name no longer promises randomized font faces; selected fonts are preserved. |
| Glitch / RGB Split | Transient RGB echoes now disappear at rest. Continuous/loop variants retain their treatment. Browser sketch now includes colored echoes and gated jitter. |
| Traveling Text Wave | Checked traveling direction, frequency and settling/continuous envelopes. Renamed to describe the native glyph wave; it does not simulate pixel turbulence. |
| Neon Glow / Flicker | Fixed Glow property routing: radius stays fixed while the Glow Intensity parameter animates. Checked outline protection and halo fallback. Preview includes glow and flicker. |
| Light Wipe / Grid Reveal | Checked directional mask keys, complete grid coverage and highlight masks. Preview follows the reveal direction, grid cells and highlight. |
| Glyph Scatter / Reassemble | Removed unintended upward bias from Outward/Inward directions. Checked seeded position/rotation/scale/blur. Renamed to distinguish glyph motion from particles. |
| Spherical Distortion / Twist | Checked Spherize center/radius configuration and explicit native twist fallback. Name reflects 2D distortion, rather than promising a lit 3D sphere. |
| Organic Ink Reveal | Checked seeded edge vertices, contrast, feather and reverse direction. Preview now reveals along an edge instead of random letter visibility. Name reflects procedural alpha masking. |
| Aurora / Gradient Morph | Checked four-color controls, moving anchors and missing-effect fallback. Preview blends colors instead of abruptly swapping letters between palette entries. |
| Evaporate / Motion Blur Exit | Checked Exit default, directional/radial drift, blur, opacity and combined timing. Browser exit now begins visible and ends hidden, with rotation and blur. |
| Conveyor / Marquee | Checked all four directions, speed, copy limits, wrapping and protected Position handling. Browser preview now tiles copies and supports vertical movement. |

## Verification

Automated tests cover all supported grouping/direction/timing combinations, finite expression outputs, opacity endpoints, 24/30/60 fps duration conversion, exact scramble results, cursor Unicode boundaries, spring overshoot, clipping-mask modes, Glow controls, RGB echo endpoints, and creation/application through CEP. Browser tests exercise all 20 cards against a mocked AE host, saved cards, narrow layout and native scrolling.

In AE, use a scratch 10-second composition and a fresh text layer for each preset. Put the playhead at 1 second; apply, then scrub the start, middle and end. Try Entrance, Exit and Loop where offered; undo once between attempts. For Neon, Sphere and Aurora, inspect the actual effect controls and any fallback notice. Check masks on pre-masked text, continuous RGB echoes, marquee seams, and motion blur with the comp switch enabled. Review the gallery sketch against AE Preview, not as a pixel-identical render.

Adobe documents the [native text-selector/grouping model](https://helpx.adobe.com/after-effects/desktop/animating-text/text-animation/animating-text.html), the separate [Glow radius and intensity controls](https://helpx.adobe.com/after-effects/desktop/apply-effects-and-animation-presets/list-of-effects/stylize-effects.html), and the [four-color gradient controls](https://helpx.adobe.com/after-effects/desktop/apply-effects-and-animation-presets/list-of-effects/generate-effects.html).
