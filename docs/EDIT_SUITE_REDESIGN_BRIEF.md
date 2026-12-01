# EDIT SUITE — complete functionality and UI/UX redesign brief

> This document records the pre-redesign inventory supplied to the redesign task. For the implemented five-tab layout and live preview behavior, see [WORKSPACE.md](WORKSPACE.md). Existing engine contracts below remain applicable.

## 1. Instructions for the redesign AI

Redesign **EDIT SUITE**, an existing dockable After Effects automation panel for macOS. This document describes the implemented product, not a wishlist. Preserve the capabilities and safety contracts below. You may propose improved navigation, grouping, hierarchy, copy, sizing and interaction patterns. Clearly label new features as proposals.

Deliver a coherent design for the entire panel, including compact layouts, expanded layouts, empty/error states, selection feedback, preview behavior and preset-specific controls. Do not merely redesign the Text Studio gallery and ignore the other tools.

**Implementation target: native ExtendScript + ScriptUI.** It is not a website, React application, C++ effect plugin, CEP panel or UXP application. If proposing a web-based migration, present it separately with its engineering implications. Do not assume web UI components can be pasted into the current implementation.

The current code has build and mock tests. Text Studio's visual behavior and compatibility still need real AE acceptance testing. A recent startup bug from calling `notify()` on a ScriptUI Panel was fixed. Do not assume all ScriptUI control types expose the same methods.

## 2. Product and audience

- Product name: **EDIT SUITE**.
- Installed panel file: `EDIT SUITE.jsx`; accessed through AE's Window menu.
- Users: video editors, motion designers, social-content creators and producers.
- Jobs: create common layers/comps quickly; apply simple motion; generate editable animated typography from pasted or existing text.
- Output: real editable AE layers, text animators, masks, expressions, effects and keyframes.
- No account, licensing screen, cloud backend, marketplace, subscription UI or collaboration system exists.
- Do not add third-party branding or suggest copying another plugin's visual assets.

## 3. Current information architecture

```text
EDIT SUITE — dockable panel or floating palette
├── Comps
│   ├── New composition
│   ├── Pre-compose selected layers
│   └── Work area from selection
├── Layers [initially selected]
│   ├── Text input → Add Text Layer
│   ├── Add Solid + saved color swatch
│   ├── Add Null
│   └── Add Adjustment Layer
├── Keyframes
│   ├── Duration / Start at
│   ├── Fade In / Fade Out
│   ├── Direction / Slide In
│   └── Pop Scale
└── Text Studio
    ├── Header and composition/selection status
    ├── Text page
    ├── Presets page
    ├── Motion page → Advanced timing / Style dialog
    ├── Type page
    └── Persistent actions
        ├── Apply Animation / Create Text
        ├── Apply In / Apply Out
        └── Preview / Close Preview / Reset
```

Existing layouts are vertical and compact, based on native tabs, groups, edit fields, dropdowns, checkboxes and buttons. Top-level minimum is 300×300; Studio requests at least 310×490, which can affect the whole panel's practical minimum. These are code hints, not validated minimum usable dimensions.

## 4. Comps — full functionality

| Control/action | Default or choices | Behavior |
|---|---|---|
| Composition name | New Comp; remembered after creation | Reject blank names |
| Preset | 1080p/24; 1080p/30; vertical 1080×1920/30; 4K 3840×2160/24 | All square pixels |
| Duration | 10 seconds; remembered | Positive, at least one frame, at most 10800 seconds |
| New Composition | Button | Creates comp and opens its viewer; does not require an existing active comp |
| Pre-composition name | Pre-comp | Reject blank names |
| Pre-compose Selected Layers | Button | Moves all selected layers and attributes into a new comp; requires an active comp and selection |
| Set Work Area to Selection | Button | Earliest selected in-point through latest out-point, clamped to comp duration |

Pre-compose aborts the whole operation if any selected layer is locked; it does not silently omit layers. Work-area calculation includes locked layers because it does not modify them. A selection entirely outside the comp duration produces an explanatory error.

## 5. Layers — full functionality

| Control/action | Behavior |
|---|---|
| Text content | Single-line input, initially Hello world |
| Add Text Layer | Creates text with the entered wording, centers visible text bounds; rejects blank text |
| Add Solid | Opens native color picker; cancel changes nothing; creates comp-sized solid named from its hex color |
| Solid color swatch | Small swatch on the button; remembers previous chosen color |
| Add Null | Creates a centered null |
| Add Adjustment Layer | Creates a comp-sized adjustment layer |

