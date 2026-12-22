# GOAT FX — CEP panel

The primary interface is now **CEP (HTML/CSS)**, with native browser scrolling and the existing ExtendScript animation engine. The older ScriptUI interface is retained as a fallback.

**v1.3.1 Studio refinement:** an adaptive sidebar/top navigation, illustrated Quick Actions, the supplied six-color deep-green palette, subtle gradients, softer rounded controls, and locally bundled **Inter Tight + Bodoni Moda Italic** typography. All six workspaces share the new controls and visual hierarchy. Press **⌘K** (or Ctrl+K) to search. Click a text preview to reveal **In / Out / Both**. Expand **Preview studio** for the larger canvas and playback controls. Interface fonts work offline and do not change typography in your AE layers. Font licenses are included in `cep/fonts/`.

**Quick Actions → Organize Project** reviews and sorts project items while preserving protected plugin folders. **Undo Organization** restores the latest organization in the current session. [Workflow and AE test checklist](docs/ORGANIZER.md).

**Quick Actions → Color Corrector** creates a full-duration adjustment layer at the top of the active comp with Lumetri Color. Basic Correction uses **Saturation 104, Contrast 5, Shadows -5**; all other effect settings remain at their defaults. No layer selection is needed. To test in AE, click the button, inspect these three values in Effect Controls, and undo once to remove the layer. The shortcut is added to existing saved dashboards once and can be reordered or removed under Customize shortcuts.

**Presets → Transitions** offers eight [transitions](docs/TRANSITIONS.md) at the playhead, including Shutter Blur and Film Burn. Flash Slide captures two or three stills with optional shutter and printer sounds.

```sh
npm run build
bash install.sh
```

**Run without sudo.** Restart AE, then open **Window → Extensions → GOAT FX** (or Extensions (Legacy)). Close the old **Window → GOAT FX** ScriptUI panel. Installing the new JSX alone will not enable trackpad scrolling.

The installer copies into your user Library and enables CEP 12 unsigned development extensions. This is a local development build, not a signed commercial release. [Read the migration guide, verification results and AE test checklist](docs/CEP.md).

**Preview on Phone** streams the After Effects 26.5 preview from Apple silicon Macs to a phone browser over local Wi-Fi. [Build, install, and distribution guide](docs/IPHONE_PREVIEW.md).

From **v1.2.2**, the header shows the loaded version and a **Reload / Update** button. Builds avoid stale browser assets and verify the AE engine before sending actions. An older open panel needs one restart to receive this mechanism. [Updating and troubleshooting](docs/UPDATES.md).

The earlier ScriptUI documentation below is retained for reference. Use `install-scriptui.sh` only if you intentionally want that fallback.

---

# GOAT FX

A dockable ScriptUI automation panel for Adobe After Effects on macOS. This is an ExtendScript panel, with no third-party visual assets.

## Build

Install Node.js, then run from this project:

```sh
cd "/Users/anjalsatyal/CODE/AE PLUGIN"
npm run build
```

Run `npm ci` to install the development tooling before building a fresh checkout. The legacy build expands `src/main.jsx` includes in dependency order into `dist/GOAT FX.jsx`, inside one function scope. Commit the generated distribution alongside source changes. Node build tooling uses modern JavaScript; the ExtendScript host code uses ES3; the CEP frontend uses browser JavaScript. The public-domain JSON2 polyfill is vendored from https://github.com/douglascrockford/JSON-js/blob/master/json2.js with its original notice; Studio settings and user presets use the bundled JSON2 polyfill.

## Install

```sh
bash install-scriptui.sh
```

The installer selects the highest application version with a ScriptUI Panels folder under `/Applications/Adobe After Effects*/`. It installs `GOAT FX.jsx` and removes the retired panel file from the same folder to prevent a duplicate Window menu entry. If copying fails with a permissions error, run `sudo bash install-scriptui.sh`. Restart After Effects and open **Window > GOAT FX** (some versions display the `.jsx` extension). Drag the panel into a dock.

For development, use **File > Scripts > Run Script File** and select `src/main.jsx`; this opens a floating palette. Keep the source tree together for includes to resolve.

## Scope and verification

GOAT FX includes layer creation and labels, composition presets/pre-compose/work-area tools, keyframe actions, and Text Animation Studio. After Effects cannot be run in the development environment, so build success is not proof of host compatibility. See the manual checklists below.

