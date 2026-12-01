# CEP interface motion inventory and coverage

EDIT SUITE's primary interface is vanilla browser JavaScript/HTML/CSS in CEP 12
(Chromium 99). All project changes still use the encoded allowlisted bridge in
`cep/bridge.js` and `src/cep/main.jsx`, with the existing ES3 core undo/validation.
This change does not touch those host engines, commands, timing or project data.

## Motion contract

- Primary entrance: opacity 0 → resolved resting opacity, translateY 16px → 0,
  560ms, cubic-bezier(0.22, 1, 0.36, 1). Disabled/loading resting opacity is retained.
- Groups: 60ms stagger, capped at 180ms. Offscreen items use IntersectionObserver;
  keyboard focus immediately reveals its owning unit. There is no cumulative
  delay proportional to the total list size.
- Popups/tooltips: the same fade/up character at 220ms, with ≤8px travel bounded
  by viewport space. Exit snapshots fade out/up 4px in 180ms.
- Feedback: 240ms fade/up 4px; frequent progress/status text is updated immediately
  without replaying a new entrance for every event.
- Indicators retain the shared transform-only 300ms movement. Hover lifts cards
  2px; buttons use a 1px press and normal color/border/focus transitions.
- Sections own the entrance of their headings, descriptions, labels and fields.
  A child does not fade again beneath an already-fading parent. The app shell is
  composed from sidebar, content-section and footer entrances, rather than a
  second opacity animation around all of them.
- Preview clocks run independently of UI entrances. No UI-animation busy flag
  pauses a canvas or Documentary sketch, or delays an AE command.

## Complete existing-component inventory

| Area | Existing interfaces and states covered | Ownership |
| --- | --- | --- |
| Shell/loading | Brand/header, connection, search, navigation, sidebar, initial content, footer, init failure/retry, update/reload state | Sidebar/footer entry; content sections; immediate feedback text with rate-limited fade |
| Quick Actions / layer tools | Text/solid/null/adjustment and all configured shortcuts; customize, reorder, remove, add, restore | View scene; staggered shortcut tiles; editor disclosures and replacements |
| Organizer | Scope, main-composition and protected-folder lists, loading, review groups and every-move disclosure, apply/restore feedback | Reveal, bounded group entry, result replacement, disclosures, feedback |
| Comps | Name/format/resolution/fps/duration; creation, pre-compose and work area controls | Surface-owned fields and micro feedback; shared menus; status |
| Animate / layers | Effect/slide direction, duration/start mode, preview/transport and advanced controls | Scene and conditional settings entries; direct scrub/play/pause behavior preserved |
| Animate / text | Target mode/editor, preset-specific fields, timing, duplicate/expression protection, typography/color/box controls, exact AE preview/reset | Surface ownership; nested disclosures and setting replacement |
| Presets / text | Categories, tags, favorites, search, cards/edge actions, selection settings, save-preset form, preview studio | Viewport stagger; quiet typing; setting entry/exit; disclosures |
| Presets / transitions | Gallery/filter/category, selected settings, strength/direction/color, preview speed and transport, source/handles, inspect/remove/apply | Shared scene, gallery/setting replacement, disclosures, feedback |
| Presets / font pairings | Cards, async exact-font loading/missing/success, creation busy/result state | Viewport entry; state opacity retargeting; feedback |
| Universal Motion | Mode/category/collection/search, pagination, cards/favorites, conditional parameter controls, preview/scrub and apply | Shared scene/group/replacement lifecycle; input micro feedback |
| Transition Studio | Selection-driven modes, paired presets, mask/path/warp controls, optional rows and apply state | Same shared lifecycle; no independent animation implementation |
| Documentary | All five tasks; content forms, advanced/number formatting, date transition, sketch/transport, validation, conditional action, create/update/load/open feedback | Scene, disclosures and conditional reveal; preview DOM/time remain independent |
| Captions | Source/playhead, SRT input and script, dynamic cue rows/original wording, timing/checks/deletion, style, create/export and reset | Surface entry, replacement and state feedback; cue groups remain bounded |
| Downloader | Fetch results/thumbnail, mode/quality, trim switch/fields, import checkbox, progress/cancel/download, maintenance/dependencies | Reveal/replacement, progress feedback and exit; existing job DOM/state retained |
| Shared dropdowns | All browser selects, options/checkmarks, pointer/keyboard/type-ahead/Home/End/Enter/Escape/Tab and dismissal | Popup entrance; immediate semantic close with inert visual exit |
| Tooltips | Existing `title` help strings on controls/cards, pointer and focus, Escape/blur/scroll/route cleanup | Delegated text-only role=tooltip; aria-describedby and original titles restored |
| Search | Global suggestions, replacements/empty results, category/tag/grid filtering | Suggestions enter/exit; no repeated list entrance per typing event |
| Feedback | Success/error/warnings, notices/details, validation, connection, progress and asynchronous results | Immediate accessible state; small throttled entrance/exit |