These require an active comp but no layer selection. Newly created layer labels are configurable in one shared map:

| Layer type | AE label index | Default AE color |
|---|---:|---|
| Text | 9 | Green |
| Solid | 1 | Red |
| Null | 2 | Yellow |
| Adjustment | 5 | Lavender |
| Resulting precomp layer | 8 | Blue |

The user's AE label preferences can change the displayed colors. Never recolor unrelated selected layers merely to decorate the panel workflow.

## 6. Keyframes — full functionality

| Control/action | Default/behavior |
|---|---|
| Duration | 0.5 seconds; remembered |
| Start at | Layer in-point / Current time |
| Fade In | Opacity 0 → 100 |
| Fade Out | Opacity 100 → 0 |
| Slide direction | Left / right / top / bottom |
| Slide In | From beyond the chosen screen edge to Position sampled at the playhead |
| Pop Scale | Zero → 115% of current scale → current scale |

Important contracts:

- Applies across selected layers; locked layers are skipped and counted.
- Fade Out in Layer in-point mode **ends at the layer out-point**. Current time mode starts at the playhead.
- Existing keys **inside the action interval are replaced**; keys outside remain.
- Skip with explanation when the animation does not fit inside the layer or the property is expression-driven.
- Slide In supports unparented 2D layers, including separated Position. It skips parented/3D layers. Fade and Pop support those layers where the property is available.
- Optional easing failures do not invalidate created keys or successful-layer counts.
- Do not confuse this overwrite policy with Text Studio's protective policy.

## 7. Text Studio — Text page and target selection

Header: TEXT ANIMATION STUDIO, active composition name, frame rate and selection count where available. Refresh updates that status; it is not a live host event subscription.

| Control | Default/behavior |
|---|---|
| Multiline editor | Make every word move. |
| Paste | Native Cmd+V in the editor; no special clipboard integration |
| Counts | Characters, words and lines; updated as text is edited |
| Clear | Clears editor only |
| Refresh | Reads current comp/selection status |
| Target | New text / Selected text; defaults to New text |
| Apply to a duplicate | On by default; selected-target workflow only |
| Replace touched expressions | Off by default; selected-target workflow only |
| Create comp if needed | Off by default; new-text workflow only |

Selected text uses existing wording and typography, not editor contents. New text uses editor contents and Type controls. If comp creation is enabled and none is active, create a 1920×1080/30, 10-second comp. Otherwise explain how to provide a target.

## 8. Text Studio — Presets page

Current layout: search field, category/tag filters, four cards per page, Previous/Next controls, selected-preset description and compatibility note, saved-preset name field and Save as Preset.

Each card contains a schematic thumbnail, preset name, category, Built-in/User saved label, favorite toggle and selected checkmark. Thumbnails are static representations of the animation system, **not live playback**.

Categories: Clean Typography, Bold Motion, Digital Effects, Cinematic, Creative Loops.

Filters: All, Favorites, Entrance, Exit, Loop, Distortion, 3D, Minimal. Search matches name, category, description and keywords. An empty result displays No matches.

Favorites persist. Save as Preset stores controls, not text content. Saved presets appear in the gallery with a Saved indication. Selecting one must preserve the editor's current text. Current maximum: 30 saved presets. A delete/rename/export preset manager is not implemented; it may be proposed as an addition.

## 9. Text Studio — Motion page

| Control | Default | Meaning |
|---|---|---|
| Fast / Standard / Cinematic | 10 / 20 / 40 frames | Configurable starting durations |
| Duration | 0.8 | Converted using target comp frame rate |
| Units | Seconds | Seconds / Frames |
| Animation | Entrance | Entrance / Exit / Entrance + Exit; Loop on compatible presets |
| Segmentation | Characters | Characters / Words / Lines / Paragraphs / Whole layer, filtered by preset |
| Direction | Forward | Options filtered by preset |
| Easing | Smooth | Smooth / Linear / Snappy |
| Stagger | 0.025 seconds | Per-unit delay, constrained to fit total duration |
| Advanced timing | Collapsed | Reveals fields below |
| Start offset | 0 seconds | Relative to playhead; can be negative if result remains valid |
| End offset | 0 seconds | Before layer out-point, for combined entrance/exit |
| Intensity | 100% | Motion magnitude where applicable |
| Seed | 1 | Deterministic variation where applicable |
| Motion blur | On | Layer switch only; comp switch remains user's choice |
| Style-specific controls | Modal dialog | Shows only controls relevant to selected preset |