In the CEP **Comps** workspace, choose **Format** (Reel / TikTok 9:16 or YouTube 16:9), **Resolution** (1080p or 4K), and **Frame rate** (24, 30, or 60 fps). Vertical dimensions are 1080×1920 or 2160×3840; horizontal dimensions are 1920×1080 or 3840×2160. Enter a name and duration, then click **New Composition**. Quick Actions uses these same choices.

**Pre-compose Selected Layers** always moves all attributes and adjusts the new composition duration to the selected layers' full time span. The contents are shifted to the new comp's beginning and the outer precomp stays at the original timeline position. Subframe edges round outward to whole frames. Locked selections are rejected, and the whole action supports one-step Undo.

To verify in AE: select two animated layers spanning **4–7 seconds** and **6–11 seconds**, then pre-compose. Expect a **7-second** precomp placed at **4–11 seconds** in the parent. Inside, the layers should span **0–3 seconds** and **2–7 seconds**, with animation still matching the original edit. Test one layer, 24/30/60 fps and Cmd+Z as well. Automated timing tests use a mock; native start-time/keyframe sliding and Undo require this check in AE.

## Manual After Effects checklist (Steps 2–3)

1. Run `npm run build`, then `bash install-scriptui.sh`. Restart AE and open the panel from the Window menu. Dock it, resize it and switch among the Quick Actions, Layers, Comps, Animate and Presets tabs. Quick Actions opens by default.
2. With no active composition (select a footage item or close the composition), click each layer action. Expect a clear “Open or select a composition first” alert and no project changes or color picker.
3. Create a composition manually, such as 1920×1080, 24 fps, 10 seconds. Enter text and click **Add Text Layer**. Expect one text layer whose visible text is centered. Try blank text: expect an explanatory alert and no added layer.
4. Click **Add Solid**, choose a color and confirm. Expect a comp-sized solid named `Solid #RRGGBB`, and a matching small swatch on the button. Cancel the picker on a second attempt: expect no new layer and no swatch change. Restart AE and verify the swatch and initial picker color are remembered.
5. Click **Add Null**: expect one centered null. Click **Add Adjustment Layer**: expect a comp-sized layer with the adjustment switch enabled; the image should remain unchanged until an effect is applied.
6. Immediately undo each creation with Cmd+Z. Each successful click should undo in one step. Redo should restore it. The saved color preference is independent of project undo.
7. Repeat with existing animated, locked and 3D layers selected. Creation actions should add new layers without changing those existing layers or their keyframes; no selection is required. Also try a vertical composition and a non-square-pixel composition.
8. Run `src/main.jsx` through File > Scripts > Run Script File to check floating mode; resize the palette and test a creation button.

Report AE version and any alert text or layout issues. These are manual host checks, not checks already executed here. The installer must also be verified against an actual macOS After Effects installation.

## Saved settings after renaming

GOAT FX copies After Effects preferences from the previous panel as each preference is used. This includes saved defaults, shortcuts, text presets, and the Auto Save interval. Settings saved in GOAT FX take priority. Previously saved projects and media stay in their original folders.

## Text Animation Studio

In the CEP **Animate** workspace, choose **Layers** for a fade, slide or pop: select timeline layers, choose an effect and duration, then click **Apply to selected layers**. **More layer options** contains the start-time setting. Choose **Text** for animated words and letters: pick a style, use selected text or type new text, then click **Apply to text** or **Create animated text**. Timing, copies, typography and style controls are tucked into **More text options**. **Browse styles** opens the visual preset library. Previewing an effect does not change your project. The legacy ScriptUI panel retains its Text Studio and Layer Motion sections.

Read [the Studio guide](docs/TEXT_STUDIO.md) for the full preset implementation table, disclosed compatibility fallbacks, editing model and After Effects acceptance checklist. Visual output still requires host testing.

Development checks:

```sh
npm ci
npm run build
npm run lint
npm test
```

Acorn is a development-only ES3 parser. The shipped panel remains a single dependency-free JSX file. Tests use AE and ScriptUI mocks; they do not run After Effects.

## Redesigned workspace and live study

See [the workspace guide and host test checklist](docs/WORKSPACE.md) for customizable Quick Actions, global search, the five-tab layout, responsive pagination, and looping preview controls. The embedded animated canvas is explicitly illustrative; **Preview** in Text Studio still generates a disposable AE composition using the actual engine. Build, ES3 lint and 52 mock tests pass; host rendering and dock layout require manual AE testing.

