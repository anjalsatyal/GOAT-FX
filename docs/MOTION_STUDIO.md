# Universal Motion

Open **Universal Motion** directly or from Animate. Its [Transitions](TRANSITIONS.md) shortcut opens the shared two-shot gallery.

## Universal Motion

Select visual layers, open Universal Motion, choose one of ten categories and its eight variations, then Apply Motion. Search spans all 80 presets but displays at most eight cards per page. Favorites and recently used presets are stored locally in the panel. Cards, the Variation selector, and global search select the same preset definitions.

Supported targets are images/logos, video, text, shapes, solids, adjustment layers, and precomps. Cameras, lights, nulls, and audio-only layers are rejected. Locked layers are skipped with a notice; other invalid selections fail preflight before changes begin. Native effects on adjustment layers affect layers below them according to AE's normal adjustment-layer behavior.

- Duration is seconds. The engine samples each authored curve into up to 33 native keys per property per segment and uses temporal Bezier easing with sampled tangents. There are no new expressions or controllers.
- Intensity scales displacement, scale, rotation and treatment strength. Direction overrides the authored travel vector for presets that move. Easing overrides the authored timing; Overshoot appears for compatible timing curves.
- Motion is relative to the original transform sampled at the start of each segment. Anchor points, source text, parenting and source dimensions stay unchanged. Parent-space movement is explicitly reported. Scale retains its existing aspect ratio except the deliberately nonuniform squash/rubber-band treatments.
- Entrance begins at the playhead or layer in-point plus Delay + Start offset + Stagger. Exit uses that same playhead start, or ends at the layer out-point minus Delay + Start offset + Stagger when Layer edges is selected. Entrance + Exit uses the entrance calculation and an exit ending at the out-point minus Delay + Stagger. The windows may not overlap.
- Stagger follows the layer stack from top to bottom, after skipping locked layers. All windows must fit inside the visible layer and composition range.
- Reverse reverses the animation trajectory in time. It can therefore turn an entrance into an exit without changing its scheduled window.
- Compatible float, pendulum, wobble and rubber-band presets expose finite Loop mode and a cycle count. Each cycle returns to its baseline. It is baked, editable animation rather than an indefinite expression.
- 3D presets enable the layer's 3D switch, preserve its existing orientation, and animate native X/Y rotation or Z Position. In compositions with cameras, enabling 3D may change the apparent placement. Review those shots in AE.
- Motion Blur sets the selected layer switches; enabling it also enables the composition switch. Turning it off does not disable blur for other layers.
- Blur, mosaic, channel fringing, lens distortion and brightness treatments use built-in effects. RGB treatments use Channel Blur, not duplicated color layers. Unsupported native effects produce an explicit error.

Existing expressions on affected properties and keys inside any affected time range are protected. Keys outside those windows are retained; interpolation connecting old and newly inserted keys can naturally change between them. Repeat application into the same window is rejected. Undo the prior application or select a clear range. Effects are reused by their GoatFX-owned names; changed static settings on an already-used effect are rejected instead of altering earlier treatments.
