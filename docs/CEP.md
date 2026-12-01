# EDIT SUITE CEP migration

## Install the new panel

This is the new primary UI. It uses HTML/CSS in Adobe CEP, with the existing native ExtendScript animation engine. The previously installed ScriptUI panel cannot acquire browser scrolling through an update to its JSX file.

From the project folder:

```sh
npm run build
bash install.sh
```

**Do not use sudo.** `install.sh` delegates to `install-cep.sh`, which copies the extension into:

```text
~/Library/Application Support/Adobe/CEP/extensions/com.editsuite.panel/
```

Restart After Effects, close the old ScriptUI panel, and open **Window → Extensions → EDIT SUITE** (some host versions label the submenu **Extensions (Legacy)**). Dock this new panel. The old **Window → EDIT SUITE** entry still points to ScriptUI; it is deliberately left available as a fallback.

The installed AE 2026 bundle was inspected read-only and contains CEP **12.0.1.2**. The new manifest requires CEP 12 and allows AE 25 and later; AE 2026 is the intended host-test target. Older hosts without CEP 12 are not supported by this package.

### Unsigned local development build

The installer enables `com.adobe.CSXS.12 / PlayerDebugMode=1` for the current user, as required for an unsigned development extension. It prints that change and preserves the previous value in `.previous-debug-mode` inside the installed extension. Existing installs are moved to a hidden `.edit-suite-backup.*` directory under the CEP extensions folder before replacement.

This is a local development package, **not a signed commercial ZXP**. Commercial distribution still requires signing and real-host acceptance testing. The installer does not modify the AE application folder or delete the legacy ScriptUI panel.

To remove the new UI, close AE and remove only `com.editsuite.panel` from your user CEP extensions directory. Restore your previous PlayerDebugMode value from `.previous-debug-mode` before deleting that file, if you no longer need unsigned extensions. A blank saved value means the preference was absent and can be removed with `defaults delete com.adobe.CSXS.12 PlayerDebugMode`. If another extension needs development mode, leave it enabled.

The old installer is retained as `install-scriptui.sh`. It still targets the application's ScriptUI Panels folder and may require sudo; it does **not** install the new CEP interface.

## What changed

- Native browser scrolling in one flex-sized, `overflow:auto` content area. No wheel interception, Shift-drag workaround, synthetic smoothing or ScriptUI scroll math. The browser handles trackpad deltas and inertia.
- Responsive grids and fields, compact wrapped navigation and collapsible advanced sections. The content scrolls even when the dock is short. Tested browser sizes include 240×300, 320×420 and 800×800.
- Five workspaces: Quick Actions, Layers, Comps, Animate and Presets.
- Searchable preset grid with a category sidebar on wide panels and category chips on narrow panels; tag/favorites filtering and saved presets remain.
- Click a preset to loop its preview. Double-click applies directly to currently selected timeline text without duplication. Empty, locked or incompatible selections produce panel feedback; they do not create replacement text.
- All project mutations still call the existing core handlers and their `runAction` undo wrappers. The bridge converts engine alerts into persistent panel status/details so warnings are not discarded.
- Existing settings, favorites, saved presets, labels, timing, expression protection, duplicate handling, validation and rollback paths are reused.
- A separate solid picker still opens through the host. Typography colors use browser color controls with hex inputs.
- Preview animation runs through `requestAnimationFrame` and pauses when the document is hidden. It makes no AE changes. The same illustrative renderer is adapted to HTML Canvas.

## Feature locations

| Workspace | Included features |
|---|---|
| Quick Actions | All 11 shortcuts; add/remove/reorder and restore defaults; shared persisted configuration |
| Layers | Text content and centered text, solid with remembered color, null, adjustment |
| Comps | Name, four presets, saved duration, pre-compose name, pre-compose all selected attributes, work area |
| Animate | Four simple motions, duration, start mode, slide direction and motion previews; full Studio text editor/counts, target/duplicate/expression controls, timing, fast/standard/cinematic, Advanced, Type and preset-specific controls |
| Presets | All 20 native implementations, search, categories, tags, favorites, saved presets, descriptions and compatibility, style controls, direct double-click apply |
| Studio actions | Apply Animation, Create Text, Apply In, Apply Out, exact AE Preview, Close Preview, Reset Studio, Save as Preset |

Search results navigate without executing actions. The top refresh button updates active comp/selection; focus and completed operations also refresh it. Native objects never cross the bridge: responses contain only JSON data. Requests are URI-encoded, passed as a quoted argument and dispatched through an explicit command allowlist; text is never evaluated as code.

## Preview fidelity

