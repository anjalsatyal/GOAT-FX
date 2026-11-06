# YouTube Downloader

CEP workspace for fetching metadata, downloading MP4 video or MP3 audio, and importing it at the current playhead. Uses the existing encoded bridge and shared undo wrapper. The legacy ScriptUI panel does not expose this feature.

## Install

Install current yt-dlp and FFmpeg. On macOS with Homebrew: `brew install yt-dlp ffmpeg`. On Windows, install the official executables and add their directories to PATH. Restart After Effects after changing PATH. macOS detection also checks `/opt/homebrew/bin` and `/usr/local/bin`, since GUI applications may not inherit terminal PATH.

Optional bundles go in `cep/bin/<platform>/<arch>/` or `cep/bin/`; see `cep/bin/README.txt`. No executables are shipped in this change. Build with `npm run build`, then install with `bash install-cep.sh` without sudo. Restart After Effects and open Window → Extensions → BokaChoda → YouTube Downloader. Node integration requires the updated manifest.

The Update yt-dlp button runs `yt-dlp -U`. Package-manager installations may reject self-update; use `brew upgrade yt-dlp` or your installation's package manager instead. Current YouTube extraction may also require a supported JavaScript runtime/EJS setup; follow the official yt-dlp guidance if the status reports this requirement.

Official references: https://github.com/yt-dlp/yt-dlp#installation and https://github.com/yt-dlp/yt-dlp/wiki/EJS

## Behavior and assumptions

- Save the AE project before downloading. Outputs go beside it in `BokaChoda/Video` or `BokaChoda/Audio`; no fallback folder is used.
- Quality rows list available resolutions, fps and source containers. A resolution is a maximum-height selection, as requested; fps/container labels describe available sources rather than forcing an exact format ID. All audio outputs are MP3; a selected bitrate requests that MP3 bitrate.
- Video + Audio uses `bv*+ba/b` or its maximum-height equivalent. Video only uses `bv` (strictly no audio). Before saving/importing, FFmpeg converts video to H.264 8-bit 4:2:0 MP4 and optional audio to AAC. This avoids importing unsupported source codecs merely wrapped in MP4. Conversion takes extra time and re-encodes video at CRF 18; cancel also stops this stage.
- Video layers are centered and uniformly scaled to fit inside the active comp, accounting for source and comp pixel aspect ratios. Portrait, landscape, square and 4K comps are supported; differing aspect ratios leave empty space without stretching or cropping. Audio layers skip visual fitting. Comp timing and duration remain unchanged.
- Titles are displayed as Unicode text; output names use yt-dlp's restricted filename template. Repeat downloads get numeric suffixes and never overwrite existing outputs. Staging files are removed after normal completion, errors, or cancellation; a force-quit can leave a hidden `.download-*` folder.
- Playhead and active comp are sampled when import begins after download. A project-path change blocks automatic import and reports the saved file location. No active comp means project-bin import only. The checkbox OFF means save only, with no AE import.
- Cancel stops the running yt-dlp/ffmpeg process tree. Panel Reload is blocked during work; closing the panel requests cancellation. Once import begins, its short host operation completes normally.
- No playlists or authentication/cookie handling. Use an individual publicly accessible video URL. Errors include missing tools, restricted/private videos and network failures.

## Manual test checklist

1. Save a project; set its active comp playhead to 4.25 seconds. Fetch a public video with 1080p available. Verify title, thumbnail, duration, default Best, and listed qualities. Choose Video + Audio / 1080p; download. Confirm MP4 under `BokaChoda/Video`, footage under the BokaChoda project bin, selected layer at 4.25 seconds, audio present, and one Undo removes the import/layer.
2. Download Video only / 720p. Verify no audio stream and timeline placement at the playhead.
3. Download Audio only / Best, then a listed bitrate. Verify MP3 under `BokaChoda/Audio`, audio-only layers and exact playhead placement.
4. Try an unsaved project. Download must ask to save and create no output folders.
5. With a saved project and no active comp, download. Verify project-bin import and the explicit no-active-composition message.
6. Use a title with quotes, punctuation, emoji or non-Latin characters and a project folder with spaces/non-ASCII. Verify safe filename, readable metadata and successful import. Repeat the same download; verify suffix and unchanged first file.
7. Turn off Import to timeline; verify only the file is saved. Switch projects during a download; verify no import into the new project.
8. Cancel a large download and during merging; verify no imported partial file, no lingering yt-dlp/ffmpeg, and a subsequent download works. Navigate away/back while downloading; progress and controls must persist.
9. Try a non-YouTube URL, private/age-restricted video, playlist-only URL, disconnected network, missing tools, and Update yt-dlp. Verify clear feedback and responsive UI.

## Automated validation

`npm run build`, `npm run lint`, `npm test`, and `node tests/youtube-browser.cjs`. Tests use spawned local executable fixtures and mocked AE APIs; they do not download YouTube media or prove real AE codec support.
