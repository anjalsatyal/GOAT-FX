# Captions — first usable build

This version follows the final constraint: **no local AI model and no paid API calls**. It imports existing SRT timing or prepares script lines for explicit manual timing, then creates editable After Effects text layers. It does not transcribe speech or automatically align a script to audio. No subtitle times are inferred from line length, word count or uniform spacing.

## Use in After Effects

1. Build and install the CEP panel (`npm run build`, `bash install-cep.sh`), then restart AE and open **Window → Extensions → EDIT SUITE → Captions**.
2. In the active composition, choose **Use selected footage** to anchor cue zero at the selected layer's visible beginning. Or place the playhead and choose **Use current playhead**. Imported SRT and manually entered times are relative to that captured origin.
3. Import a timed `.srt` from your existing caption/timing tool, or paste a script with one caption per line and click **Prepare script for manual timing**. Script lines begin with blank start/end fields. Listen in AE and enter the actual spoken times, use each row’s **Start at playhead / End at playhead** buttons, or replace the draft with timed SRT. The playhead buttons capture your explicit positions; they do not analyze speech.
4. Review each caption's wording and start/end seconds. Devanagari is converted with a small deterministic transliteration table; it is approximate Romanized spelling, not a translation or an AI language correction. Existing Romanized Nepali and English remain editable. **Original wording** lets you compare. Adjust names, pronunciation and preferred Nepali spelling yourself.
5. Check **I checked the wording and timing** on every row. Editing a row clears its approval. Delete unnecessary cues.
6. Choose **Clean white**, **Bold yellow**, or **White with black outline**. Click **Create editable captions**. Each reviewed cue becomes a separate, bottom-centered paragraph-text layer with native in/out points. Undo once removes the operation. Your footage is not altered. Inspect wrapping and framing in AE, especially unusually long lines.
7. Use **Export reviewed SRT** to save corrected wording/timing before closing the panel. Export times remain relative to the captured origin. The draft is kept while switching tabs in this panel session, but is not saved to the project or preferences.

Changing the origin clears cue approvals. Changing the active composition or the captured footage's trim/speed before creation blocks stale placement. Repeated Create clicks are disabled after success; Start over begins another set. Text stays editable through AE's normal text tools.

## Current limits

- 1–300 cues per operation; at most 300 characters per cue, with short lines recommended. Cue times must be within the first 10 minutes of the origin and within the visible source/composition range.
- Sequential cues cannot overlap. Times are rounded to the comp's frame grid, and each cue must last at least one frame after rounding.
- Selected-footage origins support ordinary file-backed video/audio layers, including retimed layers, because this version does not decode or interpret the audio. For precomps, use a playhead origin. Timing you import must already describe the final playback.
- No speech processing, external account, provider client, model loader, model download, background worker or network listener is shipped. Captions does not use Node APIs; CEP Node integration is enabled for the separate YouTube Downloader workspace. It does not use a ChatGPT subscription or make API requests.
- An external timing service/tool is needed for **automatic** script-to-speech alignment under the no-local-model constraint. No such provider, credentials or billing have been authorized. Manual/import functionality does not complete automatic alignment.

## Why local alignment was not assumed to solve this

The investigation found actual multilingual alignment candidates, but none was validated on this user's code-switched Nepali/English recording or spelling conventions. Native-language support does not establish accuracy for arbitrary Romanized Nepali.

- [Stable-ts](https://github.com/jianfch/stable-ts) exposes actual supplied-text alignment and a faster-whisper adapter. Its documented setup still requires local models and PyTorch, and the repository says development is paused. It was not installed or used.
- [TorchAudio MMS_FA](https://docs.pytorch.org/audio/stable/generated/torchaudio.pipelines.MMS_FA.html) documents training across 1,130 languages and a noncommercial model license. The [multilingual alignment tutorial](https://docs.pytorch.org/audio/2.3.0/tutorials/forced_alignment_for_multilingual_data_tutorial.html) explains language-specific text normalization/romanization. This does not establish that an arbitrary Romanized script matches code-switched audio reliably.
- The [CTC forced aligner](https://github.com/MahmoudAshraf97/ctc-forced-aligner) also requires a model. Its [default multilingual model](https://huggingface.co/MahmoudAshraf/mms-300m-1130-forced-aligner) is 300M parameters and marked CC-BY-NC-4.0, so it was not adopted for a potentially sellable plugin.

No AI model was downloaded, installed or run. No audio recording was uploaded.

## Validation and AE acceptance

Automated checks exercise transliteration, preserved untimed scripts, SRT parse/export, per-frame timing, review requirements, source-context validation, all three text styles, whole-operation rollback, and provider-free SRT import/edit/create through Chromium with a mocked AE host. Mock tests do not prove native text layout or undo integration in AE.

For an AE smoke test: use a scratch 10-second comp, set the playhead to 1 second, import a two-cue SRT with relative intervals 0–1 and 1.2–2, approve both and create. Expect two editable caption layers at comp intervals 1–2 and 2.2–3 seconds, near the lower center. Undo once. Then prepare an untimed script: confirm every timing field is blank and creation stays disabled until you enter and approve valid times. Try an overlap and a changed source trim: both must be rejected before any layer is added.