Canvas playback remains an **illustrative motion sketch**, not an embedded AE composition renderer. Font mapping/shaping, masks, per-character 3D, glow/blur, selected-layer formatting, complex effects, random sequences and easing can differ. The sample field is separate from the creation editor. Cards use `EDIT SUITE` sample text. Invalid intermediate numeric edits use safe defaults for the sketch, while actual Apply retains strict host validation.

For exact output, expand **Exact AE preview & reset** and use **AE Preview**. It runs the actual generators in a disposable composition; focus that viewer and press Space. **Close Preview** removes it and returns to the source comp. Generated output remains editable native AE text and properties.

## Build and source map

```text
cep/
  CSXS/manifest.xml       CEP 12 / AEFT panel declaration
  index.html             Accessible panel shell
  styles.css             Native scrolling + responsive layout
  app.js                 UI and command wiring
  bridge.js              Queued, encoded evalScript calls
  preview.js             Browser Canvas adapter and animation transport
  vendor/                Official Adobe CSInterface.js and license
src/cep/main.jsx          ES3 host entry + explicit command dispatcher
src/core/                Existing native engines (unchanged)
dist/cep/EditSuite/       Installable extension folder
```

`npm run build` still creates `dist/EDIT SUITE.jsx` for the legacy UI and also builds the complete CEP package. The host bundle contains no ScriptUI startup code or includes. The preview sketch is copied from the shared existing renderer at build time. No Node runtime access, remote service, account or CDN is needed by the installed panel.

## Verification

```sh
npm run build
npm run lint
npm test
npm run test:ui
```

- **66 Node/mock tests pass**, including 8 CEP bridge tests for serialization, data safety, selection protection, settings, direct apply, undo and preview cleanup.
- ES3 parsing passes for both host bundles; browser modules parse separately.
- **Real headless Chrome tests pass** at three sizes, exercising native wheel scrolling, 20 cards, preview transport, double-click through a mocked AE bridge, typography application, preset/global search and dashboard ordering.
- The UI test uses the installed macOS Chrome by default. Set `EDIT_SUITE_CHROME` to another Chromium executable if needed. Playwright Core is a development-only dependency; it does not ship in the CEP package.
- The manifest is well-formed XML and installer shell syntax is checked.
- No actual AE session or physical trackpad was driven during verification. Chrome tests do not establish that CEP loaded or that every host API works in AE.

## AE acceptance checklist

1. Install **without sudo**, restart AE, open the **Extensions** entry and close the old ScriptUI panel. Confirm Quick Actions and the active-comp status load without a connection error.
2. Dock into a short panel. Two-finger-scroll over the content and preset cards in both directions, including momentum. Reach the last setting and return to the top. Drag the visible scrollbar too. No Shift key should be required.
3. Resize narrow/wide and short/tall. Confirm fields remain readable, no horizontal page clipping occurs, the category navigation adapts, and advanced sections remain reachable by scrolling.
4. Select one unlocked timeline text layer, click a preset once (preview only), then double-click it. Verify the existing layer animates, layer count is unchanged, and Cmd+Z undoes once. Test empty, locked and mixed selections; confirm visible error details.
5. Test search, category/tag filters, favorite/unfavorite, save a preset, then reload the panel. Existing ScriptUI-saved presets and settings should already appear.
6. Test creation and undo of text/solid/null/adjustment, all comp presets, pre-compose and work area. Cancel solid picker and verify no layer is added.
7. Test simple Fade In/Out, directional Slide and Pop, with pre-existing keys and locked layers. Verify interval overwrite/skipped-layer reporting remains intact.
8. Test multiline Studio creation, counts, all segmentation choices, typography, preset controls, duplicate mode and protected Source Text expressions. Inspect editable AE results and compare with existing engine behavior.
9. Use AE Preview twice, then Close Preview; verify source comp is unchanged and only the current disposable preview is removed.
10. Start/pause/scrub/reset illustrative playback. Change settings, select several cards and hide/reopen the panel. Check for host errors and unwanted project mutations.

If the extension is missing, confirm the CEP extension directory, restart AE, check `defaults read com.adobe.CSXS.12 PlayerDebugMode`, and inspect `~/Library/Logs/CSXS/` for load errors. If only the old UI appears, you opened the ScriptUI menu entry.

## References

The manifest, host bridge and local-install approach follow Adobe's [CEP 12 extension cookbook](https://github.com/Adobe-CEP/CEP-Resources/blob/master/CEP_12.x/Documentation/CEP%2012%20HTML%20Extension%20Cookbook.md), [sample manifest](https://github.com/Adobe-CEP/CEP-Resources/blob/master/CEP_12.x/Samples/CEP_HTML_Test_Extension-12.0/CSXS/manifest.xml), and [CSInterface library](https://github.com/Adobe-CEP/CEP-Resources/blob/master/CEP_12.x/CSInterface.js). The accompanying SDK license is included with the vendored library.