In **Presets → Text animations**, cards initially show only the animation. Click a card to reveal its name, favorite star, **In / Out / Both** and the settings below the gallery. Click elsewhere or press Escape to dismiss the controls. These buttons animate selected text directly: **In** begins at each layer's in-point, **Out** ends at its out-point, and **Both** does both in one undo step. Double-clicking a preview applies **In**. All 23 presets and saved styles use the current duration, converted at the comp's frame rate, and ignore the playhead and start/end offsets for these card actions. Marquee keeps its conveyor motion with a fade at the chosen edges. If the selected layer is too short, shorten the duration; Both needs room for two durations. Undo before trying a different animation on an already animated Studio layer.

**Captions** now imports timed SRT or prepares script lines for manual timing, lets you review/edit Romanized Nepali and English, and creates styled editable AE text layers in one undo step. This first slice uses no local AI model or paid API. Automatic speech transcription and script-to-audio alignment are unavailable until an external timing service is chosen. See [the captions guide](docs/CAPTIONS.md) for the exact workflow, limits and AE test checklist.

### Word Focus Reveal (recording reference)

In **Presets**, search **Word Focus Reveal**. Words fade in, rise gently and sharpen in reading order on one editable text layer. Defaults: 2.4 seconds, 0.14-second stagger, 24 px rise and 14 px blur. Change duration and stagger for your sentence length. A minimum word-by-word delay keeps each word distinct even when the saved stagger is zero; longer sentences fit the reveal within the chosen duration. Style controls include distance, blur and an optional final-word accent (Color 1, peach by default). Existing text styling is preserved when the accent is off.

To test in AE, select a multiline text layer and apply **In**. Scrub from its in-point: later words should remain hidden, each new word should sharpen and settle upward, and previous words should stay visible. At the end, every word must be sharp at its original position. Test **Out**, **Both**, and Cmd+Z. The recording's moving paragraph framing is a separate layout animation; this preset keeps the layer framing intact.

### Letter Focus Reveal

Select **Letter Focus Reveal** for the same blur, fade and gentle rise on individual characters. Each character has its own delay, including when the saved stagger is zero. Use Duration to control the full reveal and style controls for distance, blur and optional final-character accent. Apply **In**, **Out** or **Both** to a selected text layer; scrub to check that letters within the same word resolve separately, then Cmd+Z to undo.

### Word Current

Select **Word Current** for a native word-based Ramp Up reveal: Opacity 0, Position [0, +100], Ease High -50 and Ease Low 100. Offset has editable linear keys from -100 to +100; Distance adjusts the vertical rise. Based On is Words, while Units stays Percentage for the requested offset values. Apply In, Out or Both, then inspect Text → GOAT FX Text / Word Current → Range Selector → Advanced. Scrub to check the words rise and become visible in reading order; Cmd+Z removes the operation. The gallery is an approximate sketch of the native ease curve.

Gallery previews and Studio playback show a complete entrance → 0.65-second hold → exit, followed by a short empty pause before repeating. Each edge uses the selected duration. Continuous presets such as Marquee fade at the cycle edges so their restart stays hidden. Preview cycling does not change the In/Out/Both settings applied to AE layers.

### Combining different In and Out styles

Apply **In** from one preset, then **Out** from another on the same selected text layer (or apply Out first). Each edge has independent controls and animators on that original layer; layer count and in/out points stay unchanged. Namespaced In/Out Progress controls remain editable, and Source Text stays editable in one place. Masks and native effects are enabled only for their own edge. Cmd+Z restores the first style if you undo adding the second edge.

For the added edge, helper-based styles use native same-layer variants: Glitch uses an RGB stroke accent, Wipe uses a native text-color highlight, and Marquee repeats Source Text rather than creating conveyor layers. Existing decorative helper layers from the first style remain assigned only to that first edge. To update an animation made by the earlier split-layer build, undo that old mixed-edge operation and reapply the second edge after reloading the panel.

Font Pairings lives inside Presets. Double-click a card (or focus it and press
Enter) to create one centered, editable text layer with two native character
styles at the playhead. Requires AE 24.3+. The first three recipes are Coolvetica
Heavy Compressed + Poppins Light, SF Pro Display Black + Headliner No.45, and
Playfair Display Regular + Gilroy Regular. Exact locally installed faces are
required; no proprietary fonts are bundled or silently substituted. Missing faces
are listed on the card; install/enable them and restart After Effects. Reference
colors, tracking, size hierarchy and line spacing are included. The light paper
background belongs to the gallery only; the created text layer is transparent.

