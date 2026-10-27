# Transitions

Open **Presets → Transitions** in the CEP panel. This is a separate collection from the original 20 text animation presets.

The 20 original treatments are Punch Zoom, Pullback Zoom, Whip Pan, Spin Blur, Impact Shake, Soft Defocus, Lens Warp, Ripple Reveal, Digital Glitch, RGB Split, Pixel Break, Light Leak, Film Burn, Flash Cut, Paper Tear, Ink Spread, Split Slide, Circle Reveal, Luma Dissolve, and Smooth Crossfade. Browse Clean, Motion, Digital, Light and Organic categories, or use search.

## Apply

1. Select exactly two footage or precomp layers in an active composition. They must be adjacent in the layer stack, with the outgoing out-point exactly meeting the incoming in-point. Keep titles above the pair. The playhead does not determine the cut.
2. Click a transition card to sketch A → B. Playback and scrubbing use original sample artwork and do not alter the project. The sketch approximates native AE effects, particularly lens warping, luminance, RGB echoes, film burn and light feathering.
3. Choose duration (0.08–2 seconds) and strength where applicable. The default is 0.4 seconds and 35% strength. Direction and accent color appear only for relevant treatments, with less-used options collapsed.
4. Click **Check selected clips** to inspect the detected A/B order, frame count and footage handles. **Apply across cut** repeats all validation against the current selection.
5. Scrub the actual transition in AE. One **Cmd+Z** reverses the complete application.

Durations round to composition frames, with at least two frames. The window is centered on the cut; an odd frame goes on the incoming side. Its first and last rendered frames settle to the original outgoing/incoming images. The window must fit within the visible lengths of the two shots and composition.

## Footage handles and supported shots

Two-shot effects need source material before/after the trimmed cut. **Hold edge frames when needed** clamps copied footage to its first/last valid source frame; the panel reports which shots hold. Choose **Require extra footage** to reject a transition when genuine handles are unavailable. Stills and solids do not need extra moving frames. No audio crossfade or speed ramp is applied.

Use full-frame, opaque, enabled **2D footage/precomps**, Normal blending, 100% speed. Precompose parenting, expressions, layer-control dependencies, track mattes, 3D, collapse transformations and existing time remapping first. Locked, missing, solo, guide, adjustment and null layers are rejected. Existing ordinary masks, effects and keyframes are copied and their originals remain untouched. Check those copies at the extended times around the cut.

The transition temporarily flattens the pair against the composition background. Transparent overlays, interaction with layers beneath the pair, exotic blending and live dependencies should be precomposed to establish a complete shot first. Source compositions stay linked; subsequent edits to source-layer transforms, effects or trim points in the master require removing/reapplying the transition.

## Editable resources and removal

Each application creates a private Project panel folder, an A shot comp, a B shot comp, a transition comp and one overlay layer above the selected pair. The generated comps use the master timeline's time coordinates, so copied keyframe times remain intact. Copies and the overlay have audio disabled; original clip audio is preserved. Titles above the pair remain above the transition.

Native transforms, masks, built-in effects and procedural shapes make the treatments editable. Paper Tear and Film Burn use original procedural edges, not scanned stock textures. RGB Split uses additive red/cyan luminance echoes, not an exact channel-isolation filter. Luma Dissolve uses the outgoing shot as the native Gradient Wipe input. Missing required effects abort and roll back the new resources.

Select the generated overlay and click **Remove selected transition**. Its private unused comps and empty folder are cleaned up; shared or manually changed resources are retained. Original sources and audio remain. An existing transition overlapping the proposed window blocks another application. Remove it before changing style or duration.

## AE test checklist

Automated tests use mocked AE and browser Canvas. Native effect rendering, color management, copy/undo behavior and mask feathering require checks in AE:

1. On a duplicate project, place two opaque footage/precomp shots at a frame-aligned cut with title text above them. Apply each of the 20 styles and inspect the first, middle and final visible transition frames.
2. Test 24/30/60 fps, horizontal/vertical 1080p and 4K. Check spin/whip frame edges, blur, iris coverage, paper/burn edges, luminance reveal and pixel block resolution.
3. Use both genuine source handles and edge holds. Confirm source times and original audio, masks, effects, trim points and keyframes remain intact. Test a source clip with animated Position before applying.
4. Undo immediately with Cmd+Z, then redo. Remove a selected transition and check only its unused generated resources disappear. Reuse a generated comp elsewhere and confirm removal retains it.
5. Try locked, retimed, 3D, expression-driven, non-adjacent, overlapping and gapped shots. Expect a clear message and no partial transition.