Capability states:

- Loop disables duration, units and easing controls.
- Whole-layer mode or Loop disables stagger.
- End offset is enabled only for Entrance + Exit.
- Direction is disabled when only one choice exists.
- Intensity is disabled for Typewriter, Wipe and Marquee.
- Seed is enabled for Decoder, Slot, Wiggle, Ransom, Glitch, Neon, Scatter, Ink and Evaporate.
- Marquee exposes Loop only; Apply In/Out are disabled.
- Cursor mode disables Typewriter's soft-opacity option.
- Highlight width is enabled only when the highlight pass is enabled.

Preserve unrelated edits when switching presets. Current built-in selection applies style defaults but retains duration/stagger; unsupported modes/directions are replaced with supported choices. User-saved presets restore their saved controls.

## 10. Text Studio — Type page

Typography applies to **new text only**. Do not present it as editing the selected source's existing typography.

| Control | Default | Notes |
|---|---|---|
| Font | Blank | Installed PostScript font name; blank uses AE's current font. No installed-font browser exists |
| Font size | 80 px | Native TextDocument size |
| Faux bold | Off | For real weights, choose an installed font face |
| Fill | FFFFFF | Hex input + native picker |
| Stroke | 000000 | Hex input + native picker |
| Stroke width | 0 | Zero disables stroke |
| Tracking | 0 | Native tracking units |
| Leading | 0 | Zero means automatic leading |
| Paragraph alignment | Center | Left / Center / Right |
| Anchor | Center | Center / Top left of text bounds |
| Wrap in text box | Off | Native paragraph text |
| Box width / height | 1000 / 500 px | Text may clip if box is too small |

## 11. Text Studio — action semantics

| Action | Exact scope |
|---|---|
| Apply Animation | Uses selected preset, target mode and options |
| Create Text | Forces new-text creation without animation |
| Apply In | Sets Entrance phase and applies |
| Apply Out | Sets Exit phase and applies from playhead plus offset |
| Preview | Runs actual renderer in a separate disposable comp |
| Close Preview | Removes current session preview and returns to source comp where available |
| Reset | Restores Studio control defaults and default editor text; does not alter AE project content |
| Save as Preset | Saves current options, excluding text |
| Style dialog: Done | Keeps style edits for next operation |
| Style dialog: Cancel | Discards dialog edits |

Preview opens a real AE viewer. User focuses it and presses Space or scrubs. No embedded video player, automatic playback command or hover animation exists. Repeated Preview replaces the previous preview. Apply still targets the working comp while the preview viewer is active. A preview saved with the project can remain after restarting the panel; the user can delete its clearly named comp manually.

## 12. Behavioral differences the redesign must communicate

| Topic | Simple Keyframes tab | Text Studio |
|---|---|---|
| Target | Selected compatible layers | New text or selected text |
| Existing keys | Replaces keys within interval | Keeps underlying existing keys; adds new systems |
| Expressions | Skips expression-driven target properties | Requires explicit replacement permission where Source Text/Position access is needed |
| Locked selection | Skips and reports count | Rejects incompatible/locked selection before modification |
| Exit-only timing | At out-point in in-point mode | Starts at playhead plus offset |
| Reapply | Can overwrite same interval | Guards against stacking Studio systems and immediate duplicate Apply |
| Preview | None | Separate disposable AE comp |

## 13. Safety, validation and UX states

All project actions go through the existing undo/error wrapper. Generally one undo step per successful operation. Studio also attempts rollback of generated layers, items, masks, effects and animators when creation fails.

Design explicitly for:

- No active composition.
- Empty input / whitespace-only input.
- No selection, non-text selection or locked selection.
- Invalid duration, color or numeric value.
- Animation outside layer/comp limits; overlapping entrance and exit.
- Protected existing Source Text/Position expressions.
- Already-generated Studio layer or immediate duplicate Apply.
- Missing optional effect with disclosed fallback.
- Unsupported required API with a clear failure message.
- Empty preset search, Favorites empty, library at saved-preset limit.
- Generation in progress, success, failure and preview-active state.
- Composition motion blur disabled while layer blur is enabled.
- Persistence failure.

