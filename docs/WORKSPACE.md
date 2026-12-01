> This guide documents the legacy ScriptUI UI. The approved CEP migration is now primary; see [CEP.md](CEP.md) for native browser scrolling and installation.

# EDIT SUITE workspace

## Implemented navigation

| Workspace | Tools |
|---|---|
| Quick Actions (home) | Eleven existing actions, using the current inputs in their tool tabs. Customize opens add/remove/up/down controls, with Cancel, Save and Restore Defaults. Order and membership persist under `EDIT SUITE / workspace.shortcuts`. |
| Layers | Text input, centered text, solid picker and remembered swatch, null, adjustment. Existing names and label colors remain unchanged. |
| Comps | Name, all four presets, saved duration, pre-compose name, pre-compose selection, work area from selection. |
| Animate → Layer Motion | Saved duration, in-point/current-time start, Fade In/Out, directional Slide In, Pop Scale. A separate preview selector inspects these without applying them. |
| Animate → Text Studio | Text/editor/counts, targets and protection, Motion/Advanced/style dialog, Type, Apply Animation/Create Text/Apply In/Apply Out/Preview/Close Preview/Reset. |
| Presets | All 20 presets, search, category and tag/favorite filters, four cards per page, descriptions, compatibility, favorites, save preset, style dialog and Apply Animation. Shares Studio's state rather than copying it. |

Global search updates a results dropdown as you type. Entries say Action, Tool or Preset. Choosing an action navigates to its controls without executing it. Choosing a preset loads its settings and opens Presets. Tool results open Text, Type or Motion, including advanced timing and style controls. Blank searches collapse results; unmatched searches say No matches.

The charcoal treatment uses native ScriptUI controls, native hover/focus behavior, indigo marks on primary buttons and selected preset thumbnails. Tool pages use native ScriptUI layout with Back/More pagination when height is limited. No custom clipping viewport is used. The minimum supported size is 320×480; controls cannot remain readable at arbitrarily small sizes. Narrow panels stack filters and save controls, while the gallery shows one, two or four cards according to height. Favorite buttons and thumbnails have fixed compact widths. The preview remains visible while moving between Animate and Presets. Native OS controls, font metrics and host theme affect final appearance; this is not a browser-rendered UI.

## Two preview modes

**Live study** is the black canvas shown with Animate and Presets. It defaults to `EDIT SUITE`, supports multiline sample text, Play/Pause/Replay, a scrubbable timeline and Reset Preview. Sample text is separate from the creation editor and never replaces selected AE text. Selecting a preset automatically restarts looping playback. Changes made during playback restart it with the new settings. Each cycle holds its last frame for 450 ms. Pause and scrubbing stop playback; Play/Replay resume it. The layer-motion selector initially shows a midpoint.

The canvas uses supported ScriptUI drawing methods and cancelable, one-shot `app.scheduleTask` callbacks at a requested 50 ms interval. Actual repaint rate depends on AE workload. No sleep loop, project items, rendered files, keyframes or undo entries are created by this study. Playback loops until Pause, navigation away, panel deactivation, replacement of the panel instance, or floating-window close. Docked close/deactivation behavior still needs host verification. Each callback checks visibility and uses a single cancelable scheduled task.

**Preview** under Text Studio is the existing exact animation-generation path: it creates a separate AE comp with native editable text, selectors, expressions, masks and effects. Focus that viewer and press Space or scrub. **Close Preview** removes it and returns to the original comp. Repeated Preview replaces the previous session preview. It uses the Studio editor/selected text, not the study sample. A preview comp saved in a project can survive restarting the panel; delete that clearly named comp manually if needed.

### Fidelity boundaries

The live study is **an animated illustration, not an embedded AE renderer**. It reads the same chosen preset and current controls, but draws separate lightweight motion sketches. The actual 20 preset generators were not rewritten.

- Fade opacity, slide edge, pop scale, reveal order, duration, segmentation, font request, size, fill, alignment, leading and tracking influence the sketch. Font sizes use a miniature-view scale, not composition pixels.
- All 20 presets have motion sketches: typing, scrambling, tracking spread, peek, alternating split, scale bounce, projected cascade, rolling symbols, wiggle, collage, glitch jitter, sine wave, flicker, wipe/grid, scatter, spherical bend, seeded ink reveal, four-color changes, dispersion and marquee drift.
- Random sequences, springs, grouping, frame quantization and easing are illustrative, not identical to the engine. Combined entrance/exit compresses both phases into the study cycle; actual exit timing still uses the layer out-point. Offsets, layer limits and composition duration are validated on actual Apply/Preview.
- Stroke is simulated with offset glyph draws. There is no true glyph outline, rotation, per-character 3D, spatial blur, motion blur, glow, feathered mask, RGB channel echo, physical particle rendering, smooth gradient or accurate box-text wrapping in this canvas. Advanced effect-specific controls are preserved for exact AE output even when the study cannot render them.
- Fonts can be substituted by ScriptUI; kerning, ligatures, complex-script shaping, selected-layer mixed formatting and effect bounds are not faithfully represented. Selected-layer typography is intentionally not read into the study.
- Sample rendering is limited to 240 characters and font size to 90 display pixels; project text still supports the existing 3000-character limit. Large/multiline samples can extend beyond the canvas.
- Static preset thumbnails remain schematic. They are not animated thumbnail players.

