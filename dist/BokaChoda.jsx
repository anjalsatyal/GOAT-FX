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

// All project-changing actions share one undo group and clear error reporting.
function runAction(name, fn) {
    var started = false;
    try {
        app.beginUndoGroup("BokaChoda: " + name);
        started = true;
        return fn();
    } catch (error) {
        alert(name + " could not finish.\n\n" + error.toString() + "\n\nIf any layers were created, use Edit > Undo to remove them.", "BokaChoda");
    } finally {
        if (started) { app.endUndoGroup(); }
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
    if (locked) { alert("Skipped " + locked + " locked layer(s).", "BokaChoda"); }
    return result;
}
function saveSetting(key, value) {
    try {
        app.settings.saveSetting("BokaChoda", key, String(value));
        return true;
    } catch (error) { return false; }
}
// Copy legacy defaults once, without replacing any BokaChoda preferences.
var settingsMigrationChecked = false;
function migrateSettings() {
    if (settingsMigrationChecked) { return; }
    try {
        if (!app.settings.haveSetting("BokaChoda", "legacySettingsMigrated")) {
            var legacySection = ["Anime", "Composer", "Pro"].join("");
            var keys = ["solidColor", "keyframeDuration", "compDuration", "compName"];
            var i;
            for (i = 0; i < keys.length; i++) {
                if (!app.settings.haveSetting("BokaChoda", keys[i]) && app.settings.haveSetting(legacySection, keys[i])) {
                    app.settings.saveSetting("BokaChoda", keys[i], app.settings.getSetting(legacySection, keys[i]));
                }
            }
            app.settings.saveSetting("BokaChoda", "legacySettingsMigrated", "1");
        }
        settingsMigrationChecked = true;
    } catch (error) { /* Retry if preferences become writable; never interrupt an action. */ }
}
function loadSetting(key, fallback) {
    migrateSettings();
    try {
        if (app.settings.haveSetting("BokaChoda", key)) {
            return app.settings.getSetting("BokaChoda", key);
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
function createComp(name, duration, presetIndex) {
    return runAction("New Composition", function () {
        name = validateCompName(name);
        duration = validateCompDuration(duration);
        var preset = getCompPresets()[presetIndex];
        if (!preset) { throw new Error("Choose a composition preset."); }
        if (duration < 1 / preset.fps) { throw new Error("The composition duration must be at least one frame for the selected preset."); }
        // Creating a comp does not require an existing active composition.
        if (!app.project) { throw new Error("Open a project first, then try again."); }
        var comp = app.project.items.addComp(name, preset.width, preset.height, 1, duration, preset.fps);
        comp.openInViewer();
        var nameSaved = saveSetting("compName", name);
        var durationSaved = saveSetting("compDuration", duration);
        if (!nameSaved || !durationSaved) { alert("The composition was created, but its defaults could not be saved to preferences.", "BokaChoda"); }
        return comp;
    });
}
function precomposeSelectedLayers(name) {
    return runAction("Pre-compose Selected Layers", function () {
        var comp = getActiveComp();
        name = validateCompName(name);
        var selected = comp.selectedLayers;
        var indices = [];
        var locked = 0;
        var i;
        if (!selected.length) { throw new Error("Select at least one layer to pre-compose."); }
        // Abort the whole action rather than silently changing the selected set.
        for (i = 0; i < selected.length; i++) {
            if (selected[i].locked) { locked++; }
            indices.push(selected[i].index);
        }
        if (locked) { throw new Error("Selection contains " + locked + " locked layer(s). Unlock them before pre-composing. No layers were moved."); }
        indices.sort(function (a, b) { return a - b; });
        var precomp = comp.layers.precompose(indices, name, true);
        // precompose returns a CompItem; find its new layer by source identity.
        for (i = 1; i <= comp.numLayers; i++) {
            if (comp.layer(i).source === precomp) {
                applyLabel(comp.layer(i), "precomp");
                break;
            }
        }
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
            alert("The solid was created, but its color could not be saved to preferences.", "BokaChoda");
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
                (warnings.length ? "\n\n" + warnings.join("\n") + "\n\nIf an unexpected error partially changed a layer, use Edit > Undo." : ""), "BokaChoda");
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


// Source: src/ui.jsx
// ScriptUI layout and event wiring only.
function buildPanel(thisObj) {
    var panel = thisObj instanceof Panel ? thisObj : new Window("palette", "BokaChoda", undefined, {resizeable: true});
    panel.orientation = "column";
    panel.alignChildren = ["fill", "top"];
    panel.spacing = 10;
    panel.margins = 12;
    panel.minimumSize = [300, 300];
    panel.helpTip = "Create and automate layers in the active composition.";
    var tabs = panel.add("tabbedpanel");
    tabs.alignChildren = ["fill", "fill"];
    tabs.alignment = ["fill", "fill"];
    tabs.helpTip = "Choose composition, layer or keyframe tools.";
    var compsTab = addTab("Comps", "Composition tools.");
    var layersTab = addTab("Layers", "Create layers in the active composition.");
    var keyframesTab = addTab("Keyframes", "Animation tools.");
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
        createComp(compNameInput.text, compDurationInput.text, presetInput.selection.index);
    });
    addNote(compsTab, "Pre-composition name");
    var precompNameInput = compsTab.add("edittext", undefined, "Pre-comp");
    precompNameInput.helpTip = "Name of the composition containing every selected layer.";
    addButton(compsTab, "Pre-compose Selected Layers", "Move all selected layers and their attributes into a new composition. Unlock selected layers first.", function () {
        precomposeSelectedLayers(precompNameInput.text);
    });
    addButton(compsTab, "Set Work Area to Selection", "Span all selected layer in/out points, including locked layers, clamped to the composition duration.", function () {
        setWorkAreaToSelectedLayers();
    });
    addNote(layersTab, "Text content");
    var textInput = layersTab.add("edittext", undefined, "Hello world");
    textInput.helpTip = "Text to create, visually centered in the active composition.";
    addButton(layersTab, "Add Text Layer", "Create a centered text layer using the text above.", function () {
        addTextLayer(textInput.text);
    });
    var solidColor = getLastSolidColor();
    var solidButton = addButton(layersTab, "Add Solid", "Choose a color for a composition-sized solid. Last color: " + colorToHex(solidColor), function () {
        var picked = addSolid();
        if (picked !== null && picked !== undefined) {
            solidColor = picked;
            solidButton.helpTip = "Choose a color for a composition-sized solid. Last color: " + colorToHex(solidColor);
            solidButton.notify("onDraw");
        }
    });
    solidButton.onDraw = function () {
        var graphics = this.graphics;
        graphics.drawOSControl();
        var rgb = colorToRGB(solidColor);
        var brush = graphics.newBrush(graphics.BrushType.SOLID_COLOR, [rgb[0], rgb[1], rgb[2], 1]);
        graphics.rectPath(10, (this.size.height - 12) / 2, 12, 12);
        graphics.fillPath(brush);
    };
    addButton(layersTab, "Add Null", "Create a null at the center of the active composition.", function () { addNull(); });
    addButton(layersTab, "Add Adjustment Layer", "Create a composition-sized adjustment layer.", function () { addAdjustmentLayer(); });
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
        fadeIn(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    addButton(keyframesTab, "Fade Out", "Opacity 100 to 0. Replaces keys within the animation interval.", function () {
        fadeOut(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    var directionRow = keyframesTab.add("group");
    directionRow.helpTip = "Choose the edge from which the layer enters.";
    addNote(directionRow, "Slide from");
    var directionInput = directionRow.add("dropdownlist", undefined, ["left", "right", "top", "bottom"]);
    directionInput.selection = 0;
    directionInput.helpTip = "Slide In supports unparented 2D layers, including separated Position dimensions.";
    addButton(keyframesTab, "Slide In", "Move from off-screen to Position sampled at the playhead. Replaces keys in the interval. Bounds exclude effects.", function () {
        slideIn(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current", directionInput.selection.text);
    });
    addButton(keyframesTab, "Pop Scale", "Scale from zero to 115% of current scale, then settle at current scale. Replaces keys in the interval.", function () {
        popScale(durationInput.text, startInput.selection.index === 0 ? "inPoint" : "current");
    });
    tabs.selection = layersTab;
    panel.onResizing = panel.onResize = function () { this.layout.resize(); };
    panel.layout.layout(true);
    if (panel instanceof Window) { panel.center(); panel.show(); }
    return panel;

    function addTab(title, tip) {
        var tab = tabs.add("tab", undefined, title);
        tab.orientation = "column";
        tab.alignChildren = ["fill", "top"];
        tab.spacing = 8;
        tab.margins = 12;
        tab.helpTip = tip;
        return tab;
    }
    function addNote(parent, label) {
        var note = parent.add("statictext", undefined, label, {multiline: true});
        note.helpTip = label;
        return note;
    }
    function addButton(parent, label, tip, handler) {
        var button = parent.add("button", undefined, label);
        button.preferredSize = [240, 28];
        button.helpTip = tip;
        button.onClick = handler;
        return button;
    }
}

    buildPanel(thisObj);
}(this));