Current feedback uses status text, tooltips and native alerts. Improvements such as inline validation or fewer repeated notices are design proposals, not current behavior. Do not remove safety explanations merely to make the screen look cleaner.

Limits: 3000 characters/source; 20 selected text layers; 40 marquee copies; 40 grid cells; 30 saved presets. Generation is synchronous ExtendScript. Do not promise asynchronous/background generation without implementation work.

## 14. Current visual treatment and sizing

- Native host dark UI; no CSS theme engine.
- Main margins: 12; tab margins: 12; main spacing: 10; legacy tab spacing: 8.
- Legacy action buttons: preferred 240×28.
- Studio section margins: 9; spacing: 6–7; action buttons: height 26.
- Studio field labels: approximately 100 px wide.
- Multiline editor: preferred 280×160, stretches with layout.
- Thumbnails: approximately 44×38; favorite buttons: 28×28.
- Thumbnail background RGB approximately (0.10, 0.12, 0.15).
- Selected thumbnail accent approximately (0.35, 0.88, 0.90).
- Neutral thumbnail marks approximately (0.54, 0.57, 0.68).
- Studio heading: bold native font, approximately 14 px where supported.
- Native font metrics, display scaling and AE versions can alter actual dimensions.

These values describe the current implementation; they are not mandatory redesign tokens. Prefer legibility, predictable selection states and compact spacing over decoration.

## 15. Redesign opportunities — proposals, not implemented features

1. Make target mode, current composition and selection status visible alongside the primary action.
2. Reduce the number of page switches required for paste → preset → duration → apply.
3. Establish a stronger primary/secondary action hierarchy; avoid seven equally prominent actions.
4. Keep safety mode visible: duplicate, preserve animation, or replace touched expressions.
5. Distinguish simple Keyframes tools from Studio's more powerful typography workflow without hiding either.
6. Make disabled controls explain why they do not apply.
7. Prevent long preset names, compatibility notes and status messages from becoming unreadable in a narrow dock.
8. Make static thumbnail versus actual preview unmistakable.
9. Consider compact style controls inline, with progressive disclosure, if feasible in ScriptUI.
10. Provide distinct empty/loading/success/error states without relying on color alone.
11. Consider a font browser and saved-preset management as separately scoped features.
12. If suggesting scrollable sections, document how they will be implemented in ScriptUI and how keyboard focus and resizing work.

Suggested validation widths: 320, 380, 480 and 640 px; heights around 500, 700 and 900 px. These are design-test targets, not promises that the existing panel fits them. Include narrow-dock and floating-window mockups.

## 16. Technical contracts for implementation

- Runtime code is ES3: `var`, functions and loops; no modern JS syntax or reliance on native JSON. JSON2 is bundled.
- Use native `Panel` for docking and `Window("palette")` for floating mode.
- ScriptUI has no DOM, HTML, CSS, browser clipboard API or React runtime.
- Native controls differ in supported methods. Thumbnail Panels do not provide `notify()`.
- Keep business logic in `src/core/`; UI code in `src/ui.jsx` and `src/ui/textStudio.jsx`.
- Use match names for AE properties, not localized display labels.
- Layer/keyframe indexes are 1-based; times are seconds.
- Route actions through `runAction`; do not introduce separate direct undo-group calls.
- Preserve native editable output and current label mapping.
- Property-group handles may be invalidated after adding indexed properties; existing utilities reacquire them.
- Settings use `app.settings` under EDIT SUITE. Existing name migration must not be broken.
- Persistence includes solid color, simple animation duration, comp name/duration, Studio settings, favorites and user presets. Editor text is not persisted.
- No paid plugin dependencies or external assets are required.

## 17. Code map and verification

| Path | Responsibility |
|---|---|
| src/main.jsx | Include order and panel boot |
| src/ui.jsx | Main panel, Comps/Layers/Keyframes UI and Studio integration |
| src/ui/textStudio.jsx | Studio pages, cards, dialogs and callbacks |
| src/core/utils.jsx | Undo/errors, active comp, settings, colors and labels |
| src/core/comps.jsx | Composition actions |
| src/core/layers.jsx | Layer creation |
| src/core/keyframes.jsx | Simple animation actions |
| src/core/textCatalog.jsx | 20 presets, defaults, modes, filters, favorites and persistence |
| src/core/textStudio.jsx | Validation, selection, generation orchestration, typography, rollback and preview |
| src/core/textAnimation.jsx | Shared native animator/effect/expression/mask helpers |
| src/core/textPresets.jsx | Twenty renderer implementations |
| src/lib/json2.js | JSON compatibility |
| build.js | Inlines source into dist/EDIT SUITE.jsx |
| install.sh | Installs into newest detected AE installation and cleans up retired panel filename |
| tests/ | ES3 checks and AE/ScriptUI mock tests |

