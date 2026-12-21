# Project instructions

## Approved architecture update

The user approved migration to CEP on 2026-10-24 to support native trackpad scrolling. The primary UI now lives in `cep/` (HTML/CSS/browser JavaScript). Existing core animation engines stay ES3 in `src/core/`; `src/cep/main.jsx` exposes an encoded, allowlisted bridge. `npm run build` produces `dist/cep/GoatFX/` as well as the legacy ScriptUI bundle. Use `bash install-cep.sh` without sudo for the new UI. The ScriptUI-specific rules below apply to the retained legacy UI, not to the approved browser frontend. Core safety, undo, labels and validation rules still apply.


You are building a sellable After Effects automation panel (a dockable ScriptUI panel, NOT a C++ effect plugin). The project root is the current folder ("AE PLUGIN", which has a SPACE in its name, so always quote paths in shell commands). I am on macOS. You cannot run After Effects, so write careful code and tell me exactly how to test each step.

## Product
Product name: "GOAT FX" (do NOT use "Mr. Horse" or any third-party names, logos or assets). A dockable panel that automates After Effects projects: comps, layers and keyframes.

## Hard technical rules (ExtendScript = ES3)
- No let/const, arrow functions, template strings, classes, forEach/map/filter, or native JSON. Use var, function, for-loops. Include a json2.js polyfill in src/lib/ when JSON is needed.
- Layer, comp and keyframe indexes start at 1. Times are in seconds.
- Use property match names ("ADBE Position", "ADBE Opacity", "ADBE Scale", "ADBE Transform Group") so it works in any AE language.
- Every action runs through runAction(name, fn, options) in utils.jsx for shared try/catch and user-friendly errors. Project edits use balanced app.beginUndoGroup/endUndoGroup calls by default. File-save operations must pass {undo:false}: saving inside an undo group can invalidate AE undo state. Auto Save must defer while a GOAT FX edit is running. Never call beginUndoGroup/endUndoGroup directly elsewhere.
- Always check app.project.activeItem instanceof CompItem before acting, and alert clearly if no comp is active.
- Actions that need layers use comp.selectedLayers and alert if nothing is selected.
- Skip or warn about locked layers. Don't crash on 3D layers or layers that already have keyframes.
- The panel must be dockable: use `thisObj instanceof Panel` and fall back to a floating palette Window.
- No UI code inside src/core/, and no business logic inside src/ui.jsx.

## Step 1: Create this structure
```
AE PLUGIN/
├── AGENTS.md            (copy these rules into it)
├── README.md            (what it is, install, test, build instructions)
├── .gitignore           (node_modules, .DS_Store, dist/ is NOT ignored)
├── package.json         (name, scripts: "build": "node build.js")
├── build.js             (inlines all src files into dist/GOAT FX.jsx)
├── install.sh           (macOS installer, see below)
├── src/
│   ├── main.jsx         (entry point, builds the panel)
│   ├── ui.jsx           (all ScriptUI layout, calls core functions)
│   ├── lib/json2.js
│   └── core/
│       ├── utils.jsx    (getActiveComp, runAction, color helpers, saveSetting/loadSetting via app.settings)
│       ├── comps.jsx
│       ├── layers.jsx
│       └── keyframes.jsx
└── dist/                (build output, one single .jsx file)
```
- In src/main.jsx use `#include` for dev. build.js must read the files in the right order and concatenate them into ONE self-contained dist/GOAT FX.jsx wrapped in a single function scope with no `#include` left over.
- install.sh: copies dist/GOAT FX.jsx into the ScriptUI Panels folder of the newest installed After Effects found under /Applications/Adobe After Effects*/Scripts/ScriptUI Panels/. Quote all paths, print what it did, and tell me to restart After Effects. If the copy needs permission, explain how to run it with sudo.

## Step 2: Panel shell
Dockable panel with three tabs: Comps, Layers, Keyframes. Build the tabs and an empty-but-clean layout first, with consistent button sizes and tooltips (helpTip) on everything.

## Step 3: Implement first features (Layers tab)
1. Add Text Layer: a text input field in the panel; adds a text layer with that string, centered in the active comp.
2. Add Solid: opens $.colorPicker(), adds a comp-sized solid in that color (name it from the hex), does nothing if the picker returns -1. Remember the last-used color with saveSetting/loadSetting and show it as a small swatch on the button.
3. Add Null and Add Adjustment Layer buttons.

## Step 4: Then implement, one at a time
- Comps tab: New comp from preset dropdown (1080p/24, 1080p/30, 9:16 vertical 1080x1920, 4K), Pre-compose selected layers, Set work area to selected layers.
- Keyframes tab: Fade In, Fade Out, Slide In (left/right/top/bottom), Pop Scale with overshoot. Duration field in the panel, applied to all selected layers, starting at the layer in-point or the current time (dropdown). Use setValueAtTime and KeyframeEase for easing.
- Layers tab extras: Stagger selected layers by N frames, Parent selected layers to a new null.

## How to work
Always run `npm run build && bash install-cep.sh` after making changes, so the updated CEP panel is installed. This is authorized; do not leave the command for the user to run.
If `npm` is missing from the shell PATH, the bundled runtime is available: prepend `/Applications/ChatGPT.app/Contents/Resources/cua_node/bin` and `/Applications/ChatGPT.app/Contents/Resources/cua_node/lib/node_modules/corepack/shims` to PATH, set `COREPACK_HOME=/private/tmp/goat-fx-corepack` and `COREPACK_ENABLE_DOWNLOAD_PROMPT=0`, then run the same build/install command. Corepack may need network access to populate its npm cache.

1. First create the whole folder structure and all config files.
2. Then implement Step 2 and Step 3, run `npm run build` to confirm the build works (check that node is installed, and tell me if it isn't).
3. STOP and give me a short test checklist: how to run `bash install.sh`, restart After Effects, open the panel from the Window menu, and what I should click and expect.
4. Wait for me to report results before starting Step 4. For each later feature, add only that function and its button, and do not modify unrelated functions.
5. Keep code commented briefly, and keep function names clear and generic.
6. Initialize git (if not already) and make a commit after each working step.

Begin with Step 1 now.
