/* Shared ES3 data/validation/number formatting for the host and browser sketch. */
var EditSuiteDocData = (function () {
    function defaults(kind) {
        return {kind: kind || "statistic", placement: kind === "statistic" ? "center" : "left", style: "clean", motion: "lift", duration: 0.55, onScreen: 6,
            font: "", fontSize: 0, width: 78, padding: 14, accent: "FFD166", color: "FFFFFF", background: "121A20", travel: 16,
            start: "0", end: "1250000", countDuration: 1.8, decimals: 0, grouping: "western", prefix: "", suffix: "", label: "People reached", source: "",
            text: "This is the evidence that matters.\nMake the key detail clear.", phrase: "key detail", occurrence: 1, highlight: "marker",
            quote: "Good stories make complex ideas easier to understand.", speaker: "Speaker name", role: "Role / organisation", emphasis: "", date: "2026", event: "An important milestone", nextDate: "", nextEvent: "", marker: true, name: "Name Surname", location: ""};
    }
    // Decimal strings avoid floating-point surprises at the exact first/last value.
    function format(value, decimals, grouping, prefix, suffix) {
        var text = String(value), negative = text.charAt(0) === "-";
        text = text.replace(/^[+-]/, "");
        var parts = text.split("."), whole = (parts[0] || "0").replace(/^0+(?=\d)/g, ""), fraction = parts[1] || "", i;
        while (fraction.length <= decimals) { fraction += "0"; }
        var digits = whole + fraction.substr(0, decimals);
        if (Number(fraction.charAt(decimals)) >= 5) {
            var carry = 1, rounded = "";
            for (i = digits.length - 1; i >= 0; i--) { var n = Number(digits.charAt(i)) + carry; rounded = (n % 10) + rounded; carry = n >= 10 ? 1 : 0; }
            digits = (carry ? "1" : "") + rounded;
        }
        whole = decimals ? digits.substr(0, digits.length - decimals) : digits;
        fraction = decimals ? digits.substr(digits.length - decimals) : "";
        if (grouping !== "none") {
            var tail = whole.substr(Math.max(0, whole.length - 3)), head = whole.substr(0, Math.max(0, whole.length - 3)), groups = [], size = grouping === "indian" ? 2 : 3;
            while (head.length) { groups.unshift(head.substr(Math.max(0, head.length - size))); head = head.substr(0, Math.max(0, head.length - size)); }
            if (groups.length) { whole = groups.join(",") + "," + tail; }
        }
        var sign = negative && /[1-9]/.test(digits) ? "-" : "";
        return String(prefix || "") + sign + whole + (decimals ? "." + fraction : "") + String(suffix || "");
    }
    function matches(text, phrase) {
        var all = [], from = 0, at;
        text = String(text).toLowerCase(); phrase = String(phrase).toLowerCase();
        if (!phrase.length) { return all; }
        while ((at = text.indexOf(phrase, from)) >= 0) { all.push(at); from = at + phrase.length; }
        return all;
    }
    function highlightLines(text, phrase, occurrence) {
        text = String(text).replace(/\r\n?/g, "\n"); phrase = String(phrase).replace(/\r\n?/g, "\n");
        var found = matches(text, phrase), selected = found[occurrence - 1];
        if (selected === undefined) { throw new Error("Choose an existing occurrence of the target phrase (1–" + found.length + ")."); }
        var lines = text.split("\n"), offset = 0, result = [], i;
        for (i = 0; i < lines.length; i++) {
            var left = Math.max(0, selected - offset), right = Math.min(lines[i].length, selected + phrase.length - offset), parts = [];
            if (right > left) { if (left) { parts.push({text: lines[i].substr(0, left), marked: false}); } parts.push({text: lines[i].substring(left, right), marked: true}); if (right < lines[i].length) { parts.push({text: lines[i].substr(right), marked: false}); } }
            else { parts.push({text: lines[i], marked: false}); }
            result.push(parts); offset += lines[i].length + 1;
        }
        return result;
    }
    // Automatic typography is proportional to the short edge; doubling resolution doubles it.
    function autoSize(width, height, kind) {
        return Math.min(width, height) * (kind === "statistic" ? 0.16 : 0.105);
    }
    // Preserve every original character so evidence phrase ranges survive inserted wraps.
    function wrapLines(text, width, measure) {
        var input = String(text).replace(/\r\n?/g, "\n").split("\n"), result = [], i, j, k;
        for (i = 0; i < input.length; i++) {
            var tokens = input[i].match(/[^ \t]+[ \t]*|[ \t]+/g) || [], line = "";
            for (j = 0; j < tokens.length; j++) {
                var token = tokens[j];
                if (line && measure(line + token) > width) { result.push(line); line = ""; }
                if (measure(token) > width) {
                    for (k = 0; k < token.length; k++) {
                        if (line && measure(line + token.charAt(k)) > width) { result.push(line); line = ""; }
                        line += token.charAt(k);
                    }
                } else { line += token; }
            }
            result.push(line);
        }
        return result;
    }
    function validate(input) {
        var o = defaults(input && input.kind), key;
        for (key in o) { if (o.hasOwnProperty(key) && input && input[key] !== undefined) { o[key] = input[key]; } }
        if (!/^(statistic|highlight|quote|lowerThird|date)$/.test(o.kind)) { throw new Error("Choose a documentary tool."); }
        if (!/^(left|center|right)$/.test(o.placement) || !/^(clean|accent|panel)$/.test(o.style) || !/^(lift|peek|tracking)$/.test(o.motion) || !/^(marker|underline|box)$/.test(o.highlight) || !/^(none|western|indian)$/.test(o.grouping)) { throw new Error("Choose valid style and placement controls."); }
        var limits = {duration: [0.1, 3], onScreen: [2, 120], countDuration: [0.1, 30], decimals: [0, 6], width: [25, 88], padding: [0, 100], travel: [0, 80], fontSize: [0, 200], occurrence: [1, 100]};
        for (key in limits) { if (limits.hasOwnProperty(key)) { if (String(o[key]).replace(/\s/g, "") === "" || !isFinite(Number(o[key])) || Number(o[key]) < limits[key][0] || Number(o[key]) > limits[key][1]) { throw new Error(key + " must be between " + limits[key][0] + " and " + limits[key][1] + "."); } o[key] = Number(o[key]); } }
        if (o.decimals !== Math.floor(o.decimals) || o.occurrence !== Math.floor(o.occurrence)) { throw new Error("Decimals and occurrence must be whole numbers."); }
        if (o.onScreen < 3 * o.duration + 0.8 || (o.kind === "statistic" && o.onScreen < 2 * o.duration + o.countDuration + 0.8) || (o.kind === "date" && o.nextDate && o.onScreen < 4 * o.duration + 1.6)) { throw new Error("Increase the on-screen time or shorten the motion to leave a readable hold."); }
        var fields = ["name", "role", "location", "speaker", "quote", "text", "phrase", "emphasis", "label", "source", "date", "event", "nextDate", "nextEvent", "prefix", "suffix", "font"];
        for (var i = 0; i < fields.length; i++) { key = fields[i]; o[key] = String(o[key]).replace(/\r\n?/g, "\n"); if (o[key].length > (key === "quote" ? 1200 : key === "text" ? 600 : 240)) { throw new Error(key + " is too long. Shorten it or use another callout."); } }
        if (o.prefix.length > 24 || o.suffix.length > 24) { throw new Error("Use at most 24 characters for a numeric prefix/suffix."); }
        for (key in {accent: 1, color: 1, background: 1}) { if (!/^[0-9a-fA-F]{6}$/.test(String(o[key]))) { throw new Error("Use six-digit hex theme colors."); } }
        if (o.kind === "statistic") { for (key in {start: 1, end: 1}) { o[key] = String(o[key]).replace(/^\s+|\s+$/g, ""); if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(o[key]) || Math.abs(Number(o[key])) > 1000000000000) { throw new Error("Enter plain start/end numbers between -1 trillion and 1 trillion, without separators."); } } }
        if (o.kind === "highlight") { if (!/\S/.test(o.phrase) || !/\S/.test(o.text)) { throw new Error("Enter evidence text and a target phrase."); } if (o.text.split("\n").length > 8) { throw new Error("Use up to eight explicit evidence lines."); } highlightLines(o.text, o.phrase, o.occurrence); }
        if (o.kind === "quote" && (!/\S/.test(o.quote) || !/\S/.test(o.speaker))) { throw new Error("Enter a quote and its speaker."); }
        if (o.kind === "quote" && o.emphasis && !matches(o.quote, o.emphasis).length) { throw new Error("The emphasized phrase must appear in the quote."); }
        if (o.kind === "lowerThird" && (!/\S/.test(o.name) || !/\S/.test(o.role))) { throw new Error("Enter a name and role."); }
        if (o.kind === "date" && (!/\S/.test(o.date) || !/\S/.test(o.event))) { throw new Error("Enter a date and event description."); }
        o.marker = !!o.marker; return o;
    }
    function fitTiming(input, fps, available) {
        var o = validate(input), frame = 1 / fps, minimum = Math.ceil(0.1 * fps - 0.0000001);
        var d = Math.max(minimum, Math.round(o.duration * fps)), c = Math.max(minimum, Math.round(o.countDuration * fps));
        var requested = Math.round(o.onScreen * fps), n = Math.min(requested, Math.floor(available * fps + 0.0000001));
        function needed(a, b) {
            var count = Math.max(Math.ceil(2 * fps), 3 * a + Math.ceil(0.8 * fps));
            if (o.kind === "statistic") { count = Math.max(count, 2 * a + b + Math.ceil(0.8 * fps)); }
            if (o.kind === "date" && o.nextDate) { count = Math.max(count, 4 * a + Math.ceil(1.6 * fps)); }
            return count;
        }
        var least = needed(minimum, minimum);
        if (!isFinite(available) || n < least) { throw new Error("Only " + Math.max(0, available).toFixed(2) + "s remain. This layout needs at least " + (least * frame).toFixed(2) + "s. Move the playhead earlier, create at composition start, or lengthen the composition."); }
        if (needed(d, c) > n) {
            var low = 0, high = 1, mid, a, b;
            for (var i = 0; i < 24; i++) { mid = (low + high) / 2; a = Math.max(minimum, Math.floor(d * mid)); b = Math.max(minimum, Math.floor(c * mid)); if (needed(a, b) <= n) { low = mid; } else { high = mid; } }
            d = Math.max(minimum, Math.floor(d * low)); c = Math.max(minimum, Math.floor(c * low));
        }
        o.duration = d * frame; o.countDuration = c * frame; o.onScreen = n * frame;
        return validate(o);
    }
    return {defaults: defaults, format: format, matches: matches, highlightLines: highlightLines, validate: validate, fitTiming: fitTiming, autoSize: autoSize, wrapLines: wrapLines};
}());
if (typeof module !== "undefined" && module.exports) { module.exports = EditSuiteDocData; }