The Layers functions are integrated into Quick Actions and Animate in this
architecture; no new tab, label, icon or layout was introduced. No existing custom
browser modal, context-menu, right-click menu, toast or radio group was found.
The shared reveal/hide lifecycle also accepts role=dialog/dialog nodes without
inventing any such product feature.

## Lifecycle and performance

`cep/interactions.js` owns entrances, before-update capture, departure, state
retargeting, disclosures, focus and tooltip cleanup. `motion-bootstrap.js` has a
1.5s recovery path, so a module-load failure cannot leave the application hidden.
All animation styles are transient; cancellation and Reduce Motion restore the
resting CSS values. Rapid navigation removes the real old workspace immediately.

Outgoing visuals are snapshots in a **closed, aria-hidden, noninteractive shadow
tree**. They cannot duplicate live document IDs, keyboard controls, canvas loops or
bridge handlers. The stylesheet is generated at build time and parsed once; file
origin CSSOM access is not assumed. At most four short-lived snapshots exist.
Offscreen blocks are pruned and long linear lists are represented by spacers.
File inputs are never assigned a nonempty programmatic value. Snapshot failure
falls back to immediate removal and cannot reject the actual application action.

Pointer-down holds an in-flight entrance until the click completes, preventing
focus settlement from moving a summary/button between pointer-down and click.
Keyboard focus settles the owning entrance immediately. Rebuilt forms restore the
appropriate focused control without changing values or invoking host actions.

Search typing stays anchored; newly mounted meaningful content and category
changes use the shared entry. Preview DOM, Canvas artwork and their per-frame
updates are excluded from the motion observer. Scrolling remains native. Reduce
Motion clears entries, exits, lazy pending styles, tooltips and disclosure states.

## Ownership exceptions

After Effects' native solid color picker, native color/file/save/download dialogs,
browser/OS context menus and the retained legacy ScriptUI fallback are outside the
CEP DOM. Their animation and focus behavior stay owned by their respective host.
There are no replacements for these native interfaces. Sliders scrub directly and
host actions execute immediately; no artificial animation delay is inserted.

## Verification

- `npm test`, `npm run lint`, and the complete `npm run test:ui` suite.
- `tests/premium-motion-browser.cjs`: all nine routes; nested galleries, forms and
  dynamic captions; exact entrance tokens; bounded stagger; one fade owner per
  branch; isolated exits; tooltips and menu keyboard behavior; retained form/job
  values; preview playback during UI motion; rapid switches; reduced motion;
  240/480/1000px screenshots and mock-project safety.
- Existing workflows additionally cover all preset/transition/font-pairing
  content, Organizer, Documentary output, captions, downloader and bridge/undo.
- `tests/motion-performance-browser.cjs`: diagnostic Chrome frame timing at Retina
  resolution and CPU throttling. These numbers do not establish native AE FPS.
- The opt-in native capture identifies the loaded version, tokens and active
  motion counts after the user reloads the installed CEP build. Actual host visual
  acceptance remains distinct from browser/mock verification.

### v1.3.8 verification result

Build, ES3/browser parsing, all 417 Node checks, the full browser suite, downloader
checks and the new motion audit passed. Screenshots were inspected at 240, 480 and
1000px, plus a live entrance and open menu. Existing backdrop pixel checks passed.
The Chrome Retina/4× CPU sample had approximately 16.7ms median and 16.8ms p95
callback intervals, no >50ms gaps or long tasks, and a 33.3ms worst rapid-navigation
interval. This is browser evidence, not native presentation FPS.

The local AdobeCEP/12.0.1 Chromium 99 report confirmed v1.3.8, the shared 560ms/16px
motion tokens and settled entrance/exit counts during navigation. The user loaded
this build in After Effects, exercised the requested interactions and reported
“v1.3.8 loaded — smooth.” Native callbacks varied around 16.7–20.1ms median, with
some longer tasks while browsing; the capture does not measure compositor FPS.
The previously authorized reversible frame-rate runtime experiment remains active.
