# Transitions

Open **Presets → Transitions** or the **Transitions** shortcut in Universal Motion. Move the playhead to the first frame of the incoming shot, or anywhere within a shot. Choose a card, set the duration (4–120 frames, or 4–40 per still for Flash Slide), then click Apply. No layer selection or overlap is required.

A new top layer carries a **CUT** marker at the playhead. Its interval shifts inward near the composition edges and shortens if the composition is shorter than the requested duration. Original audio and clip timing stay in place. Undo once to remove the application and its generated resources.

## Adjust timing in the timeline

On the new layer in the **main composition**, drag the left edge to change the lead-in or the right edge to change the finish. Drag the **CUT** layer marker between them to move the animation’s midpoint. Push Frame reaches half its travel there, Cross Dissolve reaches half opacity, and Zoom, Dip and Blur peak there. The animation eases continuously through CUT and still starts and ends at the layer edges.

For Push Frame and Cross Dissolve, the playhead at application sets the source split. Trim the transition, move CUT, or slide the layer to align CUT with the edit. As long as the layer covers the original edit, the two shots stay anchored to that edit. Moving the layer completely away shifts the source split by the layer’s time offset. The expressions follow the visible layer interval and keep source playback at normal speed. If CUT is deleted or outside the trimmed interval, the midpoint is used.

Changing a nested composition’s duration alone does not trim its layer in the main timeline. Replace transitions created with earlier timing expressions or fixed keys once to pick up this behavior. Make each Push Frame or Cross Dissolve with Apply so its nested expressions reference its own layer. Keep composition names unique.

| Transition | Playhead result |
| --- | --- |
| Cross Dissolve | The incoming scene fades over the outgoing scene. |
| Push Frame | Two views of the scene move one frame width or height. |
| Dip to Black | An adjustment layer applies Tint, peaking at black. |
| Zoom In | A scene copy scales to 135% and settles. |
| Blur | An adjustment layer applies Gaussian Blur, peaking at 45. |
| Flash Slide | Two or three frozen close-ups slide into place with a flash and grain. |
| Shutter Blur | Vertical streaks in the highlights jump in steps with color separation and a brief flash. |
| Film Burn | A grainy amber negative flares into the incoming clip. |

Blur and Dip to Black follow edits below them. The other six copy the composition’s layer stack at application time. Reapply after changing the original edit. Push Frame and Cross Dissolve put two instances of that copy inside a transition precomp. One holds the last outgoing frame after the cut, the other holds the first incoming frame before it. Double-click the transition layer to edit their keys. Use full-frame footage because transparent regions can reveal the original timeline underneath.

Select **Push Frame** to reveal its controls. The arrows point in the direction both shots travel. Left is the default, so the incoming shot enters from the right. **Blur** adds Gaussian Blur to both layers, peaking near the midpoint and returning to zero. **Fade in** sets how much of the incoming opacity to remove at the start. At 100% it starts transparent and fades to its original opacity. Both sliders default to Off. Click the illustration above the arrows to replay.

## Flash Slide

Move the playhead to the center of the sequence. Choose **2 stills** or **3 stills**, then set **Frames per still**. The default is three 10-frame shots, 145% detail zoom and Noise at 40. Each shot samples the middle of its own time slot in a copy of the composition. The panel plays a silent illustration on selection or replay.

The new precomp has its own 360° shutter and motion blur. Each detail uses Position, Lumetri Exposure and Highlights with matching ease-out timing. The last shot flashes and fades into the live edit. Double-click the layer to adjust the frozen frames with Time Remap or reframe individual shots with Position and Scale. Trim the top layer or drag CUT to retime the sequence and sound cues together. The stills stay frozen at their original source frames.

**Shutter + printer sounds** adds the two bundled WAV files as editable audio layers. The source video copies are muted so the original timeline audio plays once. Turn sounds off before applying to skip both imports. When moving a project to another computer, collect the sound files with the other footage.

To check in AE, apply over moving footage. Verify the three different details and a shutter at each change, then check the printer sound and final flash. Move CUT, extend both edges, and undo once. Repeat with two stills and sounds off.

## Shutter Blur and Film Burn

Select a preset to see the silent preview. Position the playhead at the first incoming frame and apply. Both effects use a single editable precomp. Double-click it to adjust individual effects. The CUT marker moves the effect peak and sound together. Source playback follows the main timeline while the effect stretches with the layer.

- **Shutter Blur** defaults to 20 frames with 10 on either side of CUT. Directional Blur uses Hold keys every two frames and peaks at 100. Adjust Blur length up to 200. The glow is screened over the scene, with Luma Key when available, separated red and blue highlights, and a short brightness flash.
- **Film Burn** defaults to six frames. Three outgoing frames use a reversed Tritone palette and Noise at 30. A moving radial gradient on Screen peaks at CUT and clears over the incoming frames. Adjust Grain from 0 to 100.
- Disable **Vinyl whoosh** or **Film burn sound** to skip the bundled sound effect. The recording was silent. These are original synthesized cues, independent of the source audio. Keep the WAV files with the project when collecting footage.

Check the default frame patterns in After Effects by stepping across a cut, then extend the edges and drag CUT off center. Confirm the transition stays over the same footage. Undo once after each test.

## Optional direct editing

Flash Slide, Shutter Blur and Film Burn use the playhead only. For the other five presets, check **Edit two selected layers directly** to write keys to two visible, unlocked, unparented 2D shots instead. The earlier in-point goes first. If tied, the lower layer goes first. Push Frame and Cross Dissolve center within the overlap and require at least the chosen duration of shared footage. The other effects require the shots to meet at a cut. Existing keys or expressions on the affected transforms block direct edits.

## After Effects check

Deselect everything, put the playhead at a hard cut and apply Push Frame. Extend the left edge eight frames, drag CUT five frames earlier, slide the entire layer five frames later to align CUT with the edit again, and extend the left edge three more frames. Scrub through the transition. Both shots should remain visible at CUT and the push should finish smoothly. Verify the original clips and audio timing. Undo once. Repeat inside one clip with Blur, then try an application near the start or end of the composition.

## Adding a preset

Register the preset in `src/lib/transition-data.js` with its source type. Use `adjustment` for effects on the live composition, `scene` for one composition copy, `shots` for a held outgoing and incoming pair, or `sequence` for retimed precomps. Add the animated properties in `planPlayheadPreset` using the supplied time window. The shared application code creates the layers, links all planned keys to CUT and the layer edges, and handles cleanup on failure. Keep source sampling independent of the animation curve.

After building, run `node --test tests/transitions.test.cjs`. The recording-based check automatically exercises every catalog entry in both drag directions. Check the rendered result in After Effects as well.
