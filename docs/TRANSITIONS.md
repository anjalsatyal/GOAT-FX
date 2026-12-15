# Transitions

Open **Presets → Transitions** or use the **Transitions** shortcut in Universal Motion. Select two visible, unlocked, unparented 2D shots. The earlier in-point goes first. For equal starts, the lower layer goes first. Use full-frame footage, especially for Push Frame.

Choose a card to replay an illustration, set 4–120 frames (default 12), then click Apply. The previews use fixed illustrative timing. The timeline uses the composition frame rate and layer edges. The playhead can be anywhere.

| Transition | Prepare the shots | Editable result |
| --- | --- | --- |
| Cross Dissolve | Overlap by at least the duration | Upper shot fades through Opacity |
| Push Frame | Overlap by at least the duration | Both shots move one frame width or height |
| Dip to Black | Meet at a cut | Tint peaks at black |
| Zoom In | Meet at a cut | Scale reaches 135% of the original at the cut and settles |
| Blur | Meet at a cut | Gaussian Blur peaks at 45 with repeated edges |

Select **Push Frame** to reveal its controls. The arrows point in the direction both shots travel. Left is the default, so the incoming shot enters from the right. **Blur** adds Gaussian Blur to both layers, peaking near the midpoint and returning to zero. **Fade in** sets how much of the incoming opacity to remove at the start. At 100% it starts transparent and fades to its original opacity. Both sliders default to Off. Click the illustration above the arrows to replay.

The overlap effects center in the shared footage. The others split across the cut, with the extra frame on the incoming side for odd durations. Existing transform keys or expressions on properties that would be written block the edit. Clips keep their timing, stacking and audio. Undo once to remove a new application.

To check in After Effects, use two five-second clips. Test each cut effect and undo between tests. Overlap the shots by 12 frames and try the other two at the default duration. Press U to inspect keys and confirm Undo restores the original pair.