Use the exact AE Preview for final judgment. The canvas identifies itself as illustrative, labels its progress approximate, and explains major limitations in its tooltip.

The API investigation used the [ExtendScript graphics reference](https://extendscript.docsforadobe.dev/user-interface-tools/graphic-customization-objects/) for `drawString`, font measurement and drawing helpers, and the [AE Application reference](https://ae-scripting.docsforadobe.dev/general/application/) for scheduling/cancellation. These expose drawing and deferred scripts, not an embedded composition-video control. Adobe links its scripting guide from [Scripts in After Effects](https://helpx.adobe.com/ca/after-effects/desktop/automate-in-after-effects/automate-animation/scripts.html). No undocumented frame export, menu-command IDs, web runtime or new dependency was introduced.

## Safety and code map

Existing engines in `src/core/layers.jsx`, `comps.jsx`, `keyframes.jsx`, `textStudio.jsx`, `textAnimation.jsx` and `textPresets.jsx` are unchanged. All actual actions retain their `runAction` undo/error handling, validation and rollback policies. Simple keyframes overwrite keys only within their interval; Studio retains its protective duplicate/expression policies. Dashboard shortcuts dispatch the same button callbacks, with outcome feedback; no selection bypass exists.

- `src/core/workspace.jsx`: shortcut persistence, validation of stored IDs and search data.
- `src/ui/workspace.jsx`: dashboard customization, theme and native page layout.
- `src/ui/preview.jsx`: project-free illustrative drawing, transport and task lifetime.
- `src/ui/textStudio.jsx`: shared Studio controller and dedicated library wiring.
- `src/ui.jsx`: shell, five tabs, search, legacy actions and feedback.

## Verification performed

`npm run build`, `npm run lint`, and `npm test` pass: 52 tests. Tests include existing native generator/rollback/expression checks plus dashboard ordering/recovery, customization, search navigation, five-tab construction, handler dispatch, all-preset drawing at multiple progress values, and cancellation/replacement of scheduled preview tasks.

Tests use mocks. They cannot prove actual ScriptUI clipping/repainting, host font rendering, dock closing behavior or AE visual output. No After Effects session was available during implementation.

## After Effects acceptance checklist

1. Run `bash install.sh` (or `sudo bash install.sh` if the application folder needs it), restart AE, open **Window → EDIT SUITE**. Quick Actions should open with all eleven shortcuts. No `thumb.notify` error should appear.
2. Dock and resize to approximately 340, 420 and 640 px wide, at 560/700/900 px high. Inspect every tab and the Text/Motion/Type pages. Use Back/More to reach every control, open Advanced, and verify buttons remain reachable. Check native tab labels, preview clipping, and keyboard focus.
3. Customize: move a shortcut, remove one, add it again, Save, restart the panel and verify order. Test Cancel and Restore Defaults followed by Save. Remove all shortcuts and verify the empty state is recoverable.
4. Search `Fade`, `Typography`, `Advanced timing`, `bounce`, and an unmatched string. Results should navigate; selecting an action must not modify the project. Search a saved-preset name too.
5. Create text, solid, null and adjustment via dashboard and Layers. Verify names, colors, center position, solid picker cancellation, and a single Undo per creation. Repeat without an active comp to check clear errors.
6. Test every comp preset, invalid name/duration, pre-compose with unlocked/locked selections, and work area clamping. Check precomp labels and Undo.
7. In Animate → Layer Motion, choose each preview option and Play/Pause/Replay/scrub. Change duration and all Slide directions. Apply to ordinary, locked, 3D, parented and already-animated layers; compare with existing skip/overwrite behavior. Fade Out in in-point mode must end at the out-point.
8. Open Text Studio and verify the canvas displays EDIT SUITE. Browse each of the 20 presets, Play/Replay, then change sample text to two lines. Change size/fill/alignment/tracking/leading and duration. Confirm Reset Preview restores the sample without changing the creation editor.
9. Browse Presets while the canvas is visible. Test categories, filters, favorites, page navigation, saved presets, compatibility notes and style controls. Switch back to Animate: the selected preset/settings must match. Apply from both workspaces.
10. Paste multiline creation text, inspect counts, create styled text, apply Entrance/Exit, and test selected-text duplicate mode. Ensure originals/labels/formatting remain intact and expression replacement still requires opt-in. Test invalid input and rollback.
11. Use exact **Preview**, focus its AE viewer and press Space. Compare against the illustrative canvas with its documented limitations. Re-preview, Close Preview, and verify no orphan session preview remains and the original comp is unchanged.
12. Start live playback, Pause, switch to Layers, close/reopen the palette, and reopen the panel while a previous instance was playing. Check for delayed errors or continuing background work. The canvas must never add project items or Undo steps.

Report AE version, dock width/height, preset and exact alert text for any discrepancy.

## Responsive UI revision

The native theme now draws all button labels; custom primary-button painting was removed after AE displayed only accent lines. Solid color remains a separate swatch. Preview and thumbnail paths are reset before each shape, and preview glyph spacing accepts native `Dimension.width` measurements as well as array-style mocks. Compatibility explanations are available through **Preset details**, leaving the browser less crowded. The preview sample field is hidden below 560 px height and returns when expanded.

Host checks for this revision: resize through 320×480, 420×640 and 800×900; visit every Back/More page; verify fields retain values across resizing; click several presets and confirm automatic repeated playback; Pause, switch to Layers, and close/reopen the panel to check task cleanup. Check that Play and Apply Animation labels are visible and EDIT SUITE's letters are spaced normally. The embedded study remains approximate; use Studio's Preview for the actual AE renderer.

## Dock scrolling correction

The whole workspace now has a right-hand scrollbar inside the actual dock bounds. Drag it to reach content below the preview or tabs; wheel scrolling is also wired where the host delivers mouse-wheel events. Native content layout is measured before computing the scroll range, and resizing clamps the scroll position. This outer scrollbar complements the existing Back/More pages. The dock minimum is now 240×200; very narrow controls still benefit from a wider dock.

Manual check: dock into a short area, open Presets, drag the scrollbar to the bottom, access Apply and Back/More, then enlarge the dock and verify scrolling clamps without leaving blank space. Test switching tabs and opening/closing preview at both sizes. Real AE clipping and wheel-event support remain host checks.

## Text preset card browser

Presets now uses a responsive grid of six black text-preview cards per page: one column below 460 px, two below 740 px, and three above. Search, category/tag filters, favorites, saved presets, compatibility details and shared Studio controls remain available. The outer scrollbar reaches the full browser rather than splitting it into Back/More control pages.

Click a card's preview or name once to select it and start looping illustrative playback. Visible thumbnails share the main preview's drawing engine and playback progress, with EDIT SUITE sample text scaled to the card. They are motion sketches, not rendered AE compositions. The reference image's third-party names and assets are not used.

Select text in the AE timeline, then double-click the preview or preset name (two clicks within 450 ms) to apply directly to the selected text layer(s). This gesture forces Selected text with duplication off and never creates new text as a fallback. It preserves the ordinary Apply button's target/duplicate settings, existing text content and typography, expression replacement policy, validation, rollback and undo wrapper. Locked/non-text selections, protected expressions and already-animated Studio layers are rejected by the existing engine. Favorites do not apply a preset.

Host checklist: verify single click changes no project layers; double-click a preview with one selected text layer and confirm it animates without increasing layer count; Undo once; test empty, locked and mixed selections; test saved presets and favorites; resize through one/two/three columns and navigate every gallery page. Verify actual Panel click-event delivery in AE. Build, ES3 lint and 57 mock tests pass; real AE event/rendering verification remains required.

## Trackpad scrolling

Hold **Shift**, press the trackpad, and drag up/down over the panel to scroll. Release to stop. The right-hand scrollbar remains available. Two-finger scrolling is best-effort: capture-phase handling now preserves small wheel deltas when AE delivers them, but native ScriptUI does not guarantee these events. Focused text/list/slider controls retain their own input handling. This uses the [ScriptUI event listener model](https://extendscript.docsforadobe.dev/user-interface-tools/event-handling/); it is not a browser wheel implementation.

Verify in AE: Shift-drag over empty panel space; release and move again (no continued scrolling); try two-finger gestures; edit multiline text and confirm its input remains usable. Build, lint and 58 mock tests pass; actual macOS gesture delivery requires host testing.