To edit a Font Pairing, double-click the text layer, then select only the wording
on the line you want to replace. Selecting all characters and assigning a font
will intentionally apply that font to both lines.

## FETCH Anything

The CEP panel includes a FETCH Anything workspace for YouTube, Instagram Reels, and TikTok. Requires yt-dlp and FFmpeg. See [setup, behavior and manual tests](docs/YOUTUBE_DOWNLOADER.md).

### Font Pairings

Presets → Font Pairings now includes fifteen editable, single-layer recipes. Editorial Classic uses Playfair Display Regular + Gilroy Light (Gilroy Regular is not required). The five additional recipes are Poster Precision (Bebas Neue + Inter), Modern Serif (DM Serif Display + Montserrat), Literary Contrast (Abril Fatface + Lora), Geometric Signal (Space Grotesk + Poppins), and Studio Display (Clash Display + Satoshi). Exact font weights appear on each card; missing fonts are reported instead of substituted. Fonts are referenced locally, not bundled.

Test: double-click Editorial Classic and each new card with a composition active. Expect one selected text layer at the playhead, two correctly styled lines, and centered placement. Check a portrait comp too. Undo once to remove the created pairing.

Seven expressive pairings expand the gallery: Bubble Trouble (Modak + Kalam), Disco Doodle (Matemasie + Space Grotesk), Sugar Rush (Lobster + Poppins), Comic Voltage (Kalam + Bangers), Storm Signal (Rubik Storm + Montserrat), Pixel Romance (Inter + Redaction 70 Italic), and Future Funk (Sarpanch Black + Satoshi). Each includes playful sample wording, its own colors, and two native character styles on one text layer.

## Universal Motion

Open **Universal Motion** for 80 native-keyframe motions across ten categories. Its Transitions shortcut opens the same eight presets.

## Quick Actions → Auto Save

GOAT FX enables Auto Save by default when the panel opens. It saves the current project in place, like Cmd+S, after the first interval elapses. Expand **Auto Save → Settings** and set **Save every (seconds)** to any whole number from 1 to 3600, including 3 seconds. The default is 10 seconds; your selected interval is remembered across panel reloads and AE sessions. Interval changes replace the running timer rather than adding another one.

For an untitled project, press Cmd+S once and choose its name and location. When Auto Save is enabled, it then updates that file. **Open untitled project folder** reveals files created by earlier versions of GOAT FX in Finder.

File saves run outside undo groups and wait for GOAT FX edits to finish. Layer, composition and keyframe edits retain their normal undo groups. When upgrading from the earlier Auto Save engine, the timer pauses until AE restarts, because reloading the panel cannot repair an already mismatched native undo stack.

Automatic checks skip an unchanged project, avoiding unnecessary writes and save flashes. While saving, supported AE versions have their scripting progress dialog suppressed just for that operation; the previous setting is restored afterward. The panel updates saved-status text quietly. AE can still show its own file-save progress on some versions.

Click **Auto Save** for an immediate save. **Pause Auto Save** stops the timer. Click **Auto Save** or **Resume Auto Save** to turn it back on. GOAT FX remembers this choice across After Effects sessions. Tab changes and panel reloads keep the native AE timer running. It follows the current project after its first manual save or after Save As, waits while AE renders, and retries failed saves at your selected interval. AE may delay saves while busy; work since the last completed save can still be lost in a crash or power cut.

Open a saved project and GOAT FX. With no saved Pause preference, verify the tile shows **On · 10 sec** or your saved interval. In Auto Save Settings, choose 3 seconds. Make an edit and verify the same project file updates. Reload the panel and verify the interval is still 3 seconds. Open an untitled project and verify Auto Save asks you to save it first. Press Cmd+S, choose a location, and verify upcoming edits are saved to that file. Pause Auto Save and confirm saves stop.

## ClipDrop workspace

On macOS, copy text, a bitmap, a Finder image or a direct HTTP(S) image link. Choose **Paste** or press **⌘V** with GOAT FX focused outside a text field. A single web URL is fetched to detect images, including extensionless links. Images become PNGs in `CopyPista` beside the saved project. Keep the hidden `.clipdrop` numbering history with the folder. Undo leaves media on disk.

