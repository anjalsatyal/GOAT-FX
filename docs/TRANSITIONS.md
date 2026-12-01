# Transitions

Open **Presets → Transitions**. The 27 presets retain their native transforms, masks and effects. The gallery uses the EDIT SUITE goat logo as white on black and black on white. Inputs alternate between preview loops so the next loop starts from the preceding final image. Previews never create AE resources.

## Select and Apply

1. Open the composition you want to transition. The default **Whole composition** mode includes text, shapes, backgrounds, footage, cameras and existing animation. No selection, adjoining footage pair or matching edit boundary is required.
2. Put the playhead exactly where you want the transition's peak/handoff. It can be inside a scene and outside the work area, provided the transition fits within the composition duration.
3. Click a transition preview. An **Apply** button appears on that selected card; other cards have no Apply button.
4. Optionally choose duration (0.08–10 seconds), strength, direction or accent color in the selected style settings. Duration rounds to composition frames with at least three frames. **Check source** reports the active source mode and peak without making changes.
5. Click **Apply**. One precomposed transition clip appears above the original scene layers. Its **CUT** layer marker is at the exact playhead time, including subframe times. The playhead determines the peak; a source edit is not required.

The preview and native engine share normalized motion, reveal geometry and peak timing. The logo studies show the style; actual AE effect sampling, color management, feathering and lens/luminance processing still require viewing the result in AE.

## Move the peak and change length

The **CUT** tag is a native AE layer marker, like the marker in the timeline reference. Drag that tag left/right inside the generated clip to move the peak. The clip's Time Remap expression follows the marker automatically. It does not reference a master comp or layer name, so renaming the clip or composition does not break it.

Drag the clip's left or right layer edge to shorten or extend it. Timing recalculates from the current in/out points, and CUT remains the peak. Drag the whole clip to move it together with its marker. Keep CUT inside the clip with at least a frame on either side. A missing marker falls back to the clip center; a marker dragged beyond a trimmed edge is clamped to the visible range.

Duration/marker changes retime the generated transition and its copied picture together. Original media, transforms, keyframes, trim points and audio stay unchanged. Very short trims cannot display separate start, peak and finish frames. To adjust style/strength after application, edit the generated native resources, or remove and reapply the transition.

## Composition snapshot and resources

Whole composition mode duplicates the complete composition into a private scene snapshot before adding the transition. Parenting, local expressions, masks, keyframes, cameras and locked layers stay intact. Previous generated transition overlays are excluded from that snapshot. The outgoing state plays up to the frame before CUT and holds; the incoming state holds its CUT frame until the hand-off, then plays forward. This gives every preset a complete scene before and after the peak, even when there is no two-footage edit.

Only one generated precomp layer is added to the master timeline. Original scene layers, their audio and their in/out points stay unchanged. The new precomp is silent. If the scene uses Solo, the generated clip also participates in Solo while the original flags stay unchanged. Scene transparency is flattened against the composition background during the transition.

A snapshot is a copy: after changing source text, footage or animation, remove and reapply the transition to refresh it. Its private folder contains the scene snapshot, A/B wrapper comps and the transition comp. Peak/duration edits retime this captured picture and the transition effects together.

**Selected shot pair** remains available under **More options & clip timing → Transition source** for isolated footage work. Only that optional mode requires ordinary adjoining 2D footage/precomp layers with Normal blending and 100% speed, and applies the footage-handle setting. Whole composition is the default and does not use that restriction.

Select the generated clip and click **Remove selected transition** to remove it and private unused resources. Reused generated comps are retained. **Cmd+Z** once undoes application. Old transitions retain their original source mode; remove/reapply them to use the complete-scene workflow.

## AE verification

Automated tests mock AE. Verify native rendering and timeline gestures in a duplicate project:

1. Open a layered text/background composition, place the playhead inside a scene (for example 6.5 seconds), choose **Punch Zoom**, and click **Apply** without selecting layers. CUT must sit exactly under the playhead; inspect its first, peak and final frames.
2. Drag CUT off-center. Check the strongest zoom/blur or flash stays on CUT, with both ends clean.
3. Trim both edges independently, extend the clip, and move the whole clip. Check the animation still follows the marker without blank frames at the ends. Original audio and layers must remain unchanged.
4. Test portrait/landscape at 24/30/60 fps and 1080p/4K, all 27 styles, full-scene snapshots and optional isolated shot-pair handles.
5. Undo, redo, remove and reapply. Try empty compositions, composition-edge timing and overlapping transitions; expect no partial generated resources.

## Light Flashes

Choose **Light Flashes** in the Transitions category selector. It contains seven new treatments plus the existing Flash Cut, Light Leak and Film Burn:

- White Burst: a sharp full-frame pulse.
- Golden Bloom: an expanding amber halo and central flash.
- Ice Flash: a cyan wash and off-center bloom.
- Double Flash: two pulses on either side of CUT.
- Triple Strobe: three short pulses across the transition.
- Anamorphic Flare: a horizontal streak and central halo.
- Prism Flash: moving pink, violet and cyan blooms.

Duration and Strength apply to all seven; Accent color controls the neutral flash components. Fixed warm, cool and prism tints retain each treatment's character. Native output uses editable Screen-blended shape layers, opacity expressions and feathered masks. The pulse envelopes and geometry are shared with the logo previews; Canvas gradients illustrate AE's mask feathering. Source layers and audio follow the existing preservation and undo workflow.

In After Effects, test each new style in a short composition: place the playhead away from the edges, Apply, scrub across CUT, then Undo. Check the clean first/last frames, distinct pulse patterns, feathering in portrait and landscape, and editable generated shape layers. Double Flash peaks before/after CUT; Triple Strobe has three peaks. Native rendering still requires this manual AE check.

## Intensity

Newly applied transitions use a 2× intensity boost at the same Strength setting: motion, blur, distortion, light overlays and digital effects are stronger. Fades and simple reveals use a steeper hand-off while keeping the selected duration and CUT timing. Opacity stops at 100%. Existing applied transitions retain their original expressions; remove and reapply to use the stronger treatment.
