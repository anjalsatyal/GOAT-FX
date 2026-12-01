# Video Downloader

CEP workspace for YouTube videos, Instagram Reels, and TikTok videos: fetching metadata, downloading MP4 video or MP3 audio, and importing it at the current playhead. Uses the existing encoded bridge and shared undo wrapper. The legacy ScriptUI panel does not expose this feature.

## Install

Install current yt-dlp and FFmpeg. On macOS with Homebrew: `brew install yt-dlp ffmpeg`. On Windows, install the official executables and add their directories to PATH. Restart After Effects after changing PATH. macOS detection also checks `/opt/homebrew/bin` and `/usr/local/bin`, since GUI applications may not inherit terminal PATH.

Optional bundles go in `cep/bin/<platform>/<arch>/` or `cep/bin/`; see `cep/bin/README.txt`. No executables are shipped in this change. Build with `npm run build`, then install with `bash install-cep.sh` without sudo. Restart After Effects and open Window → Extensions → EDIT SUITE → Video Downloader. Node integration requires the updated manifest.

The Update yt-dlp button runs `yt-dlp -U`. Package-manager installations may reject self-update; use `brew upgrade yt-dlp` or your installation's package manager instead. Current YouTube extraction may also require a supported JavaScript runtime/EJS setup; follow the official yt-dlp guidance if the status reports this requirement.

Official references: https://github.com/yt-dlp/yt-dlp#installation and https://github.com/yt-dlp/yt-dlp/wiki/EJS

## Behavior and assumptions

- **Trim clip** is Off by default: download the entire video. After Fetch Info, turn it On and enter Start time and End time as seconds, MM:SS, or HH:MM:SS (fractional seconds supported). The selected duration appears below. Start must be zero or later, end must follow start and cannot exceed the source duration. Trimming requires a known, finite video duration; live streams cannot be trimmed here. Turning it Off ignores the entered range. Fetching a new video resets it to Off. Applies to all three download modes. yt-dlp requests the selected section through FFmpeg with keyframes at the cut boundaries; some sources may still transfer additional data. Clip filenames include the requested time range.
- Save the AE project before downloading. Outputs go beside it in `EDIT SUITE/Video` or `EDIT SUITE/Audio`; no fallback folder is used.
- Quality rows list available resolutions, fps and source containers. A resolution is a maximum-height selection, as requested; fps/container labels describe available sources rather than forcing an exact format ID. All audio outputs are MP3; a selected bitrate requests that MP3 bitrate.
- Video + Audio uses `bv*+ba/b` or its maximum-height equivalent. Video only uses `bv/b` (or its maximum-height equivalent); FFmpeg strips audio even when a service supplies only combined streams. Before saving/importing, FFmpeg converts video to H.264 8-bit 4:2:0 MP4 and optional audio to AAC. This avoids importing unsupported source codecs merely wrapped in MP4. Conversion takes extra time and re-encodes video at CRF 18; cancel also stops this stage.
- Video layers are centered and uniformly scaled to fit inside the active comp, accounting for source and comp pixel aspect ratios. Portrait, landscape, square and 4K comps are supported; differing aspect ratios leave empty space without stretching or cropping. Audio layers skip visual fitting. Comp timing and duration remain unchanged.
- Titles are displayed as Unicode text; output names use yt-dlp's restricted filename template. Repeat downloads get numeric suffixes and never overwrite existing outputs. Staging files are removed after normal completion, errors, or cancellation; a force-quit can leave a hidden `.download-*` folder.
- Playhead and active comp are sampled when import begins after download. A project-path change blocks automatic import and reports the saved file location. No active comp means project-bin import only. The checkbox OFF means save only, with no AE import.
- Cancel stops the running yt-dlp/ffmpeg process tree. Panel Reload is blocked during work; closing the panel requests cancellation. Once import begins, its short host operation completes normally.
- No playlists or authentication/cookie handling. Use an individual publicly accessible YouTube video, Instagram Reel, or TikTok video URL. Instagram video posts at `/p/`, `/reel/`, `/reels/`, `/share/reel/` and TikTok `@user/video`, `/t/`, `vm.tiktok.com`, and `vt.tiktok.com` links are accepted. Profiles, stories, and multi-item posts are excluded. Errors include missing tools, restricted/private videos and network failures.

## Manual test checklist

1. Save a project; set its active comp playhead to 4.25 seconds. Fetch a public video with 1080p available. Verify title, thumbnail, duration, default Best, and listed qualities. Choose Video + Audio / 1080p; download. Confirm MP4 under `EDIT SUITE/Video`, footage under the EDIT SUITE project bin, selected layer at 4.25 seconds, audio present, and one Undo removes the import/layer.
2. Download Video only / 720p. Verify no audio stream and timeline placement at the playhead.
3. Download Audio only / Best, then a listed bitrate. Verify MP3 under `EDIT SUITE/Audio`, audio-only layers and exact playhead placement.
4. Fetch a video longer than 25 seconds. Verify Trim clip is Off and the entire video downloads. Turn it On, enter 0:10 to 0:25, and check the 15-second selection summary. Download in each mode and verify the saved clip begins at the requested content and is approximately 15 seconds long; check audio sync and timeline placement. Try end before start and end beyond the video length: download must be blocked with clear feedback. Turn it Off and confirm full length again. Fetch another URL and verify trimming resets to Off.
5. Try an unsaved project. Download must ask to save and create no output folders.
6. With a saved project and no active comp, download. Verify project-bin import and the explicit no-active-composition message.
7. Use a title with quotes, punctuation, emoji or non-Latin characters and a project folder with spaces/non-ASCII. Verify safe filename, readable metadata and successful import. Repeat the same download; verify suffix and unchanged first file.
8. Turn off Import to timeline; verify only the file is saved. Switch projects during a download; verify no import into the new project.
9. Cancel a large download and during merging; verify no imported partial file, no lingering yt-dlp/ffmpeg, and a subsequent download works. Navigate away/back while downloading; progress and controls must persist.
10. Try an unsupported-site URL, private/age-restricted video, playlist-only URL, disconnected network, missing tools, and Update yt-dlp. Verify clear feedback and responsive UI.

## Automated validation

`npm run build`, `npm run lint`, `npm test`, and `node tests/youtube-browser.cjs`. Tests use spawned local executable fixtures and mocked AE APIs; they do not download YouTube media or prove real AE codec support.

11. Fetch a public Instagram video post (`/p/`), a Reel, and a public TikTok video (including a `vm.tiktok.com` share link). Check metadata and available qualities, then download each with Video + Audio. Verify H.264/AAC MP4, project-bin import and centered fit at a nonzero playhead. Repeat Video only and verify silence; repeat Audio only and verify MP3. Test a login-required post and a profile URL for clear errors.

Site support is provided by yt-dlp and can change when platforms change: https://github.com/yt-dlp/yt-dlp/blob/master/supportedsites.md. No browser cookies are read and no accounts are connected. Automated tests cover validation and media processing; real social-service access still needs a public-link manual test.