### After Effects checks

1. In an unsaved comp, move the playhead, paste a Finder image and cancel the save dialog. Repeat and save. Confirm one top layer from the playhead to the end, then undo once. Paste again and check that numbering advances. Repeat with a screenshot and a direct image link.
2. Test a small image and a large portrait image. **Center** uses 100% scale. **Auto** contains the image within 90% of the comp. **Fit** contains it within the full comp. Check centering and proportions. Paste text and verify an editable text layer. Try ⌘V in search and in the AE timeline to verify native paste.
3. On a still layer, keyframe Scale and Position, add a mask, effect, parent, blend mode and comment, then trim both ends. Check each change below at several frames and undo each in one step. For different source dimensions ClipDrop fits the image into a precomp matching the previous source bounds. Different proportions leave transparent margins.
4. **Remove BG** uses Apple Vision on macOS 14+. Check the full-size PNG and use **Restore** to return to the original. Keep the original Project item and the generated PNG item's Project comment for Restore.
5. **Replace** uses the copied image. For **Swap**, select a timeline image and one other Project image. Click repeatedly, save, reopen and repeat. The pair is stored in local AE preferences by project path and layer ID. After moving the project or resetting preferences, select the pair again.

The bundled macOS 12+ helper supports Apple silicon and Intel. Rebuild it after Swift edits with `bash native/clipdrop/build.sh cep/bin/clipdrop`, then build and install CEP. Run `node tests/clipdrop-native.cjs` for private pasteboard and local HTTP tests, and `node tests/clipdrop-browser.cjs` for layout and keyboard checks.

### ClipDrop → Auto Captions

Paste or import SRT, WebVTT or timed text. Enter one word per row with start and end times in seconds. SRT and VTT use estimated word timing weighted by character clusters. Use timed rows for precise word boundaries.

```text
0 | 0.4 | नमस्ते
0.4 | 1 | संसार।
1.6 | 2 | Hello!
```

1. Open a comp, expand Auto Captions and try the sample with **Font → Auto** and a Devanagari font installed. Click **Create captions**. Expect two editable layers named **Caption 001** and **Caption 002**. Check conjuncts, vowel signs and punctuation in the comp viewer.
2. Change to one word per line and one line per caption. Choose a different color and position and click **Update captions**. Expect three layers total. Undo once to return to the original pair. Captions use 10% safe margins and shrink uniformly only when needed.
3. Try **Playhead** in a fresh comp. Move the playhead after creation, then update. The original timing start should hold. Check trimming at comp end and expand **Skipped** for invalid, overlapping, out-of-order, subframe or out-of-range entries.
4. Each comp has one managed set. Update uses the current transcript, reuses matching layers and removes surplus generated layers. Keep the GOAT FX tag in their comments. After panel reload, paste or import the transcript again before updating. The separate Captions workspace remains independent.

### ClipDrop → Auto Captions → Align Words

On this Mac, stable-ts and Whisper turbo run locally in a separate CPU process only when requested. The worker uses the installed ffmpeg and AE's aerender with the AIFF 48kHz output template. Reinstalling the CEP bundle alone does not install Python or the model on another Mac.

1. Open a uniquely named 30-second comp with audible speech. Save the project. Choose **Comp start** and paste the exact plain transcript, including Nepali and English. **Playhead** instead uses audio from the current frame to the end.
2. Click **Align Words**. Try **Cancel** during progress and confirm the original transcript remains. Run again to completion. Check the editable seconds against the audio at the beginning, middle and end.
3. **Review words** highlights timings for scores under 60%, ambiguous splits, overlaps or invalid durations. Scores are estimates. Correct the times before clicking **Create captions**. Verify the words and timing, then undo once to remove the generated batch.
4. The report shows elapsed time including rendering, the largest single process peak RSS among the worker and its children, and system swap before and after. Other apps can change swap. A rise of 512 MiB triggers a warning. If AE stalls, cancel and consider a smaller model.

To uninstall the alignment runtime, close the panel after the job ends. In Finder use Go to Folder and open `~/Library/Application Support/GOAT FX/`. Move only `AlignWords` to Trash and empty it to reclaim space. This removes the isolated Python, packages, caches and weights. The panel controls remain and timed transcript import still works.
