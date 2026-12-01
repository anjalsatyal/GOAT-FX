> Navigation update: Studio controls are now under **Animate → Text Studio**, and the shared library is under **Presets**. See [WORKSPACE.md](WORKSPACE.md) for the embedded illustrative preview and the current host checklist. The engine and exact AE Preview described here are preserved.

# EDIT SUITE Text Animation Studio

This adds a native ScriptUI **Text Studio** tab to EDIT SUITE. The existing Comps, Layers and Keyframes tabs keep their implementation. No browser, CEP/UXP bridge, external assets, paid effects or rendered-video substitution is used.

The implementation is ready for **manual After Effects acceptance testing**, not a claim that every renderer has been visually verified in AE. The test suite validates host-call structure, generated expressions, ES3 syntax, timing, resource cleanup, settings and UI wiring using mocks.

## Daily workflow

1. Open a composition, put the playhead where the entrance should begin, and open Text Studio.
2. **Text:** paste with Cmd+V into the multiline editor. Choose New text, or select unlocked text layers and choose Selected text. Selected mode preserves original typography; Apply to a duplicate is on by default. Create comp if needed can create a 1920×1080/30, 10-second comp when none is active.
3. **Presets:** search the name, category, description or tags; filter categories, Favorites, Entrance, Exit, Loop, Distortion, 3D or Minimal. Four compact cards appear per page. Their drawings are schematic representations, not fake playback. Select a card; the description and compatibility note identify its implementation. Star cards to favorite them. User presets show `[Saved]` and store controls, not the entered text.
4. **Motion:** choose seconds or frames, duration, segmentation, direction, easing and stagger. Fast/Standard/Cinematic set 10/20/40 frames. Advanced timing exposes offsets, intensity, seed and motion blur. Style-specific controls opens a compact dialog containing only the current preset's controls. Inapplicable common controls are disabled.
5. **Type:** set a PostScript font name (blank uses AE's current font), size, optional faux bold, fill/stroke, tracking, leading, alignment, anchor and paragraph box dimensions. For real font weights, enter the installed face's PostScript name. These controls style new text only.
6. **Preview:** generates the actual preset in a separate disposable composition. Focus that viewer and press Space to play, or scrub. Preview is not an embedded fake animation and does not automatically invoke an undocumented playback command. A subsequent preview replaces the previous one. Close Preview removes it and returns to the working comp.
7. **Apply Animation:** generates editable native resources. Apply In and Apply Out override the phase for that operation. Create Text creates styled text without animation. Undo once removes the whole operation.

The panel uses AE's native dark styling and compact controls, with dark schematic thumbnails and a selected checkmark. ScriptUI does not provide browser-style CSS, responsive card grids or reliable cross-platform hover playback. The four internal pages avoid a very tall scrolling form; style-specific controls use a dialog. Dock at roughly 350 pixels wide and enough height to show the action rows, then verify the layout on your AE version.

## The 20 implementations

| # | Preset | Native implementation and editable controls |
|---|---|---|
| 01 | Typewriter Reveal | Native opacity range selector, forward/reverse, character/word/line grouping, optional soft reveal. Paragraph mode uses an expression selector. Cursor mode uses partial Source Text plus a blinking cursor; underlying text is preserved. Character delay can finish typing early but never beyond duration. |
| 02 | Decoder / Digital Scramble | Deterministic Source Text expression resolves symbols into the underlying text, character or word based. Seed, symbol alphabet, frequency, intensity, direction and stagger affect the result. Whitespace and punctuation return exactly at completion. |
| 03 | Tracking Expansion | Native tracking animators set start/end spacing; a position drift and opacity reveal share the segmented timing. |
| 04 | Mask Reveal / Peek Up | Directional text animator moves glyphs through a fitted native mask. Optional text blur and feathering; visible bounds determine the clipping window. |
| 05 | Split Title Reveal | A selector partitions the text into editable groups and drives adjacent sections in opposite directions. Section count, distance and stagger are adjustable. |
| 06 | Elastic Pop / Bounce | Native Scale animator with a back/oscillating spring expression, overshoot and damping; optional lift and visibility ramp. A regression test verifies actual overshoot and exact settling. |
| 07 | Cascade 3D Rotation | Enables per-character 3D and adds native X/Y/Z rotation plus depth. Runtime axis capability check; unavailable 3D uses a disclosed Z-rotation fallback. |
| 08 | Slot Machine / Rolling Glyphs | Deterministic glyph cycling plus per-character vertical rolling behind a fitted mask. Direction, frequency and distance control the roll. Original text resolves exactly. |
| 09 | Hand-Drawn Wiggle | Seeded position, rotation and scale oscillations. Continuous or settling motion, adjustable frequency/intensity and optional stepped sampling. |
| 10 | Ransom Note / Collage | Seeded per-character/word offsets, rotations and scales settle into readable text. Deliberately uses a consistent font rather than relying on unknown installed fonts. |
| 11 | Glitch / RGB Split | Stepped seeded jitter and opacity interruptions. Optional red/cyan editable text echoes create a colored separation treatment; they are not true channel extraction. Continuous mode is available. |
| 12 | Traveling Text Wave | Native per-character traveling sine deformation and tilt, with a clean endpoint or continuous mode. This is a text deformation, not pixel-level turbulent displacement. |
| 13 | Neon Glow / Flicker | Seeded opacity flicker, native color/optional outline animators and built-in Glow. Outline enables stroke for new text; selected text must already have a stroke. Glow is checked and configured at runtime; failure uses a blurred editable text halo and displays a notice. |
| 14 | Light Wipe / Grid Reveal | Directional animated masks or a grid of native mask cells, with adjustable feather and density. Optional masked bright text pass supplies a moving highlight with adjustable width. |
| 15 | Glyph Scatter / Reassemble | Deterministic glyph/word offsets, rotation, scale, blur and opacity. This is explicitly a glyph-scatter fallback, **not a particle simulation**. No particle plugin is required. |
| 16 | Spherical Distortion / Twist | Native Spherize when available plus typographic twist. Spherize is **2D spherical distortion, not a lit 3D sphere**. Missing/incompatible effect uses a disclosed native 2D twist. |
| 17 | Organic Ink Reveal | A seeded jagged mask edge expands across the text with adjustable contrast and feathering. Asset-free **procedural alpha-mask fallback**, not external luma footage or a watercolor-fluid simulation. |
| 18 | Aurora / Gradient Morph | Native 4-Color Gradient with drifting anchor expressions. Effect availability/property configuration checked; failure uses disclosed four-color per-character flow. |
| 19 | Evaporate / Motion Blur Exit | Text animators combine directional/radial drift, random rotation, blur and opacity. Exit is the preset default; entrance and combined modes also work. |
| 20 | Conveyor / Marquee | Repeated editable text copies driven by Position expressions. Speed, spacing, copy count, direction and seamless/non-wrapping movement are adjustable. One-line, unparented, unrotated 2D text with unified Position is required. |

## Timing and editing

- Native **Progress** slider keys drive the animation; **Intensity** remains an editable layer control. Other style values remain editable as native animator/effect values and documented expression constants. Generated resources use the `EDIT SUITE Text / ` prefix.
- Duration is converted at the active comp frame rate and rounded to at least one frame. Start is playhead plus start offset, rounded to a frame. Stagger is always in seconds. It is compressed to at most 80% of total duration for segmented motion, keeping the final element within the requested duration.
- Entrance: start → start + duration. Exit-only: start → start + duration. Combined: entrance as above, then exit ending at layer out-point minus end offset; overlapping windows are rejected. Loop treatments continue through the layer's visible span and disable irrelevant duration/easing controls.
- Character, word and line modes use native selector grouping. Paragraphs use blank lines as boundaries. Native Lines grouping can follow AE's composed lines; paragraph grouping uses explicit line breaks, so use explicit paragraph breaks when combining paragraphs with automatic box wrapping.
- Native Source Text remains editable. Scramble, Slot and cursor Typewriter use expressions on top of it; AE versions without rich text styling in expressions may render mixed character styles uniformly. Consistent-font text is safest for these three modes. Disable the Source Text expression to inspect the original content.
- Existing keys are never deleted by Studio. Most styles add independent text animators/effects. Source Text or Position expressions are only replaced when the corresponding permission checkbox is enabled; existing keys remain underneath. Duplication is the default selected-layer workflow.
- Already-tagged Studio targets are rejected rather than silently stacking more systems. Undo or select the original to try another style. Immediate identical new-text Apply operations are also rejected. Modify text/settings/playhead before intentionally creating another result.
- New layers use the shared text label. Original selected-layer labels are preserved. Motion blur is set on target layers; the composition switch is left unchanged and a notice explains when it needs enabling.

## Boundaries and graceful handling

- Maximum 3000 characters per source, 20 selected text layers, 40 marquee copies, 30 user-saved presets, and 40 grid cells. Generation is synchronous because the existing host is ExtendScript; these bounds prevent unbounded layer creation. Large expression-heavy text can still render slowly. Use words or whole-layer mode for long passages.
- All selected layers must be unlocked compatible text. An invalid selection aborts before target modification, with an explanatory message.
- On failure, newly added layers/items and animator/effect/mask groups are removed; original Source Text/Position expressions and layer flags are restored. Undo remains the host recovery path if AE itself prevents cleanup.
- Optional effects are checked with `canAddProperty`, and property setup is guarded. No reliance on effect display names or paid plugins. Missing base text-animator/expression support produces an error rather than a fake preset.
- Native masks can clip effect extents such as glow or strokes outside source bounds. Existing masks are retained; review mask combination modes when applying mask presets to already-masked text.
- Marquee is deliberately limited to reliable one-line tiling. Multi-line, parented, rotated, 3D or separated-Position source layers receive actionable errors. Seamless period is tile size divided by speed; non-wrapping mode uses the requested copy count and eventually leaves the frame.
- A disposable preview is a real project item. Close Preview removes the current session's preview. If you save/reopen a project with a preview still present, you may delete its clearly named `EDIT SUITE Text Preview` comp manually. No working comp is deleted.
- User settings and favorites use `app.settings` through the existing helpers. JSON2 is bundled; there is no dependency on host-native JSON. Custom presets split settings payloads to stay below AE preference-string size limits. Entered text is not stored in preferences.

## Automated verification

```sh
npm ci
npm run build
npm run lint
npm test
```

Acorn is a development-only ES3 syntax checker; shipped code has no npm runtime dependencies. The tests use a strict limited mock of AE property groups and ScriptUI. They do **not** prove pixel output, actual effect parameter schemas on your AE version, native font availability, panel drawing behavior, real undo/redo integration, or expression-render performance.

## Manual acceptance matrix

Use a scratch AE project. Record AE version, macOS version, expression engine and any error text.

1. Install with `sudo bash install.sh`, restart AE, open Window > EDIT SUITE, then Text Studio. Test docked and floating `src/main.jsx`, narrow/wide layouts, all four internal pages and style dialogs. Every action row must remain reachable.
2. Confirm all 20 built-ins appear across five pages. Search by name and keyword; test every category/tag, an empty search result, favorites, saved-preset selection and persistence after restart. Change and reapply a saved preset; editor text must not be replaced.
3. Paste `Hello, world!`, multiple lines, a blank-line-separated paragraph, spaces, punctuation, non-ASCII characters and a long passage. Verify text/counts, Create Text, paragraph wrapping and final spelling. Check clipping with a small box and increase its height.
4. In a 1080p/30, 10-second comp, apply **every preset individually** to short text at 1 second. Scrub the beginning, middle and end. Confirm the distinctive behavior in the table and inspect native text/animator/mask/effect resources. No expression-error icons should appear.
5. Repeat Typewriter/Tracking/Peek/Bounce with Characters, Words, Lines, Paragraphs and Whole layer where offered. Test Typewriter reverse, soft reveal and cursor; test Decoder/Slot punctuation and exact final content. Test 3D Cascade X/Y/Z and depth.
6. Test every style-specific control, not just its default: split sections, bounce damping/overshoot, seeded wiggle/stepping, glitch RGB/continuous, wave frequency, neon outline/glow, grid/highlight, scatter directions, ink softness/density/contrast, four gradient colors, evaporation radial directions and marquee speed/spacing/loop.
7. At 24, 30 and 60 fps, apply 12-frame and 0.5-second animations. Inspect Progress key times. Verify current-time offsets, exit-only, combined exit/end offset, stagger endpoints, easing and rejection of out-of-range/overlapping windows.
8. Create styled text with mixed fonts/colors, Source Text keys, Position keys, an existing expression and a non-default label. Selected/duplicate mode must leave the original untouched. With duplicate off, unrelated keys/formatting/label must remain. Expression-dependent presets must reject protected expressions unless replacement is enabled. Undo/redo once per successful operation.
9. Test locked text, non-text selection, empty text, empty selection, no comp, invalid numeric input and unsupported marquee sources. Expect clear errors and no stray generated layers/comps. Enable Create comp if needed and verify the explicit new-comp path.
10. Preview repeatedly. Only one current preview comp should remain; the working comp's layers/work area/time should remain intact. Close Preview and check removal. Apply should target the working comp even when the preview viewer was last active.
11. Apply the same action twice without changing anything: the second should not silently add duplicates. Select a generated Studio layer and retry: expect the protection message. Change settings or undo to produce a new iteration.
12. Smoke-test the existing layer creators, labels, Comps presets/pre-compose/work area and all Keyframes buttons. Their code was not changed.

## API references consulted

- [Adobe: Animating text and native selectors](https://helpx.adobe.com/after-effects/desktop/animating-text/text-animation/animating-text.html)
- [Adobe: Text expression-selector examples](https://helpx.adobe.com/after-effects/desktop/animating-text/text-animation-examples/examples-resources-text-animation.html)
- [Adobe: Expression engines and language compatibility](https://helpx.adobe.com/after-effects/desktop/work-with-expressions/expression-language-reference/expression-language-reference.html)
- [Scripting reference: text match names](https://ae-scripting.docsforadobe.dev/matchnames/layer/textlayer/), [built-in effect match names](https://ae-scripting.docsforadobe.dev/matchnames/effects/firstparty/), [per-character 3D](https://ae-scripting.docsforadobe.dev/layer/avlayer/), [text-layer creation](https://ae-scripting.docsforadobe.dev/layer/layercollection/)

## Preset audit

See [the preset audit](PRESET_AUDIT.md) for the per-preset corrections and current verification limits. In CEP, Create Text/Create animated text now generates the chosen animation. The legacy ScriptUI Create Text action retains its plain-text behavior.
