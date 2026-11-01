# Transitions

Open **Presets → Transitions**. The 20 presets retain their native transforms, masks and effects. The gallery uses the BokaChoda goat logo as white on black and black on white. Inputs alternate between preview loops so the next loop starts from the preceding final image. Previews never create AE resources.

## Select and Apply

1. Put two adjacent footage/precomp layers at an edit. Keep titles above the pair. Apply detects these shots automatically with no selection or with one shot selected. Selecting two shots explicitly overrides detection; ambiguous stacked edits require an explicit pair.
2. Put the playhead exactly where you want the transition's peak/handoff.
3. Click a transition preview. An **Apply** button appears on that selected card; other cards have no Apply button.
4. Optionally choose duration (0.08–10 seconds), strength, direction or accent color in the selected style settings. Duration rounds to composition frames with at least three frames. **Check shots** checks footage handles without making changes.
5. Click **Apply**. One precomposed transition clip appears above the selected pair. Its **CUT** layer marker is at the exact playhead time, including subframe times. The source edit no longer determines the animation peak.

The preview and native engine share normalized motion, reveal geometry and peak timing. The logo studies show the style; actual AE effect sampling, color management, feathering and lens/luminance processing still require viewing the result in AE.

## Move the peak and change length

The **CUT** tag is a native AE layer marker, like the marker in the timeline reference. Drag that tag left/right inside the generated clip to move the peak. The clip's Time Remap expression follows the marker automatically. It does not reference a master comp or layer name, so renaming the clip or composition does not break it.

Drag the clip's left or right layer edge to shorten or extend it. Timing recalculates from the current in/out points, and CUT remains the peak. Drag the whole clip to move it together with its marker. Keep CUT inside the clip with at least a frame on either side. A missing marker falls back to the clip center; a marker dragged beyond a trimmed edge is clamped to the visible range.

Duration/marker changes retime the generated transition and its copied picture together. Original media, transforms, keyframes, trim points and audio stay unchanged. Very short trims cannot display separate start, peak and finish frames. To adjust style/strength after application, edit the generated native resources, or remove and reapply the transition.

## Footage and resources

Use enabled, opaque, full-frame **2D footage or precomps** with Normal blending and 100% speed. Precompose parenting, expressions, layer-control dependencies, track mattes, 3D, collapse transformations and existing retiming first. Locked or missing sources are rejected before resource creation. Existing ordinary effects, masks and keyframes are copied; their originals are not edited.

The transition window must fit in the composition and combined selected-shot range. Short footage can use held edge frames, reported by the panel; **Require extra footage** rejects insufficient source handles. The generated picture is flattened against the composition background. Original clip audio remains on the source layers; no audio crossfade or speed ramp is applied.

Each application creates a private project folder, A and B shot comps, one transition comp and its overlay layer. Copies and the overlay are silent. Titles above the pair stay above the transition. A transition overlapping the requested window blocks another application.

Select the generated clip and click **Remove selected transition** to remove it and private unused resources. Reused generated comps are retained. **Cmd+Z** once undoes application. Old transitions keep their old timing; remove/reapply them to get the editable CUT marker.

## AE verification

Automated tests mock AE. Verify native rendering and timeline gestures in a duplicate project:

1. Select an adjacent pair, place the playhead at the edit, choose **Punch Zoom**, and click **Apply**. CUT must sit exactly under the playhead; inspect its first, peak and final frames.
2. Drag CUT off-center. Check the strongest zoom/blur or flash stays on CUT, with both ends clean.
3. Trim both edges independently, extend the clip, and move the whole clip. Check the animation still follows the marker without blank frames at the ends. Original audio and layers must remain unchanged.
4. Test portrait/landscape at 24/30/60 fps and 1080p/4K, all 20 styles, genuine footage handles and edge holds.
5. Undo, redo, remove and reapply. Try invalid selection, locked/missing/retimed footage and overlapping transitions; expect no partial generated resources.