## Graphite interface redesign (2026-11-15)

The primary CEP interface now uses system typography, graphite translucent surfaces,
soft highlights, rounded controls and one blue accent. The body owns a fixed,
viewport-sized backdrop; workspace height and navigation never alter its gradient.
There are no stacked blur/saturation filters, panel opacity transitions or window
resize/reposition calls. Opaque-enough surface fills provide readable CSS glass
without requiring native macOS vibrancy or backdrop filtering.

The installed AE 2026 CEF framework's Info.plist reports **99.2.15.0**; the manifest
requires CEP 12. Adobe's linked CEP cookbook above confirms Chromium 99. The new
UI uses CSS transforms, media queries, Web Animations with feature detection,
MutationObserver and standard focus/keyboard events. It does not require View
Transitions, `inert`, modern Electron APIs or native window vibrancy. Actual CEP
rendering still needs host acceptance testing.

Navigation has one sliding selection surface and 12px directional content motion
for 280ms. Rapid navigation cancels the previous animation without completion
callbacks. Reduce Motion skips content movement and cancels an animation already
in progress. Arrow keys and Home/End navigate the segmented workspace buttons;
Tab and visible focus outlines remain available. Inactive workspace controls are
detached, retaining their values while leaving the focus and accessibility trees.
Stateful caption/documentary modules keep separate roots; Motion Studio restores
its search, category, selection and scrub state. Download jobs keep their original
DOM and progress across navigation. Dependency maintenance is under **Tools &
maintenance**, and progress is hidden while idle.

Shared dropdowns retain native select values and change events, with a rounded
listbox, text-only labels, accent checkmarks, keyboard/type-ahead support, viewport
bounds, outside dismissal and explicit cleanup on navigation or disabling.

Validation: ES3/browser parsing, 410 Node/mock tests, the existing browser workflow
checks, and redesigned workspaces at 240, 320, 420, 800 and 1100px widths. The
redesign checks include retained forms and pending download progress, rapid
switching, keyboard access, reduced motion, stable backdrop pixels and screenshots.
These are Chrome tests with mocked After Effects; they do not establish real-host
API or GPU behavior.

After reloading the installed panel, check narrow and wide docking, rapid tab
switches, keyboard focus/menus, macOS Reduce Motion, preview scrubbing and a download
across navigation. Apply one layer action and verify one Cmd+Z reverses it. Confirm
the glass tint stays steady and the dock size/position does not change.

Shared micro-interactions now also cover nested preset/studio tabs (one sliding
selection highlight per group), category/filter changes, rebuilt settings, button
presses, checkboxes, status updates, menus, and disclosure expansion/collapse.
`cep/interactions.js` delegates UI feedback without delaying action handlers.
Reversing a disclosure cancels its previous geometry animation, leaves its native
open/closed semantics intact, and never leaves a fixed inline height behind.
Reduce Motion cancels active feedback animations as well as skipping new ones.

Navigation, nested segments and controls share 12px corners; grouped shells and
cards use related 18px and 20px radii. Text preview canvases now draw a graphite,
diffusely lit background instead of the old evergreen artwork. Preview cards use
a static satin lens and inner highlights, keeping glyphs and scene artwork sharp.
Only floating menus use feature-detected backdrop blur; no blur filters are
stacked on parent panels or preview canvases. The menu fallback remains readable.
`tests/interactions-browser.cjs` checks nested entry/selection motion, disclosure
reversals, preview glass, common radii, reduced motion, and project safety.

## Motion continuity refinement (2026-11-16)

The broad micro-interaction pass is superseded by a quieter motion scheduler.
Incoming content starts in MutationObserver delivery before paint, rather than
appearing in place and then jumping back on the next frame. Main and nested
selection highlights share interruptible transform-only movement: their bounds
change once, while translation/scale animate on the compositor. Retargeting reads
the current presented position. Entry uses a consistent 320ms ease-out; menus use
220ms. Repeated button clicks use one CSS press/release transition instead of
restarting a second scale animation. Filtering and status text keep their position.
The observer no longer scans tab geometry for every status/preview mutation.

Disclosures retain their content during their 300ms collapse, prevent focus from
entering closing content, and safely reverse from their current height. No fixed
height is left behind. Reduce Motion settles active disclosures immediately.

New preview canvases receive an initial painted frame before moving. Existing
preview clocks briefly hold during content/layout motion, then resume without
skipping ahead. Canvas reads are batched before drawing, offscreen cards are
culled to the actual content viewport, and unchanged studio/transition frames are
cached. The fixed 25/30fps preview throttles are removed; active playback uses
requestAnimationFrame. These changes affect illustrative browser previews only.
AE commands, animation timing, undo and the host bridge remain unchanged.

