# Master Export

Open **Window → Extensions → GOAT FX → Master Export**. Select a uniquely named composition and save the project. Click **Refresh source** after editing or switching comps. The default export writes H.264 next to the project, then reveals it in Finder. Keep GOAT FX open during export.

**Advanced** contains codec, scaling, frame rate, audio, range, destination, AE templates and preset controls. Choose a different folder if the project directory is read-only. Allow room for both a full-resolution temporary QuickTime movie and the final output. Audio-only deliveries also use this intermediate.

- The dashed frame represents the source. The solid frame represents the output. Fit adds borders, Fill centers and crops, and Stretch changes the proportions.
- Custom range counts from zero at the start of the comp. At 24 fps, frames 0 through 23 use start 0 and end 24. The displayed AE start frame is added automatically.
- Patterns accept `{comp}`, `{size}`, `{codec}` and `{date}` (UTC). Versions start at `_v02`. Sequences get a dedicated folder and start at frame 000001.
- Saved presets include the destination and template names. Settings are local to this CEP installation. Switching presets reloads their saved settings.
- Bitrate estimates use target video and audio rates. Encoder behavior, short clips and container overhead can change the final size.

## One-time template setup

Ordinary movies use the installed **Best Settings** and **High Quality** templates. If your AE uses other names, enter the exact names under Advanced. Use full resolution, comp frame rate, no skipped frames, no resize or crop, QuickTime and automatic audio. For motion blur, frame blending and project color management, configure the corresponding AE templates.

For transparency, open **Edit → Templates → Output Module** in AE. Create **GOAT Straight** using QuickTime, ProRes 4444, RGB + Alpha, Straight (Unmatted), with audio on Auto. Save the template before exporting. The intermediate must always be straight. GOAT FX checks for an alpha channel and can premultiply it against black during encoding. Channel presence cannot establish the input matte interpretation. The background warning checks layer size and scale. Masks, effects, position and animation can change actual coverage.

## Limits and alternatives

[AE output modules](https://ae-scripting.docsforadobe.dev/renderqueue/outputmodule/) expose format for reading and support applying templates. [Adobe's command-line renderer](https://helpx.adobe.com/after-effects/desktop/render-and-export/automate-rendering/automated-rendering-network-rendering.html) uses the saved project. GOAT FX does not save the project or start the interactive queue. It expects the standard macOS AE installation path and FFmpeg plus ffprobe in /opt/homebrew/bin or /usr/local/bin.

FFmpeg encodes the delivery file. MP4 uses 8-bit 4:2:0 with a BT.709 matrix. This does not convert an arbitrary project color profile to Rec.709. Frame rate changes repeat or drop frames. PNG and TIFF support 8 or 16 bits per channel. Increasing output precision cannot restore detail lost in the intermediate. Use AE's native Render Queue for scene-linear EXR, HDR, exact color workflows or true high-depth masters. Use Media Encoder for delivery codecs missing from the local FFmpeg build. Use Finder sharing for phone delivery.

## Live verification

1. Save a two-second comp containing animated text and audio. Export the Web preset twice. Confirm playback, audio and a separate _v02 file.
2. Select a one-second work area, save and refresh. Choose Vertical, Work area and Fill. Confirm a centered 1080 × 1920 crop lasting one second.
3. Set up GOAT Straight. Hide the background, save and refresh. Choose Overlay, export and re-import over a colored solid. Check transparency and edges. Try PNG for a numbered sequence.
4. Save a named preset, reopen the panel and confirm it returns. Cancel a long export and verify previous exports remain intact.