Build: `npm run build`. Development checks: `npm ci`, `npm run lint`, `npm test`. Install: `sudo bash install.sh`, restart AE, Window → EDIT SUITE. The current suite has 41 passing mock tests at this brief's creation; this is not visual/host certification.

## 18. Requested deliverables from the redesign AI

- A revised information architecture covering every implemented feature.
- Narrow and expanded layouts, with action placement and resizing rules.
- A consistent type, spacing, color and component specification feasible in ScriptUI.
- A complete mapping from existing controls to redesigned controls; account for every action.
- Preset card design with category, source, favorite, selection and honest preview states.
- State designs for the cases listed above.
- Clear microcopy for target mode, overwrite protection, compatibility and preview lifecycle.
- A walkthrough for new-text creation, selected-text animation, preview and preset saving.
- A phased implementation plan that preserves the existing core modules.
- Separate labels for visual-only changes, behavior changes and new features.

## 19. Complete Studio implementation reference

The following reference is embedded so this brief can be handed to another AI as a single file. It includes the 20-preset implementation breakdown, compatibility limits, timing rules and detailed AE acceptance tests.

---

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
| 08 | Slot Machine Flip | Deterministic glyph cycling plus per-character vertical rolling behind a fitted mask. Direction, frequency and distance control the roll. Original text resolves exactly. |
| 09 | Hand-Drawn Wiggle | Seeded position, rotation and scale oscillations. Continuous or settling motion, adjustable frequency/intensity and optional stepped sampling. |
| 10 | Ransom Note / Mixed Typography | Seeded per-character/word offsets, rotations and scales settle into readable text. Deliberately uses a consistent font rather than relying on unknown installed fonts. |
| 11 | Glitch / RGB Split | Stepped seeded jitter and opacity interruptions. Optional red/cyan editable text echoes create a colored separation treatment; they are not true channel extraction. Continuous mode is available. |
| 12 | Wavy / Turbulent Displacement | Native per-character traveling sine deformation and tilt, with a clean endpoint or continuous mode. This is a text deformation, not pixel-level turbulent displacement. |
| 13 | Neon Glow / Flicker | Seeded opacity flicker, native color/optional outline animators and built-in Glow. Outline enables stroke for new text; selected text must already have a stroke. Glow is checked and configured at runtime; failure uses a blurred editable text halo and displays a notice. |
| 14 | Light Wipe / Grid Reveal | Directional animated masks or a grid of native mask cells, with adjustable feather and density. Optional masked bright text pass supplies a moving highlight with adjustable width. |
| 15 | Particle Scatter / Reassemble | Deterministic glyph/word offsets, rotation, scale, blur and opacity. This is explicitly a glyph-scatter fallback, **not a particle simulation**. No particle plugin is required. |
| 16 | 3D Sphere / Twist | Native Spherize when available plus typographic twist. Spherize is **2D spherical distortion, not a lit 3D sphere**. Missing/incompatible effect uses a disclosed native 2D twist. |
| 17 | Ink / Luma Matte Reveal | A seeded jagged mask edge expands across the text with adjustable contrast and feathering. Asset-free **procedural alpha-mask fallback**, not external luma footage or a watercolor-fluid simulation. |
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


## 20. Preset-specific control inventory

This table is extracted from the current catalog. Shared timing/typography controls are listed above. Control keys are implementation identifiers; the redesign may improve their visible wording.