Browser regressions cover presentation continuity during interrupted selection,
transform-only selection keyframes, zero geometry scans during status churn,
visible collapse contents, focus exclusion, rapid reversal, preview safety and
Reduce Motion. Chrome verification does not establish frame rate on AE's CEP GPU;
check rapid main/nested switching, preview playback and disclosure reversal in AE.

## Native CEP investigation (2026-11-16)

Do not treat the Chrome regression results as proof of native AE smoothness.
Adobe's CEP maintainer documented a 30fps macOS offscreen-rendering clamp and
explicitly discouraged `--disable-frame-rate-limit`, since it can increase CPU/GPU
usage and stutter. A report on the same issue names Mac AE 26 in September 2026:
https://github.com/Adobe-CEP/CEP-Resources/issues/467
The issue remains a relevant host limitation, not a measured diagnosis of every
machine. No uncapping, GPU-disable or vsync-disable flags have been added.

`node tests/motion-performance-browser.cjs` records Chrome timing at 900×900,
Retina 2×, and 4× CPU throttling. The captured baseline had a roughly 16.7ms
median/p95 rAF interval and no >50ms gaps or long tasks across idle Comps, text
gallery, open gallery menu and rapid navigation. These numbers describe Chrome
callbacks and JS work, not native CEP presentation.

For an actual-host capture, build with `EDIT_SUITE_RUNTIME_PROBE=1 npm run build`.
The optional `runtime-probe.js` records 30 seconds of callback cadence, long-task
counts and text-canvas drawing cost into `edit-suite-cep-frame-probe.json` in the
user's OS temporary directory. It never dispatches host commands, reads projects,
records text/layer names or sends anything remotely. Its wrapper restores the
original renderer when the capture ends. Normal builds disable the capture.
rAF callbacks can run faster than CEP presents frames, so the report deliberately
does not label callback frequency as measured display FPS. Version 1.3.4 marks
this diagnostic update; it does not claim to remove Adobe's presentation limit.

## Presets and Documentary pacing trial (v1.3.6)

The approved v1.3.5 native trace showed that uncapping can produce sub-millisecond
callback bursts (up to 4,834 callbacks in a three-second window), interrupted by
long gaps. Faster callbacks alone do not establish smooth presentation.

The trial now has a shared `frame-clock.js` for preview playback and diagnostic
sampling. Normal builds pass through the native scheduler. Experimental builds
pace application callbacks to a near-60Hz budget, batch consumers on one timestamp,
yield with timers between frames and discard missed-frame catch-up. Scheduling
joins an already-vsynced refresh early enough to avoid halving its rate. Cancellation
also works between callbacks in the same frame. CSS/Web Animations remain owned by
the browser compositor; this clock does not claim to override native presentation.

Documentary preview markup, validation and fitting are now built only when inputs,
context or viewport dimensions change. Playback retains the same nodes, updating
counter text, transforms, opacity, highlight sweep, tracking and time labels.
The fitting pass reserves the widest counter endpoint and both date layouts.
Browser regressions assert stable nodes, no repeated validation and no forced
geometry reads during steady playback, alongside the existing five-tool checks.

Reproduce the current user-approved trial:
`EDIT_SUITE_FRAME_TEST=1 EDIT_SUITE_RUNTIME_PROBE=1 npm run build && bash install-cep.sh`.
The build adds the previously approved `--disable-frame-rate-limit` flag only in
this mode. Normal builds retain Adobe's default runtime flags. v1.3.6 uses the same
runtime flag as v1.3.5, so a panel reload suffices when v1.3.5's process is already
running. A process starting from a normal build still needs a full AE restart.
The local report identifies whether callbacks use `native` or `paced-60`, and holds
the loaded build identity even when the update checker discovers a newer build.

## Single-clock correction (v1.3.7)

The v1.3.6 native capture still had uneven callback spacing and 53–163ms long tasks.
Its paced scheduler mixed native frame timestamps with `performance.now()` timer
deadlines. The experimental clock now batches timer-driven drawing against one
monotonic `performance.now()` timebase; it no longer depends on the uncapped CEF
frame timestamp. Missed intervals are discarded, callbacks in one batch share the
same time, cancellation remains supported, and hidden-panel drawing is suspended.
Normal builds still pass through native requestAnimationFrame unchanged. The local
probe measures its sample intervals from performance.now independently as well.

A regression injects a large native timestamp offset and verifies bounded callback
counts and monotonic preview time. This corrects application scheduling; it does not
establish native presentation smoothness. The approved runtime test flag remains
unchanged and can still be reverted with a normal build plus full host restart.
