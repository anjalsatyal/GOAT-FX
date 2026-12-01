# Documentary / Explainer

Build and run `bash install-cep.sh`, save your work, then restart After Effects. Open **Window → Extensions → EDIT SUITE → Documentary** (Extensions (Legacy) on some versions). The Presets page also links to this collection. The old Window → EDIT SUITE ScriptUI panel does not contain it.

Choose one of five original layouts:

- **Show a statistic:** count up or down between supplied numbers, with an exact final hold, stationary label and optional source. Advanced formatting supports 0–6 decimal places, Western/Indian/no digit grouping, and prefixes/suffixes. Use plain numbers without separators, up to one trillion in magnitude.
- **Highlight evidence:** enter text with optional explicit line breaks, a phrase and its occurrence number. Choose marker, underline or box. Matching is case-insensitive and can cross lines. This uses supplied text; it does not read screenshots or perform OCR.
- **Show a quote:** quote, speaker, optional role/date/source and emphasized phrase. Attribution appears after the quote.
- **Introduce a person:** name, role and optional location, aligned left or right. Backing and text stacks follow native text bounds.
- **Show a date:** date/event, optional marker and optional second date/event crossfade. This is a callout, not a full timeline builder.

Content, style, alignment and reveal duration are visible. Advanced options contain typography, colors, width, padding and on-screen time. Quote/name/date treatments include a short lift, restrained tracking or a fitted mask reveal. No external visual assets, models or network providers are needed.

Open a composition, place the playhead, and click **Create new layout**. This adds one editable precomp layer in one undo step. Open its source to edit native text and shapes. **Load selected setup** reads the stored form settings. **Update selected** rebuilds that Documentary layer's source while keeping the parent layer's transforms and start time. It replaces manual edits inside the generated precomp. Update requires an unlocked, un-start-trimmed layer at 100% speed. Repeated identical creation is blocked to avoid accidental duplicates.

Leave **Font size** at **0** for automatic sizing based on the composition’s short edge. Portrait statistics use a larger headline; doubling composition resolution doubles the automatic font size. Long text wraps to the layout width before shrinking, using measured point text so empty paragraph boxes cannot trigger false “too small” errors. An explicit font size is in composition pixels. To resize an existing layout, select it, Load selected setup, set Font size to 0, then Update selected.

Evidence uses editable text fragments and hidden guide measurement layers to preserve spaces; use Update to change wrapping or phrase selection. Point text keeps generated line breaks when edited directly; use line breaks or Update to reflow longer edits. Keep a consistent font and size within a fragment. Font substitutions are reported when detectable. Timings align to composition frames and require a readable hold.

## AE checks

The browser sketch is illustrative. Automated checks use mocked AE; native font metrics and renders still require verification:

1. Try each tool in 1080p horizontal/vertical and 4K compositions. Check text wrapping, margins and backing sizes.
2. Scrub each entrance, hold and exit. Check the exact counter endpoint, delayed attribution, highlight occurrence and date crossfade.
3. Edit a name/role in the source comp; check linked positioning and backing. Load settings, change a field and Update; expect one parent layer, not a second stack.
4. Undo creation and Update. Existing footage and other layers should remain intact.

The original 20 text animation presets and Captions remain available separately.