| Preset | Supported segmentation | Style controls | Preset-specific defaults |
|---|---|---|---|
| Typewriter Reveal | Characters, Words, Lines, Paragraphs, Whole layer | cursor, softReveal | {"duration":0.8,"stagger":0.025} |
| Decoder / Digital Scramble | Characters, Words | frequency, alphabet | {"frequency":18} |
| Tracking Expansion | Characters, Words, Lines, Paragraphs, Whole layer | trackingFrom, trackingTo, distance | {"trackingFrom":-35,"trackingTo":0} |
| Mask Reveal / Peek Up | Characters, Words, Lines, Paragraphs, Whole layer | distance, softness, blur | {"distance":90} |
| Split Title Reveal | Characters, Words, Lines, Paragraphs | distance, sections | {"distance":140,"sections":2} |
| Elastic Pop / Bounce | Characters, Words, Lines, Paragraphs, Whole layer | overshoot, damping, distance | {"overshoot":25,"damping":5} |
| Cascade 3D Rotation | Characters, Words, Lines, Paragraphs, Whole layer | axis, angle, depth | {"angle":85,"depth":120,"axis":"Y"} |
| Slot Machine Flip | Characters, Words | frequency, distance | {"frequency":14,"distance":70} |
| Hand-Drawn Wiggle | Characters, Words, Lines, Paragraphs, Whole layer | frequency, distance, angle, stepped, continuous | {"frequency":3,"distance":5,"angle":3,"continuous":true} |
| Ransom Note / Mixed Typography | Characters, Words | distance, angle | {"distance":80,"angle":25} |
| Glitch / RGB Split | Characters, Words, Lines, Paragraphs, Whole layer | frequency, distance, rgb, continuous | {"frequency":12,"distance":24,"rgb":true} |
| Wavy / Turbulent Displacement | Characters, Words, Lines, Paragraphs, Whole layer | frequency, distance, continuous | {"frequency":2,"distance":35} |
| Neon Glow / Flicker | Whole layer | frequency, glow, colorA, outline, continuous | {"frequency":15,"glow":1.8,"continuous":true} |
| Light Wipe / Grid Reveal | Whole layer | softness, grid, density, highlight, beamWidth | {"softness":25,"grid":false,"density":8} |
| Particle Scatter / Reassemble | Characters, Words | distance, angle, blur | {"distance":240,"angle":100} |
| 3D Sphere / Twist | Whole layer, Characters | angle, distance, frequency | {"angle":120,"distance":55,"frequency":1} |
| Ink / Luma Matte Reveal | Whole layer | softness, density, contrast | {"softness":12,"density":12} |
| Aurora / Gradient Morph | Whole layer | colorA, colorB, colorC, colorD, frequency, continuous | {"frequency":0.3,"continuous":true} |
| Evaporate / Motion Blur Exit | Characters, Words, Lines, Paragraphs, Whole layer | distance, blur, angle | {"phase":"Exit","distance":110,"blur":18} |
| Conveyor / Marquee | Whole layer | speed, spacing, repetitions, seamless | {"phase":"Loop","speed":180,"spacing":60,"repetitions":3,"seamless":true} |

## 21. Complete base option defaults

These are baseline values before preset defaults, remembered settings and user edits. They are included for implementation handoff, not as UI copy.

```json
{
  "preset": "typewriter",
  "mode": "Characters",
  "duration": 0.8,
  "units": "Seconds",
  "phase": "Entrance",
  "direction": "Forward",
  "easing": "Smooth",
  "stagger": 0.025,
  "startOffset": 0,
  "endOffset": 0,
  "intensity": 100,
  "seed": 1,
  "motionBlur": true,
  "target": "New text",
  "duplicate": true,
  "replace": false,
  "newComp": false,
  "text": "Make every word move.",
  "font": "",
  "fontSize": 80,
  "bold": false,
  "fill": "FFFFFF",
  "stroke": "000000",
  "strokeWidth": 0,
  "tracking": 0,
  "leading": 0,
  "alignment": "Center",
  "anchor": "Center",
  "box": false,
  "boxWidth": 1000,
  "boxHeight": 500,
  "distance": 70,
  "angle": 25,
  "frequency": 3,
  "overshoot": 25,
  "damping": 5,
  "depth": 120,
  "axis": "Y",
  "sections": 2,
  "trackingFrom": -35,
  "trackingTo": 0,
  "softness": 12,
  "contrast": 1,
  "beamWidth": 60,
  "blur": 0,
  "cursor": false,
  "softReveal": false,
  "alphabet": "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%",
  "stepped": false,
  "continuous": false,
  "rgb": true,
  "glow": 1.8,
  "outline": false,
  "grid": false,
  "density": 8,
  "highlight": false,
  "colorA": "5CE1E6",
  "colorB": "B168FF",
  "colorC": "FF88C2",
  "colorD": "FFD166",
  "speed": 180,
  "spacing": 60,
  "repetitions": 3,
  "seamless": true
}
```
