// Development entry point; build.js expands includes inside this one scope.
(function (thisObj) {

// Source: src/lib/json2.js
//  json2.js
//  2023-05-10
//  Public Domain.
//  NO WARRANTY EXPRESSED OR IMPLIED. USE AT YOUR OWN RISK.

//  USE YOUR OWN COPY. IT IS EXTREMELY UNWISE TO LOAD CODE FROM SERVERS YOU DO
//  NOT CONTROL.

//  This file creates a global JSON object containing two methods: stringify
//  and parse. This file provides the ES5 JSON capability to ES3 systems.
//  If a project might run on IE8 or earlier, then this file should be included.
//  This file does nothing on ES5 systems.

//      JSON.stringify(value, replacer, space)
//          value       any JavaScript value, usually an object or array.
//          replacer    an optional parameter that determines how object
//                      values are stringified for objects. It can be a
//                      function or an array of strings.
//          space       an optional parameter that specifies the indentation
//                      of nested structures. If it is omitted, the text will
//                      be packed without extra whitespace. If it is a number,
//                      it will specify the number of spaces to indent at each
//                      level. If it is a string (such as "\t" or "&nbsp;"),
//                      it contains the characters used to indent at each level.
//          This method produces a JSON text from a JavaScript value.
//          When an object value is found, if the object contains a toJSON
//          method, its toJSON method will be called and the result will be
//          stringified. A toJSON method does not serialize: it returns the
//          value represented by the name/value pair that should be serialized,
//          or undefined if nothing should be serialized. The toJSON method
//          will be passed the key associated with the value, and this will be
//          bound to the value.

//          For example, this would serialize Dates as ISO strings.

//              Date.prototype.toJSON = function (key) {
//                  function f(n) {
//                      // Format integers to have at least two digits.
//                      return (n < 10)
//                          ? "0" + n
//                          : n;
//                  }
//                  return this.getUTCFullYear()   + "-" +
//                       f(this.getUTCMonth() + 1) + "-" +
//                       f(this.getUTCDate())      + "T" +
//                       f(this.getUTCHours())     + ":" +
//                       f(this.getUTCMinutes())   + ":" +
//                       f(this.getUTCSeconds())   + "Z";
//              };

//          You can provide an optional replacer method. It will be passed the
//          key and value of each member, with this bound to the containing
//          object. The value that is returned from your method will be
//          serialized. If your method returns undefined, then the member will
//          be excluded from the serialization.

//          If the replacer parameter is an array of strings, then it will be
//          used to select the members to be serialized. It filters the results
//          such that only members with keys listed in the replacer array are
//          stringified.

//          Values that do not have JSON representations, such as undefined or
//          functions, will not be serialized. Such values in objects will be
//          dropped; in arrays they will be replaced with null. You can use
//          a replacer function to replace those with JSON values.

//          JSON.stringify(undefined) returns undefined.

//          The optional space parameter produces a stringification of the
//          value that is filled with line breaks and indentation to make it
//          easier to read.

//          If the space parameter is a non-empty string, then that string will
//          be used for indentation. If the space parameter is a number, then
//          the indentation will be that many spaces.

//          Example:

//          text = JSON.stringify(["e", {pluribus: "unum"}]);
//          // text is '["e",{"pluribus":"unum"}]'

//          text = JSON.stringify(["e", {pluribus: "unum"}], null, "\t");
//          // text is '[\n\t"e",\n\t{\n\t\t"pluribus": "unum"\n\t}\n]'

//          text = JSON.stringify([new Date()], function (key, value) {
//              return this[key] instanceof Date
//                  ? "Date(" + this[key] + ")"
//                  : value;
//          });
//          // text is '["Date(---current time---)"]'

//      JSON.parse(text, reviver)
//          This method parses a JSON text to produce an object or array.
//          It can throw a SyntaxError exception.

//          The optional reviver parameter is a function that can filter and
//          transform the results. It receives each of the keys and values,
//          and its return value is used instead of the original value.
//          If it returns what it received, then the structure is not modified.
//          If it returns undefined then the member is deleted.

//          Example:

//          // Parse the text. Values that look like ISO date strings will
//          // be converted to Date objects.

//          myData = JSON.parse(text, function (key, value) {
//              var a;
//              if (typeof value === "string") {
//                  a =
//   /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2}(?:\.\d*)?)Z$/.exec(value);
//                  if (a) {
//                      return new Date(Date.UTC(
//                         +a[1], +a[2] - 1, +a[3], +a[4], +a[5], +a[6]
//                      ));
//                  }
//                  return value;
//              }
//          });

//          myData = JSON.parse(
//              "[\"Date(09/09/2001)\"]",
//              function (key, value) {
//                  var d;
//                  if (
//                      typeof value === "string"
//                      && value.slice(0, 5) === "Date("
//                      && value.slice(-1) === ")"
//                  ) {
//                      d = new Date(value.slice(5, -1));
//                      if (d) {
//                          return d;
//                      }
//                  }
//                  return value;
//              }
//          );

//  This is a reference implementation. You are free to copy, modify, or
//  redistribute.

/*jslint
    eval, for, this
*/

/*property
    JSON, apply, call, charCodeAt, getUTCDate, getUTCFullYear, getUTCHours,
    getUTCMinutes, getUTCMonth, getUTCSeconds, hasOwnProperty, join,
    lastIndex, length, parse, prototype, push, replace, slice, stringify,
    test, toJSON, toString, valueOf
*/


// Create a JSON object only if one does not already exist. We create the
// methods in a closure to avoid creating global variables.

if (typeof JSON !== "object") {
    JSON = {};
}

(function () {
    "use strict";

    var rx_one = /^[\],:{}\s]*$/;
    var rx_two = /\\(?:["\\\/bfnrt]|u[0-9a-fA-F]{4})/g;
    var rx_three = /"[^"\\\n\r]*"|true|false|null|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?/g;
    var rx_four = /(?:^|:|,)(?:\s*\[)+/g;
    var rx_escapable = /[\\"\u0000-\u001f\u007f-\u009f\u00ad\u0600-\u0604\u070f\u17b4\u17b5\u200c-\u200f\u2028-\u202f\u2060-\u206f\ufeff\ufff0-\uffff]/g;
    var rx_dangerous = /[\u0000\u00ad\u0600-\u0604\u070f\u17b4\u17b5\u200c-\u200f\u2028-\u202f\u2060-\u206f\ufeff\ufff0-\uffff]/g;

    function f(n) {
        // Format integers to have at least two digits.
        return (n < 10)
            ? "0" + n
            : n;
    }

    function this_value() {
        return this.valueOf();
    }

    if (typeof Date.prototype.toJSON !== "function") {

        Date.prototype.toJSON = function () {

            return isFinite(this.valueOf())
                ? (
                    this.getUTCFullYear()
                    + "-"
                    + f(this.getUTCMonth() + 1)
                    + "-"
                    + f(this.getUTCDate())
                    + "T"
                    + f(this.getUTCHours())
                    + ":"
                    + f(this.getUTCMinutes())
                    + ":"
                    + f(this.getUTCSeconds())
                    + "Z"
                )
                : null;
        };

        Boolean.prototype.toJSON = this_value;
        Number.prototype.toJSON = this_value;
        String.prototype.toJSON = this_value;
    }

    var gap;
    var indent;
    var meta;
    var rep;


    function quote(string) {

// If the string contains no control characters, no quote characters, and no
// backslash characters, then we can safely slap some quotes around it.
// Otherwise we must also replace the offending characters with safe escape
// sequences.

        rx_escapable.lastIndex = 0;
        return rx_escapable.test(string)
            ? "\"" + string.replace(rx_escapable, function (a) {
                var c = meta[a];
                return typeof c === "string"
                    ? c
                    : "\\u" + ("0000" + a.charCodeAt(0).toString(16)).slice(-4);
            }) + "\""
            : "\"" + string + "\"";
    }


    function str(key, holder) {

// Produce a string from holder[key].

        var i;          // The loop counter.
        var k;          // The member key.
        var v;          // The member value.
        var length;
        var mind = gap;
        var partial;
        var value = holder[key];

// If the value has a toJSON method, call it to obtain a replacement value.

        if (
            value
            && typeof value === "object"
            && typeof value.toJSON === "function"
        ) {
            value = value.toJSON(key);
        }

// If we were called with a replacer function, then call the replacer to
// obtain a replacement value.

        if (typeof rep === "function") {
            value = rep.call(holder, key, value);
        }

// What happens next depends on the value's type.

        switch (typeof value) {
        case "string":
            return quote(value);

        case "number":

// JSON numbers must be finite. Encode non-finite numbers as null.

            return (isFinite(value))
                ? String(value)
                : "null";

        case "boolean":
        case "null":

// If the value is a boolean or null, convert it to a string. Note:
// typeof null does not produce "null". The case is included here in
// the remote chance that this gets fixed someday.

            return String(value);

// If the type is "object", we might be dealing with an object or an array or
// null.

        case "object":

// Due to a specification blunder in ECMAScript, typeof null is "object",
// so watch out for that case.

            if (!value) {
                return "null";
            }

// Make an array to hold the partial results of stringifying this object value.

            gap += indent;
            partial = [];

// Is the value an array?

            if (Object.prototype.toString.apply(value) === "[object Array]") {

// The value is an array. Stringify every element. Use null as a placeholder
// for non-JSON values.

                length = value.length;
                for (i = 0; i < length; i += 1) {
                    partial[i] = str(i, value) || "null";
                }

// Join all of the elements together, separated with commas, and wrap them in
// brackets.

                v = partial.length === 0
                    ? "[]"
                    : gap
                        ? (
                            "[\n"
                            + gap
                            + partial.join(",\n" + gap)
                            + "\n"
                            + mind
                            + "]"
                        )
                        : "[" + partial.join(",") + "]";
                gap = mind;
                return v;
            }

// If the replacer is an array, use it to select the members to be stringified.

            if (rep && typeof rep === "object") {
                length = rep.length;
                for (i = 0; i < length; i += 1) {
                    if (typeof rep[i] === "string") {
                        k = rep[i];
                        v = str(k, value);
                        if (v) {
                            partial.push(quote(k) + (
                                (gap)
                                    ? ": "
                                    : ":"
                            ) + v);
                        }
                    }
                }
            } else {

// Otherwise, iterate through all of the keys in the object.

                for (k in value) {
                    if (Object.prototype.hasOwnProperty.call(value, k)) {
                        v = str(k, value);
                        if (v) {
                            partial.push(quote(k) + (
                                (gap)
                                    ? ": "
                                    : ":"
                            ) + v);
                        }
                    }
                }
            }

// Join all of the member texts together, separated with commas,
// and wrap them in braces.

            v = partial.length === 0
                ? "{}"
                : gap
                    ? "{\n" + gap + partial.join(",\n" + gap) + "\n" + mind + "}"
                    : "{" + partial.join(",") + "}";
            gap = mind;
            return v;
        }
    }

// If the JSON object does not yet have a stringify method, give it one.

    if (typeof JSON.stringify !== "function") {
        meta = {    // table of character substitutions
            "\b": "\\b",
            "\t": "\\t",
            "\n": "\\n",
            "\f": "\\f",
            "\r": "\\r",
            "\"": "\\\"",
            "\\": "\\\\"
        };
        JSON.stringify = function (value, replacer, space) {

// The stringify method takes a value and an optional replacer, and an optional
// space parameter, and returns a JSON text. The replacer can be a function
// that can replace values, or an array of strings that will select the keys.
// A default replacer method can be provided. Use of the space parameter can
// produce text that is more easily readable.

            var i;
            gap = "";
            indent = "";

// If the space parameter is a number, make an indent string containing that
// many spaces.

            if (typeof space === "number") {
                for (i = 0; i < space; i += 1) {
                    indent += " ";
                }

// If the space parameter is a string, it will be used as the indent string.

            } else if (typeof space === "string") {
                indent = space;
            }

// If there is a replacer, it must be a function or an array.
// Otherwise, throw an error.

            rep = replacer;
            if (replacer && typeof replacer !== "function" && (
                typeof replacer !== "object"
                || typeof replacer.length !== "number"
            )) {
                throw new Error("JSON.stringify");
            }

// Make a fake root object containing our value under the key of "".
// Return the result of stringifying the value.

            return str("", {"": value});
        };
    }


// If the JSON object does not yet have a parse method, give it one.

    if (typeof JSON.parse !== "function") {
        JSON.parse = function (text, reviver) {

// The parse method takes a text and an optional reviver function, and returns
// a JavaScript value if the text is a valid JSON text.

            var j;

            function walk(holder, key) {

// The walk method is used to recursively walk the resulting structure so
// that modifications can be made.

                var k;
                var v;
                var value = holder[key];
                if (value && typeof value === "object") {
                    for (k in value) {
                        if (Object.prototype.hasOwnProperty.call(value, k)) {
                            v = walk(value, k);
                            if (v !== undefined) {
                                value[k] = v;
                            } else {
                                delete value[k];
                            }
                        }
                    }
                }
                return reviver.call(holder, key, value);
            }


// Parsing happens in four stages. In the first stage, we replace certain
// Unicode characters with escape sequences. JavaScript handles many characters
// incorrectly, either silently deleting them, or treating them as line endings.

            text = String(text);
            rx_dangerous.lastIndex = 0;
            if (rx_dangerous.test(text)) {
                text = text.replace(rx_dangerous, function (a) {
                    return (
                        "\\u"
                        + ("0000" + a.charCodeAt(0).toString(16)).slice(-4)
                    );
                });
            }

// In the second stage, we run the text against regular expressions that look
// for non-JSON patterns. We are especially concerned with "()" and "new"
// because they can cause invocation, and "=" because it can cause mutation.
// But just to be safe, we want to reject all unexpected forms.

// We split the second stage into 4 regexp operations in order to work around
// crippling inefficiencies in IE's and Safari's regexp engines. First we
// replace the JSON backslash pairs with "@" (a non-JSON character). Second, we
// replace all simple value tokens with "]" characters. Third, we delete all
// open brackets that follow a colon or comma or that begin the text. Finally,
// we look to see that the remaining characters are only whitespace or "]" or
// "," or ":" or "{" or "}". If that is so, then the text is safe for eval.

            if (
                rx_one.test(
                    text
                        .replace(rx_two, "@")
                        .replace(rx_three, "]")
                        .replace(rx_four, "")
                )
            ) {

// In the third stage we use the eval function to compile the text into a
// JavaScript structure. The "{" operator is subject to a syntactic ambiguity
// in JavaScript: it can begin a block or an object literal. We wrap the text
// in parens to eliminate the ambiguity.

                j = eval("(" + text + ")");

// In the optional fourth stage, we recursively walk the new structure, passing
// each name/value pair to a reviver function for possible transformation.

                return (typeof reviver === "function")
                    ? walk({"": j}, "")
                    : j;
            }

// If the text is not JSON parseable, then a SyntaxError is thrown.

            throw new SyntaxError("JSON.parse");
        };
    }
}());


// Source: src/core/utils.jsx
// AE default labels: text Green, solid Red, null Yellow, adjustment Lavender, precomp Blue.
var LAYER_LABELS = { text: 9, solid: 1, nullLayer: 2, adjustment: 5, precomp: 8 };
function applyLabel(layer, key) {
    try {
        layer.label = LAYER_LABELS[key];
    } catch (error) { /* Label assignment must never interrupt an action. */ }
}

// Edits use undo groups; file I/O shares the error boundary without touching undo.
var goatFxActionState;
try {
    if (!$.global.GoatFXActionState) { $.global.GoatFXActionState = {undoDepth: 0}; }
    goatFxActionState = $.global.GoatFXActionState;
} catch (stateError) { goatFxActionState = {undoDepth: 0}; }
function isUndoActionRunning() { return goatFxActionState.undoDepth > 0; }
function runAction(name, fn, options) {
    var started = false;
    var useUndo = !(options && options.undo === false);
    try {
        if (useUndo) {
            app.beginUndoGroup("GOAT FX: " + name);
            started = true;
            goatFxActionState.undoDepth++;
        }
        return fn();
    } catch (error) {
        alert(name + " could not finish.\n\n" + error.toString() + (useUndo ? "\n\nIf any layers were created, use Edit > Undo to remove them." : ""), "GOAT FX");
    } finally {
        if (started) {
            try { app.endUndoGroup(); }
            finally { goatFxActionState.undoDepth--; }
        }
    }
    return null;
}
function getActiveComp() {
    if (!app.project || !(app.project.activeItem instanceof CompItem)) {
        throw new Error("Open or select a composition first, then try again.");
    }
    return app.project.activeItem;
}
function getSelectedLayers(comp) {
    var selected = comp.selectedLayers;
    var result = [];
    var locked = 0;
    var i;
    if (!selected.length) { throw new Error("Select at least one layer in the active composition."); }
    for (i = 0; i < selected.length; i++) {
        if (selected[i].locked) { locked++; }
        else { result.push(selected[i]); }
    }
    if (!result.length) { throw new Error("All selected layers are locked. Unlock a layer and try again."); }
    if (locked) { alert("Skipped " + locked + " locked layer(s).", "GOAT FX"); }
    return result;
}
function saveSetting(key, value) {
    try {
        app.settings.saveSetting("GOAT FX", key, String(value));
        return true;
    } catch (error) { return false; }
}
// Read earlier panel data without rewriting existing projects.
var PREVIOUS_PANEL_NAMES = [["EDIT", "SUITE"].join(" "), ["Boka", "Choda"].join("")];
var previousPanelMarker = new RegExp("\\[(?:" + PREVIOUS_PANEL_NAMES.join("|") + ") (?=(?:Text |Organizer v1\\]|Transition v1\\]|Documentary v1\\]))", "g");
function currentPanelComment(comment) {
    return String(comment).replace(previousPanelMarker, "[GOAT FX ");
}
function loadSetting(key, fallback) {
    try {
        if (app.settings.haveSetting("GOAT FX", key)) {
            return app.settings.getSetting("GOAT FX", key);
        }
        var sections = PREVIOUS_PANEL_NAMES.slice(0);
        if (/^(solidColor|keyframeDuration|compDuration|compName)$/.test(key) &&
            !app.settings.haveSetting(sections[1], "legacySettingsMigrated")) {
            sections.push(["Anime", "Composer", "Pro"].join(""));
        }
        var i;
        for (i = 0; i < sections.length; i++) {
            if (app.settings.haveSetting(sections[i], key)) {
                var value = app.settings.getSetting(sections[i], key);
                saveSetting(key, value);
                return value;
            }
        }
    } catch (error) { /* Missing or unavailable preferences use the default. */ }
    return fallback;
}
function colorToRGB(color) {
    return [((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255];
}
function colorToHex(color) {
    var hex = color.toString(16).toUpperCase();
    while (hex.length < 6) { hex = "0" + hex; }
    return "#" + hex;
}
function getLastSolidColor() {
    var color = Number(loadSetting("solidColor", "6724095"));
    if (!isFinite(color) || color < 0 || color > 16777215 || Math.floor(color) !== color) {
        return 6724095;
    }
    return color;
}


// Source: src/core/comps.jsx
function getCompPresets() {
    return [
        {label: "1080p/24", width: 1920, height: 1080, fps: 24},
        {label: "1080p/30", width: 1920, height: 1080, fps: 30},
        {label: "9:16 vertical 1080x1920/30", width: 1080, height: 1920, fps: 30},
        {label: "4K 3840x2160/24", width: 3840, height: 2160, fps: 24}
    ];
}
function validateCompName(value) {
    var name = String(value).replace(/^\s+|\s+$/g, "");
    if (!name.length) { throw new Error("Enter a composition name."); }
    return name;
}
function validateCompDuration(value) {
    var duration = Number(value);
    if (!isFinite(duration) || duration <= 0 || duration > 10800) {
        throw new Error("Enter a duration greater than zero and no more than 10800 seconds.");
    }
    return duration;
}
function getCompDuration() {
    var duration = Number(loadSetting("compDuration", "10"));
    return isFinite(duration) && duration > 0 && duration <= 10800 ? duration : 10;
}
function rememberCompDuration(value) {
    return runAction("Set composition duration", function () {
        var duration = validateCompDuration(value);
        if (!saveSetting("compDuration", duration)) { throw new Error("The duration could not be saved to preferences."); }
        return duration;
    });
}
// Resolve the independent format, resolution and frame-rate choices.
function getCompSettings(format, resolution, frameRate) {
    if (format !== "vertical" && format !== "youtube") { throw new Error("Choose Reel / TikTok or YouTube format."); }
    if (resolution !== "1080" && resolution !== "4k") { throw new Error("Choose 1080p or 4K resolution."); }
    var fps = Number(frameRate);
    if (fps !== 24 && fps !== 30 && fps !== 60) { throw new Error("Choose 24, 30 or 60 fps."); }
    var shortSide = resolution === "4k" ? 2160 : 1080;
    var longSide = resolution === "4k" ? 3840 : 1920;
    return {width: format === "vertical" ? shortSide : longSide, height: format === "vertical" ? longSide : shortSide, fps: fps};
}
function createComp(name, duration, presetIndex, settings) {
    return runAction("New Composition", function () {
        name = validateCompName(name);
        duration = validateCompDuration(duration);
        var preset = settings ? getCompSettings(settings.format, settings.resolution, settings.frameRate) : getCompPresets()[presetIndex];
        if (!preset) { throw new Error("Choose a composition preset."); }
        if (duration < 1 / preset.fps) { throw new Error("The composition duration must be at least one frame for the selected preset."); }
        // Creating a comp does not require an existing active composition.
        if (!app.project) { throw new Error("Open a project first, then try again."); }
        var comp = app.project.items.addComp(name, preset.width, preset.height, 1, duration, preset.fps);
        comp.openInViewer();
        var nameSaved = saveSetting("compName", name);
        var durationSaved = saveSetting("compDuration", duration);
        if (!nameSaved || !durationSaved) { alert("The composition was created, but its defaults could not be saved to preferences.", "GOAT FX"); }
        return comp;
    });
}
function precomposeSelectedLayers(name) {
    return runAction("Pre-compose Selected Layers", function () {
        var comp = getActiveComp();
        name = validateCompName(name);
        var selected = comp.selectedLayers, indices = [], locked = 0;
        var start = Infinity, end = -Infinity, i, layer;
        if (!selected.length) { throw new Error("Select at least one layer to pre-compose."); }
        // Validate the full selection before the native move; never silently skip layers.
        for (i = 0; i < selected.length; i++) {
            if (selected[i].locked) { locked++; }
            indices.push(selected[i].index);
            start = Math.min(start, selected[i].inPoint);
            end = Math.max(end, selected[i].outPoint);
        }
        if (locked) { throw new Error("Selection contains " + locked + " locked layer(s). Unlock them before pre-composing. No layers were moved."); }
        // Round outward only when an audio/subframe edge falls between video frames.
        var frame = comp.frameDuration;
        start = Math.floor(start / frame + 0.0000001) * frame;
        end = Math.ceil(end / frame - 0.0000001) * frame;
        var duration = end - start;
        if (!isFinite(duration) || duration < frame * 0.999999 || duration > 10800) { throw new Error("The selected layer span must fit a composition between one frame and 10800 seconds."); }
        for (i = 0; i < selected.length; i++) {
            var shifted = selected[i].startTime - start;
            if (!isFinite(shifted) || shifted < -10800 || shifted > 10800) { throw new Error("The selected layer timing is outside After Effects' supported range. Shorten or reposition the layers first."); }
        }
        indices.sort(function (a, b) { return a - b; });
        // true is AE's Move all attributes option. The API has no duration checkbox.
        var precomp = comp.layers.precompose(indices, name, true), root = null;
        for (i = 1; i <= comp.numLayers; i++) { if (comp.layer(i).source === precomp) { root = comp.layer(i); break; } }
        if (!root) { throw new Error("The new precomp layer could not be found. Use Edit > Undo to restore the original layers."); }
        var original = {duration:precomp.duration, workStart:precomp.workAreaStart, workDuration:precomp.workAreaDuration, start:root.startTime, inPoint:root.inPoint, outPoint:root.outPoint};
        var shiftedLayers = [], failedRestore = false;
        try {
            // Sliding startTime moves source timing AND its keyframes together, including
            // masks/effects. Moving the outer layer back by the same span preserves the edit.
            for (i = 1; i <= precomp.numLayers; i++) {
                layer = precomp.layer(i);
                shiftedLayers.push({layer:layer, start:layer.startTime});
                layer.startTime = layer.startTime - start;
            }
            // Keep work-area ranges valid while either growing or shrinking the comp.
            precomp.duration = Math.max(original.duration, duration);
            precomp.workAreaStart = 0;
            precomp.workAreaDuration = duration;
            precomp.duration = duration;
            root.inPoint = 0;
            root.outPoint = duration;
            root.startTime = start;
            root.inPoint = start;
            root.outPoint = end;
        } catch (error) {
            // A native precompose cannot be safely reversed by copying layers back.
            // Restore the untrimmed precomp timing; native Undo restores the original stack.
            try {
                precomp.duration = Math.max(precomp.duration, original.duration);
                precomp.workAreaStart = 0;
                precomp.workAreaDuration = original.workDuration;
                precomp.workAreaStart = original.workStart;
                precomp.duration = original.duration;
                root.startTime = original.start;
                root.inPoint = original.inPoint;
                root.outPoint = original.outPoint;
            } catch (restoreError) { failedRestore = true; }
            for (i = shiftedLayers.length - 1; i >= 0; i--) { try { shiftedLayers[i].layer.startTime = shiftedLayers[i].start; } catch (timingError) { failedRestore = true; } }
            throw new Error("Layers were precomposed, but duration adjustment failed. " + (failedRestore ? "Timing could not be fully restored. " : "The untrimmed precomp timing was restored. ") + "Use Edit > Undo once to restore the original layers. " + error.toString());
        }
        applyLabel(root, "precomp");
        return precomp;
    });
}
function setWorkAreaToSelectedLayers() {
    return runAction("Set Work Area to Selected Layers", function () {
        var comp = getActiveComp();
        var selected = comp.selectedLayers;
        var start = Infinity;
        var end = -Infinity;
        var i;
        if (!selected.length) { throw new Error("Select at least one layer to set the work area."); }
        // Locked layers are included: this action only changes the comp work area.
        for (i = 0; i < selected.length; i++) {
            start = Math.min(start, selected[i].inPoint);
            end = Math.max(end, selected[i].outPoint);
        }
        start = Math.max(0, Math.min(comp.duration, start));
        end = Math.max(0, Math.min(comp.duration, end));
        if (end <= start) { throw new Error("The selected layer span does not overlap the composition duration."); }
        // Keep the intermediate range valid even when the old work area is far away.
        comp.workAreaStart = 0;
        comp.workAreaDuration = end - start;
        comp.workAreaStart = start;
        return comp;
    });
}


// Source: src/core/layers.jsx
function addTextLayer(text) {
    return runAction("Add Text Layer", function () {
        var comp = getActiveComp();
        if (!text || !/\S/.test(text)) { throw new Error("Enter some text before adding a text layer."); }
        var layer = comp.layers.addText(text);
        applyLabel(layer, "text");
        // Center visible glyph bounds, not just the text insertion point.
        var bounds = layer.sourceRectAtTime(comp.time, false);
        var transform = layer.property("ADBE Transform Group");
        transform.property("ADBE Anchor Point").setValue([bounds.left + bounds.width / 2, bounds.top + bounds.height / 2]);
        transform.property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        return layer;
    });
}
function addSolid() {
    return runAction("Add Solid", function () {
        var comp = getActiveComp();
        var color = $.colorPicker(getLastSolidColor());
        if (color === -1) { return null; }
        var layer = comp.layers.addSolid(colorToRGB(color), "Solid " + colorToHex(color), comp.width, comp.height, comp.pixelAspect, comp.duration);
        applyLabel(layer, "solid");
        if (!saveSetting("solidColor", color)) {
            alert("The solid was created, but its color could not be saved to preferences.", "GOAT FX");
        }
        return color;
    });
}
function addNull() {
    return runAction("Add Null", function () {
        var comp = getActiveComp();
        var layer = comp.layers.addNull(comp.duration);
        applyLabel(layer, "nullLayer");
        layer.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        return layer;
    });
}
function addAdjustmentLayer() {
    return runAction("Add Adjustment Layer", function () {
        var comp = getActiveComp();
        var layer = comp.layers.addSolid([1, 1, 1], "Adjustment Layer", comp.width, comp.height, comp.pixelAspect, comp.duration);
        applyLabel(layer, "adjustment");
        layer.adjustmentLayer = true;
        return layer;
    });
}
function addColorCorrector() {
    return runAction("Color Corrector", function () {
        var comp = getActiveComp(), layer = null, source = null;
        try {
            layer = comp.layers.addSolid([1, 1, 1], "Color Corrector", comp.width, comp.height, comp.pixelAspect, comp.duration);
            source = layer.source;
            layer.adjustmentLayer = true;
            applyLabel(layer, "adjustment");
            layer.startTime = 0; layer.inPoint = 0; layer.outPoint = comp.duration;
            layer.moveToBeginning();
            var effects = layer.property("ADBE Effect Parade");
            if (!effects || !effects.canAddProperty("ADBE Lumetri")) {
                throw new Error("Lumetri Color is not available in this version of After Effects.");
            }
            var effect = effects.addProperty("ADBE Lumetri");
            // Basic Correction match names avoid localized and duplicate display names.
            var saturation = effect.property("ADBE Lumetri-0020");
            var contrast = effect.property("ADBE Lumetri-0012");
            var shadows = effect.property("ADBE Lumetri-0014");
            if (!saturation || !contrast || !shadows) {
                throw new Error("This Lumetri Color version does not expose the expected Basic Correction controls.");
            }
            saturation.setValue(104);
            contrast.setValue(5);
            shadows.setValue(-5);
            return layer;
        } catch (error) {
            // Leave no partial adjustment layer behind if the effect cannot be configured.
            if (layer) { try { layer.remove(); } catch (removeError) { /* Undo remains available. */ } }
            if (source) { try { if (!source.usedIn.length) { source.remove(); } } catch (sourceError) { /* Never remove a source still in use. */ } }
            throw error;
        }
    });
}


// Source: src/core/keyframes.jsx
// Animation actions replace keys only inside their inclusive time interval.
function getKeyframeDuration() {
    var duration = Number(loadSetting("keyframeDuration", "0.5"));
    return isFinite(duration) && duration > 0 ? duration : 0.5;
}
function validateKeyframeDuration(value) {
    var duration = Number(value);
    if (!isFinite(duration) || duration <= 0) {
        throw new Error("Enter a duration greater than zero, in seconds.");
    }
    return duration;
}
function rememberKeyframeDuration(value) {
    return runAction("Set animation duration", function () {
        var duration = validateKeyframeDuration(value);
        if (!saveSetting("keyframeDuration", duration)) {
            throw new Error("The duration could not be saved to preferences.");
        }
        return duration;
    });
}
function fadeIn(duration, startAt) { return animateSelectedLayers("Fade In", "fadeIn", duration, startAt); }
function fadeOut(duration, startAt) { return animateSelectedLayers("Fade Out", "fadeOut", duration, startAt); }
function slideIn(duration, startAt, direction) { return animateSelectedLayers("Slide In", "slide", duration, startAt, direction); }
function popScale(duration, startAt) { return animateSelectedLayers("Pop Scale", "pop", duration, startAt); }

function animateSelectedLayers(name, type, duration, startAt, direction) {
    return runAction(name, function () {
        var comp = getActiveComp();
        duration = validateKeyframeDuration(duration);
        var layers = comp.selectedLayers;
        var locked = 0;
        var completed = 0;
        var warnings = [];
        var i;
        if (!layers.length) { throw new Error("Select at least one layer in the active composition."); }
        if (startAt !== "inPoint" && startAt !== "current") { throw new Error("Choose a valid start time."); }
        if (type === "slide" && direction !== "left" && direction !== "right" && direction !== "top" && direction !== "bottom") {
            throw new Error("Choose a slide direction.");
        }
        if (!saveSetting("keyframeDuration", duration)) { warnings.push("Could not save duration to preferences."); }
        for (i = 0; i < layers.length; i++) {
            if (layers[i].locked) { locked++; continue; }
            try {
                animateLayer(layers[i], comp, type, duration, startAt, direction);
                completed++;
            } catch (error) {
                warnings.push(layers[i].name + ": " + error.toString());
            }
        }
        if (locked || warnings.length) {
            alert(name + ": animated " + completed + " layer(s). Skipped " + locked + " locked layer(s)." +
                (warnings.length ? "\n\n" + warnings.join("\n") + "\n\nIf an unexpected error partially changed a layer, use Edit > Undo." : ""), "GOAT FX");
        }
        return completed;
    });
}
function animateLayer(layer, comp, type, duration, startAt, direction) {
    var start = startAt === "current" ? comp.time : layer.inPoint;
    if (type === "fadeOut" && startAt === "inPoint") { start = layer.outPoint - duration; }
    var end = start + duration;
    if (start < layer.inPoint - 0.0000001 || end > layer.outPoint + 0.0000001) {
        throw new Error("Skipped: animation must fit between the layer in-point and out-point. Shorten duration or move the playhead.");
    }
    var transform = layer.property("ADBE Transform Group");
    var matchName = type === "slide" ? "ADBE Position" : (type === "pop" ? "ADBE Scale" : "ADBE Opacity");
    var property = transform ? transform.property(matchName) : null;
    if (!property || !property.canVaryOverTime) { throw new Error("Skipped: this layer does not support the requested property."); }
    var properties = [property];
    var times = [start, end];
    var values;
    var current;
    var i;
    var j;
    if (type === "slide") {
        // Screen edges cannot be mapped reliably to parent/camera space by a simple Position offset.
        if (layer.parent || layer.threeDLayer) {
            throw new Error("Skipped: Slide In currently supports unparented 2D layers. Fade and Pop support 3D and parented layers.");
        }
        if (property.dimensionsSeparated) {
            properties = [property.getSeparationFollower(0), property.getSeparationFollower(1)];
            current = [properties[0].valueAtTime(comp.time, false), properties[1].valueAtTime(comp.time, false)];
        } else { current = property.valueAtTime(comp.time, false); }
        values = [getSlideStart(layer, comp, transform, current, direction), current];
    } else if (type === "pop") {
        current = property.valueAtTime(comp.time, false);
        // Preserve every component returned by AE, including Z on 2D Scale.
        var zero = [];
        var overshoot = [];
        for (i = 0; i < current.length; i++) { zero.push(0); overshoot.push(current[i] * 1.15); }
        times = [start, start + duration * 0.7, end];
        values = [zero, overshoot, current];
    } else { values = type === "fadeIn" ? [0, 100] : [100, 0]; }
    // Validate every component before removing any existing animation.
    for (i = 0; i < properties.length; i++) {
        if (!properties[i].canVaryOverTime || properties[i].expressionEnabled) {
            throw new Error("Skipped: requested property is expression-driven or cannot be animated. Disable its expression first.");
        }
    }
    for (i = 0; i < properties.length; i++) {
        var componentValues = [];
        for (j = 0; j < values.length; j++) { componentValues.push(properties.length > 1 ? values[j][i] : values[j]); }
        writeAnimationKeys(properties[i], times, componentValues);
    }
}
function getSlideStart(layer, comp, transform, current, direction) {
    var bounds = layer.sourceRectAtTime(comp.time, true);
    var anchor = transform.property("ADBE Anchor Point").valueAtTime(comp.time, false);
    var scale = transform.property("ADBE Scale").valueAtTime(comp.time, false);
    var angle = transform.property("ADBE Rotate Z").valueAtTime(comp.time, false) * Math.PI / 180;
    var cosine = Math.cos(angle);
    var sine = Math.sin(angle);
    var minX = Infinity;
    var maxX = -Infinity;
    var minY = Infinity;
    var maxY = -Infinity;
    var i;
    // Rotated, scaled bounds keep the entire source rectangle beyond the chosen edge.
    for (i = 0; i < 4; i++) {
        var x = (bounds.left + (i % 2) * bounds.width - anchor[0]) * scale[0] / 100;
        var y = (bounds.top + (i < 2 ? 0 : bounds.height) - anchor[1]) * scale[1] / 100;
        var rotatedX = x * cosine - y * sine;
        var rotatedY = x * sine + y * cosine;
        minX = Math.min(minX, rotatedX); maxX = Math.max(maxX, rotatedX);
        minY = Math.min(minY, rotatedY); maxY = Math.max(maxY, rotatedY);
    }
    var result = [current[0], current[1]];
    if (direction === "left") { result[0] = -maxX - 1; }
    if (direction === "right") { result[0] = comp.width - minX + 1; }
    if (direction === "top") { result[1] = -maxY - 1; }
    if (direction === "bottom") { result[1] = comp.height - minY + 1; }
    return result;
}
function writeAnimationKeys(property, times, values) {
    var i;
    var j;
    for (i = property.numKeys; i >= 1; i--) {
        if (property.keyTime(i) >= times[0] - 0.0000001 && property.keyTime(i) <= times[times.length - 1] + 0.0000001) {
            property.removeKey(i);
        }
    }
    for (i = 0; i < times.length; i++) { property.setValueAtTime(times[i], values[i]); }
    for (i = 0; i < times.length; i++) {
        var index = property.nearestKeyIndex(times[i]);
        var spatial = property.propertyValueType === PropertyValueType.TwoD_SPATIAL || property.propertyValueType === PropertyValueType.ThreeD_SPATIAL;
        var count = !spatial && values[i] instanceof Array ? values[i].length : 1;
        // Keys already exist; optional interpolation must not turn success into failure.
        try {
            property.setInterpolationTypeAtKey(index, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
        } catch (interpolationError) { /* Keep the host's interpolation fallback. */ }
        try {
            var easeIn = [];
            var easeOut = [];
            for (j = 0; j < count; j++) { easeIn.push(new KeyframeEase(0, 33.333)); easeOut.push(new KeyframeEase(0, 33.333)); }
            property.setTemporalEaseAtKey(index, easeIn, easeOut);
        } catch (easeError) { /* Keep the created keys even if easing is unavailable. */ }
        if (spatial) {
            try {
                property.setSpatialAutoBezierAtKey(index, false);
            } catch (spatialError) { /* Spatial smoothing is optional. */ }
            // A simple slide does not need custom spatial tangents.
        }
    }
}

// Absolute Scale ping-pong, anchored to the playhead (not the layer in-point).
function zoomLoop(from, to, interval) {
    return runAction("Zoom Loop", function () {
        var comp = getActiveComp();
        var layers = comp.selectedLayers;
        from = Number(from); to = Number(to); interval = Number(interval);
        if (!isFinite(from) || !isFinite(to) || from <= 0 || to <= 0) {
            throw new Error("Enter start and end scale percentages greater than zero.");
        }
        if (!isFinite(interval) || interval <= 0) { throw new Error("Enter an interval greater than zero, in seconds."); }
        if (!layers.length) { throw new Error("Select at least one layer in the active composition."); }
        var start = comp.time;
        var end = comp.duration;
        if (start < 0 || start >= end) { throw new Error("Move the playhead inside the composition before its end."); }
        var steps = Math.ceil((end - start) / interval);
        if (steps > 10000 || (steps + 1) * layers.length > 50000) {
            throw new Error("Too many zoom keyframes. Increase the interval or select fewer layers.");
        }
        var completed = 0;
        var warnings = [];
        var i, j, k;
        for (i = 0; i < layers.length; i++) {
            var layer = layers[i];
            try {
                if (layer.locked) { throw new Error("Skipped locked layer."); }
                var transform = layer.property("ADBE Transform Group");
                var scale = transform ? transform.property("ADBE Scale") : null;
                if (!scale || !scale.canVaryOverTime || scale.expressionEnabled) {
                    throw new Error("Skipped: Scale is unavailable or expression-driven.");
                }
                var current = scale.valueAtTime(start, false);
                if (!current || current.length < 2) { throw new Error("Skipped: unsupported Scale dimensions."); }
                var times = [], values = [];
                for (j = 0; j <= steps; j++) {
                    var time = Math.min(start + j * interval, end);
                    // A partial final leg ends at its interpolated scale, without changing speed.
                    var phase = (time - start) / interval;
                    var leg = Math.floor(phase);
                    var fraction = phase - leg;
                    var value = leg % 2 === 0 ? from + (to - from) * fraction : to + (from - to) * fraction;
                    var vector = [];
                    for (k = 0; k < current.length; k++) { vector.push(value); }
                    times.push(time); values.push(vector);
                }
                for (j = scale.numKeys; j >= 1; j--) {
                    if (scale.keyTime(j) >= start && scale.keyTime(j) <= end) { scale.removeKey(j); }
                }
                for (j = 0; j < times.length; j++) {
                    scale.setValueAtTime(times[j], values[j]);
                    k = scale.nearestKeyIndex(times[j]);
                    scale.setInterpolationTypeAtKey(k, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
                }
                completed++;
            } catch (error) { warnings.push(layer.name + ": " + error.toString()); }
        }
        if (warnings.length) {
            alert("Zoom Loop: animated " + completed + " layer(s).\n\n" + warnings.join("\n") +
                "\n\nIf a layer was partially changed, use Edit > Undo.", "GOAT FX");
        }
        return completed;
    });
}


// Source: src/core/textCatalog.jsx
// Data-only catalog. All renderers live in textPresets.jsx.
var TAS_BASE_PREFIX = "GOAT FX Text / ";
var TAS_PREFIX = TAS_BASE_PREFIX;
var TAS_MARKER = "[GOAT FX Text Studio v1]";
function tasPreset(id, name, category, description, modes, tags, defaults, controls, preview, compatibility) {
    // A style starts from its own defaults, never the previously selected style.
    var base = tasDefaults(), key;
    var styleKeys = "distance angle frequency overshoot damping depth axis sections trackingFrom trackingTo softness contrast beamWidth blur cursor softReveal alphabet stepped continuous rgb glow outline grid density highlight colorA colorB colorC colorD speed spacing repetitions seamless".split(" ");
    var resolved = {phase: "Entrance", mode: modes[0], direction: tasDirections(id)[0]};
    var i;
    for (i = 0; i < styleKeys.length; i++) { resolved[styleKeys[i]] = base[styleKeys[i]]; }
    for (key in defaults) { if (defaults.hasOwnProperty(key)) { resolved[key] = defaults[key]; } }
    return {id: id, name: name, category: category, description: description, modes: modes,
        tags: tags, defaults: resolved, controls: controls, preview: preview, compatibility: compatibility || "Native editable text animators.", builtin: true};
}
function tasCatalog() {
    var all = ["Characters", "Words", "Lines", "Paragraphs", "Whole layer"];
    return [
        tasPreset("wordCurrent", "Word Current", "Clean Typography", "A flowing word-by-word rise and fade driven by a native Ramp Up selector.", ["Words"], "Entrance Exit Minimal Editorial", {distance: 100, duration: 1.4, direction: "Forward"}, ["distance"], "wordCurrent", "Native range selector: Words, Ramp Up, Ease High -50, Ease Low 100. Offset keys travel from -100 to +100. Distance defaults to +100 px vertically. Stagger and global easing do not change the native ramp."),
        tasPreset("wordFocus", "Word Focus Reveal", "Clean Typography", "Words rise gently from blur into focus, staying visible as the sentence builds. Optional final-word accent.", ["Words"], "Entrance Exit Minimal Blur Editorial", {duration: 2.4, stagger: 0.14, distance: 24, blur: 14, direction: "Bottom", highlight: false, colorA: "F2B594"}, ["distance", "blur", "highlight", "colorA"], "wordFocus", "Native word selectors preserve editable text and existing styling. Highlight colors the final word with Color 1. Paragraph framing and upward scrolling are separate layout edits."),
        tasPreset("letterFocus", "Letter Focus Reveal", "Clean Typography", "Letters rise gently from blur into focus, staying visible as the sentence builds. Optional final-letter accent.", ["Characters"], "Entrance Exit Minimal Blur Editorial", {duration: 2.4, stagger: 0.045, distance: 24, blur: 14, direction: "Bottom", highlight: false, colorA: "F2B594"}, ["distance", "blur", "highlight", "colorA"], "letterFocus", "Native character selectors preserve editable text and existing styling. Highlight colors the final character with Color 1. Paragraph framing and upward scrolling are separate layout edits."),
        tasPreset("typewriter", "Typewriter Reveal", "Clean Typography", "Crisp sequential typing with punctuation intact.", all, "Entrance Exit Minimal", {duration: 0.8, stagger: 0.025}, ["cursor", "softReveal"], "type", "Native range selector; cursor uses an editable Source Text expression. Cursor cannot preserve mixed character styling on older AE versions."),
        tasPreset("decoder", "Decoder / Digital Scramble", "Clean Typography", "Seeded symbols resolve into the original wording.", ["Characters", "Words"], "Entrance Exit Distortion", {frequency: 18}, ["frequency", "alphabet"], "scramble", "Source Text expression leaves underlying text intact. Mixed character styling may become uniform during scrambling."),
        tasPreset("tracking", "Tracking Expansion", "Clean Typography", "Letter spacing, a soft drift and opacity settle together.", all, "Entrance Exit Minimal", {trackingFrom: -35, trackingTo: 0}, ["trackingFrom", "trackingTo", "distance"], "tracking"),
        tasPreset("mask", "Mask Reveal / Peek Up", "Clean Typography", "Typography rises through a fitted clipping mask.", all, "Entrance Exit Minimal", {distance: 90}, ["distance", "softness", "blur"], "mask", "Native text animator plus fitted mask. Existing masks are preserved. Effect extents can exceed text bounds."),
        tasPreset("split", "Split Title Reveal", "Clean Typography", "Alternating sections enter from opposing sides.", ["Characters", "Words", "Lines", "Paragraphs"], "Entrance Exit", {distance: 140, sections: 2}, ["distance", "sections"], "split"),
        tasPreset("bounce", "Elastic Pop / Bounce", "Bold Motion", "A damped scale spring settles into the original size.", all, "Entrance Exit", {overshoot: 25, damping: 5}, ["overshoot", "damping", "distance"], "bounce"),
        tasPreset("cascade", "Cascade 3D Rotation", "Bold Motion", "Characters rotate through depth in a timed cascade.", all, "Entrance Exit 3D", {angle: 85, depth: 120, axis: "Y"}, ["axis", "angle", "depth"], "rotate", "Per-character 3D X/Y/Z when supported; explicitly reported Z-rotation fallback otherwise."),
        tasPreset("slot", "Slot Machine / Rolling Glyphs", "Bold Motion", "Rolling glyphs settle on the correct letters and numbers.", ["Characters", "Words"], "Entrance Exit", {frequency: 14, distance: 70}, ["frequency", "distance"], "slot", "Source Text cycling plus per-character vertical rolling. Underlying text remains editable; mixed styling may become uniform while cycling."),
        tasPreset("wiggle", "Hand-Drawn Wiggle", "Bold Motion", "Seeded position, rotation and scale with optional stepped motion.", all, "Entrance Exit Loop", {frequency: 3, distance: 5, angle: 3, continuous: true}, ["frequency", "distance", "angle", "stepped", "continuous"], "wiggle"),
        tasPreset("ransom", "Ransom Note / Collage", "Bold Motion", "Deterministic offset, rotation and scale collage.", ["Characters", "Words"], "Entrance Exit", {distance: 80, angle: 25}, ["distance", "angle"], "ransom", "Consistent-font mode preserves installed typography; randomized transforms provide the collage treatment without missing-font dependencies."),
        tasPreset("glitch", "Glitch / RGB Split", "Digital Effects", "Stepped digital jitter with optional colored ghost channels.", all, "Entrance Exit Loop Distortion", {frequency: 12, distance: 24, rgb: true}, ["frequency", "distance", "rgb", "continuous"], "glitch", "RGB separation uses two editable colored text echoes, not channel extraction. No third-party plugins."),
        tasPreset("wave", "Traveling Text Wave", "Digital Effects", "A traveling sine deformation resolves to clean text.", all, "Entrance Exit Loop Distortion", {frequency: 2, distance: 35}, ["frequency", "distance", "continuous"], "wave", "Native per-character traveling wave; a typography deformation, not pixel-level turbulence."),
        tasPreset("neon", "Neon Glow / Flicker", "Digital Effects", "A seeded electrical startup with a persistent glow.", ["Whole layer"], "Entrance Exit Loop", {frequency: 15, glow: 1.8, continuous: true}, ["frequency", "glow", "colorA", "outline", "continuous"], "neon", "Built-in Glow checked at runtime; missing Glow falls back to a blurred editable text halo. Outline requires a stroke on selected text; New text enables it automatically."),
        tasPreset("wipe", "Light Wipe / Grid Reveal", "Digital Effects", "A soft directional wipe or staggered block reveal.", ["Whole layer"], "Entrance Exit Minimal", {softness: 25, grid: false, density: 8}, ["softness", "grid", "density", "highlight", "beamWidth"], "wipe", "Procedural animated masks. Optional highlight uses an editable bright text pass."),
        tasPreset("scatter", "Glyph Scatter / Reassemble", "Digital Effects", "Seeded glyph fragments scatter and reassemble.", ["Characters", "Words"], "Entrance Exit Distortion", {distance: 240, angle: 100}, ["distance", "angle", "blur"], "scatter", "Deterministic editable glyph-scatter fallback, not a particle simulation. No particle plugin required."),
        tasPreset("sphere", "Spherical Distortion / Twist", "Cinematic", "Spherical distortion or a flowing typographic twist.", ["Whole layer", "Characters"], "Entrance Exit Distortion", {angle: 120, distance: 55, frequency: 1}, ["angle", "distance", "frequency"], "sphere", "Built-in Spherize when available (2D spherical distortion, not a lit 3D sphere). Otherwise a clearly reported 2D glyph-twist fallback."),
        tasPreset("ink", "Organic Ink Reveal", "Cinematic", "An organic, seeded ink edge grows across the text.", ["Whole layer"], "Entrance Exit Distortion", {softness: 12, density: 12}, ["softness", "density", "contrast"], "ink", "Asset-free procedural alpha-mask ink fallback; no external luma footage or watercolor simulation."),
        tasPreset("aurora", "Aurora / Gradient Morph", "Cinematic", "Four-color typography with drifting gradient anchors.", ["Whole layer"], "Entrance Exit Loop", {frequency: 0.3, continuous: true}, ["colorA", "colorB", "colorC", "colorD", "frequency", "continuous"], "gradient", "Built-in 4-Color Gradient when available; native per-character color flow fallback if unavailable."),
        tasPreset("evaporate", "Evaporate / Motion Blur Exit", "Cinematic", "Glyphs drift, soften and disperse into transparency.", all, "Entrance Exit Distortion", {phase: "Exit", distance: 110, blur: 18}, ["distance", "blur", "angle"], "evaporate"),
        tasPreset("marquee", "Conveyor / Marquee", "Creative Loops", "Repeated editable text moves in a continuous strip.", ["Whole layer"], "Loop", {phase: "Loop", speed: 180, spacing: 60, repetitions: 3, seamless: true}, ["speed", "spacing", "repetitions", "seamless"], "marquee", "Repeats one-line text as editable copies. Multiline, parented or 3D source layers are rejected for reliable tiling; maximum 40 copies.")
    ];
}
function tasFindPreset(id) {
    var presets = tasCatalog();
    var i;
    for (i = 0; i < presets.length; i++) { if (presets[i].id === id) { return presets[i]; } }
    throw new Error("Unknown text preset. Select a built-in preset again.");
}
function tasDefaults() {
    return {preset: "typewriter", mode: "Characters", duration: 0.8, units: "Seconds", phase: "Entrance", direction: "Forward",
        easing: "Smooth", stagger: 0.025, startOffset: 0, endOffset: 0, intensity: 100, seed: 1, motionBlur: true,
        target: "New text", duplicate: true, replace: false, newComp: false, text: "Make every word move.",
        font: "", fontSize: 80, bold: false, fill: "FFFFFF", stroke: "000000", strokeWidth: 0, tracking: 0, leading: 0,
        alignment: "Center", anchor: "Center", box: false, boxWidth: 1000, boxHeight: 500,
        distance: 70, angle: 25, frequency: 3, overshoot: 25, damping: 5, depth: 120, axis: "Y", sections: 2,
        trackingFrom: -35, trackingTo: 0, softness: 12, contrast: 1, beamWidth: 60, blur: 0, cursor: false, softReveal: false,
        alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%", stepped: false, continuous: false,
        rgb: true, glow: 1.8, outline: false, grid: false, density: 8, highlight: false,
        colorA: "5CE1E6", colorB: "B168FF", colorC: "FF88C2", colorD: "FFD166", speed: 180, spacing: 60, repetitions: 3, seamless: true};
}
function tasCopy(object) { return JSON.parse(JSON.stringify(object)); }
function tasLoadOptions() {
    var defaults = tasDefaults();
    var key;
    for (key in defaults) {
        if (defaults.hasOwnProperty(key) && key !== "text") {
            try {
                var loaded = JSON.parse(loadSetting("tas." + key, JSON.stringify(defaults[key])));
                if (typeof defaults[key] === "number" && loaded !== null && String(loaded).length && isFinite(Number(loaded))) { defaults[key] = Number(loaded); }
                else if (typeof loaded === typeof defaults[key] && loaded !== null) { defaults[key] = loaded; }
            } catch (error) { /* Retain default. */ }
        }
    }
    try {
        var preset = tasFindPreset(defaults.preset);
        if (!tasContains(preset.modes, defaults.mode)) { defaults.mode = preset.modes[0]; }
        if (!tasContains(tasDirections(preset.id), defaults.direction)) { defaults.direction = tasDirections(preset.id)[0]; }
        if (preset.id === "marquee") { defaults.phase = "Loop"; }
        else if (defaults.phase === "Loop" && preset.tags.indexOf("Loop") < 0) { defaults.phase = "Entrance"; }
    } catch (presetError) { defaults.preset = "typewriter"; defaults.mode = "Characters"; }
    return defaults;
}
function tasSaveOptions(options) {
    var key;
    for (key in options) { if (options.hasOwnProperty(key) && key !== "text") { saveSetting("tas." + key, JSON.stringify(options[key])); } }
}
function tasFavorites() {
    try { var favorites = JSON.parse(loadSetting("tas.favorites", "[]")); return favorites instanceof Array ? favorites : []; } catch (error) { return []; }
}
function tasContains(list, value) { var i; for (i = 0; i < list.length; i++) { if (list[i] === value) { return true; } } return false; }
function tasToggleFavorite(id) {
    var favorites = tasFavorites();
    var next = [];
    var i;
    for (i = 0; i < favorites.length; i++) { if (favorites[i] !== id) { next.push(favorites[i]); } }
    if (!tasContains(favorites, id)) { next.push(id); }
    if (!saveSetting("tas.favorites", JSON.stringify(next))) { throw new Error("Could not save favorites."); }
}
function tasUserPresets() {
    var result = [];
    var count = Number(loadSetting("tas.user.count", "0"));
    var i;
    for (i = 0; i < Math.min(count, 30); i++) {
        try {
            var json = loadSetting("tas.user." + i + ".a", "") + loadSetting("tas.user." + i + ".b", "");
            var item = JSON.parse(json);
            tasFindPreset(item.options.preset);
            result.push(item);
        } catch (error) { /* Ignore a damaged saved preset. */ }
    }
    return result;
}
function tasSaveUserPreset(name, options) {
    return runAction("Save Text Preset", function () {
        name = String(name).replace(/^\s+|\s+$/g, "");
        if (!name || name.length > 60) { throw new Error("Enter a preset name of 1–60 characters."); }
        var list = tasUserPresets();
        if (list.length >= 30) { throw new Error("The 30 saved-preset limit is reached. Reuse an existing preset or reset the saved library in preferences."); }
        var copy = tasCopy(options);
        delete copy.text;
        var encoded = JSON.stringify({name: name, options: copy});
        if (encoded.length > 2800) { throw new Error("Preset settings are too large to save."); }
        var key = "tas.user." + list.length;
        if (!saveSetting(key + ".a", encoded.substr(0, 1400)) || !saveSetting(key + ".b", encoded.substr(1400)) ||
            !saveSetting("tas.user.count", list.length + 1)) { throw new Error("Could not save the preset to preferences."); }
        return true;
    });
}
function tasFilterPresets(query, category, filter) {
    var presets = tasCatalog();
    var saved = tasUserPresets();
    var favorites = tasFavorites();
    var i;
    for (i = 0; i < saved.length; i++) {
        var custom = tasCopy(tasFindPreset(saved[i].options.preset));
        custom.id = "user:" + i; custom.name = saved[i].name; custom.builtin = false; custom.options = saved[i].options;
        presets.push(custom);
    }
    var result = [];
    query = String(query).toLowerCase();
    for (i = 0; i < presets.length; i++) {
        var p = presets[i];
        var searchable = (p.name + " " + p.category + " " + p.description + " " + p.tags).toLowerCase();
        if (searchable.indexOf(query) < 0 || (category !== "All" && p.category !== category)) { continue; }
        if (filter === "Favorites" && !tasContains(favorites, p.id)) { continue; }
        if (filter !== "All" && filter !== "Favorites" && p.tags.indexOf(filter) < 0) { continue; }
        p.favorite = tasContains(favorites, p.id); result.push(p);
    }
    return result;
}
function tasTextStats(text) {
    text = String(text).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    var words = text.match(/\S+/g);
    return {characters: text.length, words: words ? words.length : 0, lines: text.length ? text.split("\n").length : 0};
}
function tasFavoriteAction(id) { return runAction("Favorite Text Preset", function () { tasToggleFavorite(id); return true; }); }
function tasChooseColor(hex) {
    return runAction("Choose Text Color", function () {
        tasColor(hex);
        var chosen = $.colorPicker(parseInt(String(hex).replace(/^#/, ""), 16));
        return chosen < 0 ? null : colorToHex(chosen).substr(1);
    });
}
function tasDirections(id) {
    if (id === "wordCurrent") { return ["Forward"]; }
    if (id === "wordFocus" || id === "letterFocus") { return ["Bottom", "Top"]; }
    if (id === "mask") { return ["Bottom", "Top", "Left", "Right"]; }
    if (id === "typewriter" || id === "decoder" || id === "aurora") { return ["Forward", "Reverse"]; }
    if (id === "slot") { return ["Top", "Bottom"]; }
    if (id === "marquee") { return ["Left", "Right", "Top", "Bottom"]; }
    if (id === "neon" || id === "wiggle" || id === "ransom" || id === "glitch") { return ["Forward"]; }
    if (id === "scatter" || id === "evaporate") { return ["Top", "Bottom", "Left", "Right", "Outward", "Inward"]; }
    return ["Forward", "Reverse", "Left", "Right", "Top", "Bottom"];
}


// Source: src/core/textStudio.jsx
// Studio orchestration. No ScriptUI objects belong in this module.
var tasPreviewItem = null;
var tasPreviewOrigin = null;
var tasLastApply = null;
var tasLinkSerial = 0;
function tasSource(layer) { var text = layer.property("ADBE Text Properties"); return text ? text.property("ADBE Text Document") : null; }
function tasNumber(value, label, min, max) {
    var n = Number(value);
    if (!isFinite(n) || n < min || n > max || String(value).replace(/\s/g, "") === "") { throw new Error(label + " must be between " + min + " and " + max + "."); }
    return n;
}
function tasColor(hex) {
    hex = String(hex).replace(/^#/, "");
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) { throw new Error("Use a six-digit hex color, such as 5CE1E6."); }
    return colorToRGB(parseInt(hex, 16));
}
function tasValidate(options, comp, creationOnly, edgeTiming) {
    var o = tasCopy(options);
    var preset = tasFindPreset(o.preset);
    if (!tasContains(preset.modes, o.mode)) { throw new Error("Choose a supported segmentation mode for " + preset.name + "."); }
    var fields = {
        duration: [0.001, 10800], stagger: [0, 100], startOffset: [-10800, 10800], endOffset: [0, 10800], intensity: [0, 300], seed: [0, 999999],
        fontSize: [1, 1000], strokeWidth: [0, 100], tracking: [-1000, 1000], leading: [0, 2000], boxWidth: [1, 30000], boxHeight: [1, 30000],
        distance: [0, 3000], angle: [-720, 720], frequency: [0.01, 60], overshoot: [0, 80], damping: [1, 15], depth: [0, 3000], sections: [2, 20],
        trackingFrom: [-1000, 1000], trackingTo: [-1000, 1000], softness: [0, 200], contrast: [0.1, 5], beamWidth: [1, 2000], blur: [0, 100], glow: [0, 10], density: [2, 40], speed: [1, 3000], spacing: [0, 2000], repetitions: [2, 40]
    };
    var key;
    for (key in fields) { if (fields.hasOwnProperty(key)) { o[key] = tasNumber(o[key], key, fields[key][0], fields[key][1]); } }
    var colors = ["fill", "stroke", "colorA", "colorB", "colorC", "colorD"];
    var i;
    for (i = 0; i < colors.length; i++) { tasColor(o[colors[i]]); }
    if (!tasContains(["Seconds", "Frames"], o.units) || !tasContains(["Entrance", "Exit", "Entrance + Exit", "Loop"], o.phase) ||
        !tasContains(["Forward", "Reverse", "Left", "Right", "Top", "Bottom", "Outward", "Inward"], o.direction) ||
        !tasContains(["Smooth", "Linear", "Snappy"], o.easing)) { throw new Error("Choose valid timing controls."); }
    if (!creationOnly && !edgeTiming && o.phase === "Loop" && preset.tags.indexOf("Loop") < 0) { throw new Error("This preset does not support continuous animation. Choose Entrance or Exit."); }
    if (!creationOnly && !edgeTiming && o.preset === "marquee" && o.phase !== "Loop") { throw new Error("Marquee uses Loop timing. Choose Loop."); }
    if (!String(o.alphabet).length) { throw new Error("The scramble alphabet cannot be empty."); }
    o.seconds = o.units === "Frames" ? o.duration / comp.frameRate : o.duration;
    o.seconds = Math.max(comp.frameDuration, Math.round(o.seconds / comp.frameDuration) * comp.frameDuration);
    o.start = Math.round((comp.time + o.startOffset) / comp.frameDuration) * comp.frameDuration;
    if (!edgeTiming && (o.start < 0 || o.start >= comp.duration || (!creationOnly && o.phase !== "Loop" && o.start + o.seconds > comp.duration + 0.000001))) { throw new Error("The animation must fit within the active composition. Move the playhead or shorten its duration."); }
    o.text = String(o.text).replace(/\r\n/g, "\r").replace(/\n/g, "\r");
    if (o.target === "New text" && !/\S/.test(o.text)) { throw new Error("Paste or type some text first."); }
    if (o.text.length > 3000) { throw new Error("Use at most 3000 characters per operation to keep text animation responsive."); }
    return o;
}
function tasActiveComp() {
    var active = app.project ? app.project.activeItem : null;
    if (active instanceof CompItem) {
        if (tasPreviewItem && active === tasPreviewItem && tasPreviewOrigin) { return tasPreviewOrigin; }
        return active;
    }
    return null;
}
function tasCompositionStatus() {
    try {
        var comp = tasActiveComp();
        if (!comp) { return {status: "No active comp • enable Create comp if needed", fps: 30}; }
        var fps = comp.frameRate;
        return {status: comp.name + " • " + fps + " fps • " + comp.selectedLayers.length + " selected", fps: fps};
    } catch (error) { return {status: "Composition unavailable • select a composition and refresh", fps: 30}; }
}
function tasStatus() { return tasCompositionStatus().status; }
function tasNewTransaction() { return {layers: [], items: [], snapshots: [], notices: [], expressions: [], insertedMasks: [], addedKeys: [], repairedKeys: []}; }
function tasSnapshot(tx, layer) {
    var source = tasSource(layer);
    var snap = {layer: layer, effects: layer.property("ADBE Effect Parade").numProperties,
        masks: layer.property("ADBE Mask Parade").numProperties,
        animators: layer.property("ADBE Text Properties").property("ADBE Text Animators").numProperties,
        comment: layer.comment, inPoint: layer.inPoint, outPoint: layer.outPoint, motionBlur: layer.motionBlur, threeD: layer.threeDPerChar, threeDLayer: layer.threeDLayer,
        sourceExpression: source.expression, sourceEnabled: source.expressionEnabled,
        positionExpression: layer.property("ADBE Transform Group").property("ADBE Position").expression,
        positionEnabled: layer.property("ADBE Transform Group").property("ADBE Position").expressionEnabled};
    tx.snapshots.push(snap);
}
function tasRollback(tx) {
    var i;
    var j;
    for (i = tx.addedKeys.length - 1; i >= 0; i--) {
        try { var added = tx.addedKeys[i]; added.property.removeKey(added.property.nearestKeyIndex(added.time)); }
        catch (keyError) { /* Continue restoring the remaining changes. */ }
    }
    for (i = tx.repairedKeys.length - 1; i >= 0; i--) {
        try { var repaired = tx.repairedKeys[i]; repaired.property.setValueAtTime(repaired.time, repaired.value); }
        catch (repairError) { /* Continue restoring the remaining changes. */ }
    }
    for (i = tx.insertedMasks.length - 1; i >= 0; i--) {
        try { tx.insertedMasks[i].layer.property("ADBE Mask Parade").property(tx.insertedMasks[i].name).remove(); } catch (maskError) { /* Already removed. */ }
    }
    for (i = tx.snapshots.length - 1; i >= 0; i--) {
        try {
            var s = tx.snapshots[i];
            var groups = [s.layer.property("ADBE Effect Parade"), s.layer.property("ADBE Mask Parade"), s.layer.property("ADBE Text Properties").property("ADBE Text Animators")];
            var counts = [s.effects, s.masks, s.animators];
            for (j = 0; j < groups.length; j++) { while (groups[j].numProperties > counts[j]) { groups[j].property(groups[j].numProperties).remove(); } }
            var source = tasSource(s.layer);
            source.expression = s.sourceExpression;
            if (s.sourceExpression) { source.expressionEnabled = s.sourceEnabled; }
            s.layer.property("ADBE Transform Group").property("ADBE Position").expression = s.positionExpression;
            if (s.positionExpression) { s.layer.property("ADBE Transform Group").property("ADBE Position").expressionEnabled = s.positionEnabled; }
            s.layer.comment = s.comment; s.layer.motionBlur = s.motionBlur; s.layer.threeDPerChar = s.threeD; s.layer.threeDLayer = s.threeDLayer;
            s.layer.inPoint = s.inPoint; s.layer.outPoint = s.outPoint;
        } catch (error) { /* Continue restoring other resources. */ }
    }
    for (i = tx.expressions.length - 1; i >= 0; i--) {
        try {
            var previous = tx.expressions[i];
            var restored = previous.path ? tasEdgeProperty(previous.layer, previous.path) : previous.property;
            if (restored) { restored.expression = previous.expression; restored.expressionEnabled = previous.enabled; }
        } catch (expressionError) { /* Continue restoring the remaining changes. */ }
    }
    for (i = tx.layers.length - 1; i >= 0; i--) { try { tx.layers[i].remove(); } catch (layerError) { /* Already removed. */ } }
    for (i = tx.items.length - 1; i >= 0; i--) { try { tx.items[i].remove(); } catch (itemError) { /* Already removed. */ } }
}
function tasNotice(tx, message) { if (!tasContains(tx.notices, message)) { tx.notices.push(message); } }
function tasTypography(layer, o, tx) {
    var source = tasSource(layer);
    var doc = source.value;
    doc.text = o.text; doc.fontSize = o.fontSize;
    if (o.font) {
        try { doc.font = o.font; } catch (fontError) { tasNotice(tx, "Requested font is unavailable; AE's current font was used."); }
    }
    doc.applyFill = true; doc.fillColor = tasColor(o.fill); doc.applyStroke = o.strokeWidth > 0;
    if (o.strokeWidth > 0) { doc.strokeColor = tasColor(o.stroke); doc.strokeWidth = o.strokeWidth; }
    if (o.preset === "neon" && o.outline) { doc.applyStroke = true; doc.strokeColor = tasColor(o.colorA); doc.strokeWidth = Math.max(2, o.strokeWidth); }
    doc.tracking = o.tracking; doc.autoLeading = o.leading === 0;
    if (o.leading > 0) { doc.leading = o.leading; }
    doc.justification = o.alignment === "Left" ? ParagraphJustification.LEFT_JUSTIFY : (o.alignment === "Right" ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY);
    try { doc.fauxBold = !!o.bold; } catch (weightError) { if (o.bold) { tasNotice(tx, "This AE version cannot set faux bold; choose a bold PostScript font instead."); } }
    source.setValue(doc);
    var bounds = layer.sourceRectAtTime(o.start, false);
    var anchor = o.anchor === "Top left" ? [bounds.left, bounds.top, 0] : [bounds.left + bounds.width / 2, bounds.top + bounds.height / 2, 0];
    tasSetValue(layer.property("ADBE Transform Group").property("ADBE Anchor Point"), anchor);
    tasSetValue(layer.property("ADBE Transform Group").property("ADBE Position"), [layer.containingComp.width / 2, layer.containingComp.height / 2, 0]);
}
function tasCreateText(comp, o, tx) {
    var layer = o.box ? comp.layers.addBoxText([o.boxWidth, o.boxHeight], o.text) : comp.layers.addText(o.text);
    tx.layers.push(layer);
    layer.name = TAS_PREFIX + o.text.replace(/[\r\n]/g, " ").substr(0, 42);
    applyLabel(layer, "text");
    tasTypography(layer, o, tx);
    return layer;
}
function tasGetSelection(comp, edgeTiming) {
    var selected = comp.selectedLayers;
    var i;
    if (!selected.length) { throw new Error("Select at least one unlocked text layer, or choose New text."); }
    if (selected.length > 20) { throw new Error("Animate at most 20 selected text layers per operation."); }
    for (i = 0; i < selected.length; i++) {
        if (selected[i].locked || !tasSource(selected[i])) { throw new Error("Selection contains locked or non-text layers. Select only unlocked text layers; no layers were changed."); }
        var managedEdge = edgeTiming && currentPanelComment(selected[i].comment).indexOf(TAS_MARKER) >= 0;
        if (!managedEdge && currentPanelComment(selected[i].comment).indexOf(TAS_MARKER) >= 0) { throw new Error("This selection already has a Studio animation. Use In or Out to add its missing edge, or Undo before replacing the preset."); }
        var groups = [tasEffects(selected[i]), tasAnimators(selected[i]), selected[i].property("ADBE Mask Parade")];
        var groupIndex;
        var propertyIndex;
        for (groupIndex = 0; groupIndex < groups.length; groupIndex++) {
            for (propertyIndex = 1; propertyIndex <= groups[groupIndex].numProperties; propertyIndex++) {
                if (!managedEdge && tasHasStudioPrefix(groups[groupIndex].property(propertyIndex).name)) { throw new Error("A selected layer already contains Studio controls. Select the original or undo the prior animation to avoid overwriting named resources."); }
            }
        }
        var text = tasSource(selected[i]).value.text;
        if (!/\S/.test(text)) { throw new Error("A selected text layer is empty."); }
        if (text.length > 3000) { throw new Error("A selected text layer exceeds the 3000-character operation limit."); }
    }
    return selected;
}
function tasCheckWindow(layer, o) {
    if (o.start < layer.inPoint - 0.000001 || o.start >= layer.outPoint || (o.phase !== "Loop" && o.start + o.seconds > layer.outPoint + 0.000001)) { throw new Error(layer.name + ": animation falls outside the layer in/out points."); }
    if (o.phase === "Entrance + Exit" && layer.outPoint - o.endOffset - o.seconds < o.start + o.seconds) {
        throw new Error(layer.name + ": entrance and exit would overlap. Reduce duration or end offset.");
    }
}
function tasTimingKeys(layer, o) {
    if (o.phase === "Exit") { return [[o.start, 100], [o.start + o.seconds, 0]]; }
    if (o.phase === "Entrance + Exit") { return [[o.start, 0], [o.start + o.seconds, 100], [layer.outPoint - o.endOffset - o.seconds, 100], [layer.outPoint - o.endOffset, 0]]; }
    if (o.phase === "Loop") { return [[o.start, 100]]; }
    return [[o.start, 0], [o.start + o.seconds, 100]];
}
// Resolve each layer independently; edge actions ignore the playhead and offsets.
function tasLayerEdgeOptions(layer, options, edge) {
    var o = tasCopy(options);
    // ExtendScript associates unparenthesized nested ternaries incorrectly.
    if (edge === "in") { o.phase = "Entrance"; }
    else if (edge === "out") { o.phase = "Exit"; }
    else { o.phase = "Entrance + Exit"; }
    o.start = edge === "out" ? layer.outPoint - o.seconds : layer.inPoint;
    o.startOffset = 0; o.endOffset = 0;
    tasCheckWindow(layer, o);
    return o;
}
// Extend the existing system instead of adding conflicting controls/animators.
function tasRememberEdges(layer, edges) {
    layer.comment = "[GOAT FX Text Edges " + edges + "]\n" + currentPanelComment(layer.comment).replace(/\[GOAT FX Text Edges (in|out|both)\]\r?\n?/g, "");
}
function tasComplementEdge(layer, o, edge) {
    if (currentPanelComment(layer.comment).indexOf(TAS_MARKER) < 0) { return null; }
    if (currentPanelComment(layer.comment).indexOf(TAS_MARKER + " auxiliary") >= 0) { throw new Error("Select the original animated text, not its generated helper layer."); }
    if (currentPanelComment(layer.comment).indexOf("[GOAT FX Text Mixed Edges]") >= 0) { throw new Error("Undo the previous split-layer mixed edge, then reapply it to use one text layer."); }
    if (currentPanelComment(layer.comment).indexOf("[GOAT FX Text Native Edges]") >= 0) { return {completed: true}; }
    var lines = currentPanelComment(layer.comment).split(/\r?\n/);
    var mixed = !tasContains(lines, TAS_MARKER + " " + o.preset);
    var effect = tasEffects(layer).property(tasControlPrefix(layer) + "Progress");
    var progress = effect ? effect.property(1) : null;
    if (!progress || progress.expression) { throw new Error("The preset's Progress control is missing or has a custom expression. Restore it before adding an edge."); }
    var remembered = /\[GOAT FX Text Edges (in|out|both)\]/.exec(currentPanelComment(layer.comment));
    var tolerance = Math.max(0.000001, layer.containingComp.frameDuration / 2);
    if (progress.numKeys === 4 && ((remembered && remembered[1] === "both") ||
        (Math.abs(progress.keyTime(1) - layer.inPoint) < tolerance && Math.abs(progress.keyTime(4) - layer.outPoint) < tolerance))) { return []; }
    if (progress.numKeys !== 2) { throw new Error("This preset has custom timing. Restore its original edge keys before adding an edge."); }
    var oldStart = progress.keyTime(1), oldEnd = progress.keyTime(2);
    var atStart = Math.abs(oldStart - layer.inPoint) < tolerance;
    var atEnd = Math.abs(oldEnd - layer.outPoint) < tolerance;
    var existing = remembered ? remembered[1] : "";
    // Older installations have no edge metadata. Prefer actual placement over
    // exact native numeric values (which may be rounded or host-wrapped).
    if (!existing && atStart !== atEnd) { existing = atStart ? "in" : "out"; }
    if (!existing) {
        var first = Number(progress.keyValue(1)), last = Number(progress.keyValue(2));
        if (isFinite(first) && isFinite(last) && Math.abs(last - first) > 0.000001) { existing = last > first ? "in" : "out"; }
    }
    if (existing !== "in" && existing !== "out") { throw new Error("Cannot identify the existing edge from its timing. Restore the preset's original two Progress keys."); }
    if (edge === existing) { return []; }
    if (mixed && edge === "both") { throw new Error("This layer already has an edge. Choose In or Out to add a different style at its missing edge."); }
    var incoming = existing === "in", outgoing = !incoming;
    var legacyReversed = incoming && Number(progress.keyValue(1)) > Number(progress.keyValue(2));
    var start = incoming ? layer.outPoint - o.seconds : layer.inPoint;
    var end = start + o.seconds;
    if ((incoming && start <= oldEnd) || (outgoing && end >= oldStart)) { throw new Error("The entrance and exit need a gap. Shorten the new duration or lengthen the layer."); }
    var layers = [layer], link = /\[GOAT FX Text Link [^\]]+\]/.exec(currentPanelComment(layer.comment)), i;
    if (link) {
        for (i = 1; i <= layer.containingComp.numLayers; i++) {
            var candidate = layer.containingComp.layer(i);
            if (candidate !== layer && currentPanelComment(candidate.comment).indexOf(link[0]) >= 0 && currentPanelComment(candidate.comment).indexOf(TAS_MARKER + " auxiliary") >= 0) {
                if (candidate.locked) { throw new Error("Unlock the preset's helper layers before adding the other edge."); }
                layers.push(candidate);
            }
        }
    } else if (mixed || tasContains(["glitch", "neon", "wipe", "marquee"], o.preset)) {
        // Older builds did not identify which main layer owns an echo/strip copy.
        // Never guess and retime another animation's helper layers.
        for (i = 1; i <= layer.containingComp.numLayers; i++) {
            var legacy = layer.containingComp.layer(i);
            if (currentPanelComment(legacy.comment).indexOf(TAS_MARKER + " auxiliary") >= 0 && !/\[GOAT FX Text Link [^\]]+\]/.test(currentPanelComment(legacy.comment))) {
                throw new Error("This older preset has unlinked helper layers. Undo and reapply it once with this update; then In and Out can be added separately.");
            }
        }
    }
    if (mixed) { return {mixed: true, layers: layers, incoming: incoming, start: start, end: end}; }
    var additions = [];
    function collect(property) {
        var k;
        if (property.numProperties) { for (k = 1; k <= property.numProperties; k++) { collect(property.property(k)); } }
        else if (property.numKeys && !property.expression) {
            for (k = 1; k <= property.numKeys; k++) {
                var time = property.keyTime(k);
                if (time < oldStart - 0.000001 || time > oldEnd + 0.000001) { throw new Error("The preset has custom keyframes outside its original edge. Undo those timing edits before adding an edge."); }
                // A broken legacy In is still an Out curve. Copy it forward
                // for the new Out; tasUpgradeProgress repairs the original In.
                var fraction = legacyReversed ? (time - oldStart) / (oldEnd - oldStart) : (oldEnd - time) / (oldEnd - oldStart);
                var addition = {property: property, time: start + fraction * (end - start), value: property.keyValue(k)};
                if (typeof property.keyInInterpolationType === "function") {
                    addition.inType = legacyReversed ? property.keyInInterpolationType(k) : property.keyOutInterpolationType(k);
                    addition.outType = legacyReversed ? property.keyOutInterpolationType(k) : property.keyInInterpolationType(k);
                    addition.inEase = legacyReversed ? property.keyInTemporalEase(k) : property.keyOutTemporalEase(k);
                    addition.outEase = legacyReversed ? property.keyOutTemporalEase(k) : property.keyInTemporalEase(k);
                }
                additions.push(addition);
            }
        }
    }
    for (i = 0; i < layers.length; i++) {
        var groups = [tasEffects(layers[i]), tasAnimators(layers[i]), layers[i].property("ADBE Mask Parade")], g, j;
        for (g = 0; g < groups.length; g++) {
            for (j = 1; j <= groups[g].numProperties; j++) {
                var property = groups[g].property(j);
                if (tasHasStudioPrefix(property.name)) { collect(property); }
            }
        }
    }
    additions.layers = layers;
    return additions;
}
function tasApplyComplement(additions, tx) {
    var i;
    for (i = 0; additions.layers && i < additions.layers.length; i++) { tasSnapshot(tx, additions.layers[i]); }
    for (i = 0; i < additions.length; i++) {
        var added = additions[i];
        added.property.setValueAtTime(added.time, added.value);
        tx.addedKeys.push(added);
        var index = added.property.nearestKeyIndex(added.time);
        added.property.setInterpolationTypeAtKey(index, added.inType || KeyframeInterpolationType.LINEAR, added.outType || KeyframeInterpolationType.LINEAR);
        if (added.inEase && added.inType === KeyframeInterpolationType.BEZIER && added.outType === KeyframeInterpolationType.BEZIER) {
            added.property.setTemporalEaseAtKey(index, added.inEase, added.outEase);
        }
    }
    for (i = 0; additions.layers && i < additions.layers.length; i++) { tasRememberEdges(additions.layers[i], "both"); }
}
// Edge styles have independent controls and native resources on the same layer.
function tasEdgeProperty(layer, path) {
    var p = layer, i;
    for (i = 0; i < path.length; i++) { p = p.property(path[i]); }
    return p;
}
function tasEdgeWrite(layer, path, expression, tx) {
    var p = tasEdgeProperty(layer, path);
    tx.expressions.push({layer: layer, path: path, expression: p.expression, enabled: p.expressionEnabled});
    tasExpression(p, expression, {});
}
function tasEdgeBranch(condition, active, inactive) {
    return 'if (' + condition + ') {\n' + (active || 'value;') + '\n} else {\n' + inactive + '\n}';
}
function tasEdgeResources(layer, prefix) {
    var result = {animators: [], effects: [], masks: []}, kinds = ['animators', 'effects', 'masks'];
    var groups = [tasAnimators(layer), tasEffects(layer), layer.property('ADBE Mask Parade')], i, j;
    for (i = 0; i < groups.length; i++) {
        for (j = 1; j <= groups[i].numProperties; j++) {
            if (groups[i].property(j).name.indexOf(prefix) === 0) { result[kinds[i]].push(groups[i].property(j).name); }
        }
    }
    return result;
}
function tasEdgeGate(layer, resources, condition, tx) {
    var i, j, p, selectors, path, built;
    for (i = 0; i < resources.animators.length; i++) {
        selectors = tasAnimators(layer).property(resources.animators[i]).property('ADBE Text Selectors');
        for (j = 1; j <= selectors.numProperties; j++) {
            path = ['ADBE Text Properties', 'ADBE Text Animators', resources.animators[i], 'ADBE Text Selectors', j];
            p = selectors.property(j).property('ADBE Text Expressible Amount');
            if (p) { path.push('ADBE Text Expressible Amount'); }
            else {
                path.push('ADBE Text Range Advanced'); path.push('ADBE Text Selector Max Amount');
                p = tasEdgeProperty(layer, path);
            }
            tasEdgeWrite(layer, path, tasEdgeBranch(condition, p.expression, '0;'), tx);
        }
    }
    for (i = 0; i < resources.effects.length; i++) {
        p = tasEffects(layer).property(resources.effects[i]);
        if (p.matchName === 'ADBE Slider Control') { continue; }
        built = p.property('ADBE Effect Built In Params');
        if (!built || !built.property('ADBE Effect Mask Opacity')) { throw new Error('This AE effect cannot isolate its In/Out opacity: ' + p.name); }
        path = ['ADBE Effect Parade', resources.effects[i], 'ADBE Effect Built In Params', 'ADBE Effect Mask Opacity'];
        p = tasEdgeProperty(layer, path);
        tasEdgeWrite(layer, path, tasEdgeBranch(condition, p.expression, '0;'), tx);
    }
    for (i = 0; i < resources.masks.length; i++) {
        p = layer.property('ADBE Mask Parade').property(resources.masks[i]);
        path = ['ADBE Mask Parade', resources.masks[i]];
        if (p.maskMode === MaskMode.INTERSECT) {
            // An inactive intersect mask must cover everything, rather than be transparent.
            tasEdgeWrite(layer, path.concat(['ADBE Mask Shape']), tasEdgeBranch(condition, p.property('ADBE Mask Shape').expression,
                'createPath([[-1000000,-1000000],[1000000,-1000000],[1000000,1000000],[-1000000,1000000]],[],[],true);'), tx);
            tasEdgeWrite(layer, path.concat(['ADBE Mask Feather']), tasEdgeBranch(condition, p.property('ADBE Mask Feather').expression, '[0,0];'), tx);
        } else {
            tasEdgeWrite(layer, path.concat(['ADBE Mask Opacity']), tasEdgeBranch(condition, p.property('ADBE Mask Opacity').expression, '0;'), tx);
        }
    }
}
function tasApplyMixedEdge(layer, o, plan, tx) {
    tasSnapshot(tx, layer);
    var base = TAS_PREFIX, oldPrefix = tasControlPrefix(layer), old = tasEdgeResources(layer, oldPrefix), i;
    var source = tasSource(layer), position = layer.property('ADBE Transform Group').property('ADBE Position');
    var oldSource = source.expression, oldPosition = position.expression;
    var edgeName = plan.incoming ? 'Out' : 'In';
    var next = tasCopy(o); next.sameLayerEdges = true;
    var prefix = base + edgeName + ' / ';
    var boundary = 'thisLayer.effect(' + JSON.stringify(prefix + 'Progress') + ')(1).key(' + (plan.incoming ? 1 : 2) + ').time';
    var oldCondition = 'time<' + boundary, newCondition = 'time>=' + boundary;
    if (!plan.incoming) { oldCondition = 'time>=' + boundary; newCondition = 'time<' + boundary; }
    var originalLayerCount = tx.layers.length;
    // All generated expressions capture the namespace while they are constructed.
    TAS_PREFIX = prefix;
    try { tasBuildAnimation({layer: layer, comp: layer.containingComp, o: next, tx: tx}); }
    finally { TAS_PREFIX = base; }
    if (tx.layers.length !== originalLayerCount) { throw new Error('The selected edge tried to create helper layers. No mixed animation was committed.'); }
    var fresh = tasEdgeResources(layer, prefix);
    // Exclude the new namespace from the existing edge's resources.
    // old was captured before construction, so each native group belongs to one edge.
    var newSource = source.expression, newPosition = position.expression;
    if (newSource !== oldSource) {
        tasExpression(source, tasEdgeBranch(newCondition, newSource, oldSource || 'value;'), {});
    }
    if (newPosition !== oldPosition) {
        tasExpression(position, tasEdgeBranch(newCondition, newPosition, oldPosition || 'value;'), {});
    } else if (oldPosition && currentPanelComment(layer.comment).indexOf(TAS_MARKER + ' marquee') >= 0) {
        tasExpression(position, tasEdgeBranch(oldCondition, oldPosition, 'value;'), {});
    }
    // Source Text belongs to both phases. Gate an existing source-expression style
    // even when the new style does not need to replace Source Text itself.
    if (newSource === oldSource && oldSource.indexOf(oldPrefix) >= 0) {
        tasExpression(source, tasEdgeBranch(oldCondition, oldSource, 'value;'), {});
    }
    if (old.masks.length || fresh.masks.length) {
        var oldAdd = false, newAdd = false, masks = layer.property('ADBE Mask Parade');
        for (i = 0; i < old.masks.length; i++) { if (masks.property(old.masks[i]).maskMode === MaskMode.ADD) { oldAdd = true; } }
        for (i = 0; i < fresh.masks.length; i++) { if (masks.property(fresh.masks[i]).maskMode === MaskMode.ADD) { newAdd = true; } }
        var neutralName = base + 'Edge neutral window';
        tasMask({layer: layer}, 'Edge neutral window', [[-1000000,-1000000],[1000000,-1000000],[1000000,1000000],[-1000000,1000000]], 0);
        tx.insertedMasks.push({layer: layer, name: neutralName});
        masks.property(neutralName).moveTo(1);
        tasExpression(masks.property(neutralName).property('ADBE Mask Opacity'),
            tasEdgeBranch(oldCondition, oldAdd ? '0;' : '100;', newAdd ? '0;' : '100;'), {});
    }
    tasEdgeGate(layer, old, oldCondition, tx);
    tasEdgeGate(layer, fresh, newCondition, tx);
    // Existing decorative helpers belong to the original edge only; no new
    // text copies are made for the second edge.
    for (i = 1; i < plan.layers.length; i++) {
        tasSnapshot(tx, plan.layers[i]);
        var opacity = plan.layers[i].property('ADBE Transform Group').property('ADBE Opacity');
        tasEdgeWrite(plan.layers[i], ['ADBE Transform Group', 'ADBE Opacity'], tasEdgeBranch(oldCondition, opacity.expression, '0;'), tx);
    }
    layer.comment += '\n' + TAS_MARKER + ' ' + o.preset + '\n[GOAT FX Text Native Edges]';
    tasRememberEdges(layer, 'both');
}
function tasSameSelection(previous, current) {
    if (!previous || previous.length !== current.length) { return false; }
    var i;
    for (i = 0; i < current.length; i++) { if (previous[i] !== current[i]) { return false; } }
    return true;
}
function tasApply(options, kind, edgeTiming) {
    return runAction(kind === "preview" ? "Preview Text Animation" : "Text Animation Studio", function () {
        var tx = tasNewTransaction();
        var comp = tasActiveComp();
        var originalComp = comp;
        try {
            if (edgeTiming && (!tasContains(["in", "out", "both"], edgeTiming) || kind !== "apply" || options.target !== "Selected text")) { throw new Error("Choose In, Out or Both for selected text layers."); }
            if (!comp) {
                if (!options.newComp || options.target !== "New text") { throw new Error("No active composition. Open one, or enable Create comp if needed with New text mode."); }
                if (!app.project) { throw new Error("Open an After Effects project first."); }
                comp = app.project.items.addComp("GOAT FX Text Studio", 1920, 1080, 1, 10, 30); tx.items.push(comp);
            }
            var o = tasValidate(options, comp, kind === "create", edgeTiming);
            var selected = o.target === "Selected text" ? tasGetSelection(comp, edgeTiming) : [];
            var i, layerOptions = [], complements = [];
            // Validate the full selection before changing any layers.
            for (i = 0; i < selected.length; i++) {
                layerOptions.push(edgeTiming ? tasLayerEdgeOptions(selected[i], o, edgeTiming) : o);
                tasCheckWindow(selected[i], layerOptions[i]);
                complements.push(edgeTiming ? tasComplementEdge(selected[i], layerOptions[i], edgeTiming) : null);
            }
            if (kind === "preview") {
                var preview = originalComp ? app.project.items.addComp("GOAT FX Text Preview", comp.width, comp.height, comp.pixelAspect, comp.duration, comp.frameRate) : comp;
                if (originalComp) { tx.items.push(preview); }
                preview.name = "GOAT FX Text Preview"; preview.comment = TAS_MARKER + " preview"; preview.time = comp.time;
                var copied = [];
                for (i = 0; i < selected.length; i++) { selected[i].copyToComp(preview); copied.push(preview.layer(1)); }
                selected = copied; comp = preview;
            }
            var signature = JSON.stringify(options) + "|" + comp.id + "|" + o.start + "|" + kind + "|" + (edgeTiming || "");
            if (!edgeTiming && kind !== "preview" && tasLastApply && tasLastApply.signature === signature && tasSameSelection(tasLastApply.selection, selected)) {
                var stillExists = false;
                try { stillExists = tasLastApply.layer.containingComp === comp; } catch (removedError) { /* Undo removed it. */ }
                if (stillExists) { throw new Error("This exact operation was just applied. Change the text, settings or playhead before applying again; Undo removes the previous result."); }
            }
            var targets = [];
            if (o.target === "New text" || kind === "create") { targets.push(tasCreateText(comp, o, tx)); }
            else {
                for (i = 0; i < selected.length; i++) {
                    var target = selected[i];
                    if (o.duplicate && kind !== "preview") { target = target.duplicate(); tx.layers.push(target); target.name = TAS_PREFIX + selected[i].name; applyLabel(target, "text"); }
                    targets.push(target);
                }
            }
            for (i = 0; i < targets.length; i++) {
                if (kind !== "create") {
                    if (complements[i]) {
                        if (complements[i].completed) { continue; }
                        if (complements[i].mixed) { tasApplyMixedEdge(targets[i], layerOptions[i], complements[i], tx); continue; }
                        tasUpgradeProgress(targets[i], tx);
                        var owner = /\[GOAT FX Text Link [^\]]+\]/.exec(currentPanelComment(targets[i].comment)), member;
                        if (owner) {
                            for (member = 1; member <= comp.numLayers; member++) {
                                var linked = comp.layer(member);
                                if (linked !== targets[i] && currentPanelComment(linked.comment).indexOf(owner[0]) >= 0) { tasUpgradeProgress(linked, tx); }
                            }
                        }
                        tasApplyComplement(complements[i], tx); continue;
                    }
                    var targetOptions = edgeTiming ? layerOptions[i] : o;
                    tasCheckWindow(targets[i], targetOptions);
                    tasSnapshot(tx, targets[i]);
                    var ctx = {layer: targets[i], comp: comp, o: targetOptions, tx: tx};
                    var firstHelper = tx.layers.length;
                    tasBuildAnimation(ctx);
                    var link = "[GOAT FX Text Link " + new Date().getTime() + "-" + (++tasLinkSerial) + "]";
                    targets[i].comment += (targets[i].comment ? "\n" : "") + link + "\n" + TAS_MARKER + " " + o.preset;
                    if (edgeTiming) { tasRememberEdges(targets[i], edgeTiming); }
                    var helper;
                    for (helper = firstHelper; helper < tx.layers.length; helper++) { tx.layers[helper].comment += "\n" + link; }
                    targets[i].motionBlur = o.motionBlur;
                }
            }
            if (kind === "preview") {
                var oldPreview = tasPreviewItem;
                tasPreviewItem = comp; tasPreviewOrigin = originalComp;
                if (oldPreview && oldPreview !== comp) { try { if (oldPreview.comment === TAS_MARKER + " preview") { oldPreview.remove(); } } catch (oldError) { /* Preview already deleted by user. */ } }
                comp.workAreaStart = 0;
                comp.workAreaDuration = Math.min(comp.duration - o.start, Math.max(o.seconds * 3, 3));
                comp.workAreaStart = o.start;
            }
            if (edgeTiming) {
                for (i = 0; i < tx.layers.length; i++) {
                    if (tx.layers[i].comment.indexOf(TAS_MARKER + " auxiliary") >= 0) { tx.layers[i].selected = false; }
                }
                for (i = 0; i < targets.length; i++) { targets[i].selected = true; }
            }
            comp.openInViewer();
            if (kind === "preview") { comp.time = o.start; }
            if (kind !== "preview") { tasLastApply = {signature: signature, layer: targets[0], selection: selected.slice(0)}; }
            tasSaveOptions(options);
            if (o.motionBlur && !comp.motionBlur) { tasNotice(tx, "Layer motion blur is enabled. Enable the composition's Motion Blur switch to render it; the comp switch was left unchanged."); }
            if (tx.notices.length) { alert(tx.notices.join("\n\n"), "GOAT FX Text Studio"); }
            return {count: targets.length, preview: kind === "preview", message: kind === "preview" ? "Preview comp ready. Press Space in its viewer; Close Preview removes it." : "Created editable text animation. Undo once to remove this operation."};
        } catch (error) { tasRollback(tx); throw error; }
    });
}
function tasClosePreview() {
    return runAction("Close Text Preview", function () {
        if (tasPreviewItem) { try { if (tasPreviewItem.comment === TAS_MARKER + " preview") { tasPreviewItem.remove(); } } catch (error) { /* Already removed. */ } }
        tasPreviewItem = null;
        if (tasPreviewOrigin) { try { tasPreviewOrigin.openInViewer(); } catch (originError) { /* Source removed. */ } }
        tasPreviewOrigin = null;
    });
}


// Source: src/core/textAnimation.jsx
// Native property helpers reacquire indexed groups after additions (AE invalidates old handles).
// Respect the host property's actual vector size (RGB/RGBA and 2D/3D differ).
function tasSetValue(property, value) {
    if (value instanceof Array) {
        var nativeValue = property.value;
        if (nativeValue && typeof nativeValue.length === "number") {
            var adjusted = [];
            var i;
            for (i = 0; i < nativeValue.length; i++) { adjusted.push(i < value.length ? value[i] : nativeValue[i]); }
            value = adjusted;
        }
    }
    property.setValue(value);
}
function tasEffects(layer) { return layer.property("ADBE Effect Parade"); }
function tasControlPrefix(layer) {
    var effects = tasEffects(layer), i;
    if (effects.property(TAS_PREFIX + "Progress")) { return TAS_PREFIX; }
    for (i = 0; i < PREVIOUS_PANEL_NAMES.length; i++) {
        var prefix = PREVIOUS_PANEL_NAMES[i] + " Text / ";
        if (effects.property(prefix + "Progress")) { return prefix; }
    }
    return TAS_PREFIX;
}
function tasHasStudioPrefix(value, expression) {
    var index = value.indexOf(TAS_BASE_PREFIX), i;
    if (expression ? index >= 0 : index === 0) { return true; }
    for (i = 0; i < PREVIOUS_PANEL_NAMES.length; i++) {
        index = value.indexOf(PREVIOUS_PANEL_NAMES[i] + " Text / ");
        if (expression ? index >= 0 : index === 0) { return true; }
    }
    return false;
}
function tasAnimators(layer) { return layer.property("ADBE Text Properties").property("ADBE Text Animators"); }
// Temporary native-host evidence for the reported reversed text animation.
// Reading properties does not move the playhead or change the project.
function tasWriteDiagnostic(comp, layers, request, build, filename) {
    if (!comp || typeof File === "undefined") { return false; }
    var report = {schema: 1, build: build, aeVersion: String(app.version), request: request,
        time: comp.time, fps: comp.frameRate, engine: "", layers: []};
    try { report.engine = String(app.project.expressionEngine); } catch (engineError) { /* Older AE versions omit this. */ }
    function simple(value) {
        if (typeof value === "number" || typeof value === "boolean" || typeof value === "string") { return value; }
        if (value instanceof Array) { return value; }
        return "[host object]";
    }
    var i;
    for (i = 0; i < layers.length && i < 3; i++) {
        var layer = layers[i];
        var record = {index: layer.index, inPoint: layer.inPoint, outPoint: layer.outPoint,
            startTime: layer.startTime, stretch: layer.stretch, comment: layer.comment, properties: []};
        var progressEffect = tasEffects(layer).property(tasControlPrefix(layer) + "Progress");
        var progress = progressEffect ? progressEffect.property(1) : null;
        var times = [comp.time, layer.inPoint];
        if (progress && progress.numKeys) {
            times.push(progress.keyTime(1));
            times.push((progress.keyTime(1) + progress.keyTime(progress.numKeys)) / 2);
            times.push(progress.keyTime(progress.numKeys));
        }
        function collect(property, path) {
            if (record.properties.length >= 160) { return; }
            var p, k;
            if (property.numProperties) {
                for (p = 1; p <= property.numProperties; p++) {
                    var child = property.property(p);
                    collect(child, path + "/" + child.matchName + " (" + child.name + ")");
                }
            } else {
                var entry = {path: path, keys: [], samples: []};
                try {
                    entry.expression = property.expression || "";
                    entry.enabled = property.expressionEnabled;
                    entry.error = property.expressionError || "";
                    for (k = 1; k <= property.numKeys && k <= 20; k++) { entry.keys.push([property.keyTime(k), simple(property.keyValue(k))]); }
                    // Source Text is excluded so diagnostic files never copy the user's text.
                    if (property.matchName !== "ADBE Text Document") {
                        for (k = 0; k < times.length; k++) { entry.samples.push([times[k], simple(property.valueAtTime(times[k], false))]); }
                    }
                    entry.error = property.expressionError || entry.error;
                } catch (readError) { entry.readError = String(readError); }
                record.properties.push(entry);
            }
        }
        collect(layer.property("ADBE Transform Group"), "Transform");
        collect(tasEffects(layer), "Effects");
        collect(layer.property("ADBE Text Properties"), "Text");
        collect(layer.property("ADBE Mask Parade"), "Masks");
        report.layers.push(record);
    }
    var file = null;
    try {
        file = new File("/tmp/" + filename);
        file.encoding = "UTF-8";
        if (!file.open("w")) { return false; }
        file.write(JSON.stringify(report)); file.close(); return true;
    } catch (writeError) { try { if (file) { file.close(); } } catch (closeError) { /* Diagnostics must not interrupt animation. */ } return false; }
}
function tasAddEffect(ctx, match, label, optional) {
    var effects = tasEffects(ctx.layer);
    if (!effects.canAddProperty(match)) {
        if (optional) { return null; }
        throw new Error("This AE installation cannot add " + match + ". No animation was committed.");
    }
    try {
        var effect = effects.addProperty(match);
        effect.name = TAS_PREFIX + label;
        return effect.name;
    } catch (error) { if (optional) { return null; } throw error; }
}
function tasEffect(ctx, name) { return tasEffects(ctx.layer).property(name); }
function tasControl(ctx, label, value) {
    var name = tasAddEffect(ctx, "ADBE Slider Control", label, false);
    tasEffect(ctx, name).property("ADBE Slider Control-0001").setValue(value);
    return name;
}
function tasExpression(property, expression, ctx) {
    if (!property || !property.canSetExpression) { throw new Error("This property cannot host the required expression."); }
    property.expression = expression;
    property.expressionEnabled = true;
    if (property.expressionError) { throw new Error("AE rejected a text expression: " + property.expressionError); }
}
function tasKeys(property, pairs, easing) {
    var i;
    var j;
    for (i = 0; i < pairs.length; i++) { property.setValueAtTime(pairs[i][0], pairs[i][1]); }
    for (i = 1; i <= property.numKeys; i++) {
        try {
            if (easing === "Linear") { property.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR); }
            else {
                property.setInterpolationTypeAtKey(i, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
                var v = property.keyValue(i);
                var count = v instanceof Array ? v.length : 1;
                if (property.propertyValueType === PropertyValueType.TwoD_SPATIAL || property.propertyValueType === PropertyValueType.ThreeD_SPATIAL) { count = 1; }
                var ease = [];
                for (j = 0; j < count; j++) { ease.push(new KeyframeEase(0, easing === "Snappy" ? 65 : 33.333)); }
                property.setTemporalEaseAtKey(i, ease, ease);
            }
        } catch (error) { /* Created keys remain valid if optional easing is unsupported. */ }
    }
}
function tasProgressExpression(ctx, prefix) {
    // Key times remain editable. Direction is the requested phase, never the
    // polarity of the slider values. A later complementary edge adds four keys.
    var phase = ctx.o.phase;
    return '(function(){var bcTiming=thisLayer.effect(' + JSON.stringify((prefix || TAS_PREFIX) + "Progress") + ')(1);' +
        'function bcRamp(a,b){return Math.max(0,Math.min(1,(time-a)/Math.max(0.000001,b-a)));}' +
        'if(bcTiming.numKeys>=4){return Math.min(bcRamp(bcTiming.key(1).time,bcTiming.key(2).time),1-bcRamp(bcTiming.key(bcTiming.numKeys-1).time,bcTiming.key(bcTiming.numKeys).time));}' +
        (phase === "Loop" ? 'return 1;' : 'if(bcTiming.numKeys<2){return 1;}return ' + (phase === "Exit" ? '1-' : '') + 'bcRamp(bcTiming.key(1).time,bcTiming.key(2).time);') + '})()';
}
function tasUpgradeProgress(layer, tx) {
    var prefix = tasControlPrefix(layer);
    var control = tasEffects(layer).property(prefix + "Progress");
    if (!control) { return; }
    var progress = control.property(1);
    if (progress.numKeys < 2) { return; }
    var state = /\[GOAT FX Text Edges (in|out|both)\]/.exec(currentPanelComment(layer.comment));
    var phase = state ? (state[1] === "out" ? "Exit" : "Entrance") :
        (Math.abs(progress.keyTime(1) - layer.inPoint) < layer.containingComp.frameDuration / 2 ? "Entrance" : "Exit");
    var replacement = tasProgressExpression({o: {phase: phase}}, prefix);
    var repairDirection = phase === "Entrance" && progress.numKeys === 2 && Number(progress.keyValue(1)) > Number(progress.keyValue(2));
    var firstTime = progress.keyTime(1), lastTime = progress.keyTime(progress.numKeys);
    var name = JSON.stringify(prefix + "Progress");
    var old = ['Math.max(0,Math.min(1,thisLayer.effect(' + name + ')(1).valueAtTime(time)/100))',
        'Math.max(0,Math.min(1,effect(' + name + ')(1)/100))'];
    // Earlier builds already generated a time-driven expression, but the native
    // ternary bug selected Exit while recording the user's requested In.
    old.push(tasProgressExpression({o: {phase: phase === "Entrance" ? "Exit" : "Entrance"}}, prefix));
    function upgrade(property) {
        var i;
        if (property.numProperties) { for (i = 1; i <= property.numProperties; i++) { upgrade(property.property(i)); } }
        else {
          if (repairDirection && property.numKeys && !property.expression) {
            if (layer.locked) { throw new Error("Unlock the preset's helper layers before repairing its animation."); }
            var keys = [], k;
            for (k = 1; k <= property.numKeys; k++) {
                var keyTime = property.keyTime(k);
                if (keyTime < firstTime - 0.000001 || keyTime > lastTime + 0.000001) { throw new Error("The preset has custom timing outside its original In. Restore those edits before repairing its direction."); }
                keys.push({time: keyTime, value: property.keyValue(k)});
            }
            for (k = 0; k < keys.length; k++) {
                tx.repairedKeys.push({property: property, time: keys[k].time, value: keys[k].value});
                property.setValueAtTime(keys[k].time, keys[keys.length - 1 - k].value);
            }
          }
          if (property.expression) {
            var expression = property.expression;
            for (i = 0; i < old.length; i++) { expression = expression.split(old[i]).join(replacement); }
            if (expression !== property.expression) {
                if (layer.locked) { throw new Error("Unlock the preset's helper layers before updating its animation."); }
                tx.expressions.push({property: property, expression: property.expression, enabled: property.expressionEnabled});
                tasExpression(property, expression, {});
            }
          }
        }
    }
    var groups = [tasEffects(layer), tasAnimators(layer), layer.property("ADBE Mask Parade")], g, j;
    for (g = 0; g < groups.length; g++) {
        for (j = 1; j <= groups[g].numProperties; j++) {
            if (groups[g].property(j).name.indexOf(prefix) === 0) { upgrade(groups[g].property(j)); }
        }
    }
    upgrade(tasSource(layer));
}
function tasExpressionHeader(ctx, mode) {
    var o = ctx.o;
    var group = mode || o.mode;
    var code = 'var p=' + tasProgressExpression(ctx) + ';var g=textIndex-1,n=Math.max(1,textTotal);\n';
    if (group === "Whole layer") { code += 'g=0;n=1;\n'; }
    if (group === "Paragraphs") {
        code += 'var ls=text.sourceText.toString().replace(/\\r\\n/g,"\\r").replace(/\\n/g,"\\r").split("\\r"),pg=0,groups=[],prevBlank=false;\n' +
            'for(var li=0;li<ls.length;li++){var blank=!/\\S/.test(ls[li]);if(!blank&&prevBlank){pg++;}groups.push(pg);prevBlank=blank;}g=groups[Math.min(g,groups.length-1)]||0;n=pg+1;\n';
    }
    if (o.direction === "Reverse" || o.direction === "Right" || o.direction === "Bottom") { code += 'g=n-1-g;\n'; }
    code += 'var spread=Math.min(0.8,' + o.stagger / o.seconds + '*Math.max(0,n-1));';
    // This editorial reveal must stay sequential even with a saved zero stagger.
    // Allow a short overlap, rather than fading the entire sentence together.
    if (o.preset === "wordFocus" || o.preset === "letterFocus") { code += 'spread=Math.max(spread,(n-1)/(n+0.6));'; }
    code += 'var delay=n>1?g/(n-1)*spread:0;' +
        'var u=Math.max(0,Math.min(1,(p-delay)/(1-spread)));\n';
    if (o.easing === "Smooth") { code += 'u=u*u*(3-2*u);\n'; }
    if (o.easing === "Snappy") { code += 'u=1-Math.pow(1-u,3);\n'; }
    code += 'var h=1-u;var I=thisLayer.effect(' + JSON.stringify(TAS_PREFIX + "Intensity") + ')(1).valueAtTime(time)/100;var t=time-' + o.start + ';\n' +
        'function hash(k){var x=Math.sin(k*127.1+' + o.seed + '*311.7)*43758.5453;return x-Math.floor(x);}\n';
    return code;
}
function tasSelectorExpression(ctx, grouping, body) {
    // Keep temporary names local to this selector, and explicitly return its amount.
    // Renderer bodies end with one scalar/vector expression after optional declarations.
    var statements = body.replace(/;\s*$/, "");
    var last = statements.lastIndexOf(";") + 1;
    return 'function bcTextSelectorAmount(){\n' + tasExpressionHeader(ctx, grouping) +
        statements.substring(0, last) + '\nreturn (' + statements.substring(last) + ');\n}\nbcTextSelectorAmount();';
}
function tasAnimator(ctx, label, properties, body, mode) {
    var group = tasAnimators(ctx.layer);
    if (!group.canAddProperty("ADBE Text Animator")) { throw new Error("Native text animators are unavailable on this layer."); }
    var animator = group.addProperty("ADBE Text Animator");
    animator.name = TAS_PREFIX + label;
    var index = animator.propertyIndex;
    var i;
    for (i = 0; i < properties.length; i++) {
        var props = tasAnimators(ctx.layer).property(index).property("ADBE Text Animator Properties");
        if (!props.canAddProperty(properties[i][0])) { throw new Error("Unsupported text animator property: " + properties[i][0]); }
        tasSetValue(props.addProperty(properties[i][0]), properties[i][1]);
    }
    var selectors = tasAnimators(ctx.layer).property(index).property("ADBE Text Selectors");
    while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
    if (!selectors.canAddProperty("ADBE Text Expressible Selector")) { throw new Error("Native expression selectors are unavailable in this AE version."); }
    var selector = selectors.addProperty("ADBE Text Expressible Selector");
    var grouping = mode || ctx.o.mode;
    var based = grouping === "Words" ? 3 : (grouping === "Lines" || grouping === "Paragraphs" ? 4 : 1);
    selector.property("ADBE Text Range Type2").setValue(based);
    tasExpression(selector.property("ADBE Text Expressible Amount"), tasSelectorExpression(ctx, grouping, body), ctx);
    return index;
}
function tasOpacity(ctx, body) { return tasAnimator(ctx, "Visibility", [["ADBE Text Opacity", 0]], body || 'h*100;'); }
function tasVector(o, amount) {
    if (o.direction === "Left") { return [-amount, 0, 0]; }
    if (o.direction === "Right") { return [amount, 0, 0]; }
    if (o.direction === "Bottom") { return [0, amount, 0]; }
    return [0, -amount, 0];
}
function tasTextExpression(ctx, body) {
    var source = tasSource(ctx.layer);
    if ((source.numKeys > 0 || (source.expression && !(ctx.o.sameLayerEdges && tasHasStudioPrefix(source.expression, true)))) && !ctx.o.replace) {
        throw new Error("This preset needs Source Text expression access. Enable Replace touched expressions, or use a fresh text layer. Existing Source Text keys are retained underneath the expression.");
    }
    var easing = ctx.o.easing === "Smooth" ? 'p=p*p*(3-2*p);' : (ctx.o.easing === "Snappy" ? 'p=1-Math.pow(1-p,3);' : '');
    tasExpression(source, 'var s=value.toString();var p=' + tasProgressExpression(ctx) + ';' + easing + '\n' + body, ctx);
}
function tasMask(ctx, label, vertices, feather) {
    var masks = ctx.layer.property("ADBE Mask Parade");
    var mask = masks.addProperty("ADBE Mask Atom");
    mask.name = TAS_PREFIX + label;
    mask.maskMode = MaskMode.ADD;
    var shape = new Shape(); shape.vertices = vertices; shape.closed = true;
    var zero = []; var i;
    for (i = 0; i < vertices.length; i++) { zero.push([0, 0]); }
    shape.inTangents = zero; shape.outTangents = zero;
    mask.property("ADBE Mask Shape").setValue(shape);
    mask.property("ADBE Mask Feather").setValue([feather, feather]);
    return mask.propertyIndex;
}
function tasBounds(ctx, padding) {
    var b = ctx.bounds || ctx.layer.sourceRectAtTime(ctx.o.start, true);
    return {left: b.left - padding, top: b.top - padding, width: Math.max(1, b.width + padding * 2), height: Math.max(1, b.height + padding * 2)};
}
function tasRect(b) { return [[b.left, b.top], [b.left + b.width, b.top], [b.left + b.width, b.top + b.height], [b.left, b.top + b.height]]; }
function tasEcho(ctx, label, color, offset, blur, hideAtRest) {
    var layer = ctx.layer.duplicate();
    ctx.tx.layers.push(layer); layer.name = TAS_PREFIX + label;
    layer.moveAfter(ctx.layer);
    // Keep original formatting and animation; apply color through a native animator.
    var echo = {layer: layer, comp: ctx.comp, o: ctx.o, tx: ctx.tx, bounds: ctx.bounds};
    tasAnimator(echo, "Echo tint", [["ADBE Text Fill Color", color]], '100;', "Whole layer");
    tasAnimator(echo, "Echo offset", [["ADBE Text Position 3D", offset]], (ctx.o.continuous || ctx.o.phase === "Loop") ? '100;' : 'h*100;', "Whole layer");
    if (hideAtRest && !ctx.o.continuous && ctx.o.phase !== "Loop") { tasAnimator(echo, "Echo visibility", [["ADBE Text Opacity", 0]], 'u*100;', "Whole layer"); }
    if (blur > 0) { tasAnimator(echo, "Halo softness", [["ADBE Text Blur", [blur, blur]]], '100;', "Whole layer"); }
    layer.comment += "\n" + TAS_MARKER + " auxiliary";
    applyLabel(layer, "text");
    return layer;
}
function tasBuildAnimation(ctx) {
    var o = ctx.o;
    // Fit clipping regions to the resting text before any animator changes its bounds.
    ctx.bounds = ctx.layer.sourceRectAtTime(o.start, true);
    tasControl(ctx, "Intensity", o.intensity);
    var progress = tasControl(ctx, "Progress", 0);
    tasKeys(tasEffect(ctx, progress).property("ADBE Slider Control-0001"), tasTimingKeys(ctx.layer, o), "Linear");
    var handlers = tasRenderers();
    if (!handlers[o.preset]) { throw new Error("No animation renderer exists for this preset."); }
    handlers[o.preset](ctx);
}

function tasOptionalEffect(ctx, match, label, configure) {
    var name = tasAddEffect(ctx, match, label, true);
    if (!name) { return false; }
    try { configure(name); return true; }
    catch (error) { try { tasEffect(ctx, name).remove(); } catch (cleanupError) { /* Transaction rollback still tracks additions. */ } return false; }
}


// Source: src/core/textPresets.jsx
// Native renderers share selectors, timing and rollback helpers.
function tasRenderers() {
    return {wordCurrent: tasWordCurrent, letterFocus: tasLetterFocus, wordFocus: tasWordFocus, typewriter: tasTypewriter, decoder: tasDecoder, tracking: tasTracking, mask: tasPeek,
        split: tasSplit, bounce: tasBounce, cascade: tasCascade, slot: tasSlot, wiggle: tasWiggle,
        ransom: tasRansom, glitch: tasGlitch, wave: tasWave, neon: tasNeon, wipe: tasWipe,
        scatter: tasScatter, sphere: tasSphere, ink: tasInk, aurora: tasAurora, evaporate: tasEvaporate, marquee: tasMarquee};
}
function tasWordCurrent(ctx) {
    var animators = tasAnimators(ctx.layer), animator = animators.addProperty("ADBE Text Animator");
    animator.name = TAS_PREFIX + "Word Current";
    var index = animator.propertyIndex;
    animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
    tasAnimators(ctx.layer).property(index).property("ADBE Text Animator Properties").addProperty("ADBE Text Position 3D").setValue([0, ctx.o.distance, 0]);
    var selectors = tasAnimators(ctx.layer).property(index).property("ADBE Text Selectors");
    while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
    var range = selectors.addProperty("ADBE Text Selector");
    range.name = "Word Current / Ramp Up";
    var advanced = range.property("ADBE Text Range Advanced");
    advanced.property("ADBE Text Range Units").setValue(1); // Percentage offset; Based On is Words.
    advanced.property("ADBE Text Range Type2").setValue(3);
    advanced.property("ADBE Text Range Shape").setValue(2); // Ramp Up.
    advanced.property("ADBE Text Levels Max Ease").setValue(-50);
    advanced.property("ADBE Text Levels Min Ease").setValue(100);
    range.property("ADBE Text Percent Start").setValue(0);
    range.property("ADBE Text Percent End").setValue(100);
    var pairs = tasTimingKeys(ctx.layer, ctx.o), i;
    for (i = 0; i < pairs.length; i++) { pairs[i][1] = pairs[i][1] * 2 - 100; }
    // Ease comes from the selector shape; Offset itself travels at constant speed.
    tasKeys(range.property("ADBE Text Percent Offset"), pairs, "Linear");
}
function tasLetterFocus(ctx) { tasFocusReveal(ctx, "Characters", "Letter focus", "Final letter accent"); }
function tasWordFocus(ctx) { tasFocusReveal(ctx, "Words", "Word focus", "Final word accent"); }
function tasFocusReveal(ctx, mode, label, accent) {
    var o = ctx.o;
    // Direction controls the rise, while words always follow reading order.
    var forward = {o: tasCopy(o), layer: ctx.layer, comp: ctx.comp, tx: ctx.tx};
    forward.o.direction = "Forward";
    forward.o.mode = mode;
    tasAnimator(forward, label + " rise", [["ADBE Text Position 3D", tasVector(o, o.distance)]], 'h*100*I;', mode);
    if (o.blur > 0) { tasAnimator(forward, label + " blur", [["ADBE Text Blur", [o.blur, o.blur]]], 'h*100*I;', mode); }
    tasOpacity(forward);
    if (o.highlight) { tasAnimator(forward, accent, [["ADBE Text Fill Color", tasColor(o.colorA)]], 'g===n-1?100:0;', mode); }
}
function tasTypewriter(ctx) {
    var o = ctx.o;
    if (o.cursor) {
        var cursorBody = 'var stops=[],i;for(i=1;i<=s.length;i++){var boundary=';
        if (o.mode === "Words") { cursorBody += '(/\\s/.test(s.charAt(i-1))&&!/\\s/.test(s.charAt(i)))'; }
        else if (o.mode === "Lines") { cursorBody += '(s.charAt(i-1)==="\\r"||s.charAt(i-1)==="\\n")'; }
        else if (o.mode === "Paragraphs") { cursorBody += '(i>1&&/\\r|\\n/.test(s.charAt(i-1))&&/\\r|\\n/.test(s.charAt(i-2)))'; }
        else { cursorBody += o.mode === "Whole layer" ? 'false' : 'true'; }
        cursorBody += ';var low=s.charCodeAt(i);if((boundary||i===s.length)&&!(low>=56320&&low<=57343)){stops.push(i);}}';
        cursorBody += 'var count=Math.min(stops.length,Math.floor(p*stops.length)),blink=Math.floor(time*2)%2===0;var part=';
        cursorBody += o.direction === "Reverse" || o.direction === "Right" || o.direction === "Bottom" ? 'count===0?"":s.substring(count===stops.length?0:stops[stops.length-count-1]);p>=1?s:(blink?"|":"")+part;' : 'count===0?"":s.substring(0,stops[count-1]);p>=1?s:part+(blink?"|":"");';
        tasTextExpression(ctx, cursorBody);
        tasNotice(ctx.tx, "Cursor mode uses an editable Source Text expression. Mixed character styling may become uniform; turn Cursor off to use native opacity selectors.");
        return;
    }
    if (o.mode === "Paragraphs") { tasOpacity(ctx, o.softReveal ? 'h*100;' : 'u>=1?0:100;'); }
    else {
        var animator = tasAnimators(ctx.layer).addProperty("ADBE Text Animator");
        animator.name = TAS_PREFIX + "Typewriter";
        var index = animator.propertyIndex;
        animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
        var selectors = tasAnimators(ctx.layer).property(index).property("ADBE Text Selectors");
        while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
        var range = selectors.addProperty("ADBE Text Selector");
        var advanced = range.property("ADBE Text Range Advanced");
        advanced.property("ADBE Text Range Type2").setValue(o.mode === "Words" ? 3 : (o.mode === "Lines" ? 4 : 1));
        advanced.property("ADBE Text Selector Smoothness").setValue(o.softReveal ? 100 : 0);
        var progress = 'var p=' + tasProgressExpression(ctx) + ';' + (o.easing === "Smooth" ? 'p=p*p*(3-2*p);' : (o.easing === "Snappy" ? 'p=1-Math.pow(1-p,3);' : '')) + 'var v=p*100;';
        if (o.direction === "Reverse" || o.direction === "Right" || o.direction === "Bottom") {
            tasExpression(range.property("ADBE Text Percent End"), progress + (o.mode === "Whole layer" ? 'v>=100?0:100;' : '100-v;'), ctx);
        } else { tasExpression(range.property("ADBE Text Percent Start"), progress + (o.mode === "Whole layer" ? 'v>=100?100:0;' : 'v;'), ctx); }
    }
}
function tasScrambleBody(ctx, slot) {
    var o = ctx.o;
    var alphabet = slot ? "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ" : String(o.alphabet);
    var code = 'var chars=s.split(""),out="",words=s.match(/\\S+/g),n=' + (o.mode === "Words" ? '(words?words.length:1)' : 'chars.length') + ',w=-1,inside=false;\n';
    code += 'function hash(k){var x=Math.sin(k*127.1+' + o.seed + '*311.7)*43758.5453;return x-Math.floor(x);}\n';
    code += 'var alphabet=' + JSON.stringify(alphabet) + ',tick=Math.floor(time*' + o.frequency + '),I=effect(' + JSON.stringify(TAS_PREFIX + "Intensity") + ')(1)/100;\n';
    code += 'for(var i=0;i<chars.length;i++){var c=chars[i],space=/\\s/.test(c);if(!space&&!inside){w++;}inside=!space;var g=' + (o.mode === "Words" ? 'w' : 'i') + ';';
    if (o.direction === "Reverse" || o.direction === "Right" || o.direction === "Bottom") { code += 'g=n-1-g;'; }
    code += 'var spread=Math.min(0.8,' + o.stagger / o.seconds + '*Math.max(0,n-1)),delay=n>1?g/(n-1)*spread:0;var local=Math.max(0,Math.min(1,(p-delay)/(1-spread)));var threshold=(g+1)/Math.max(1,n);var resolved=p>=1||local>=threshold*Math.min(1,I)||space||I<=0;';
    code += slot ? 'var index=(tick+g*3)%alphabet.length;' : 'var index=Math.floor(hash(i+tick*997)*alphabet.length);';
    code += 'out+=resolved?c:alphabet.charAt(index);}out;';
    return code;
}
function tasDecoder(ctx) {
    tasTextExpression(ctx, tasScrambleBody(ctx, false));
    tasOpacity(ctx, 'u<=0?100:0;');
    tasNotice(ctx.tx, "Scramble preserves underlying Source Text; edit it normally. Per-character mixed styling can become uniform while the expression is active.");
}
function tasTracking(ctx) {
    var o = ctx.o;
    tasAnimator(ctx, "Tracking base", [["ADBE Text Tracking Amount", o.trackingTo]], '100;', "Whole layer");
    tasAnimator(ctx, "Tracking expansion", [["ADBE Text Tracking Amount", o.trackingFrom - o.trackingTo], ["ADBE Text Position 3D", tasVector(o, o.distance)]], 'h*100*I;');
    tasOpacity(ctx);
}
function tasPeek(ctx) {
    var o = ctx.o;
    tasAnimator(ctx, "Peek motion", [["ADBE Text Position 3D", tasVector(o, o.distance)]], 'h*100*I;');
    if (o.blur > 0) { tasAnimator(ctx, "Peek blur", [["ADBE Text Blur", [o.blur, o.blur]]], 'h*100*I;'); }
    var b = tasBounds(ctx, Math.max(2, o.softness));
    var windowIndex = tasMask(ctx, "Reveal window", tasRect(b), o.softness);
    ctx.layer.property("ADBE Mask Parade").property(windowIndex).maskMode = MaskMode.INTERSECT;
    tasOpacity(ctx);
}
function tasSplit(ctx) {
    var o = ctx.o;
    tasAnimator(ctx, "Opposing sections", [["ADBE Text Position 3D", tasVector(o, o.distance)]], 'var section=Math.min(' + (Math.floor(o.sections) - 1) + ',Math.floor(g/n*' + Math.floor(o.sections) + '));(section%2===0?1:-1)*h*100*I;');
    tasOpacity(ctx);
}
function tasBounce(ctx) {
    var o = ctx.o;
    var spring = 'var q=u-1,s=' + o.overshoot / 10 + ';var spring=-((s+1)*q*q*q+s*q*q)+' + o.overshoot / 100 + '*Math.sin(u*Math.PI*4)*Math.exp(-u*' + o.damping + ')*Math.sin(u*Math.PI);u>=1?0:(u<=0?100:spring*100*I);';
    tasAnimator(ctx, "Elastic scale", [["ADBE Text Scale 3D", [0, 0, 0]]], spring);
    if (o.distance > 0) { tasAnimator(ctx, "Elastic lift", [["ADBE Text Position 3D", tasVector(o, o.distance * 0.25)]], spring); }
    tasOpacity(ctx, 'Math.max(0,1-u*4)*100;');
}
function tasCascade(ctx) {
    var o = ctx.o;
    var axis = o.axis === "X" ? "ADBE Text Rotation X" : (o.axis === "Y" ? "ADBE Text Rotation Y" : "ADBE Text Rotation");
    var previous3D = ctx.layer.threeDPerChar;
    var probe = null;
    try {
        ctx.layer.threeDPerChar = true;
        if (!ctx.layer.threeDPerChar) { throw new Error("Unavailable"); }
        probe = tasAnimators(ctx.layer).addProperty("ADBE Text Animator");
        if (!probe.property("ADBE Text Animator Properties").canAddProperty(axis)) { throw new Error("Axis unavailable"); }
    } catch (error) {
        axis = "ADBE Text Rotation"; ctx.layer.threeDPerChar = previous3D;
        tasNotice(ctx.tx, "Per-character 3D is unavailable: Cascade uses an editable 2D Z-rotation fallback.");
    } finally { if (probe) { probe.remove(); } }
    tasAnimator(ctx, "Rotation cascade", [[axis, o.angle], ["ADBE Text Position 3D", [0, 0, axis === "ADBE Text Rotation" ? 0 : o.depth]]], 'h*100*I;');
    tasOpacity(ctx);
}
function tasSlot(ctx) {
    var o = ctx.o;
    tasTextExpression(ctx, tasScrambleBody(ctx, true));
    tasAnimator(ctx, "Rolling glyphs", [["ADBE Text Position 3D", [0, o.distance, 0]]], 'var roll=(t*' + o.frequency + '+g*0.17)%1;(roll-0.5)*200*h*I*' + (o.direction === "Bottom" || o.direction === "Reverse" ? -1 : 1) + ';');
    var windowIndex = tasMask(ctx, "Slot window", tasRect(tasBounds(ctx, 4)), 2);
    ctx.layer.property("ADBE Mask Parade").property(windowIndex).maskMode = MaskMode.INTERSECT;
    tasOpacity(ctx);
}
function tasWiggle(ctx) {
    var o = ctx.o;
    var time = o.stepped ? 'Math.floor(t*' + o.frequency + ')/' + o.frequency : 't';
    var envelope = o.continuous || o.phase === "Loop" ? 'p' : 'h';
    var body = 'var w=' + time + ';var phase=hash(g+1)*6.283;var amp=' + envelope + '*I;';
    tasAnimator(ctx, "Hand-drawn drift", [["ADBE Text Position 3D", [o.distance, o.distance, 0]]], body + '[Math.sin(w*' + o.frequency + '*6.283+phase)*100*amp,Math.cos(w*' + o.frequency * 0.83 + '*6.283+phase)*100*amp,0];');
    tasAnimator(ctx, "Hand-drawn angle", [["ADBE Text Rotation", o.angle], ["ADBE Text Scale 3D", [103, 103, 100]]], body + 'Math.sin(w*' + o.frequency + '*4+phase)*100*amp;');
    tasOpacity(ctx);
}
function tasRansom(ctx) {
    var o = ctx.o;
    tasAnimator(ctx, "Collage placement", [["ADBE Text Position 3D", [o.distance, o.distance, 0]]], '[(hash(g+1)-0.5)*200*h*I,(hash(g+97)-0.5)*200*h*I,0];');
    tasAnimator(ctx, "Collage rotation", [["ADBE Text Rotation", o.angle]], '(hash(g+43)-0.5)*200*h*I;');
    tasAnimator(ctx, "Collage scale", [["ADBE Text Scale 3D", [160, 160, 100]]], '(hash(g+7)-0.3)*100*h*I;');
    tasOpacity(ctx);
}
function tasGlitch(ctx) {
    var o = ctx.o;
    var envelope = o.continuous || o.phase === "Loop" ? 'p' : 'h';
    tasAnimator(ctx, "Digital jitter", [["ADBE Text Position 3D", [o.distance, o.distance * 0.2, 0]]], 'var tick=Math.floor(t*' + o.frequency + '),gate=hash(tick+1)>0.35?1:0;[(hash(tick*17+g)-0.5)*200*' + envelope + '*I*gate,(hash(tick*31+g)-0.5)*200*' + envelope + '*I*gate,0];');
    tasOpacity(ctx, 'Math.min(100,h*100+(hash(Math.floor(t*' + o.frequency + ')+g)>0.8?30*' + envelope + ':0));');
    if (o.rgb && o.sameLayerEdges) {
        tasAnimator(ctx, "RGB edge accent", [["ADBE Text Stroke Color", [1, 0.1, 0.2]], ["ADBE Text Stroke Width", 2], ["ADBE Text Stroke Opacity", 100]], 'Math.sin(p*Math.PI)*80*I;');
        tasNotice(ctx.tx, "The same-layer Glitch edge uses a native RGB stroke accent instead of duplicate echo layers.");
    } else if (o.rgb) {
        tasEcho(ctx, "RGB red echo", [1, 0.05, 0.12], [-o.distance * 0.4, 0, 0], 0, true);
        tasEcho(ctx, "RGB cyan echo", [0.05, 0.9, 1], [o.distance * 0.4, 0, 0], 0, true);
        tasNotice(ctx.tx, "RGB Split uses two colored, editable text echoes rather than channel extraction.");
    }
}
function tasWave(ctx) {
    var o = ctx.o;
    var envelope = o.continuous || o.phase === "Loop" ? 'p' : 'h';
    var sign = o.direction === "Reverse" || o.direction === "Right" ? -1 : 1;
    tasAnimator(ctx, "Traveling wave", [["ADBE Text Position 3D", tasVector(o, o.distance)]], 'Math.sin(g*0.65-t*' + o.frequency * sign + '*6.283)*' + envelope + '*100*I;');
    tasAnimator(ctx, "Wave tilt", [["ADBE Text Rotation", 12]], 'Math.cos(g*0.65-t*' + o.frequency * sign + '*6.283)*' + envelope + '*100*I;');
    tasOpacity(ctx);
}
function tasNeon(ctx) {
    var o = ctx.o;
    tasAnimator(ctx, "Neon color", [["ADBE Text Fill Color", tasColor(o.colorA)]], '100;', "Whole layer");
    if (o.outline) {
        if (!tasSource(ctx.layer).value.applyStroke) { throw new Error("Neon Outline requires stroke-enabled selected text. Enable a stroke in AE's Character panel, or use New text mode to create it automatically."); }
        tasAnimator(ctx, "Neon outline", [["ADBE Text Fill Opacity", 0], ["ADBE Text Stroke Color", tasColor(o.colorA)], ["ADBE Text Stroke Width", 2], ["ADBE Text Stroke Opacity", 100]], '100;', "Whole layer");
    }
    tasOpacity(ctx, 'var tick=Math.floor(t*' + o.frequency + ');var flicker=h>0.02?(hash(tick)>h?0:85):' + (o.continuous ? '(hash(tick)>0.97?18:0)' : '0') + ';Math.max(h*100,flicker);');
    var glowReady = tasOptionalEffect(ctx, "ADBE Glo2", "Neon glow", function (name) {
        tasEffect(ctx, name).property("ADBE Glo2-0002").setValue(35);
        tasEffect(ctx, name).property("ADBE Glo2-0003").setValue(35);
        tasExpression(tasEffect(ctx, name).property("ADBE Glo2-0004"), 'var p=' + tasProgressExpression(ctx) + ';' + o.glow + '*p*effect(' + JSON.stringify(TAS_PREFIX + 'Intensity') + ')(1)/100;', ctx);
    });
    if (!glowReady) {
        if (o.sameLayerEdges) { tasAnimator(ctx, "Neon softness", [["ADBE Text Blur", [3, 3]]], 'h*100*I;'); }
        else { tasEcho(ctx, "Neon halo", tasColor(o.colorA), [0, 0, 0], 18 * o.glow * o.intensity / 100); }
        tasNotice(ctx.tx, "Glow is unavailable or incompatible. Neon uses a blurred editable text halo.");
    }
}
function tasWipe(ctx) {
    var o = ctx.o;
    var b = tasBounds(ctx, o.softness + 2);
    if (o.grid) {
        var columns = Math.ceil(Math.sqrt(o.density));
        var rows = Math.ceil(o.density / columns);
        var i;
        for (i = 0; i < Math.floor(o.density); i++) {
            var cell = {left: b.left + (i % columns) * b.width / columns, top: b.top + Math.floor(i / columns) * b.height / rows, width: b.width / columns + 1, height: b.height / rows + 1};
            // Last row fills the remaining width so no text cells are omitted.
            if (i === Math.floor(o.density) - 1) { cell.width = b.left + b.width - cell.left + 1; }
            var index = tasMask(ctx, "Grid cell " + (i + 1), tasRect(cell), o.softness);
            var rank = o.direction === "Reverse" || o.direction === "Right" || o.direction === "Bottom" ? Math.floor(o.density) - 1 - i : i;
            var expr = 'var p=' + tasProgressExpression(ctx) + ';Math.max(0,Math.min(100,(p*' + o.density + '-' + rank + ')*100));';
            tasExpression(ctx.layer.property("ADBE Mask Parade").property(index).property("ADBE Mask Opacity"), expr, ctx);
        }
    } else { tasAnimatedMask(ctx, false); }
    if (o.highlight && o.sameLayerEdges) {
        tasAnimator(ctx, "Wipe highlight", [["ADBE Text Fill Color", [1, 1, 1]]], 'Math.sin(p*Math.PI)*55;', "Whole layer");
    } else if (o.highlight) {
        var echo = tasEcho(ctx, "Wipe highlight", [1, 1, 1], [0, 0, 0], 3);
        echo.moveBefore(ctx.layer);
        var highlightCtx = {layer: echo, comp: ctx.comp, o: o, tx: ctx.tx, bounds: ctx.bounds};
        tasAnimator(highlightCtx, "Highlight envelope", [["ADBE Text Opacity", 0]], '100-Math.sin(p*Math.PI)*55;', "Whole layer");
        tasHighlightMask(highlightCtx);
    }
}
function tasScatter(ctx) {
    var o = ctx.o;
    var direction = o.direction === "Outward" || o.direction === "Inward" ? [0, 0, 0] : tasVector(o, 1);
    var sign = o.direction === "Inward" ? -1 : 1;
    tasAnimator(ctx, "Glyph scatter", [["ADBE Text Position 3D", [o.distance, o.distance, 0]]], 'var a=hash(g+1)*6.283,r=0.3+hash(g+73)*0.7;[(Math.cos(a)*r*' + sign + '+' + direction[0] * 0.3 + ')*h*100*I,(Math.sin(a)*r*' + sign + '+' + direction[1] * 0.3 + ')*h*100*I,0];');
    tasAnimator(ctx, "Fragment rotation", [["ADBE Text Rotation", o.angle]], '(hash(g+91)-0.5)*200*h*I;');
    tasAnimator(ctx, "Fragment size", [["ADBE Text Scale 3D", [10, 10, 100]]], 'h*100;');
    if (o.blur > 0) { tasAnimator(ctx, "Fragment blur", [["ADBE Text Blur", [o.blur, o.blur]]], 'h*100;'); }
    tasOpacity(ctx);
    tasNotice(ctx.tx, "Scatter is a deterministic editable glyph-scatter treatment, not a particle simulation.");
}
function tasSphere(ctx) {
    var o = ctx.o;
    var sphereReady = tasOptionalEffect(ctx, "ADBE Spherize", "Spherical distortion", function (name) {
        var bounds = tasBounds(ctx, 0);
        tasExpression(tasEffect(ctx, name).property("ADBE Spherize-0001"), 'var p=' + tasProgressExpression(ctx) + ';(1-p)*' + o.distance + '*effect(' + JSON.stringify(TAS_PREFIX + "Intensity") + ')(1)/100;', ctx);
        tasSetValue(tasEffect(ctx, name).property("ADBE Spherize-0002"), [bounds.left + bounds.width / 2, bounds.top + bounds.height / 2]);
    });
    tasNotice(ctx.tx, sphereReady ? "Sphere uses native Spherize: 2D spherical distortion, not a lit 3D sphere." : "Spherize is unavailable. Using a native 2D glyph-twist fallback.");
    tasAnimator(ctx, "Typography twist", [["ADBE Text Rotation", o.angle], ["ADBE Text Position 3D", tasVector(o, o.distance)]], 'Math.sin(g*0.3+t*' + o.frequency + ')*h*100*I;');
    tasOpacity(ctx);
}
function tasInk(ctx) { tasAnimatedMask(ctx, true); tasNotice(ctx.tx, "Ink uses an asset-free organic alpha mask, not external luma footage or a watercolor simulation."); }
function tasAnimatedMask(ctx, organic) {
    var o = ctx.o;
    var b = tasBounds(ctx, o.softness + 4);
    var horizontal = o.direction === "Left" || o.direction === "Right" || o.direction === "Forward" || o.direction === "Reverse";
    var reverse = o.direction === "Right" || o.direction === "Bottom" || o.direction === "Reverse";
    var steps = organic ? Math.floor(o.density) : 2;
    function vertices(progress) {
        var points = [[0, 0], [0, 1]];
        var i;
        for (i = steps; i >= 0; i--) {
            var hash = Math.sin((i + o.seed * 17) * 127.1) * 43758.5453;
            hash -= Math.floor(hash);
            var x = Math.max(0.0001, Math.min(1, progress + (organic ? (hash - 0.5) * 0.25 * Math.sin(progress * Math.PI) * o.intensity / 100 * o.contrast : 0)));
            points.push([x, i / steps]);
        }
        for (i = 0; i < points.length; i++) {
            var u = reverse ? 1 - points[i][0] : points[i][0];
            var v = points[i][1];
            points[i] = horizontal ? [b.left + u * b.width, b.top + v * b.height] : [b.left + v * b.width, b.top + u * b.height];
        }
        return points;
    }
    var index = tasMask(ctx, organic ? "Organic ink edge" : "Directional wipe", vertices(0), organic ? o.softness / o.contrast : o.softness);
    var property = ctx.layer.property("ADBE Mask Parade").property(index).property("ADBE Mask Shape");
    var timings = tasTimingKeys(ctx.layer, o);
    var keys = [];
    var i;
    var k;
    for (i = 0; i < timings.length; i++) {
        var samples = i < timings.length - 1 && timings[i][1] !== timings[i + 1][1] ? 8 : 1;
        for (k = 0; k < samples; k++) {
            var f = k / samples;
            var p = samples > 1 ? (timings[i][1] + (timings[i + 1][1] - timings[i][1]) * f) / 100 : timings[i][1] / 100;
            var shape = new Shape(); shape.vertices = vertices(p); shape.closed = true;
            var zeros = []; var j;
            for (j = 0; j < shape.vertices.length; j++) { zeros.push([0, 0]); }
            shape.inTangents = zeros; shape.outTangents = zeros;
            keys.push([samples > 1 ? timings[i][0] + (timings[i + 1][0] - timings[i][0]) * f : timings[i][0], shape]);
        }
    }
    tasKeys(property, keys, o.easing);
    tasOpacity(ctx);
}
function tasAurora(ctx) {
    var o = ctx.o;
    var supported = tasOptionalEffect(ctx, "ADBE 4ColorGradient", "Aurora gradient", function (effect) {
        var b = tasBounds(ctx, 0);
        var colors = [o.colorA, o.colorB, o.colorC, o.colorD];
        var i;
        for (i = 0; i < 4; i++) {
            var pointKey = "ADBE 4ColorGradient-000" + (i * 2 + 1);
            var colorKey = "ADBE 4ColorGradient-000" + (i * 2 + 2);
            tasSetValue(tasEffect(ctx, effect).property(colorKey), tasColor(colors[i]));
            var x = b.left + (i % 2) * b.width;
            var y = b.top + (i < 2 ? 0 : b.height);
            var envelope = o.continuous || o.phase === "Loop" ? '1' : '(1-' + tasProgressExpression(ctx) + ')';
            tasExpression(tasEffect(ctx, effect).property(pointKey), 'var a=(time-' + o.start + ')*' + o.frequency * (o.direction === 'Reverse' || o.direction === 'Right' ? -1 : 1) + '*6.283+' + i * 1.57 + ';var e=(' + envelope + ')*effect(' + JSON.stringify(TAS_PREFIX + 'Intensity') + ')(1)/100;[' + x + '+Math.sin(a)*' + b.width * 0.25 + '*e,' + y + '+Math.cos(a)*' + b.height * 0.5 + '*e];', ctx);
        }
    });
    if (!supported) {
        tasAnimator(ctx, "Aurora base", [["ADBE Text Fill Color", tasColor(o.colorA)]], '100;', "Whole layer");
        var fallbackColors = [o.colorA, o.colorB, o.colorC, o.colorD];
        var colorIndex;
        for (colorIndex = 1; colorIndex < 4; colorIndex++) {
            var clock = o.continuous || o.phase === "Loop" ? "t" : "Math.min(Math.max(0,t)," + o.seconds + ")";
            var sign = o.direction === "Reverse" ? -1 : 1;
            tasAnimator(ctx, "Aurora color " + (colorIndex + 1), [["ADBE Text Fill Color", tasColor(fallbackColors[colorIndex])]],
                'var phase=((g/Math.max(1,n)+' + clock + '*' + o.frequency * sign + ')%1+1)%1*4;Math.max(0,1-Math.abs(phase-' + colorIndex + '))*100*Math.min(1,I);', "Characters");
        }
        tasNotice(ctx.tx, "4-Color Gradient is unavailable. Aurora uses a four-color per-character flow fallback.");
    }
    tasOpacity(ctx);
}
function tasEvaporate(ctx) {
    var o = ctx.o;
    var v = tasVector(o, o.distance);
    if (o.direction === "Outward" || o.direction === "Inward") {
        tasAnimator(ctx, "Radial evaporation", [["ADBE Text Position 3D", [o.distance, o.distance, 0]]], 'var a=hash(g+11)*6.283;var sign=' + (o.direction === "Inward" ? -1 : 1) + ';[Math.cos(a)*h*100*I*sign,Math.sin(a)*h*100*I*sign,0];');
    } else { tasAnimator(ctx, "Evaporation drift", [["ADBE Text Position 3D", [o.distance, o.distance, 0]]], 'var spread=(hash(g+13)-0.5)*0.8;[' + (v[0] / Math.max(1, o.distance)) + '*h*100*I+spread*h*100*I,' + (v[1] / Math.max(1, o.distance)) + '*h*100*I,0];'); }
    tasAnimator(ctx, "Evaporation blur", [["ADBE Text Blur", [o.blur, o.blur]]], 'h*100*I;');
    tasAnimator(ctx, "Evaporation turn", [["ADBE Text Rotation", o.angle]], '(hash(g+37)-0.5)*200*h*I;');
    tasOpacity(ctx);
}
function tasMarquee(ctx) {
    var o = ctx.o;
    var sourceText = tasSource(ctx.layer).value.text;
    if (/[\r\n]/.test(sourceText) || ctx.layer.parent || ctx.layer.threeDLayer) { throw new Error("Marquee requires a single-line, unparented 2D text layer."); }
    var transform = ctx.layer.property("ADBE Transform Group");
    var position = transform.property("ADBE Position");
    if (!o.sameLayerEdges && (position.dimensionsSeparated || (position.expression && !o.replace))) { throw new Error("Marquee needs unified Position without an existing expression, or explicit replacement permission."); }
    if (!o.sameLayerEdges && position.numKeys > 0 && !o.replace) { throw new Error("Marquee needs Position expression access. Duplicate and enable Replace touched expressions, or use unanimated text."); }
    if (!o.sameLayerEdges && Math.abs(transform.property("ADBE Rotate Z").value) > 0.001) { throw new Error("Marquee requires zero layer rotation for seamless tiling."); }
    var vertical = o.direction === "Top" || o.direction === "Bottom";
    var b = tasBounds(ctx, 0);
    var scale = transform.property("ADBE Scale").value;
    var tile = (vertical ? b.height * Math.abs(scale[1]) : b.width * Math.abs(scale[0])) / 100 + o.spacing;
    tile = Math.max(tile, 1);
    var span = vertical ? ctx.comp.height : ctx.comp.width;
    var count = o.seamless ? Math.max(Math.ceil(span / tile) + 3, Math.floor(o.repetitions)) : Math.floor(o.repetitions);
    if (count > 40) { throw new Error("Marquee would need more than 40 copies. Increase text size or spacing."); }
    var direction = o.direction === "Right" || o.direction === "Bottom" || o.direction === "Reverse" ? 1 : -1;
    // Card edge actions keep the conveyor motion and fade the strip at its edges.
    if (o.phase !== "Loop") { tasOpacity(ctx); }
    if (o.sameLayerEdges) {
        var separator = vertical ? "\r" : " ", copies = Math.min(40, count);
        tasTextExpression(ctx, 'var result="";for(var copy=0;copy<' + copies + ';copy++){result+=(copy?' + JSON.stringify(separator) + ':"")+s;}result;');
        var travelBody = 'var travel=Math.max(0,t)*' + o.speed * direction + ';var offset=' + (o.seamless ? '((travel%' + tile + ')+' + tile + ')%' + tile : 'travel') + ';';
        tasAnimator(ctx, "Conveyor travel", [["ADBE Text Position 3D", [1, 1, 0]]], travelBody + (vertical ? '[0,(offset-' + tile + ')*100,0];' : '[(offset-' + tile + ')*100,0,0];'), "Whole layer");
        tasNotice(ctx.tx, "The same-layer Marquee edge repeats editable Source Text instead of creating conveyor copies.");
        return;
    }
    var i;
    for (i = 0; i < count; i++) {
        var layer = i === 0 ? ctx.layer : ctx.layer.duplicate();
        if (i > 0) { ctx.tx.layers.push(layer); layer.name = TAS_PREFIX + "Marquee " + (i + 1); layer.comment += "\n" + TAS_MARKER + " auxiliary"; applyLabel(layer, "text"); }
        var travel = 'Math.max(0,time-' + o.start + ')*' + o.speed * direction;
        var offset = o.seamless ? '((' + travel + ')%' + tile + '+' + tile + ')%' + tile : travel;
        var expr = 'var offset=' + offset + ';var v=value;var axis=' + (vertical ? 1 : 0) + ';v[axis]=' + ((i - 1) * tile) + '+offset;v;';
        tasExpression(layer.property("ADBE Transform Group").property("ADBE Position"), expr, ctx);
    }
}

function tasHighlightMask(ctx) {
    var o = ctx.o;
    var b = tasBounds(ctx, o.softness + 4);
    var vertical = o.direction === "Top" || o.direction === "Bottom";
    var reverse = o.direction === "Right" || o.direction === "Bottom" || o.direction === "Reverse";
    var timings = tasTimingKeys(ctx.layer, o);
    var index = tasMask(ctx, "Moving light band", tasRect(b), o.softness);
    var mask = ctx.layer.property("ADBE Mask Parade").property(index);
    mask.maskMode = MaskMode.INTERSECT;
    var keys = [];
    var i;
    for (i = 0; i < timings.length; i++) {
        var p = timings[i][1] / 100;
        if (reverse) { p = 1 - p; }
        var region = vertical ? {left: b.left, top: b.top - o.beamWidth + p * (b.height + o.beamWidth), width: b.width, height: o.beamWidth} :
            {left: b.left - o.beamWidth + p * (b.width + o.beamWidth), top: b.top, width: o.beamWidth, height: b.height};
        var shape = new Shape(); shape.vertices = tasRect(region); shape.closed = true;
        shape.inTangents = [[0,0],[0,0],[0,0],[0,0]]; shape.outTangents = [[0,0],[0,0],[0,0],[0,0]];
        keys.push([timings[i][0], shape]);
    }
    tasKeys(mask.property("ADBE Mask Shape"), keys, o.easing);
}


// Source: src/core/workspace.jsx
// Persistent dashboard IDs and search data; no ScriptUI dependencies.
function bcDefaultShortcuts() { return ["Add Text Layer", "Add Solid", "Add Null", "Add Adjustment Layer", "Color Corrector", "Fade In", "Fade Out", "Slide In", "Pop Scale", "New Composition", "Pre-compose Selected Layers", "Set Work Area to Selection"]; }
function bcLoadShortcuts() {
    var defaults = bcDefaultShortcuts(), result = [], stored, i;
    try { stored = JSON.parse(loadSetting("workspace.shortcuts", JSON.stringify(defaults))); } catch (e) { return defaults; }
    if (!(stored instanceof Array)) { return defaults; }
    for (i = 0; i < stored.length; i++) { if (tasContains(defaults, stored[i]) && !tasContains(result, stored[i])) { result.push(stored[i]); } }
    // Introduce the new action once, preserving saved order and later removals.
    if (loadSetting("workspace.colorCorrectorAdded", "") !== "1" && !tasContains(result, "Color Corrector")) {
        result.push("Color Corrector");
        bcSaveShortcuts(result);
    }
    return result;
}
function bcSaveShortcuts(ids) {
    if (!saveSetting("workspace.shortcuts", JSON.stringify(ids))) { return false; }
    saveSetting("workspace.colorCorrectorAdded", "1");
    return true;
}
function bcSearch(query) {
    var result = [], actions = bcDefaultShortcuts(), presets = tasFilterPresets(query, "All", "All"), i;
    query = String(query).toLowerCase();
    if (!/\S/.test(query)) { return result; }
    for (i = 0; i < actions.length; i++) { if (actions[i].toLowerCase().indexOf(query) >= 0) { result.push({label: "Action · " + actions[i], action: actions[i]}); } }
    var names = ["Typography", "Timing", "Text and selection", "Advanced timing", "Style controls"];
    for (i = 0; i < names.length; i++) { if (names[i].toLowerCase().indexOf(query) >= 0) { result.push({label: "Tool · " + names[i], tool: names[i]}); } }
    for (i = 0; i < presets.length; i++) { result.push({label: "Preset · " + presets[i].name, preset: presets[i]}); }
    return result;
}


// Source: src/ui/preview.jsx
// Some AE hosts under-report single-glyph measurements. Keep a readable em floor.
function bcPreviewAdvance(graphics, character, font, size) {
    var em = /[MW@#%&]/.test(character) ? 1 : /[ilIjtfr.,:;!|\x27` ]/.test(character) ? 0.38 : /[A-Z0-9]/.test(character) ? 0.78 : /[a-z]/.test(character) ? 0.68 : 1;
    var minimum = size * em, advance = 0;
    try {
        var measured = graphics.measureString(character, font);
        advance = Number(measured.width !== undefined ? measured.width : measured[0]);
    } catch (error) { /* Font-relative spacing is also used when measurement fails. */ }
    return isFinite(advance) ? Math.max(minimum, advance) : minimum;
}
// Illustrative ScriptUI playback. Exact AE output remains available via Preview.
function buildLivePreview(parent) {
    var box = parent.add("panel", undefined, "Animation preview");
    box.orientation = "column"; box.alignChildren = ["fill", "top"]; box.margins = 8; box.spacing = 4;
    var canvas = box.add("panel"); canvas.preferredSize = [260, 125]; canvas.minimumSize = [180, 90];
    canvas.helpTip = "Animated approximation. Font shaping, masks, glow, blur, 3D and selected-layer formatting require the exact AE Preview.";

    var caption = box.add("statictext", undefined, "GOAT FX", {truncate: "end"});
    var transport = box.add("group"); transport.spacing = 4;
    var play = button("Play", function () { start(false); });
    button("Pause", stop); button("Replay", function () { start(true); });
    var timeline = box.add("slider", undefined, 100, 0, 100); timeline.helpTip = "Scrub the illustrative animation; pauses playback.";
    timeline.onChanging = function () { stop(); progress = timeline.value / 100; repaint(); };
    var sample = box.add("edittext", undefined, "GOAT FX", {multiline: true, wantReturn: true});
    sample.preferredSize.height = 38; sample.helpTip = "Preview sample only; does not replace the Studio text or selected layers. Up to 240 characters shown.";
    sample.onChanging = function () { repaint(); };
    var reset = transport.add("button", undefined, "Reset Preview"); reset.helpTip = "Restore GOAT FX and show the resting frame.";
    reset.preferredSize = [90, 24]; reset.maximumSize = [90, 24];
    reset.onClick = function () { stop(); sample.text = "GOAT FX"; progress = 1; repaint(); };
    var frameListener = null;
    var source = null, basic = null, progress = 1, task = null, playing = false, started = 0, looping = true;
    var global = $.global || $, registry = global.GoatFXPreview;
    if (registry && registry.dispose) { registry.dispose(); }
    registry = {tick: tick, dispose: stop}; global.GoatFXPreview = registry;
    function button(label, fn) { var b = transport.add("button", undefined, label); b.preferredSize = [54, 24]; b.maximumSize = [54, 24]; b.helpTip = label + " illustrative playback (no project changes)."; b.onClick = fn; return b; }
    function config() {
        var o = source ? source() : tasDefaults();
        if (basic) { o.preset = basic.id; o.duration = basic.duration(); o.units = "Seconds"; o.direction = basic.direction(); o.phase = "Entrance"; o.mode = "Whole layer"; }
        var defaults = tasDefaults(), key;
        for (key in defaults) { if (defaults.hasOwnProperty(key) && typeof defaults[key] === "number") { o[key] = isFinite(Number(o[key])) ? Number(o[key]) : defaults[key]; } }
        o.sections = Math.max(1, o.sections); return o;
    }
    function seconds(o) { var fps = 30; try { var c = tasActiveComp(); if (c) { fps = c.frameRate; } } catch (e) {} return Math.max(0.05, Math.min(60, Number(o.duration) / (o.units === "Frames" ? fps : 1) || 0.8)); }
    function stop() { playing = false; if (task !== null) { try { app.cancelTask(task); } catch (e) {} task = null; } }
    function start(replay) {
        stop(); if (replay || progress >= 1) { progress = 0; }
        if (!app.scheduleTask) { caption.text = "Playback unavailable; scrub below or use AE Preview."; return; }
        playing = true; started = new Date().getTime() - progress * seconds(config()) * 1000; tick();
    }
    function tick() {
        task = null;
        if (!playing || !box.visible) { stop(); return; }
        try {
            var elapsed = new Date().getTime() - started, duration = seconds(config()) * 1000;
            if (looping && elapsed >= duration + 450) { started = new Date().getTime(); elapsed = 0; }
            progress = Math.min(1, elapsed / duration); repaint();
            if (looping || progress < 1) { task = app.scheduleTask("$.global.GoatFXPreview.tick()", 50, false); } else { stop(); }
        } catch (e) { stop(); caption.text = "Playback stopped. Use AE Preview for this host."; }
    }
    function repaint() { timeline.value = progress * 100; canvas.visible = false; canvas.visible = true; if (frameListener) { frameListener(progress); } }
    canvas.onDraw = function () {
        var o = config();
        caption.text = (basic ? basic.label : tasFindPreset(o.preset).name) + " · " + Math.round(progress * 100) + "% · approximate";
        bcPaintPreview(canvas, o, progress, sample.text, seconds(o));
    };
    return {box: box, onFrame: function (fn) { frameListener = fn; }, bind: function (fn) { source = fn; repaint(); }, studio: function (autoplay) { basic = null; var resume = playing; stop(); progress = 1; repaint(); if (autoplay || resume) { start(true); } },
        basic: function (id, label, duration, direction) { basic = {id: id, label: label, duration: duration, direction: direction}; stop(); progress = 0.5; repaint(); },
        show: function (visible) { box.visible = visible; box.minimumSize.height = 0; box.maximumSize.height = visible ? 10000 : 0; box.preferredSize.height = visible ? -1 : 0; if (!visible) { stop(); } },
        resize: function (width, height) { canvas.preferredSize.height = height < 650 ? 72 : Math.min(160, Math.round(width * 0.28)); canvas.minimumSize.height = 60; sample.visible = height >= 560; sample.maximumSize.height = height < 560 ? 0 : 38; sample.preferredSize.height = height < 560 ? 0 : height < 650 ? 24 : 38; },
        play: function () { start(true); }, stop: stop, dispose: stop};
}

// Shared drawing path for the main study and gallery thumbnails.
// These sketches mirror native timing and transforms; AE Preview remains the exact render.
function bcPreviewProgress(o, progress) {
    var p = Math.max(0, Math.min(1, progress));
    if (o.phase === "Loop") { return 1; }
    if (o.phase === "Entrance + Exit") { return progress < 0.5 ? progress * 2 : (1 - progress) * 2; }
    return o.phase === "Exit" || o.preset === "fadeOut" ? 1 - p : p;
}
function bcPreviewEase(p, easing) { return easing === "Linear" ? p : easing === "Snappy" ? 1 - Math.pow(1 - p, 3) : p * p * (3 - 2 * p); }
function bcPaintPreview(canvas, o, progress, sampleText, duration) {
    function rgb(hex) { return /^[0-9a-f]{6}$/i.test(String(hex)) ? colorToRGB(parseInt(hex, 16)) : [1, 1, 1]; }
    function hash(k) { var v = Math.sin(k * 127.1 + Number(o.seed) * 311.7) * 43758.5453; return v - Math.floor(v); }
    function fontAt(size, paired) { try { return ScriptUI.newFont(paired ? "Cormorant Garamond" : (o.fontPair ? "Poppins" : (o.font || "Arial")), paired ? "ITALIC" : (o.bold ? "BOLD" : "REGULAR"), size); } catch (error) { return g.font; } }
    function glyph(ch, color, alpha, x, y, font, style) {
        // Browser canvases support real alpha on the studio's colored backdrops.
        var rgba = g.alphaPens ? [color[0], color[1], color[2], alpha] : [color[0] * alpha, color[1] * alpha, color[2] * alpha, 1];
        var pen = g.newPen(g.PenType.SOLID_COLOR, rgba, 1);
        if (g.drawGlyph) { g.drawGlyph(ch, pen, x, y, font, style); }
        else { g.drawString(ch, pen, x, y, font); }
    }
    var g = canvas.graphics, w = canvas.size.width, h = canvas.size.height;
    g.newPath(); g.rectPath(0, 0, w, h); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [0, 0, 0, 1]));
    if (!g.drawString) { return; }
    var text = String(sampleText).substr(0, 240).replace(/\r\n?/g, "\n"), lines = text.split("\n");
    var id = o.preset, p = bcPreviewProgress(o, progress), t = progress * duration;
    var size = Math.max(5, Math.min(90, Number(o.fontSize) * 0.42 || 34)), font = fontAt(size, false), pairFont = fontAt(size * 1.08, true);
    var tracking = o.fontPair ? 0 : Number(o.tracking) * size / 1000 || 0;
    var widths = [], maxWidth = 1, row, j;
    for (row = 0; row < lines.length; row++) {
        var measured = 0;
        for (j = 0; j < lines[row].length; j++) { measured += bcPreviewAdvance(g, lines[row].charAt(j), o.fontPair && j >= 4 ? pairFont : font, size) + tracking; }
        widths.push(measured); maxWidth = Math.max(maxWidth, measured);
    }
    var fit = Math.min(1, Math.max(1, w - 28) / maxWidth, Math.max(1, h - 20) / (size * 1.25 * lines.length));
    size *= fit; tracking *= fit; font = fontAt(size, false); pairFont = fontAt(size * 1.08, true); g.font = font;
    var leading = Number(o.leading) > 0 ? Number(o.leading) * 0.42 * fit : size * 1.25;
    var top = (h - lines.length * leading) / 2, fill = rgb(o.fill), index = 0, word = -1, inWord = false, paragraph = 0, previousBlank = false;
    var total = Math.max(1, text.replace(/\n/g, "").length), words = text.match(/\S+/g), paragraphs = text.split(/\n\s*\n/).length;
    var count = o.mode === "Whole layer" ? 1 : o.mode === "Words" ? Math.max(1, words ? words.length : 0) : o.mode === "Lines" ? lines.length : o.mode === "Paragraphs" ? paragraphs : total;
    var direction = String(o.direction).toLowerCase(), reverse = id !== "wordFocus" && id !== "letterFocus" && /^(reverse|right|bottom)$/.test(direction);
    var distance = Number(o.distance) * 0.42 * fit, intensity = Number(o.intensity) / 100, frequency = Number(o.frequency);
    var clip = {x: 10, y: top - 2, width: w - 20, height: lines.length * leading + 4};
    for (row = 0; row < lines.length; row++) {
        var line = lines[row], width = widths[row] * fit;
        var blank = !/\S/.test(line); if (!blank && previousBlank) { paragraph++; } previousBlank = blank;
        var x = o.alignment === "Left" ? 14 : o.alignment === "Right" ? w - width - 14 : (w - width) / 2, y = top + row * leading;
        inWord = false;
        for (j = 0; j < line.length; j++, index++) {
            var ch = line.charAt(j), space = /\s/.test(ch); if (!space && !inWord) { word++; } inWord = !space;
            var group = o.mode === "Whole layer" ? 0 : o.mode === "Words" ? Math.max(0, word) : o.mode === "Lines" ? row : o.mode === "Paragraphs" ? paragraph : index;
            var order = reverse ? count - group - 1 : group;
            var spread = Math.min(0.8, Number(o.stagger) / duration * Math.max(0, count - 1));
            if (id === "wordFocus" || id === "letterFocus") { spread = Math.max(spread, (count - 1) / (count + 0.6)); }
            var delay = count > 1 ? order / (count - 1) * spread : 0;
            var u = bcPreviewEase(Math.max(0, Math.min(1, (p - delay) / (1 - spread))), o.easing), q = 1 - u;
            var alpha = u, dx = 0, dy = 0, scale = 1, rotation = 0, scaleX = 1, scaleY = 1, blur = 0, glow = 0, color = fill, clipping = null;
            var env = o.continuous || o.phase === "Loop" ? p : q;
            var tick = Math.floor(t * frequency), phase = hash(group + 1) * Math.PI * 2;
            var vx = direction === "left" ? -1 : direction === "right" ? 1 : 0;
            var vy = direction === "bottom" ? 1 : -1;
            if (id === "wordCurrent") {
                // Sketch of the native ramp; AE renders its exact Ease High/Low curve.
                var ramp = Math.max(0, Math.min(1, (group + 0.5) / count - (2 * p - 1)));
                ramp = ramp * ramp * (3 - 2 * ramp);
                alpha = 1 - ramp; dy = distance * ramp;
            } else if (id === "typewriter") {
                var typed = bcPreviewEase(p, o.easing) * count - order;
                alpha = o.mode === "Paragraphs" ? (o.softReveal ? u : u >= 1 ? 1 : 0) : o.softReveal ? Math.max(0, Math.min(1, typed)) : typed >= 1 ? 1 : 0;
            } else if (id === "decoder" || id === "slot") {
                var threshold = (order + 1) / count * Math.min(1, intensity);
                var resolved = p >= 1 || u >= threshold || space || intensity <= 0;
                if (!resolved) { var alphabet = id === "slot" ? "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ" : String(o.alphabet); ch = alphabet.charAt(id === "slot" ? (tick + order * 3) % alphabet.length : Math.floor(hash(index + tick * 997) * alphabet.length)); }
                if (id === "slot") { dy = (((t * frequency + order * 0.17) % 1) - 0.5) * 2 * q * distance * (direction === "bottom" ? -1 : 1); clipping = clip; }
                else { alpha = u <= 0 ? 0 : 1; }
            } else if (id === "wordFocus" || id === "letterFocus") {
                dy = vy * distance * q * intensity;
                blur = Number(o.blur) * q * intensity * 0.42 * fit;
                if (o.highlight && group === count - 1) { color = rgb(o.colorA); }
            } else if (id === "tracking") {
                dx = (j - line.length / 2) * (Number(o.trackingTo) + (Number(o.trackingFrom) - Number(o.trackingTo)) * q * intensity) * size / 1000;
                if (vx) { dx += vx * distance * q; } else { dy = vy * distance * q; }
            } else if (id === "mask") {
                dx = vx * distance * q; dy = vx ? 0 : vy * distance * q; clipping = clip; blur = Number(o.blur) * q * 0.42;
            } else if (id === "split") {
                var sign = Math.floor(group / count * Math.floor(o.sections)) % 2 ? -1 : 1;
                dx = vx * distance * q * sign; dy = vx ? 0 : vy * distance * q * sign;
            } else if (id === "bounce" || id === "pop") {
                if (id === "pop") { scale = u < 0.65 ? u / 0.65 * 1.15 : 1.15 - (u - 0.65) / 0.35 * 0.15; }
                else { var z = u - 1, s = Number(o.overshoot) / 10; var spring = -((s + 1) * z * z * z + s * z * z) + Number(o.overshoot) / 100 * Math.sin(u * Math.PI * 4) * Math.exp(-u * Number(o.damping)) * Math.sin(u * Math.PI); scale = u <= 0 ? 0 : u >= 1 ? 1 : 1 - spring * intensity; dx = vx * distance * spring * 0.25; dy = vx ? 0 : vy * distance * spring * 0.25; alpha = Math.min(1, u * 4); }
            } else if (id === "cascade") {
                var angle = Number(o.angle) * q * intensity;
                if (o.axis === "Z") { rotation = angle; } else if (o.axis === "X") { scaleY = Math.cos(angle * Math.PI / 180); } else { scaleX = Math.cos(angle * Math.PI / 180); }
            } else if (id === "wiggle") {
                var clock = o.stepped ? Math.floor(t * frequency) / frequency : t;
                dx = Math.sin(clock * frequency * Math.PI * 2 + phase) * distance * env;
                dy = Math.cos(clock * frequency * 0.83 * Math.PI * 2 + phase) * distance * env;
                var wobble = Math.sin(clock * frequency * 4 + phase) * env; rotation = wobble * Number(o.angle); scale = 1 + 0.03 * wobble;
            } else if (id === "ransom") {
                dx = (hash(group + 1) - 0.5) * 2 * distance * q; dy = (hash(group + 97) - 0.5) * 2 * distance * q;
                rotation = (hash(group + 43) - 0.5) * 2 * Number(o.angle) * q; scale = 1 + (hash(group + 7) - 0.3) * 0.6 * q;
            } else if (id === "glitch") {
                var gate = hash(tick + 1) > 0.35 ? 1 : 0;
                dx = (hash(tick * 17 + group) - 0.5) * 2 * distance * env * gate; dy = (hash(tick * 31 + group) - 0.5) * 0.4 * distance * env * gate;
                alpha = Math.max(0, 1 - Math.min(1, q + (hash(tick + group) > 0.8 ? 0.3 * env : 0)));
            } else if (id === "wave") {
                var wave = Math.sin(order * 0.65 - t * frequency * (reverse ? -1 : 1) * Math.PI * 2);
                dx = vx * wave * distance * env; dy = vx ? 0 : vy * wave * distance * env;
                rotation = Math.cos(order * 0.65 - t * frequency * (reverse ? -1 : 1) * Math.PI * 2) * env * 12;
            } else if (id === "neon") {
                color = rgb(o.colorA); alpha = 1 - Math.max(q, q > 0.02 ? (hash(tick) > q ? 0 : 0.85) : o.continuous && hash(tick) > 0.97 ? 0.18 : 0); glow = Number(o.glow) * p * 8;
            } else if (id === "wipe" || id === "ink") {
                var fraction = vx || /^(forward|reverse)$/.test(direction) ? (x - 10) / Math.max(1, w - 20) : row / Math.max(1, lines.length);
                if (reverse) { fraction = 1 - fraction; }
                if (id === "ink") { fraction += (hash(row + 1) - 0.5) * 0.25 * Math.sin(p * Math.PI) * Number(o.contrast); }
                if (o.grid && id === "wipe") { var cols = Math.ceil(Math.sqrt(o.density)), rows = Math.ceil(o.density / cols); var cell = Math.min(Math.floor(o.density) - 1, Math.floor(row / lines.length * rows) * cols + Math.min(cols - 1, Math.floor((x - 10) / Math.max(1, w - 20) * cols))); fraction = (reverse ? Math.floor(o.density) - 1 - cell : cell) / o.density; }
                alpha = p >= 1 ? 1 : p <= 0 ? 0 : fraction < p ? u : 0;
                if (o.highlight && Math.abs(fraction - p) < Number(o.beamWidth) / Math.max(1, maxWidth) && id === "wipe") { glow = 8 * Math.sin(p * Math.PI); }
            } else if (id === "scatter" || id === "evaporate") {
                var radial = direction === "outward" || direction === "inward", radialSign = direction === "inward" ? -1 : 1;
                var a = hash(group + (id === "scatter" ? 1 : 11)) * Math.PI * 2;
                if (id === "scatter") { var radius = 0.3 + hash(group + 73) * 0.7; dx = (Math.cos(a) * radius * radialSign + (radial ? 0 : vx * 0.3)) * distance * q; dy = (Math.sin(a) * radius * radialSign + (radial ? 0 : vy * 0.3)) * distance * q; scale = 0.1 + 0.9 * u; }
                else { dx = (radial ? Math.cos(a) * radialSign : vx + (hash(group + 13) - 0.5) * 0.8) * distance * q; dy = (radial ? Math.sin(a) * radialSign : vx ? 0 : vy) * distance * q; }
                rotation = (hash(group + (id === "scatter" ? 91 : 37)) - 0.5) * 2 * Number(o.angle) * q; blur = Number(o.blur) * q * 0.42;
            } else if (id === "sphere") {
                var twist = Math.sin(order * 0.3 + t * frequency) * q; rotation = twist * Number(o.angle); dx = vx * distance * twist; dy = vx ? 0 : vy * distance * twist; scale = 1 + Math.sin(j / Math.max(1, line.length - 1) * Math.PI) * q * 0.3;
            } else if (id === "aurora") {
                var palette = [o.colorA, o.colorB, o.colorC, o.colorD], colorTime = o.continuous || o.phase === "Loop" ? t : Math.min(t, duration);
                var colorPhase = ((index / Math.max(1, total) + colorTime * frequency * (reverse ? -1 : 1)) % 1 + 1) % 1 * 4, c1 = Math.floor(colorPhase), mix = colorPhase - c1, ca = rgb(palette[c1]), cb = rgb(palette[(c1 + 1) % 4]);
                color = [ca[0] + (cb[0] - ca[0]) * mix, ca[1] + (cb[1] - ca[1]) * mix, ca[2] + (cb[2] - ca[2]) * mix];
            } else if (id === "slide") { alpha = 1; dx = vx * w * q; dy = vx ? 0 : vy * h * q; }
            if (id === "marquee") { alpha = 1; }
            dx *= intensity; dy *= intensity; rotation *= intensity;
            alpha = Math.max(0, Math.min(1, alpha));
            var glyphFont = o.fontPair && j >= 4 ? pairFont : font;
            if (Math.abs(scale - 1) > 0.001) { glyphFont = fontAt(Math.max(0.01, size * Math.abs(scale)), o.fontPair && j >= 4); }
            var style = {rotation: rotation, scaleX: scaleX, scaleY: scaleY, blur: blur, glow: glow, clip: clipping, outline: !!o.outline, stroke: rgb(o.stroke), strokeWidth: Number(o.strokeWidth) * 0.42};
            if (id === "glitch" && o.rgb) { var echoAlpha = alpha * (o.continuous || o.phase === "Loop" ? 1 : q); glyph(ch, [1, 0.05, 0.12], echoAlpha, x + dx - distance * 0.4 * env, y + dy, glyphFont, style); glyph(ch, [0.05, 0.9, 1], echoAlpha, x + dx + distance * 0.4 * env, y + dy, glyphFont, style); }
            if (id === "marquee") {
                var vertical = direction === "top" || direction === "bottom", tile = (vertical ? lines.length * leading : width) + Number(o.spacing) * 0.42, span = vertical ? h : w;
                var travel = t * Number(o.speed) * 0.42 * (direction === "right" || direction === "bottom" ? 1 : -1), offset = o.seamless ? ((travel % tile) + tile) % tile : travel;
                var copies = o.seamless ? Math.ceil(span / Math.max(1, tile)) + 3 : Math.floor(o.repetitions), copyIndex;
                for (copyIndex = -1; copyIndex < copies - 1; copyIndex++) { glyph(ch, color, alpha, vertical ? x : x + copyIndex * tile + offset, vertical ? y + copyIndex * tile + offset : y, glyphFont, style); }
            } else { glyph(ch, color, alpha, x + dx, y + dy, glyphFont, style); }
            x += bcPreviewAdvance(g, line.charAt(j), o.fontPair && j >= 4 ? pairFont : font, size) + tracking;
        }
    }
}


// Source: src/ui/workspace.jsx
// Dashboard and visual helpers. All project actions delegate to existing buttons.
function bcBuildDashboard(parent, actions, report) {
    var ids = bcLoadShortcuts(), grid = parent, shortcutButtons = [];
    var tools = parent.add("group"); tools.orientation = "column"; tools.alignChildren = ["fill", "top"];
    var edit = tools.add("button", undefined, "Customize shortcuts…"); edit.helpTip = "Add, remove or reorder your dashboard. Saved between sessions.";
    edit.onClick = function () {
        var draft = ids.slice(0), dialog = new Window("dialog", "Quick Actions"); dialog.orientation = "column"; dialog.alignChildren = ["fill", "top"];
        var list = dialog.add("listbox"); list.preferredSize = [300, 220]; list.helpTip = "Select a shortcut to move or remove.";
        var choices = dialog.add("dropdownlist", undefined, bcDefaultShortcuts()); choices.selection = 0; choices.helpTip = "Choose a shortcut to add.";
        function refresh(index) { list.removeAll(); var i; for (i = 0; i < draft.length; i++) { list.add("item", draft[i]); } if (draft.length) { list.selection = Math.min(Math.max(0, index), draft.length - 1); } }
        function control(label, fn) { var b = dialog.add("button", undefined, label); b.helpTip = label + " dashboard shortcut."; b.onClick = fn; }
        control("Add", function () { if (!tasContains(draft, choices.selection.text)) { draft.push(choices.selection.text); refresh(draft.length - 1); } });
        control("Remove", function () { if (list.selection) { var i = list.selection.index; draft.splice(i, 1); refresh(i); } });
        function move(delta) { if (!list.selection) { return; } var i = list.selection.index, target = i + delta; if (target < 0 || target >= draft.length) { return; } var old = draft[i]; draft[i] = draft[target]; draft[target] = old; refresh(target); }
        control("Move Up", function () { move(-1); }); control("Move Down", function () { move(1); });
        control("Restore Defaults", function () { draft = bcDefaultShortcuts(); refresh(0); });
        control("Cancel", function () { dialog.close(0); }); control("Save", function () { dialog.close(1); }); refresh(0);
        if (dialog.show() === 1) { if (bcSaveShortcuts(draft)) { ids = draft; render(); var root = parent; while (root.parent) { root = root.parent; } if (root.bcReflow) { root.bcReflow(); } report.text = "Dashboard saved."; } else { report.text = "Could not save dashboard preferences."; } }
    };
    function render() {
        while (shortcutButtons.length) { grid.remove(shortcutButtons.pop()); } var i;
        for (i = 0; i < ids.length; i++) { add(ids[i]); }
        if (!ids.length) { shortcutButtons.push(grid.add("statictext", undefined, "Add shortcuts with Customize above.")); }
        parent.layout.layout(true);
    }
    function add(id) { var b = grid.add("button", undefined, id); shortcutButtons.push(b); b.preferredSize.height = 26; b.helpTip = actions[id].button.helpTip + " Uses settings from " + actions[id].tab.text + "."; b.onClick = function () { actions[id].button.onClick(); }; }
    render();
}
function bcTheme(control) {
    try {
        var g = control.graphics;
        if (/panel|tab|group|palette/.test(control.type)) { g.backgroundColor = g.newBrush(g.BrushType.SOLID_COLOR, [0.115, 0.12, 0.14, 1]); }
        if (control.type === "statictext") { g.foregroundColor = g.newPen(g.PenType.SOLID_COLOR, [0.84, 0.85, 0.9, 1], 1); }
    } catch (e) { /* Native host theme remains the fallback. */ }
    // Leaf controls do not expose children in native ScriptUI.
    var children = control.children;
    var i; if (children) { for (i = 0; i < children.length; i++) { bcTheme(children[i]); } }
}
// Keep native tab layout in charge of measuring and displaying every control.
// A custom clipped viewport prevented AE from measuring its nested content.
function bcPage(parent) {
    parent.orientation = "column";
    parent.alignChildren = ["fill", "top"];
    parent.nav = parent;
    return parent;
}
// Native pagination keeps short panels usable without custom clipping or layout managers.
function bcResponsivePage(parent, host) {
    var content = parent.add("group"); content.orientation = "column"; content.alignChildren = ["fill", "top"]; content.alignment = ["fill", "top"]; content.spacing = 8;
    var pager = parent.add("group"); pager.orientation = "row"; pager.alignment = ["fill", "top"]; pager.spacing = 8;
    var previous = pager.add("button", undefined, "Back"); previous.helpTip = "Previous controls on this page.";
    var count = pager.add("statictext", undefined, ""); count.alignment = ["fill", "center"];
    var next = pager.add("button", undefined, "More"); next.helpTip = "More controls on this page.";
    previous.preferredSize = next.preferredSize = [58, 24]; previous.maximumSize = next.maximumSize = [58, 24];
    var page = 0, pages = [], entries = [];
    function update(budget) {
        var i, item, used = 0, batch = [];
        var previousEntries = entries; entries = [];
        for (i = 0; i < content.children.length; i++) {
            item = content.children[i]; var found = null, k;
            for (k = 0; k < previousEntries.length; k++) { if (previousEntries[k].control === item) { found = previousEntries[k]; break; } }
            entries.push(found || {control: item, min: item.minimumSize, max: item.maximumSize, preferred: item.preferredSize});
        }
        pages = [];
        for (i = 0; i < entries.length; i++) {
            item = entries[i];
            if (item.control.bcHeight) { item.preferred.height = item.control.bcHeight; }
            var height = item.preferred && (item.preferred.height || item.preferred[1]);
            if (!(height > 0)) { height = item.control.type === "group" ? 42 : 28; }
            height += 8;
            if (batch.length && used + height > budget) { pages.push(batch); batch = []; used = 0; }
            batch.push(i); used += height;
        }
        if (batch.length) { pages.push(batch); }
        page = Math.min(page, Math.max(0, pages.length - 1));
        for (i = 0; i < entries.length; i++) {
            item = entries[i]; var show = pages.length && tasContains(pages[page], i);
            item.control.visible = !!show;
            item.control.minimumSize = show ? item.min : [0, 0];
            item.control.maximumSize = show ? item.max : [10000, 0];
            item.control.preferredSize = show ? item.preferred : [0, 0];
        }
        pager.visible = pages.length > 1; pager.maximumSize.height = pager.visible ? 28 : 0;
        count.text = (page + 1) + " / " + Math.max(1, pages.length);
        previous.enabled = page > 0; next.enabled = page + 1 < pages.length;
    }
    previous.onClick = function () { page--; host.bcReflow(); };
    next.onClick = function () { page++; host.bcReflow(); };
    if (!host.bcPages) { host.bcPages = []; } host.bcPages.push({update: update, content: content, reserve: /^(Text|Motion|Type|Advanced)$/.test(parent.text) ? 150 : 0});
    content.nav = parent;
    content.text = parent.text;
    return content;
}
// Only the outer viewport is positioned manually. The content keeps AE's native
// layout manager and is measured at its natural height before scrolling.
function bcScrollHost(root) {
    var viewport = root.add("group"); viewport.margins = 0;
    var content = viewport.add("group"); content.orientation = "column"; content.alignChildren = ["fill", "top"];
    var bar = root.add("scrollbar", undefined, 0, 0, 100); bar.helpTip = "Scroll the entire panel to reach preview, tabs and tools.";
    var busy = false;
    function dimension(size, name, index, fallback) { var n = size ? Number(size[name] !== undefined ? size[name] : size[index]) : NaN; return isFinite(n) && n > 0 ? n : fallback; }
    function position() { content.location = [0, bar.value ? -bar.value : 0]; }
    function layout() {
        if (busy) { return; } busy = true;
        try {
            var width = dimension(root.size, "width", 0, 420), height = dimension(root.size, "height", 1, 640);
            var viewWidth = Math.max(80, width - 22), viewHeight = Math.max(40, height - 8);
            viewport.bounds = [4, 4, 4 + viewWidth, 4 + viewHeight];
            bar.bounds = [width - 16, 4, width - 2, height - 4];
            content.preferredSize.width = viewWidth;
            // Do not assign a tiny content height: that was the old blank-panel bug.
            content.layout.layout(true);
            var naturalHeight = dimension(content.size, "height", 1, dimension(content.preferredSize, "height", 1, viewHeight));
            var bottom = 0, i;
            for (i = 0; i < content.children.length; i++) {
                var child = content.children[i], bounds = child.bounds;
                if (child.visible && bounds) { var edge = Number(bounds.bottom !== undefined ? bounds.bottom : bounds[3]); if (isFinite(edge)) { bottom = Math.max(bottom, edge); } }
            }
            if (bottom > 0) { naturalHeight = bottom + 8; }
            content.size = [viewWidth, naturalHeight]; content.layout.resize();
            bar.maxvalue = Math.max(0, naturalHeight - viewHeight);
            bar.value = Math.max(0, Math.min(Number(bar.value) || 0, bar.maxvalue));
            bar.enabled = bar.maxvalue > 0; bar.stepdelta = 30; bar.jumpdelta = Math.max(30, viewHeight - 40); position();
        } finally { busy = false; }
    }
    bar.onChanging = bar.onChange = position;
    root.layout = {layout: layout, resize: layout};
    // Capture events above child controls; wheel delivery varies by AE host.
    function moveBy(delta) {
        if (!isFinite(delta) || !delta) { return false; }
        var old = bar.value;
        bar.value = Math.max(0, Math.min(bar.maxvalue, old + delta)); position();
        return bar.value !== old;
    }
    function consume(event) { if (event.preventDefault) { event.preventDefault(); } if (event.stopPropagation) { event.stopPropagation(); } }
    function editing(event) { var target = event.target; return target && target.active && /^(edittext|dropdownlist|listbox|slider|scrollbar)$/.test(target.type); }
    function wheel(event) {
        if (editing(event)) { return; }
        var delta = 0;
        if (event.deltaY !== undefined) {
            delta = Number(event.deltaY);
            if (event.deltaMode === 1) { delta *= 20; }
            else if (event.deltaMode === 2) { delta *= bar.jumpdelta; }
        } else if (event.wheelDelta !== undefined) { delta = -Number(event.wheelDelta) / 3; }
        else if (event.detail !== undefined) { delta = Number(event.detail) * 20; }
        // Preserve small trackpad deltas instead of jumping 40 px every event.
        if (moveBy(delta)) { consume(event); }
    }
    var drag = null;
    function down(event) {
        if (!event.shiftKey || editing(event) || event.button > 0) { return; }
        var y = Number(event.screenY); if (!isFinite(y)) { return; }
        drag = y; consume(event);
    }
    function motion(event) {
        if (drag === null) { return; }
        var y = Number(event.screenY); if (!isFinite(y)) { return; }
        moveBy(drag - y); drag = y; consume(event);
    }
    function up(event) { if (drag !== null) { drag = null; consume(event); } }
    if (root.addEventListener) {
        // Optional wheel registration must not prevent panel startup.
        try { root.addEventListener("mousewheel", wheel, true); } catch (wheelError) {}
        root.addEventListener("mousedown", down, true);
        root.addEventListener("mousemove", motion, true);
        root.addEventListener("mouseup", up, true);
        root.addEventListener("deactivate", function () { drag = null; }, true);
    }
    bar.helpTip = "Scroll the panel. Trackpad: hold Shift and click-drag up/down. Two-finger scrolling depends on AE delivering wheel events.";
    return {content: content, layout: layout};
}


// Source: src/ui/textStudio.jsx
// Native ScriptUI presentation only. Core modules own validation and AE mutations.
function buildTextStudio(parent, host, libraryTab, preview) {
    var options = tasLoadOptions();
    var controls = {};
    var styleControls = {};
    var selectedId = options.preset;
    var page = 0;
    var pageSize = 6;
    var gridColumns = 0, thumbnailProgress = 1, lastClickId = "", lastClickTime = -1000;
    var results = [];
    var updating = false;
    parent.spacing = 7;
    parent.minimumSize = [280, 0];
    var heading = parent.add("statictext", undefined, "TEXT ANIMATION STUDIO");
    heading.helpTip = "Editable typography, built directly in After Effects.";
    try { heading.graphics.font = ScriptUI.newFont(heading.graphics.font.name, "BOLD", 14); } catch (fontError) { /* Use host font. */ }
    var status = parent.add("statictext", undefined, tasStatus(), {truncate: "end"});
    status.helpTip = "Target composition and current selection. Click Refresh after changing the timeline selection.";
    var sections = parent.add("tabbedpanel");
    sections.alignment = ["fill", "fill"];
    sections.helpTip = "Text, preset library, motion and typography settings.";
    var textTab = tab(sections, "Text");
    if (!libraryTab) { libraryTab = tab(sections, "Presets"); }
    var motionTab = tab(sections, "Motion");
    var typeTab = tab(sections, "Type");
    sections.selection = textTab.nav;
    note(textTab, "Paste text here with Cmd+V. Line breaks are preserved.");
    var editor = textTab.add("edittext", undefined, options.text, {multiline: true, scrolling: true, wantReturn: true});
    editor.preferredSize = [240, 90]; editor.alignment = ["fill", "fill"];
    editor.helpTip = "Editable multiline text. Use Cmd+V to paste from the clipboard. Maximum 3000 characters per operation.";
    var stats = note(textTab, "");
    editor.onChanging = updateStats;
    var textTools = row(textTab);
    button(textTools, "Clear", "Clear the editor only.", function () { editor.text = ""; updateStats(); });
    button(textTools, "Refresh", "Read active composition and selection status.", function () { status.text = tasStatus(); });
    field(textTab, "Target", "target", ["New text", "Selected text"], "New text uses the editor. Selected text preserves its text and typography.");
    check(textTab, "Apply to a duplicate", "duplicate", "Selected mode only. Preserve the original layer by animating a duplicate.");
    check(textTab, "Replace touched expressions", "replace", "Explicitly allow Source Text or Position expression replacement when the selected preset requires it. Underlying keyframes remain intact.");
    check(textTab, "Create comp if needed", "newComp", "If no comp is active, create a 1920×1080, 30 fps, 10-second comp for new text.");
    note(textTab, "Selected text keeps its formatting. Type settings apply to new text.");

    var libraryStatus = note(libraryTab, "Click to preview · double-click to apply to selected text");
    var search = libraryTab.add("edittext", undefined, "");
    search.helpTip = "Search preset name, category, description and keywords.";
    var filters = row(libraryTab);
    var category = dropdown(filters, ["All", "Clean Typography", "Bold Motion", "Digital Effects", "Cinematic", "Creative Loops"], "Filter by category.");
    var filter = dropdown(filters, ["All", "Favorites", "Entrance", "Exit", "Loop", "Distortion", "3D", "Minimal"], "Filter by favorite or animation type.");
    var gallery = libraryTab.add("group"); gallery.orientation = "column"; gallery.alignChildren = ["fill", "top"]; gallery.spacing = 8; gallery.preferredSize.height = 200;
    gallery.helpTip = "Preset cards; select a card to load its settings. Text thumbnails are illustrative; exact effects require AE Preview.";
    var cards = [];
    var i;
    buildGrid(2);
    var paging = row(libraryTab);
    button(paging, "Previous", "Show previous preset cards.", function () { if (page > 0) { page--; renderCards(); } });
    var pageLabel = note(paging, "");
    button(paging, "Next", "Show next preset cards.", function () { if ((page + 1) * pageSize < results.length) { page++; renderCards(); } });
    var description = note(libraryTab, ""); description.preferredSize.height = 34;
    var compatibility = {text: ""};
    button(libraryTab, "Preset details", "Description and compatibility notes for the current preset.", function () { alert(description.text + "\n\n" + compatibility.text, "GOAT FX"); });
    var saveRow = row(libraryTab);
    var saveName = saveRow.add("edittext", undefined, "My text preset"); saveName.characters = 16;
    saveName.helpTip = "Name for a reusable copy of the current style and timing settings; text itself is not saved.";
    button(saveRow, "Save as Preset", "Save current controls to the user library.", function () {
        if (tasSaveUserPreset(saveName.text, collect())) { refreshGallery(); status.text = libraryStatus.text = "Saved preset to your library."; }
    });
    button(libraryTab, "Style-specific controls…", "Edit the shared selected preset settings.", showStyleDialog);
    button(libraryTab, "Apply Animation", "Apply the shared Studio settings.", function () { execute("apply"); });
    search.onChanging = category.onChange = filter.onChange = function () { page = 0; refreshGallery(); };

    var timingRow = row(motionTab);
    button(timingRow, "Fast", "Set duration to 10 frames.", function () { setTiming(10); });
    button(timingRow, "Standard", "Set duration to 20 frames.", function () { setTiming(20); });
    button(timingRow, "Cinematic", "Set duration to 40 frames.", function () { setTiming(40); });
    field(motionTab, "Duration", "duration", null, "Total duration. Stagger is compressed to fit this duration for large text selections.");
    field(motionTab, "Units", "units", ["Seconds", "Frames"], "Frames are converted using the target comp frame rate.");
    field(motionTab, "Animation", "phase", ["Entrance", "Exit", "Entrance + Exit", "Loop"], "Entrance starts at playhead plus offset. Combined exit ends at layer out-point minus end offset.");
    field(motionTab, "Segmentation", "mode", tasFindPreset(options.preset).modes, "Native selectors group characters, words or lines. Paragraphs are separated by blank lines.");
    field(motionTab, "Direction", "direction", ["Forward", "Reverse", "Left", "Right", "Top", "Bottom", "Outward", "Inward"], "Controls reveal order or movement direction for the selected style.");
    field(motionTab, "Easing", "easing", ["Smooth", "Linear", "Snappy"], "Progress curve for supported motion; continuous expressions use their own rhythm.");
    field(motionTab, "Stagger (s)", "stagger", null, "Per-unit delay in seconds. Capped to 80% of total duration to keep the last unit inside the animation.");
    var advancedTiming = tab(sections, "Advanced");
    field(advancedTiming, "Start offset (s)", "startOffset", null, "Signed seconds relative to the current playhead.");
    field(advancedTiming, "End offset (s)", "endOffset", null, "Seconds before the layer out-point for the exit in Entrance + Exit mode.");
    field(advancedTiming, "Intensity (%)", "intensity", null, "Overall motion magnitude; native intensity slider remains editable on the generated layer.");
    field(advancedTiming, "Random seed", "seed", null, "Stable seed for reproducible text animation.");
    check(advancedTiming, "Motion blur", "motionBlur", "Enable motion blur on generated targets. The composition switch remains under your control.");
    var styleButton = button(motionTab, "Style-specific controls…", "Open advanced controls for the chosen preset.", showStyleDialog);
    var activePreset = note(motionTab, ""); activePreset.preferredSize.height = 34;

    field(typeTab, "Font (PS name)", "font", null, "Installed PostScript font name, for example Arial-BoldMT. Blank uses AE's current font. For a true weight, choose its installed font face.");
    field(typeTab, "Font size", "fontSize", null, "Font size in pixels for new text.");
    check(typeTab, "Faux bold", "bold", "Native faux-bold styling when supported. Use an installed bold font face for production typography.");
    colorField(typeTab, "Fill", "fill");
    colorField(typeTab, "Stroke", "stroke");
    field(typeTab, "Stroke width", "strokeWidth", null, "Zero disables the stroke.");
    field(typeTab, "Tracking", "tracking", null, "Native text tracking.");
    field(typeTab, "Leading", "leading", null, "Line spacing in pixels. Zero uses automatic leading.");
    field(typeTab, "Alignment", "alignment", ["Left", "Center", "Right"], "Paragraph alignment for newly generated text.");
    field(typeTab, "Anchor", "anchor", ["Center", "Top left"], "Anchor position derived from the text's visible bounds.");
    check(typeTab, "Wrap in text box", "box", "Create native paragraph text, automatically wrapping to the dimensions below.");
    field(typeTab, "Box width", "boxWidth", null, "Paragraph text box width in pixels.");
    field(typeTab, "Box height", "boxHeight", null, "Paragraph text box height in pixels. Increase it if long text is clipped.");

    var actionRow = row(parent);
    button(actionRow, "Apply Animation", "Generate the selected preset in the working composition.", function () { execute("apply"); });
    button(actionRow, "Create Text", "Create styled editable text without animation.", function () { execute("create"); });
    var ioRow = row(parent);
    var applyInButton = button(ioRow, "Apply In", "Apply this preset as an entrance.", function () { setControl("phase", "Entrance"); execute("apply"); });
    var applyOutButton = button(ioRow, "Apply Out", "Apply this preset as an exit starting at the playhead.", function () { setControl("phase", "Exit"); execute("apply"); });
    var previewRow = row(parent);
    button(previewRow, "Preview", "Generate a separate disposable comp using the actual preset renderer. Press Space in its viewer to play.", function () { execute("preview"); });
    button(previewRow, "Close Preview", "Remove the current disposable preview and return to the source comp.", function () { tasClosePreview(); status.text = tasStatus(); });
    button(previewRow, "Reset", "Restore Studio defaults without modifying the project.", function () {
        options = tasDefaults(); selectedId = options.preset; editor.text = options.text; syncControls(); selectPreset(tasFindPreset(options.preset), false); updateStats();
    });
    controls.phase.onChange = controls.mode.onChange = updateCapabilities;
    controls.target.onChange = updateCapabilities;
    syncControls(); updateStats(); refreshGallery(); selectPreset(tasFindPreset(options.preset), false);

    if (preview) { preview.bind(collect); preview.onFrame(function (p) {
        thumbnailProgress = p;
        var k; for (k = 0; k < cards.length; k++) { if (cards[k].group.visible) { cards[k].thumb.visible = false; cards[k].thumb.visible = true; } }
    }); }
    return {collect: collect, select: function (p) { selectPreset(p, true); },
        navigate: function (name) { sections.selection = (name === "Typography" ? typeTab : name === "Text and selection" ? textTab : motionTab).nav;
            if (name === "Advanced timing") { sections.selection = advancedTiming.nav; }
            if (name === "Style controls") { showStyleDialog(); } }, execute: execute,
        resize: function (width, height) {
            var columns = width < 460 ? 1 : width < 740 ? 2 : 3;
            if (columns !== gridColumns) { buildGrid(columns); renderCards(); }
            gallery.preferredSize.height = Math.ceil(pageSize / columns) * 140;
            filters.orientation = width < 380 ? "column" : "row";
            saveRow.orientation = width < 420 ? "column" : "row";
            previewRow.orientation = width < 380 ? "column" : "row";
        }};
    function changed() { if (preview) { preview.studio(); } }
    function tab(group, label) { var t = group.add("tab", undefined, label); t.orientation = "column"; t.alignChildren = ["fill", "top"]; t.spacing = 6; t.margins = 9; t.helpTip = label + " settings."; return bcResponsivePage(t, host); }
    function row(group) { var r = group.add("group"); r.orientation = "row"; r.alignChildren = ["fill", "center"]; r.alignment = ["fill", "top"]; r.spacing = 6; r.helpTip = "Related controls."; return r; }
    function note(group, label) { var n = group.add("statictext", undefined, label, {multiline: true}); n.helpTip = label; return n; }
    function button(group, label, tip, fn) { var b = group.add("button", undefined, label); b.helpTip = tip; b.preferredSize.height = 26; b.alignment = ["fill", "top"]; b.onClick = fn; return b; }
    function dropdown(group, items, tip) { var d = group.add("dropdownlist", undefined, items); d.selection = 0; d.helpTip = tip; d.alignment = ["fill", "center"]; return d; }
    function field(group, label, key, values, tip, registry) {
        var r = row(group); var caption = note(r, label); caption.preferredSize.width = 100;
        var input = values ? dropdown(r, values, tip) : r.add("edittext", undefined, String(options[key]));
        input.helpTip = tip; input.alignment = ["fill", "center"]; if (!values) { input.characters = 12; }
        (registry || controls)[key] = input;
        input.onChange = changed; if (!values) { input.onChanging = changed; }
        return input;
    }
    function check(group, label, key, tip, registry) { var c = group.add("checkbox", undefined, label); c.helpTip = tip; c.value = !!options[key]; (registry || controls)[key] = c; c.onClick = changed; return c; }
    function colorField(group, label, key, registry) {
        var r = row(group); var caption = note(r, label); caption.preferredSize.width = 100;
        var input = r.add("edittext", undefined, String(options[key])); input.characters = 8; input.helpTip = "Six-digit RGB hex color.";
        (registry || controls)[key] = input; input.onChanging = changed;
        button(r, "Pick", "Open the native color picker.", function () { var color = tasChooseColor(input.text); if (color !== null) { input.text = color; changed(); } });
    }
    function readControl(c) { if (c.type === "checkbox") { return c.value; } if (c.type === "dropdownlist") { return c.selection ? c.selection.text : ""; } return c.text; }
    function writeControl(c, value) {
        if (c.type === "checkbox") { c.value = !!value; }
        else if (c.type === "dropdownlist") { var j; for (j = 0; j < c.items.length; j++) { if (c.items[j].text === String(value)) { c.selection = j; return; } } c.selection = 0; }
        else { c.text = String(value); }
    }
    function setControl(key, value) { options[key] = value; if (controls[key]) { writeControl(controls[key], value); } }
    function collect() { var key; for (key in controls) { if (controls.hasOwnProperty(key)) { options[key] = readControl(controls[key]); } } options.text = editor.text; return tasCopy(options); }
    function syncControls() { var key; for (key in controls) { if (controls.hasOwnProperty(key)) { writeControl(controls[key], options[key]); } } }
    function updateStats() { var s = tasTextStats(editor.text); stats.text = s.characters + " characters  •  " + s.words + " words  •  " + s.lines + " lines"; }
    function setTiming(frames) { setControl("units", "Frames"); setControl("duration", frames); changed(); }
    function relayout() { if (host.bcReflow) { host.bcReflow(); } else { host.layout.layout(true); host.layout.resize(); } }
    function execute(kind) {
        var o = collect();
        if (kind === "create") { o.target = "New text"; }
        status.text = "Building editable text…";
        var result = tasApply(o, kind);
        status.text = libraryStatus.text = result ? result.message : "No animation committed. See the alert for details.";
    }
    function selectPreset(p, changeDefaults) {
        if (updating) { return; }
        collect(); selectedId = p.id;
        if (!p.builtin) { var text = options.text; options = tasCopy(p.options); options.text = text; }
        else {
            options.preset = p.id;
            if (changeDefaults) { var key; for (key in p.defaults) { if (p.defaults.hasOwnProperty(key) && key !== "duration" && key !== "stagger") { options[key] = p.defaults[key]; } } }
        }
        var base = tasFindPreset(options.preset);
        controls.mode.removeAll();
        var j; for (j = 0; j < base.modes.length; j++) { controls.mode.add("item", base.modes[j]); }
        if (!tasContains(base.modes, options.mode)) { options.mode = base.modes[0]; }
        var directions = tasDirections(base.id);
        controls.direction.removeAll();
        for (j = 0; j < directions.length; j++) { controls.direction.add("item", directions[j]); }
        if (!tasContains(directions, options.direction)) { options.direction = directions[0]; }
        var phases = base.id === "marquee" ? ["Loop"] : ["Entrance", "Exit", "Entrance + Exit"];
        if (base.id !== "marquee" && base.tags.indexOf("Loop") >= 0) { phases.push("Loop"); }
        controls.phase.removeAll();
        for (j = 0; j < phases.length; j++) { controls.phase.add("item", phases[j]); }
        if (base.id === "marquee") { options.phase = "Loop"; }
        else if (options.phase === "Loop" && base.tags.indexOf("Loop") < 0) { options.phase = "Entrance"; }
        description.text = p.name + " — " + p.description;
        compatibility.text = p.compatibility;
        activePreset.text = "Selected: " + p.name;
        syncControls(); updateCapabilities(); renderCards(); if (preview) { preview.studio(changeDefaults); }
    }
    function updateCapabilities() {
        var id = options.preset;
        var phase = readControl(controls.phase);
        var mode = readControl(controls.mode);
        var loop = phase === "Loop";
        controls.duration.enabled = controls.units.enabled = controls.easing.enabled = !loop;
        controls.stagger.enabled = !loop && mode !== "Whole layer";
        controls.endOffset.enabled = phase === "Entrance + Exit";
        controls.direction.enabled = tasDirections(id).length > 1;
        controls.intensity.enabled = id !== "typewriter" && id !== "wipe" && id !== "marquee";
        controls.seed.enabled = /^(decoder|slot|wiggle|ransom|glitch|neon|scatter|ink|evaporate)$/.test(id);
        controls.duplicate.enabled = controls.replace.enabled = readControl(controls.target) === "Selected text";
        controls.newComp.enabled = readControl(controls.target) === "New text";
        applyInButton.enabled = applyOutButton.enabled = id !== "marquee";
        changed();
    }
    function refreshGallery() { results = tasFilterPresets(search.text, category.selection.text, filter.selection.text); page = Math.min(page, Math.max(0, Math.ceil(results.length / pageSize) - 1)); renderCards(); }
    function buildGrid(columns) {
        while (gallery.children.length) { gallery.remove(gallery.children[0]); }
        cards = []; gridColumns = columns;
        var k, gridRow;
        for (k = 0; k < pageSize; k++) {
            if (k % columns === 0) { gridRow = row(gallery); gridRow.alignChildren = ["fill", "top"]; }
            cards.push(makeCard(gridRow, k));
        }
    }
    function cardClick(slot) {
        var item = results[page * pageSize + slot]; if (!item) { return; }
        var now = new Date().getTime(), doubleClick = lastClickId === item.id && now - lastClickTime >= 0 && now - lastClickTime < 450;
        lastClickId = item.id; lastClickTime = now;
        selectPreset(item, true);
        if (doubleClick) {
            lastClickTime = -1000;
            // Direct-apply is explicit for this gesture; normal Apply keeps its UI options.
            var o = collect(); o.target = "Selected text"; o.duplicate = false; o.newComp = false;
            var result = tasApply(o, "apply");
            status.text = libraryStatus.text = result ? "Applied to " + result.count + " selected text layer(s). Undo once to remove." : "Not applied. Select unlocked text; see the alert for details.";
        }
    }
    function makeCard(group, slot) {
        var card = group.add("group"); card.orientation = "column"; card.alignChildren = ["fill", "top"]; card.alignment = ["fill", "top"]; card.spacing = 4; card.minimumSize.width = 110;
        var thumb = card.add("panel"); thumb.preferredSize = [150, 90]; thumb.minimumSize = [100, 90]; thumb.maximumSize.height = 90;
        thumb.helpTip = "Click to loop this illustrative text preview. Double-click to apply directly to selected timeline text (no duplicate).";
        var footer = row(card);
        var choose = footer.add("button", undefined, ""); choose.alignment = ["fill", "center"]; choose.preferredSize.height = 26; choose.minimumSize.width = 60;
        var star = footer.add("button", undefined, "+"); star.preferredSize = [26, 26]; star.maximumSize = [26, 26]; star.helpTip = "Toggle favorite.";
        var meta = card.add("statictext", undefined, "", {truncate: "end"}); meta.preferredSize.height = 15; meta.helpTip = "Preset category and source.";
        choose.onClick = function () { cardClick(slot); };
        if (thumb.addEventListener) { thumb.addEventListener("click", function () { cardClick(slot); }); }
        else { thumb.onClick = function () { cardClick(slot); }; }
        star.onClick = function () { var item = results[page * pageSize + slot]; if (item) { tasFavoriteAction(item.id); refreshGallery(); } };
        thumb.onDraw = function () { drawThumbnail(this, results[page * pageSize + slot]); };
        return {group: card, thumb: thumb, choose: choose, star: star, meta: meta};
    }
    function renderCards() {
        var j;
        for (j = 0; j < cards.length; j++) {
            var item = j < pageSize ? results[page * pageSize + j] : null; var card = cards[j]; card.group.visible = !!item;
            if (item) {
                card.choose.text = (item.id === selectedId ? "✓ " : "") + item.name + (item.builtin ? "" : " [Saved]");
                card.choose.helpTip = item.category + " • " + (item.builtin ? "Built-in" : "User saved") + "\n" + item.description;
                card.meta.text = item.category + " · " + (item.builtin ? "Built-in" : "User saved");
                card.star.text = item.favorite ? "★" : "☆";
                // Panel has no notify() in AE. Visibility changes request a native repaint.
                card.thumb.visible = false;
                card.thumb.visible = true;
            }
        }
        pageLabel.text = results.length ? (page + 1) + " / " + Math.ceil(results.length / pageSize) : "No matches";
    }
    function drawThumbnail(canvas, item) {
        if (!item) { return; }
        var o = tasDefaults(), key, values = item.builtin ? item.defaults : item.options;
        for (key in values) { if (values.hasOwnProperty(key)) { o[key] = values[key]; } }
        if (item.builtin) { o.preset = item.id; }
        // Same motion sketch renderer as the main preview, scaled for the card.
        o.fontSize = 30; o.distance = Math.min(Number(o.distance), 70); o.mode = tasFindPreset(o.preset).modes[0];
        bcPaintPreview(canvas, o, thumbnailProgress, "GOAT FX", Math.max(0.05, Number(o.duration) || 0.8));
    }
    function showStyleDialog() {
        collect(); styleControls = {};
        var preset = tasFindPreset(options.preset);
        var dialog = new Window("dialog", preset.name + " — Style"); dialog.orientation = "column"; dialog.alignChildren = ["fill", "top"]; dialog.margins = 14;
        note(dialog, preset.compatibility);
        var labels = {cursor: "Blinking cursor", softReveal: "Soft opacity reveal", frequency: "Frequency (Hz)", alphabet: "Scramble alphabet", trackingFrom: "Tracking start", trackingTo: "Tracking end", distance: "Distance / spread", softness: "Edge softness", contrast: "Mask contrast", beamWidth: "Highlight width", blur: "Blur amount", sections: "Section count", overshoot: "Overshoot (%)", damping: "Damping", axis: "Rotation axis", angle: "Rotation (degrees)", depth: "Depth", stepped: "Stepped motion", continuous: "Continuous treatment", rgb: "RGB text echoes", glow: "Glow intensity", outline: "Outline treatment", grid: "Grid reveal", density: "Grid / edge density", highlight: "Highlight pass", speed: "Speed (px/sec)", spacing: "Copy spacing", repetitions: "Minimum copies", seamless: "Seamless loop", colorA: "Color 1", colorB: "Color 2", colorC: "Color 3", colorD: "Color 4"};
        var j;
        for (j = 0; j < preset.controls.length; j++) {
            var key = preset.controls[j];
            if (key.indexOf("color") === 0) { colorField(dialog, labels[key], key, styleControls); }
            else if (typeof tasDefaults()[key] === "boolean") { check(dialog, labels[key], key, labels[key] + " for " + preset.name + ".", styleControls); }
            else { field(dialog, labels[key], key, key === "axis" ? ["X", "Y", "Z"] : null, labels[key] + " for " + preset.name + ".", styleControls); }
        }
        var key;
        for (key in styleControls) { if (styleControls.hasOwnProperty(key)) { writeControl(styleControls[key], options[key]); } }
        if (styleControls.cursor && styleControls.softReveal) {
            styleControls.softReveal.enabled = !styleControls.cursor.value;
            styleControls.cursor.onClick = function () { styleControls.softReveal.enabled = !styleControls.cursor.value; };
        }
        if (styleControls.highlight && styleControls.beamWidth) {
            styleControls.beamWidth.enabled = styleControls.highlight.value;
            styleControls.highlight.onClick = function () { styleControls.beamWidth.enabled = styleControls.highlight.value; };
        }
        var buttons = row(dialog);
        button(buttons, "Cancel", "Discard these style-control edits.", function () { dialog.close(0); });
        button(buttons, "Done", "Use these style settings for the next animation.", function () { dialog.close(1); });
        if (dialog.show() === 1) { for (key in styleControls) { if (styleControls.hasOwnProperty(key)) { options[key] = readControl(styleControls[key]); } } changed(); }
    }
}


// Source: src/ui.jsx
// ScriptUI layout and event wiring only.
function buildPanel(thisObj) {
    var panel = thisObj instanceof Panel ? thisObj : new Window("palette", "GOAT FX", undefined, {resizeable: true});
    var root = panel;
    root.minimumSize = [240, 200]; root.preferredSize = [420, 640];
    var scrollHost = bcScrollHost(root); panel = scrollHost.content;
    panel.orientation = "column";
    panel.alignChildren = ["fill", "top"];
    panel.spacing = 6;
    panel.margins = 8;
    panel.minimumSize = [0, 0];
    panel.preferredSize.width = 398;
    panel.helpTip = "Create and automate layers in the active composition.";
    var searchLabel = panel.add("statictext", undefined, "Find an action or preset");
    var search = panel.add("edittext", undefined, ""); search.helpTip = "Search actions, presets, typography and timing. Select a result to navigate.";
    var hits = panel.add("dropdownlist"); hits.helpTip = "Search results, grouped by Action, Tool and Preset."; hits.visible = false; hits.maximumSize.height = 0;
    var live = buildLivePreview(panel); live.box.visible = false; live.box.maximumSize.height = 0;
    var feedback = panel.add("statictext", undefined, "Ready", {truncate: "end"});
    feedback.helpTip = "Last action outcome. Errors and skipped-layer details also appear in alerts.";
    var actions = {};
    var tabs = panel.add("tabbedpanel");
    tabs.alignChildren = ["fill", "fill"];
    tabs.alignment = ["fill", "fill"];
    tabs.helpTip = "Quick Actions, Layers, Comps, Animate and Presets.";
    try { tabs.graphics.font = ScriptUI.newFont(tabs.graphics.font.name, "REGULAR", 10); } catch (tabFontError) {}
    var quickTab = addTab("Quick Actions", "Your saved shortcuts. Customize below.");
    var layersTab = addTab("Layers", "Create layers in the active composition.");
    var compsTab = addTab("Comps", "Composition tools.");
    var animateTab = addTab("Animate", "Layer motion and editable text animation.");
    var presetsTab = addTab("Presets", "Browse the shared text animation library.");
    var animateSections = animateTab.add("tabbedpanel"); animateSections.alignment = ["fill", "fill"];
    animateSections.helpTip = "Switch between simple layer keyframes and the full Text Studio.";
    var keyframesTab = animateSections.add("tab", undefined, "Layer Motion"); keyframesTab.orientation = "column"; keyframesTab.alignChildren = ["fill", "top"]; keyframesTab.spacing = 5; keyframesTab.margins = 8; keyframesTab = bcResponsivePage(keyframesTab, panel);
    var studioTab = animateSections.add("tab", undefined, "Text Studio"); studioTab.orientation = "column"; studioTab.alignChildren = ["fill", "top"]; animateSections.selection = studioTab;
    addNote(compsTab, "New composition name");
    var compNameInput = compsTab.add("edittext", undefined, loadSetting("compName", "New Comp"));
    compNameInput.helpTip = "Name for the new composition; remembered after creation.";
    var presetInput = compsTab.add("dropdownlist");
    var compPresets = getCompPresets();
    var presetIndex;
    for (presetIndex = 0; presetIndex < compPresets.length; presetIndex++) {
        presetInput.add("item", compPresets[presetIndex].label);
    }
    presetInput.selection = 0;
    presetInput.helpTip = "Choose composition dimensions and frame rate. All presets use square pixels.";
    var compDurationRow = compsTab.add("group");
    compDurationRow.helpTip = "New composition length in seconds.";
    addNote(compDurationRow, "Duration (seconds)");
    var compDurationInput = compDurationRow.add("edittext", undefined, String(getCompDuration()));
    compDurationInput.characters = 7;
    compDurationInput.helpTip = "Positive duration in seconds, at least one frame and at most 10800 seconds. Remembered between sessions.";
    compDurationInput.onChange = function () { rememberCompDuration(compDurationInput.text); };
    addButton(compsTab, "New Composition", "Create a composition from the selected preset and open its viewer.", function () {
        return createComp(compNameInput.text, compDurationInput.text, presetInput.selection.index);
    });
    addNote(compsTab, "Pre-composition name");
    var precompNameInput = compsTab.add("edittext", undefined, "Pre-comp");
    precompNameInput.helpTip = "Name of the composition containing every selected layer.";
    addButton(compsTab, "Pre-compose Selected Layers", "Move all attributes into a new composition and fit its duration to the selected layers’ time span. Unlock selected layers first.", function () {
        return precomposeSelectedLayers(precompNameInput.text);
    });
    addButton(compsTab, "Set Work Area to Selection", "Span all selected layer in/out points, including locked layers, clamped to the composition duration.", function () {
        return setWorkAreaToSelectedLayers();
    });
    addNote(layersTab, "Text content");
    var textInput = layersTab.add("edittext", undefined, "Hello world");
    textInput.helpTip = "Text to create, visually centered in the active composition.";
    addButton(layersTab, "Add Text Layer", "Create a centered text layer using the text above.", function () {
        return addTextLayer(textInput.text);
    });
    var solidColor = getLastSolidColor();
    var solidButton = addButton(layersTab, "Add Solid", "Choose a color for a composition-sized solid. Last color: " + colorToHex(solidColor), function () {
        var picked = addSolid();
        if (picked !== null && picked !== undefined) {
            solidColor = picked;
            solidButton.helpTip = "Choose a color for a composition-sized solid. Last color: " + colorToHex(solidColor);
            swatch.visible = false; swatch.visible = true;
        }
        return picked;
    });
    var swatch = layersTab.add("panel"); swatch.preferredSize = [32, 10]; swatch.maximumSize = [32, 10]; swatch.helpTip = "Last solid color";
    swatch.onDraw = function () { var g = this.graphics, rgb = colorToRGB(solidColor); g.newPath(); g.rectPath(0, 0, this.size.width, this.size.height); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [rgb[0], rgb[1], rgb[2], 1])); };
    addButton(layersTab, "Add Null", "Create a null at the center of the active composition.", function () { return addNull(); });
    addButton(layersTab, "Add Adjustment Layer", "Create a composition-sized adjustment layer.", function () { return addAdjustmentLayer(); });
    addButton(layersTab, "Color Corrector", "Create a full-comp Lumetri adjustment layer: Saturation 104, Contrast 5, Shadows -5.", function () { return addColorCorrector(); });
    var durationRow = keyframesTab.add("group");
    durationRow.helpTip = "Animation length in seconds.";
    addNote(durationRow, "Duration (seconds)");
    var durationInput = durationRow.add("edittext", undefined, String(getKeyframeDuration()));
    durationInput.characters = 7;
    durationInput.helpTip = "Positive duration in seconds; remembered between sessions. Animation must fit within each layer.";
    durationInput.onChange = function () { rememberKeyframeDuration(durationInput.text); };
    var startRow = keyframesTab.add("group");
    startRow.helpTip = "Choose where animation starts.";
    addNote(startRow, "Start at");
    var startInput = startRow.add("dropdownlist", undefined, ["Layer in-point", "Current time"]);
    startInput.selection = 0;
    startInput.helpTip = "Layer in-point: Fade Out ends at the out-point. Current time: all actions start at the playhead.";
    addButton(keyframesTab, "Fade In", "Opacity 0 to 100. Replaces keys within the animation interval.", function () {
        return fadeIn(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    addButton(keyframesTab, "Fade Out", "Opacity 100 to 0. Replaces keys within the animation interval.", function () {
        return fadeOut(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    var directionRow = keyframesTab.add("group");
    directionRow.helpTip = "Choose the edge from which the layer enters.";
    addNote(directionRow, "Slide from");
    var directionInput = directionRow.add("dropdownlist", undefined, ["left", "right", "top", "bottom"]);
    directionInput.selection = 0;
    directionInput.helpTip = "Slide In supports unparented 2D layers, including separated Position dimensions.";
    addButton(keyframesTab, "Slide In", "Move from off-screen to Position sampled at the playhead. Replaces keys in the interval. Bounds exclude effects.", function () {
        return slideIn(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current", directionInput.selection.text);
    });
    addButton(keyframesTab, "Pop Scale", "Scale from zero to 115% of current scale, then settle at current scale. Replaces keys in the interval.", function () {
        return popScale(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    var studio = buildTextStudio(studioTab, panel, presetsTab, live);
    var previewChoice = keyframesTab.add("dropdownlist", undefined, ["Fade In", "Fade Out", "Slide In", "Pop Scale"]); previewChoice.selection = 0;
    previewChoice.helpTip = "Choose a layer animation to preview without applying it.";
    function basicPreview() { live.basic(["fadeIn", "fadeOut", "slide", "pop"][previewChoice.selection.index], previewChoice.selection.text, function () { return durationInput.text; }, function () { return directionInput.selection.text; }); }
    previewChoice.onChange = directionInput.onChange = basicPreview;
    durationInput.onChanging = basicPreview;
    animateSections.onChange = function () { if (animateSections.selection === keyframesTab.nav) { basicPreview(); } else { live.studio(); } };
    bcBuildDashboard(quickTab, actions, feedback);
    tabs.selection = quickTab.nav;
    tabs.onChange = function () {
        var visible = tabs.selection === animateTab || tabs.selection === presetsTab.nav;
        live.show(visible); panel.bcReflow();
    };
    var found = [];
    search.onChanging = function () {
        found = bcSearch(search.text); hits.removeAll(); var i;
        for (i = 0; i < found.length; i++) { hits.add("item", found[i].label); }
        hits.visible = /\S/.test(search.text); hits.maximumSize.height = hits.visible ? 28 : 0;
        if (!found.length && hits.visible) { hits.add("item", "No matches"); }
        panel.layout.layout(true);
    };
    hits.onChange = function () {
        if (!hits.selection || !found[hits.selection.index]) { return; }
        var hit = found[hits.selection.index];
        if (hit.preset) { tabs.selection = presetsTab.nav; live.show(true); studio.select(hit.preset); }
        else if (hit.tool) { tabs.selection = animateTab; animateSections.selection = studioTab; studio.navigate(hit.tool); }
        else { var action = actions[hit.action]; tabs.selection = action.tab === keyframesTab ? animateTab : action.tab.nav;
            if (action.tab === keyframesTab) { animateSections.selection = keyframesTab.nav; } action.button.active = true; }
        tabs.onChange();
    };
    root.onClose = function () { live.dispose(); };
    var reflowing = false;
    panel.bcReflow = function () {
        if (reflowing) { return; } reflowing = true;
        try {
            var width = root.size ? (root.size.width || root.size[0] || 420) : 420;
            var height = root.size ? (root.size.height || root.size[1] || 640) : 640;
            live.resize(width, height);
            studio.resize(width, height);
            var budget = Math.max(64, height - (live.box.visible ? 350 : 180));
            var i; for (i = 0; i < panel.bcPages.length; i++) { panel.bcPages[i].update(Math.max(64, budget - panel.bcPages[i].reserve)); }
            scrollHost.layout();
        } finally { reflowing = false; }
    };
    root.bcReflow = panel.bcReflow;
    root.onResizing = root.onResize = panel.bcReflow;
    root.onDeactivate = function () { live.stop(); };
    bcTheme(panel);
    panel.layout.layout(true);
    panel.bcReflow();
    if (root instanceof Window) { root.center(); root.show(); }
    return root;

    function addTab(title, tip) {
        var tab = tabs.add("tab", undefined, title);
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 5;
        tab.margins = 8;
        tab.helpTip = tip;
        if (title !== "Animate" && title !== "Presets") { return bcResponsivePage(tab, panel); }
        tab.nav = tab; return tab;
    }
    function addNote(parent, label) {
        var note = parent.add("statictext", undefined, label, {multiline: true});
        note.helpTip = label;
        return note;
    }
    function addButton(parent, label, tip, handler) {
        var button = parent.add("button", undefined, label);
        button.preferredSize = [220, 26];
        button.helpTip = tip;
        button.onClick = function () {
            var result = handler();
            feedback.text = result === null ? label + ": canceled or unavailable; see any alert." : typeof result === "number" && label !== "Add Solid" ? label + ": animated " + result + " layer(s)." : label + ": complete.";
        };
        actions[label] = {button: button, tab: parent};
        return button;
    }
}

    buildPanel(thisObj);
}(this));
