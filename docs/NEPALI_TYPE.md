# Type Nepali

Open GOAT FX → Type Nepali. Type Roman Nepali or paste Devanagari. Review the spelling before creating text. The offline dictionary and phonetic rules approximate informal spelling. Changing the input regenerates the preview. Finish typing before making manual corrections.

- **Preeti** copies legacy keystrokes. Select the Preeti font wherever you paste them. Layer creation requires an installed Preeti font, which is not distributed with GOAT FX.
- **Unicode** keeps Devanagari characters. For layers, the panel checks for Devanagari Sangam MN, Devanagari MT, Noto Sans Devanagari, Kohinoor Devanagari or Mangal.
- **Load selected text** reads each eligible layer separately. Review the drafts and apply once. This sets one font across each layer. Already encoded Preeti, locked layers and animated Source Text are skipped.
- **Captions** supports both Nepali outputs for timed SRT and script drafts. Set the output before importing, review each cue and create the layers. SRT export keeps Unicode for compatibility.

## Check in After Effects

1. Restart After Effects and open Window → Extensions → GOAT FX. Open a composition.
2. Type `mero naam anjal ho`. Check for **मेरो नाम अन्जल हो**. Select the alternate spelling for Anjal, then edit the preview by hand.
3. Try `namaste`. Copy Preeti and paste into a Preeti text layer. Verify **नमस्ते**. Create a layer in each mode and check centering, font, and Undo. Without Preeti, its create action should stop before adding a layer.
4. Select Roman layers reading `nepal` and `mero`, plus a locked layer. Load, review and apply. Check **नेपाल** and **मेरो**, verify the locked layer is unchanged and undo once.
5. In Captions choose Nepali · Preeti. Import an SRT, review and create. Compare the timing, check the rendered glyphs for **स्थिति**, **कर्म** and **गर्छु**, and confirm the exported SRT reads as Devanagari.

Run `node --test tests/nepali.test.cjs` and `node tests/nepali-browser.cjs` after building. These use a simulated AE host. The [Preeti keyboard chart](https://unicode.bhusal-bibek.com.np/preeti-keyboard-layout.html) documents the character assignments used for the encoder.
