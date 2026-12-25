// CEP host entry. The existing engines stay ES3 and run in After Effects.
(function () {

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

    var notices = [];
    // Keep core alerts visible in the panel's persistent feedback area.
    function alert(message) { notices.push(String(message)); }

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
var previousPanelMarker = new RegExp("\\[(?:" + PREVIOUS_PANEL_NAMES.join("|") + ") (?=(?:Text |Organizer v1\\]|Transition v1\\]))", "g");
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


// Source: src/core/autoSave.jsx
// Save the current project in place. AE owns the user-selected interval timer.
function bcAutoSaveController() {
    var version=8;
    var current=$.global.GoatFXAutoSave;
    var previous=current||$.global[["Edit","Suite","AutoSave"].join("")]||$.global[PREVIOUS_PANEL_NAMES[1]+"AutoSave"];
    if(current&&current.version===version)return current;
    var restartRequired=!!previous;
    if(previous){
        try{
            var stopped=previous.stop();
            if(previous===current&&(current.version===6||current.version===7))restartRequired=stopped.restartRequired;
        }catch(oldError){}
    }
    var enabled=false,task=null,generation=new Date().getTime(),saving=false;
    var project=null,boundPath='',lastSaved=0,failure='',message='Auto Save is paused. Click Auto Save to resume.';
    if(restartRequired)message='Auto Save is paused after the safety update. Save manually and restart After Effects before resuming.';
    var interval=Number(loadSetting('autoSave.interval','10'));
    if(!isFinite(interval)||interval<1||interval>3600||Math.floor(interval)!==interval)interval=10;
    function cancel(){generation++;if(task!==null){try{app.cancelTask(task);}catch(e){}task=null;}}
    function pathOf(p){return p&&p.file?String(p.file.fsName):'';}
    function errorText(e){return String(e.message||e);}
    function folder(){
        var parent=new Folder(Folder.userData.fsName+'/GOAT FX');
        if(!parent.exists&&!parent.create())throw new Error('Cannot create the Auto Save folder. Allow scripts to write files in AE Preferences > Scripting & Expressions.');
        var target=new Folder(parent.fsName+'/AutoSave');
        if(!target.exists&&!target.create())throw new Error('Cannot create the Auto Save folder. Check disk space and permissions.');
        return target;
    }
    function quietSave(fn){
        var previousProgress,supported=false;
        try{if(typeof app.disableScriptingProgressDialog==='boolean'){previousProgress=app.disableScriptingProgressDialog;app.disableScriptingProgressDialog=true;supported=true;}}catch(progressError){}
        try{return fn();}finally{if(supported){try{app.disableScriptingProgressDialog=previousProgress;}catch(restoreError){}}}
    }
    function write(force){
        var p=app.project,errorMessage='';
        if(!p){message='Auto Save is on. Waiting for a project.';return;}
        if(!p.file){failure='';return;}
        if(isUndoActionRunning()){message='Auto Save is waiting for the current edit to finish.';return;}
        if(p.renderQueue&&p.renderQueue.rendering){message='Auto Save is on. Waiting for AE to finish rendering.';return;}
        // A timer check must not rewrite a clean project or open an undo group.
        var unchanged=false;try{unchanged=p.dirty===false;}catch(dirtyError){}
        if(!force&&!failure&&unchanged&&p.file&&p.file.exists&&p.file.length>0){
            if(project!==p||boundPath!==pathOf(p)){project=p;boundPath=pathOf(p);lastSaved=p.file.modified?p.file.modified.getTime():0;}
            message='All changes saved · checking every '+interval+' seconds.';return;
        }
        var result=quietSave(function(){return runAction('Auto Save Project',function(){
            try{
                p.save();
                if(!p.file||!p.file.exists||p.file.length<1)throw new Error('AE did not finish saving the project file.');
                project=p;boundPath=pathOf(p);lastSaved=new Date().getTime();failure='';
                message='Project saved · every '+interval+' seconds.';
                return true;
            }catch(e){errorMessage=errorText(e);throw e;}
        },{undo:false});});
        if(!result)throw new Error(errorMessage||'AE could not save the project.');
    }
    function schedule(){
        task=app.scheduleTask('if ($.global.GoatFXAutoSave) { $.global.GoatFXAutoSave.tick('+generation+','+version+'); }',interval*1000,false);
        if(typeof task!=='number')throw new Error('AE could not start the Auto Save timer.');
    }
    function scheduleOrPause(){
        try{schedule();}catch(e){failure=errorText(e);enabled=false;message='Auto Save timer stopped. '+failure;}
    }
    function status(){
        var current=false,untitled=false,unavailable=false;
        try {
            var activeProject=app.project;
            var activePath=pathOf(activeProject);
            untitled=!!activeProject&&!activePath;
            current=!!activePath&&project===activeProject&&boundPath===activePath;
        } catch (projectError) { unavailable=true; }
        var detail=message;
        if(enabled&&untitled&&!failure){
            detail='Save this project once with Cmd+S. Auto Save will then use that file.';
        }else if(enabled&&!current&&!failure&&!isUndoActionRunning()){
            detail=unavailable?'Auto Save is on. Waiting for After Effects to finish switching projects.':'Auto Save is on · checking every '+interval+' seconds.';
        }
        return {enabled:enabled,restartRequired:restartRequired,waitingForFirstSave:enabled&&untitled,interval:interval,path:current?boundPath:'',lastSaved:current?lastSaved:0,message:detail,error:failure};
    }
    function tick(token,taskVersion){
        if(!enabled||taskVersion!==version||token!==generation||saving)return;task=null;saving=true;
        try{write(false);}catch(e){failure=errorText(e);message='Auto Save failed. '+failure+' Retrying in '+interval+' seconds.';}
        finally{saving=false;}
        if(enabled)scheduleOrPause();
    }
    function start(){
        if(restartRequired){enabled=false;message='Auto Save is paused after the safety update. Save manually and restart After Effects before resuming.';return status();}
        saveSetting('autoSave.enabled','true');
        cancel();enabled=true;failure='';message='Auto Save is on · every '+interval+' seconds.';
        try{write(true);}catch(e){failure=errorText(e);message='Auto Save failed. '+failure+' Retrying in '+interval+' seconds.';}
        scheduleOrPause();
        return status();
    }
    function setIntervalSeconds(value){
        var seconds=Number(value);
        if(!isFinite(seconds)||seconds<1||seconds>3600||Math.floor(seconds)!==seconds)throw new Error('Choose a whole number from 1 to 3600 seconds.');
        var remembered=saveSetting('autoSave.interval',String(seconds));interval=seconds;
        if(enabled){cancel();try{schedule();}catch(e){enabled=false;failure=errorText(e);}}
        message=restartRequired?'Save manually and restart After Effects before resuming Auto Save.':enabled?'Auto Save is on · every '+interval+' seconds.':'Auto Save is paused.';
        if(failure)message+=' '+failure;
        if(!remembered)message+=' This interval is applied for this session only.';
        return status();
    }
    function stop(){cancel();enabled=false;failure='';saveSetting('autoSave.enabled','false');message='Auto Save is paused. Click Auto Save to resume.';return status();}
    $.global.GoatFXAutoSave={version:version,start:start,saveNow:start,stop:stop,status:status,tick:tick,setInterval:setIntervalSeconds,openFolder:function(){if(!folder().execute())throw new Error('Open the Auto Save folder manually: '+folder().fsName);return true;}};
    // Check after the selected interval so opening the panel does not force a write.
    if(!restartRequired&&loadSetting('autoSave.enabled','true')!=='false'){enabled=true;scheduleOrPause();}
    return $.global.GoatFXAutoSave;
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


// Source: src/core/nepali.jsx
// Resolve a real installed face before changing the project.
function bcNepaliFont(mode) {
    var names = ["DevanagariSangamMN", "DevanagariMT", "NotoSansDevanagari-Regular", "KohinoorDevanagari-Regular", "Mangal"], i;
    if (mode === "preeti") { names = ["Ganess", "Preeti", "Preeti-Regular", "PREETI"]; }
    else if (mode !== "unicode") { throw new Error("Choose Preeti or Unicode."); }
    for (i = 0; i < names.length; i++) {
        if (bcPairFont(names[i])) { return names[i]; }
    }
    throw new Error(mode === "preeti" ? "Install the Preeti font and restart After Effects, or choose Unicode." : "Install a Devanagari font such as Devanagari MT or Noto Sans Devanagari and restart After Effects.");
}
function bcNepaliSelection(comp) {
    var layers = getSelectedLayers(comp), rows = [], i, layer, group, source, doc;
    for (i = 0; i < layers.length; i++) {
        layer = layers[i];
        group = layer.property("ADBE Text Properties");
        if (!group) { continue; }
        source = group.property("ADBE Text Document");
        if (!source || source.numKeys || source.expressionEnabled) { continue; }
        doc = source.value;
        if (/^(preeti|ganess)/i.test(doc.font) || !/\S/.test(doc.text)) { continue; }
        rows.push({id: layer.id, text: doc.text, name: layer.name, source: source});
    }
    if (!rows.length) { throw new Error("Select editable Roman or Unicode text without Source Text keys or expressions. Existing Ganess and Preeti layers are skipped."); }
    if (rows.length < layers.length) { alert("Skipped " + (layers.length - rows.length) + " ineligible layer(s)."); }
    return rows;
}
function bcNepaliRead() {
    return runAction("Read Nepali Text", function () {
        var comp = getActiveComp(), rows = bcNepaliSelection(comp), result = [], i;
        for (i = 0; i < rows.length; i++) {
            result.push({id:rows[i].id, name:rows[i].name, original:rows[i].text});
        }
        return {compId:comp.id, rows:result};
    }, {undo:false});
}
function bcNepaliApply(a) {
    return runAction("Type Nepali", function () {
        var comp = getActiveComp(), create = a.create === true, rows = create ? [] : bcNepaliSelection(comp);
        var i, item, font, layer, source, doc, bounds, transform, backup = [];
        if (!(a.rows instanceof Array) || a.rows.length !== (create ? 1 : rows.length) || (!create && comp.id !== a.compId)) {
            throw new Error("Selection changed. Load the selected text again.");
        }
        for (i = 0; i < a.rows.length; i++) {
            item = a.rows[i];
            if (!item || typeof item.text !== "string" || !/\S/.test(item.text)) { throw new Error("Enter text for each layer."); }
            if (!create && (item.id !== rows[i].id || item.original !== rows[i].text)) {
                throw new Error("Selected text changed. Load it again before applying.");
            }
        }
        font = bcNepaliFont(a.mode);
        try {
            for (i = 0; i < a.rows.length; i++) {
                if (create) {
                    layer = comp.layers.addText(a.rows[i].text);
                    source = layer.property("ADBE Text Properties").property("ADBE Text Document");
                } else {
                    source = rows[i].source;
                    backup.push(source.value);
                }
                doc = source.value;
                doc.text = a.rows[i].text.replace(/\r\n?|\n/g, "\r");
                doc.font = font;
                source.setValue(doc);
                if (create) {
                    applyLabel(layer, "text");
                    bounds = layer.sourceRectAtTime(comp.time, false);
                    transform = layer.property("ADBE Transform Group");
                    tasSetValue(transform.property("ADBE Anchor Point"), [bounds.left + bounds.width/2, bounds.top + bounds.height/2, 0]);
                    tasSetValue(transform.property("ADBE Position"), [comp.width/2, comp.height/2, 0]);
                }
            }
        } catch (error) {
            if (layer) { try { layer.remove(); } catch (cleanup) {} }
            for (i = backup.length-1; i >= 0; i--) {
                try { rows[i].source.setValue(backup[i]); } catch (restore) { alert("Use Undo to restore the selected text."); }
            }
            throw error;
        }
        return {count:a.rows.length, font:font};
    });
}

// Poll quietly. Re-read the actual selection inside every undoable edit.
function bcNepaliLive(a, write) {
    return runAction("Type Nepali Live", function () {
        var comp = app.project && app.project.activeItem, layers, layer, group, source, doc, text, legacy;
        if (!(comp instanceof CompItem)) { return {}; }
        layers = comp.selectedLayers;
        if (layers.length !== 1) { return {}; }
        layer = layers[0];
        group = layer.property("ADBE Text Properties");
        source = group && group.property("ADBE Text Document");
        if (!source) { return {}; }
        if (layer.locked || source.numKeys || source.expressionEnabled || typeof layer.id !== "number") {
            return {warning:"Live editing needs an unlocked text layer with no Source Text keys or expression."};
        }
        doc = source.value;
        if (write) {
            if (a.compId !== comp.id || a.id !== layer.id || a.original !== doc.text || a.font !== doc.font) {
                return {changed:true};
            }
            if (typeof a.text !== "string" || (a.mode !== "unicode" && a.mode !== "preeti")) {
                throw new Error("Invalid Nepali edit.");
            }
            text = a.text.replace(/\r\n?|\n/g, "\r");
            legacy = /^(preeti|ganess)/i.test(doc.font);
            // Keep the existing face when it already supports this encoding.
            if (text && (legacy !== (a.mode === "preeti") ||
                    (!legacy && /[ऀ-ॿ]/.test(text) && !/[ऀ-ॿ]/.test(doc.text) && !/devanagari|mangal/i.test(doc.font)))) {
                doc.font = bcNepaliFont(a.mode);
            }
            doc.text = text;
            source.setValue(doc);
            doc = source.value;
        }
        return {compId:comp.id, id:layer.id, name:layer.name, original:doc.text, font:doc.font};
    }, {undo:write});
}


// Source: src/core/spell.jsx
// Keep native references inside this host instance. The panel only sends scan IDs and offsets.
var spellSession;
function spellLegacy(font) {
    return /preeti|prety|ganess|ganesh|kantipur|sagarmatha|himali|himalayaTT|pcs.?nepal|fontasy.?himali|k[rv]uti.?dev|devlys|shusha|chanakya|kathmandu|nepaliTT|aama|pcs.?himali/i.test(font);
}
function spellSource(layer) {
    var group = layer.property("ADBE Text Properties");
    return group && group.property("ADBE Text Document");
}
function spellRead(a) {
    var project = app.project, rows = [], warnings = [], scope = a.scope, comp, selected, layer, source, key;
    var started = new Date().getTime(), steps = 0, state, refs;
    if (!project) { throw new Error("Open a project first."); }
    function collect(c, layer, source, key, live) {
        var doc = key ? source.keyValue(key) : source.value, text = doc.text;
        var time = key ? source.keyTime(key) : (live ? c.time : Math.min(layer.inPoint, layer.outPoint));
        var reason = (layer.locked ? "Locked" : "") + (source.expressionEnabled ? (layer.locked ? " + " : "") + "Expression" : "");
        var blocked = [];
        if (!text.length) { return; }
        // Mask legacy font runs without shifting UTF-16 offsets.
        function inspect(a, b) {
            var f = doc.characterRange(a,b).font, mid;
            if (!f && b-a > 1) {
                mid = Math.floor((a+b)/2);
                inspect(a,mid); inspect(mid,b);
            } else if (!f || spellLegacy(f)) { blocked.push([a,b]); }
        }
        if (spellLegacy(doc.font) && !doc.characterRange) { return; }
        if (!doc.characterRange) { throw new Error("Cannot verify font ranges."); }
        inspect(0,text.length);
        if (blocked.length === 1 && blocked[0][1] === text.length && !blocked[0][0]) { return; }
        if (reason) { warnings.push(c.name + " / " + layer.name + (key ? " #" + key : "") + " · " + reason + " (read only)"); }
        refs.push({comp:c,layer:layer,id:layer.id,key:key,time:time,text:text,reason:reason,keys:source.numKeys});
        rows.push({id:refs.length-1,comp:c.name,layer:layer.name,key:key,time:time,text:text,blocked:blocked,reason:reason,live:live});
    }
    if (!a.token) {
        comp = scope === "project" ? null : getActiveComp();
        selected = scope === "auto" ? comp.selectedLayers : [];
        spellSession = {token:String(new Date().getTime()) + "-" + Math.random(),refs:[],
            scope:selected.length ? "selection" : (comp ? "comp" : "project"),
            selected:selected,comp:comp,index:0,total:comp ? 1 : project.numItems,layer:1,key:0};
    }
    state = spellSession;
    if (!state || (a.token && a.token !== state.token)) { throw new Error("Scan expired. Scan again."); }
    refs = state.refs;
    // Yield to the host between bounded batches, including on densely keyed layers.
    while (steps++ < 60 && new Date().getTime()-started < 45) {
        if (!state.comp) {
            if (state.index >= state.total) { break; }
            comp = project.item(++state.index);
            if (!(comp instanceof CompItem)) { continue; }
            state.comp = comp;
        }
        comp = state.comp;
        if (state.layer > (state.selected.length || comp.numLayers)) {
            state.comp = null;
            state.layer = 1;
            if (state.scope !== "project") { state.index = 1; }
            continue;
        }
        layer = state.selected.length ? state.selected[state.layer-1] : comp.layer(state.layer);
        try {
            source = spellSource(layer);
            if (source) {
                key = source.numKeys && state.key < source.numKeys ? state.key+1 : 0;
                try { collect(comp,layer,source,key,!key && source.expressionEnabled); }
                catch (err) { warnings.push(layer.name + " #" + key + " skipped. " + err.toString()); }
                if (key && (key < source.numKeys || source.expressionEnabled)) { state.key++; continue; }
            }
        } catch (e) { warnings.push("Layer " + state.layer + " skipped. " + e.toString()); }
        state.layer++;
        state.key = 0;
    }
    return {token:state.token,rows:rows,warnings:warnings,scope:state.scope,
        done:!state.comp && state.index >= state.total,progress:state.index + "/" + state.total};
}
function spellTarget(token,id) {
    var ref = spellSession && token === spellSession.token && spellSession.refs[id];
    if (!ref || !ref.layer || ref.layer.id !== ref.id || ref.layer.containingComp.id !== ref.comp.id) {
        throw new Error("Scan again. The target is no longer available.");
    }
    return ref;
}
function spellJump(a) {
    var ref = spellTarget(a.token,a.id), c = ref.comp, selected = c.selectedLayers, i;
    if (ref.key && spellSource(ref.layer).keyTime(ref.key) !== ref.time) { throw new Error("Key moved. Scan again."); }
    c.openInViewer();
    c.time = Math.max(0,Math.min(c.duration,ref.time));
    for (i=0; i<selected.length; i++) { selected[i].selected = false; }
    ref.layer.selected = true;
    return "Layer #" + ref.layer.index;
}
// Check a detached TextDocument before committing it. Never flatten via doc.text.
function spellStyle(doc,start,end) {
    var r = doc.characterRange(start,end);
    var fields = "font fontSize fauxBold fauxItalic fontCapsOption fontBaselineOption baselineShift horizontalScale verticalScale tracking autoLeading ligature noBreak tsume applyFill applyStroke autoKernType".split(" ");
    var i, v, result = "";
    if (!r.font || spellLegacy(r.font)) { throw new Error("Mixed or legacy font."); }
    if (typeof AutoKernType !== "undefined" && r.autoKernType === AutoKernType.NO_AUTO_KERN) {
        throw new Error("Manual kerning cannot be safely transferred.");
    }
    if (r.applyFill) { fields.push("fillColor"); }
    if (r.applyStroke) { fields.push("strokeColor","strokeWidth","strokeOverFill","lineJoinType"); }
    if (!r.autoLeading) { fields.push("leading"); }
    for (i=0; i<fields.length; i++) {
        v = r[fields[i]];
        if (v === undefined) { throw new Error("Mixed or unverifiable styling (" + fields[i] + ")."); }
        result += String(v) + "|";
    }
    return result;
}
function spellFix(a) {
    var fixed = [], warnings = [], i, edit, ref;
    if (!/^[A-Za-z]+(['\u2019][A-Za-z]+)*$/.test(a.word) || !/^[A-Za-z]+([ '\u2019-][A-Za-z]+)*$/.test(a.to) || a.to === a.word) {
        throw new Error("Choose a different English replacement.");
    }
    function applyOne(item,change) {
        var source = spellSource(item.layer), key = item.key, doc, text, pos, end, style, j, last = item.text.length;
        if (item.reason || item.layer.locked || source.expressionEnabled) { throw new Error("Read only."); }
        if (source.numKeys !== item.keys || (key && source.keyTime(key) !== item.time)) { throw new Error("Keys changed. Scan again."); }
        doc = key ? source.keyValue(key) : source.value;
        text = doc.text;
        if (text !== item.text || !change.offsets.length) { throw new Error("Text changed. Scan again."); }
        for (j=change.offsets.length-1; j>=0; j--) {
            pos = change.offsets[j]; end = pos + a.word.length;
            if (pos < 0 || pos !== Math.floor(pos) || end > last || text.substring(pos,end) !== a.word) { throw new Error("Invalid match. Scan again."); }
            if (doc.characterRange(pos,end).text !== a.word) { throw new Error("Character offsets changed. Scan again."); }
            style = spellStyle(doc,pos,end);
            doc.characterRange(pos,end).text = a.to;
            text = text.substring(0,pos) + a.to + text.substring(end);
            if (doc.text !== text || spellStyle(doc,pos,pos+a.to.length) !== style) { throw new Error("Cannot preserve styling."); }
            last = pos;
        }
        if (key) { source.setValueAtKey(key,doc); }
        else { source.setValue(doc); }
        item.text = text;
        fixed.push({id:change.id,text:text});
    }
    for (i=0; i<a.edits.length; i++) {
        edit = a.edits[i];
        ref = null;
        try { ref = spellTarget(a.token,edit.id); applyOne(ref,edit); }
        catch (e) { warnings.push((ref ? ref.comp.name + " / " + ref.layer.name + (ref.key ? " #" + ref.key : "") : "Target") + " skipped. " + e.toString()); }
    }
    return {fixed:fixed,warnings:warnings};
}

// Per-user GOAT FX data, independent of the macOS learned words list.
function spellDictionary(word) {
    var folder = new Folder(Folder.userData.fsName + "/GOAT FX");
    var file = new File(folder.fsName + "/spelling-en.txt"), words = ["rhyn"], line;
    file.encoding = "UTF-8";
    if (word !== undefined) {
        if (!/^[A-Za-z]+(['\u2019][A-Za-z]+)*$/.test(word)) { throw new Error("Invalid dictionary word."); }
        if (!folder.exists && !folder.create()) { throw new Error("Cannot create GOAT FX data folder."); }
        if (!file.open("a")) { throw new Error("Cannot open spelling dictionary."); }
        try { if (!file.writeln(word.toLowerCase())) { throw new Error("Cannot save dictionary word."); } }
        finally { file.close(); }
        return true;
    }
    if (file.exists) {
        if (!file.open("r")) { throw new Error("Cannot read spelling dictionary."); }
        try { while (!file.eof) { line = file.readln(); if (line) { words.push(line); } } }
        finally { file.close(); }
    }
    return words;
}


// Source: src/lib/safe-guides.js
// Screenshot coordinates use only the video viewport. Android starts at screen
// y=77. The comment composer below each viewport does not cover the source.
function safeReelProfile(id,w,h){
    if(!id)return null;
    var samples=[
        {id:"pro",width:1179,height:2307,header:282,account:2052,rail:1087,
            actions:[1354,1564,1707,1854,1995,2202],nav:252,back:112,avatar:48,size:108,caption:2216},
        {id:"max",width:1290,height:2547,header:282,account:2292,rail:1198,
            actions:[1595,1804,1948,2094,2237,2442],nav:252,back:112,avatar:48,size:108,caption:2456},
        {id:"android",width:720,height:1347,header:64,account:1198,rail:669,
            actions:[791,902,1003,1080,1173,1281],nav:47,back:42,avatar:28,size:60,caption:1293}
    ];
    var result=null,i,j,d,k,edge,p,actions;
    for(i=0;i<samples.length;i++){
        d=samples[i];
        if(id!=="all"&&id!==d.id)continue;
        k=h/d.height;edge=Math.max(0,(w-d.width*k)/2);
        actions=[];
        for(j=0;j<d.actions.length;j++)actions.push(d.actions[j]*k);
        // Pad the observed crop and controls by 16–24 source pixels.
        p={crop:edge,left:edge+20*w/1080,top:d.header*k+16*h/1920,bottom:d.account*k-24*h/1920,
            rail:edge+d.rail*k,actions:actions,size:d.size*k,nav:d.nav*k,back:edge+d.back*k,
            avatar:edge+d.avatar*k,account:d.account*k,caption:d.caption*k,android:d.id==="android"};
        p.right=w-p.left;
        p.stepX=p.rail-p.size*0.4-20*w/1080;
        p.stepY=actions[0]-p.size*0.4-18*h/1920;
        if(!result)result=p;
        else{
            // Intersect all safe bounds. Use the earliest control stack as a visual reference.
            result.crop=Math.max(result.crop,p.crop);
            result.left=Math.max(result.left,p.left);
            result.right=Math.min(result.right,p.right);
            result.top=Math.max(result.top,p.top);
            result.bottom=Math.min(result.bottom,p.bottom);
            result.stepX=Math.min(result.stepX,p.stepX);
            result.stepY=Math.min(result.stepY,p.stepY);
        }
    }
    if(!result)throw Error("Choose a supported phone layout.");
    return result;
}
// Shared drawing coordinates for the CEP thumbnails and the AE shape layer.
function safeGuideParts(w,h,r,style,profile) {
    var parts=[],s=Math.min(w/1080,h/1920),x=r[0],y=r[1],right=r[2],bottom=r[3];
    var phone=safeReelProfile(profile,w,h),outline;
    if(phone){x=phone.left;y=phone.top;right=phone.right;bottom=phone.bottom;}
    var width=right-x,height=bottom-y,cx=x+width/2,cy=y+height/2;
    var ink=[0.04,0.05,0.08],white=[1,1,1],pink=[1,0.19,0.46],mint=[0.43,1,0.85];
    var color=style==="Reel"?pink:style==="Phone"?mint:[1,0.94,0.76],i;
    function box(name,a,b,d,e,radius,c,opacity,line,dash){
        if(d>0&&e>0)parts.push({name:name,x:a,y:b,w:d,h:e,radius:radius*s,color:c,
            opacity:opacity,line:(line||0)*s,dash:(dash||0)*s});
    }
    function bar(a,b,d,e){
        box("Interface",a,b,d*s,e*s,e/2,white,86);
    }
    function dot(a,b){
        box("Endpoint",a-10*s,b-10*s,20*s,20*s,10,color,100);
    }
    function ruler(a,b,d,e){
        box("Measure",a-2*s,b-2*s,d+4*s,e+4*s,2,color,95);
        dot(a,b);dot(a+d,b+e);
    }
    // Vector numerals keep the pixel badges independent of fonts and text layers.
    function badge(a,b,value){
        var str=String(Math.round(value)),d=(str.length*20+24)*s,j,k,segments;
        var digits=["abcdef","bc","abdeg","abcdg","bcfg","acdfg","acdefg","abc","abcdefg","abcdfg"];
        var lines=[[0,0,14,3],[11,0,3,13],[11,11,3,13],[0,21,14,3],[0,11,3,13],[0,0,3,13],[0,10.5,14,3]];
        box("Pixel badge",a-d/2,b-23*s,d,46*s,16,ink,96);
        for(j=0;j<str.length;j++){
            segments=digits[Number(str.charAt(j))];
            for(k=0;k<7;k++){
                if(segments.indexOf("abcdefg".charAt(k))<0)continue;
                var v=lines[k];
                box("Pixels",a-d/2+(15+j*20+v[0])*s,b+(v[1]-12)*s,v[2]*s,v[3]*s,1,color,100);
            }
        }
    }
    function path(name,points,c,line,closed,dash){
        parts.push({name:name,points:points,closed:closed,color:c,opacity:96,line:line*s,dash:(dash||0)*s});
    }
    function reelOverlay(p){
        var a=p.rail,u=p.size/108,b=p.back,t=p.nav,v=p.avatar,z=p.account,j;
        function icon(name,px,py,points,closed){
            var vertices=[],n;
            for(n=0;n<points.length;n+=2)vertices.push([px+points[n]*u,py+points[n+1]*u]);
            path(name,vertices,white,5,closed);
        }
        icon("Back",b,t,[13,-26,-13,0,13,26],false);
        icon("Add",a,t,[-28,0,28,0],false);
        icon("Add",a,t,[0,-28,0,28],false);
        if(p.android)bar(b+82*u,t-10*u,94*u/s,20*u/s);
        else{
            bar(b+44*u,t*0.35,102*u/s,20*u/s);
            box("Battery",a-88*u,t*0.35-15*u,68*u,30*u,8,white,88,5);
            for(j=0;j<4;j++)bar(a-(164-14*j)*u,t*0.35-j*5*u,9*u/s,(12+j*5)*u/s);
        }
        icon("Like",a,p.actions[0],[0,31,-30,4,-35,-9,-32,-21,-24,-28,-13,-29,-5,-25,0,-19,5,-25,13,-29,24,-28,32,-21,35,-9,30,4],true);
        icon("Comment",a,p.actions[1],[0,-31,16,-27,27,-16,31,0,26,15,30,31,13,26,0,30,-15,26,-26,15,-30,0,-26,-15,-15,-26],true);
        icon("Repost",a,p.actions[2],[-30,6,-30,-16,-24,-22,14,-22,2,-34,14,-22,2,-10],false);
        icon("Repost",a,p.actions[2],[30,-6,30,16,24,22,-14,22,-2,34,-14,22,-2,10],false);
        icon("Share",a,p.actions[3],[-32,-25,32,-25,2,30,-7,0],true);
        icon("Share",a,p.actions[3],[-7,0,32,-25],false);
        icon("Save",a,p.actions[4],[-25,-30,25,-30,25,30,0,7,-25,30],true);
        for(j=0;j<2;j++)bar(a-29*u,p.actions[5]+j*21*u,(58-j*18)*u/s,6*u/s);
        bar(a-20*u,p.actions[0]+77*u,40*u/s,12*u/s);
        bar(v,z,108*u/s,108*u/s);
        bar(v+135*u,z+43*u,202*u/s,23*u/s);
        box("Follow",v+370*u,z+22*u,165*u,64*u,18,white,80,4);
        bar(v,p.caption-10*u,(a-v-115*u)/s,20*u/s);
    }
    box("Top",0,0,w,y,0,ink,48);
    box("Bottom",0,bottom,w,h-bottom,0,ink,48);
    box("Left",0,y,x,height,0,ink,48);
    box("Right",right,y,w-right,height,0,ink,48);
    if(phone){
        box("Controls",phone.stepX,phone.stepY,right-phone.stepX,bottom-phone.stepY,0,ink,48);
        box("Cropped",0,0,phone.crop,h,0,ink,89);
        box("Cropped",w-phone.crop,0,phone.crop,h,0,ink,89);
        outline=[[x,y],[right,y],[right,phone.stepY],[phone.stepX,phone.stepY],[phone.stepX,bottom],[x,bottom]];
        path("Contrast",outline,ink,9,true,style==="Reel"?22:0);
        path("Safe area",outline,color,4,true,style==="Reel"?22:0);
    }else{
        box("Contrast",x,y,width,height,0,ink,65,8,style==="Reel"?22:0);
        box("Safe area",x,y,width,height,0,color,100,4,style==="Reel"?22:0);
    }
    if(style==="Measure"&&width>340*s&&height>340*s){
        ruler(cx,10*s,0,Math.max(0,y-10*s));
        ruler(cx,bottom,0,Math.max(0,h-bottom-10*s));
        ruler(10*s,cy,Math.max(0,x-10*s),0);
        ruler(right,cy,Math.max(0,w-right-10*s),0);
        ruler(x,phone?y+65*s:bottom-65*s,width,0);
        if(phone){
            ruler(x,bottom-65*s,phone.stepX-x,0);
            badge((x+phone.stepX)/2,bottom-65*s,phone.stepX-x);
        }
        ruler(x+65*s,y,0,height);
        badge(cx,phone?y+65*s:bottom-65*s,width);badge(x+65*s,y+height*0.3,height);
        badge(cx,Math.max(26*s,y/2),y);badge(cx,Math.min(h-26*s,(bottom+h)/2),h-bottom);
        badge(x+62*s,cy,x);badge(right-62*s,cy,w-right);
    }else if(phone){
        reelOverlay(phone);
        if(style==="Phone"&&!phone.android){
            box("Sensor",w/2-108*s,36*s,216*s,64*s,32,ink,100);
        }
    }else if(style==="Reel"){
        bar(52*s,65*s,134,25);
        box("Camera",w-108*s,50*s,58*s,50*s,13,white,92,6);
        box("Lens",w-91*s,63*s,24*s,24*s,12,white,92,5);
        for(i=0;i<4;i++){
            box("Action",w-89*s,h-(855-i*143)*s,54*s,54*s,27,white,90,6);
            bar(w-84*s,h-(780-i*143)*s,44,10);
        }
        bar(47*s,h-292*s,76,76);bar(146*s,h-268*s,233,23);
        bar(47*s,h-173*s,662,18);bar(47*s,h-131*s,442,18);
        bar(47*s,h-64*s,295,15);
    }else if(style==="Phone"){
        box("Bezel",14*s,14*s,w-28*s,h-28*s,122,ink,100,28);
        box("Rim",28*s,28*s,w-56*s,h-56*s,108,white,80,3);
        box("Sensor",w/2-157*s,49*s,314*s,77*s,39,ink,100);
        for(i=0;i<4;i++)bar(w-(252-i*18)*s,(92-i*6)*s,12,12+i*6);
        box("Battery",w-158*s,72*s,65*s,32*s,7,white,90,5);
        bar(w-151*s,79*s,45,18);bar(w-87*s,82*s,6,12);
        bar(w/2-170*s,h-67*s,340,13);
    }
    return parts;
}


// Source: src/core/social.jsx
var socialScan;
function socialRect(c,m) {
    if (!m || m.length!==4 || m[0]+m[2]>=100 || m[1]+m[3]>=100) { throw Error("Invalid margins."); }
    for(var i=0;i<4;i++){
        if(typeof m[i]!=="number"||!isFinite(m[i])||m[i]<0){throw Error("Invalid margins.");}
    }
    return [c.width*m[3]/100,c.height*m[0]/100,c.width*(1-m[1]/100),c.height*(1-m[2]/100)];
}
function socialBounds(c,a){
    if(!a.profile)return socialRect(c,a.margins);
    if(Math.abs(c.width*(c.pixelAspect||1)-c.height*9/16)>1||Math.abs((c.pixelAspect||1)-1)>0.001){
        throw Error("Phone layouts need a 9:16 square-pixel comp. Choose a standard margin preset for other sizes.");
    }
    var p=safeReelProfile(a.profile,c.width,c.height);
    return [p.left,p.top,p.right,p.bottom,p.stepX,p.stepY];
}
// Test a projected edge against the lower-right cutout, including rotated text.
function socialCrosses(a,b,r){
    if(a[0]<r[0]||a[0]>r[2]||a[1]<r[1]||a[1]>r[3])return true;
    if(r.length<6)return false;
    if(a[0]>r[4]&&a[1]>r[5])return true;
    if((a[1]>r[5])===(b[1]>r[5]))return false;
    return a[0]+(b[0]-a[0])*(r[5]-a[1])/(b[1]-a[1])>r[4];
}
function socialDraw(root,parts){
    var i=parts.length-1,p,g,items,rect,paint,dashes;
    // AE paints the first group on top. Batch adjacent fills of the same kind.
    while(i>=0){
        p=parts[i];
        g=root.addProperty("ADBE Vector Group");
        g.name=p.name;
        items=g.property("ADBE Vectors Group");
        do{
            p=parts[i--];
            if(p.points){
                var shape=new Shape();
                shape.vertices=p.points;shape.closed=p.closed;
                items.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(shape);
            }else{
                rect=items.addProperty("ADBE Vector Shape - Rect");
                rect.property("ADBE Vector Rect Size").setValue([p.w,p.h]);
                rect.property("ADBE Vector Rect Position").setValue([p.x+p.w/2,p.y+p.h/2]);
                rect.property("ADBE Vector Rect Roundness").setValue(p.radius);
            }
        }while(i>=0&&!p.line&&parts[i].name===p.name);
        if(p.line){
            paint=items.addProperty("ADBE Vector Graphic - Stroke");
            paint.property("ADBE Vector Stroke Color").setValue(p.color);
            paint.property("ADBE Vector Stroke Width").setValue(p.line);
            paint.property("ADBE Vector Stroke Opacity").setValue(p.opacity);
            if(p.dash){
                dashes=paint.property("ADBE Vector Stroke Dashes");
                dashes.addProperty("ADBE Vector Stroke Dash 1").setValue(p.dash);
                dashes.addProperty("ADBE Vector Stroke Gap 1").setValue(p.dash*0.65);
            }
        }else{
            paint=items.addProperty("ADBE Vector Graphic - Fill");
            paint.property("ADBE Vector Fill Color").setValue(p.color);
            paint.property("ADBE Vector Fill Opacity").setValue(p.opacity);
        }
    }
}
function socialToggle(a) {
    var c=getActiveComp(),tag="com.goatfx.safe.v1/",i,l,old,r,transform,style=a.style||"Measure";
    for(i=1;i<=c.numLayers;i++){
        l=c.layer(i);
        if(l.guideLayer && l.comment===tag+l.id){old=l;break;}
    }
    function removeGuide(){
        old.locked=false;
        try{old.remove();}catch(e){old.locked=true;throw e;}
    }
    if(a.remove||(!a.style&&old)){
        if(!old){return "No guide in this comp.";}
        removeGuide();return "Guide removed.";
    }
    if(style!=="Measure"&&style!=="Reel"&&style!=="Phone"){throw Error("Choose a guide style.");}
    r=socialBounds(c,a);
    l=c.layers.addShape();
    try {
        l.guideLayer=true;
        l.comment=tag+l.id;
        l.name="GOAT FX · "+style+" · "+a.name;
        transform=l.property("ADBE Transform Group");
        transform.property("ADBE Anchor Point").setValue([0,0]);
        transform.property("ADBE Position").setValue([0,0]);
        socialDraw(l.property("ADBE Root Vectors Group"),safeGuideParts(c.width,c.height,r,style,a.profile));
        l.startTime=0;l.inPoint=0;l.outPoint=c.duration;l.locked=true;
        if(old){removeGuide();}
    } catch(e){l.locked=false;l.remove();throw e;}
    if(a.profile)return style+" · "+a.name+" · "+Math.round(r[2]-r[0])+" px upper / "+Math.round(r[4]-r[0])+" px lower width";
    return style+" · "+Math.round(r[2]-r[0])+" × "+Math.round(r[3]-r[1])+" px safe area";
}
function socialCheck(a) {
    var c=getActiveComp(),old=c.time,start=new Date().getTime(),s,l,t,b,x,hit,rows=[];
    if(!a.token){socialScan={token:String(Math.random()),comp:c,r:socialBounds(c,a),i:1,f:0};}
    s=socialScan;
    if(!s||s.comp.id!==c.id||(a.token&&a.token!==s.token)){throw Error("Comp changed. Check again.");}
    try {
        while(s.i<=c.numLayers && new Date().getTime()-start<70){
            l=c.layer(s.i);
            if(!l.property("ADBE Text Properties")||!l.enabled||l.guideLayer){s.i++;continue;}
            s.f=Math.max(s.f,Math.ceil(Math.min(l.inPoint,l.outPoint)/c.frameDuration-0.00001));
            t=s.f*c.frameDuration;
            if(t>=Math.min(c.duration,Math.max(l.inPoint,l.outPoint))){s.i++;s.f=0;continue;}
            hit=false;
            try {
                c.time=t;
                b=l.sourceRectAtTime(t,false);
                var corners=[];
                for(x=0;x<4&&b.width;x++){
                    corners.push(l.sourcePointToComp([b.left+((x===1||x===2)?b.width:0),b.top+(x>=2?b.height:0)]));
                }
                for(x=0;x<corners.length;x++){
                    if(socialCrosses(corners[x],corners[(x+1)%4],s.r)){hit=true;break;}
                }
            }catch(e){hit="Unable to measure · ";}
            if(hit){
                rows.push({id:l.id,comp:c.id,name:(hit===true?"":hit)+l.name,time:t});
                s.i++;s.f=0;
            }else{s.f++;}
        }
    }finally{c.time=old;}
    return {rows:rows,token:s.token,done:s.i>c.numLayers,progress:s.i+" / "+c.numLayers+" · frame "+s.f};
}
function socialJump(a){
    var c=getActiveComp(),l=app.project.layerByID(a.id),sel=c.selectedLayers,i;
    if(c.id!==a.comp||!l||l.containingComp.id!==c.id){throw Error("Check again.");}
    c.openInViewer();c.time=a.time;
    for(i=0;i<sel.length;i++){sel[i].selected=false;}
    l.selected=true;return true;
}
function socialExport(){
    var c=getActiveComp(),p=app.project,i,q;
    if(!p.file||p.dirty){throw Error("Save the project before export.");}
    for(i=1;i<=p.numItems;i++){
        q=p.item(i);
        if(q instanceof CompItem&&q.name===c.name&&q.id!==c.id){throw Error("Give the comp a unique name.");}
    }
    return {project:p.file.fsName,name:c.name,ratio:c.width*c.pixelAspect/c.height,fps:c.frameRate,
        duration:c.duration,audio:c.hasAudio,renderer:"/Applications/Adobe After Effects 20"+parseInt(app.version,10)+"/aerender"};
}


// Source: src/core/masterExport.jsx
// Inspect only. The background renderer reads the saved project.
function masterExportSource() {
    return runAction("Master Export", function () {
        var c = getActiveComp(), p = app.project, i, item, layer, background = "", issue = "";
        if (!p.file || p.dirty) { issue = "Save the project, then refresh the source."; }
        for (i = 1; i <= p.numItems; i++) {
            item = p.item(i);
            if (item instanceof CompItem && item.id !== c.id && item.name === c.name) {
                issue = "Give this composition a unique name and save.";
            }
        }
        // A saved multi-output item could send aerender to additional destinations.
        if (p.renderQueue) {
            for (i = 1; i <= p.renderQueue.numItems; i++) {
                item = p.renderQueue.item(i);
                if (item.comp.id === c.id && item.numOutputModules > 1) {
                    issue = "This comp has multiple queued outputs. Export a uniquely named duplicate instead.";
                }
            }
        }
        for (i = c.numLayers; i > 0; i--) {
            layer = c.layer(i);
            if (!layer.enabled || layer.guideLayer || layer.adjustmentLayer || layer.nullLayer) { continue; }
            if (layer.source && (layer.source.mainSource instanceof SolidSource || /^(bg|background)\b/i.test(layer.name))) {
                var scale = layer.property("ADBE Transform Group").property("ADBE Scale").value;
                if (layer.width*Math.abs(scale[0]) >= c.width*100 && layer.height*Math.abs(scale[1]) >= c.height*100) {
                    background = layer.name;
                    break;
                }
            }
        }
        return {id:c.id, name:c.name, project:p.file ? p.file.fsName : "", issue:issue, background:background,
            width:c.width, height:c.height, par:c.pixelAspect, fps:c.frameRate, audio:c.hasAudio,
            frames:Math.round(c.duration/c.frameDuration), base:c.displayStartFrame || 0,
            start:Math.round(c.workAreaStart/c.frameDuration), end:Math.round((c.workAreaStart+c.workAreaDuration)/c.frameDuration),
            renderer:"/Applications/Adobe After Effects 20"+parseInt(app.version,10)+"/aerender"};
    }, {undo:false});
}


// Source: src/core/captions.jsx
// Caption creation is independent of the animation engines and preserves source media.
function bcCaptionContext() {
    var comp = getActiveComp();
    return {compId: comp.id, offset: comp.time, duration: comp.duration, fps: comp.frameRate};
}
function bcCaptionSource() {
    var comp = getActiveComp(), layers = comp.selectedLayers;
    if (layers.length !== 1) { throw new Error("Select one video or audio footage layer for captions."); }
    var layer = layers[0];
    if (layer.locked) { throw new Error("Unlock the selected footage layer first."); }
    if (!layer.source || !layer.source.file) { throw new Error("Select a video or audio footage layer. For precomps, use the current playhead as the caption origin."); }
    var start = Math.max(0, layer.inPoint), end = Math.min(comp.duration, layer.outPoint);
    if (end <= start || end - start > 600) { throw new Error("Select a visible footage span of up to 10 minutes. Split longer caption sets into smaller operations."); }
    return {compId: comp.id, layerId: layer.id || 0, layerIndex: layer.index, name: layer.name,
        path: layer.source.file.fsName, offset: start, end: end, startTime: layer.startTime,
        inPoint: layer.inPoint, outPoint: layer.outPoint, stretch: layer.stretch, timeRemap: !!layer.timeRemapEnabled,
        duration: end - start, fps: comp.frameRate};
}
function bcCaptionCheckAnchor(comp, anchor) {
    if (!anchor || anchor.compId !== comp.id) { throw new Error("The composition changed. Capture the caption source again before creating layers."); }
    if (!isFinite(Number(anchor.offset)) || Number(anchor.offset) < 0 || Number(anchor.offset) >= comp.duration) { throw new Error("Choose a valid caption start inside the composition."); }
    if (!anchor.path) { return; }
    var layer = null, i;
    if (anchor.layerId) { for (i = 1; i <= comp.numLayers; i++) { if (comp.layer(i).id === anchor.layerId) { layer = comp.layer(i); break; } } }
    else if (anchor.layerIndex >= 1 && anchor.layerIndex <= comp.numLayers) { layer = comp.layer(anchor.layerIndex); }
    if (!layer || layer.locked || !layer.source || !layer.source.file || layer.source.file.fsName !== anchor.path ||
        layer.startTime !== anchor.startTime || layer.inPoint !== anchor.inPoint || layer.outPoint !== anchor.outPoint ||
        !!layer.timeRemapEnabled !== anchor.timeRemap || layer.stretch !== anchor.stretch) { throw new Error("The source layer changed or was locked. Capture it again to keep captions in sync."); }
    if (anchor.offset !== Math.max(0, layer.inPoint) || anchor.end !== Math.min(comp.duration, layer.outPoint)) { throw new Error("The source trim changed. Capture it again."); }
}
function bcCreateCaptions(cues, anchor, style, nepali) {
    return runAction("Create Captions", function () {
        var comp = getActiveComp();
        bcCaptionCheckAnchor(comp, anchor);
        if (!(cues instanceof Array) || !cues.length || cues.length > 300) { throw new Error("Review between 1 and 300 caption cues before creating layers."); }
        if (style !== "clean" && style !== "yellow" && style !== "outline") { throw new Error("Choose a caption style."); }
        var ready = [], i, previousEnd = -1, frame = comp.frameDuration, offset = Number(anchor.offset);
        for (i = 0; i < cues.length; i++) {
            var cue = cues[i], start = Number(cue.start), end = Number(cue.end), text = String(cue.text || "").replace(/\r\n?/g, "\n");
            if (cue.reviewed !== true) { throw new Error("Review and approve caption " + (i + 1) + " first."); }
            if (cue.start === null || cue.end === null || String(cue.start).replace(/\s/g, "") === "" || String(cue.end).replace(/\s/g, "") === "" ||
                !isFinite(start) || !isFinite(end) || start < 0 || end <= start || end > 600) { throw new Error("Caption " + (i + 1) + " needs valid start/end seconds. Untimed script lines need manual timing."); }
            if (!/\S/.test(text) || text.length > 300) { throw new Error("Caption " + (i + 1) + " needs 1–300 characters."); }
            start = Math.round((offset + start) / frame) * frame; end = Math.round((offset + end) / frame) * frame;
            if (end - start < frame - 0.000001 || start < previousEnd - 0.000001 || start < 0 || end > comp.duration + 0.000001 ||
                (anchor.path && end > anchor.end + frame / 2)) { throw new Error("Caption " + (i + 1) + " overlaps another cue, is shorter than one frame, or extends beyond the source/comp. Correct its timing first."); }
            previousEnd = end; ready.push({start: start, end: end, text: text.replace(/\n/g, "\r")});
        }
        var font = nepali ? bcNepaliFont(nepali) : null;
        var created = [];
        try {
            for (i = 0; i < ready.length; i++) {
                var layer = comp.layers.addBoxText([comp.width * 0.86, comp.height * 0.28], ready[i].text); created.push(layer);
                layer.name = "Caption / " + (i + 1) + " / " + ready[i].text.substr(0, 30).replace(/\r/g, " ");
                var source = layer.property("ADBE Text Properties").property("ADBE Text Document"), doc = source.value;
                if (font) { doc.font = font; }
                doc.fontSize = Math.max(16, Math.min(120, comp.width * 0.045)); doc.justification = ParagraphJustification.CENTER_JUSTIFY;
                doc.applyFill = true; doc.fillColor = style === "yellow" ? [1, 0.88, 0.12] : [1, 1, 1];
                doc.applyStroke = style !== "clean"; doc.strokeColor = [0, 0, 0]; doc.strokeWidth = Math.max(2, doc.fontSize * 0.055);
                try { doc.fauxBold = style === "yellow"; } catch (boldError) { /* Current font remains available. */ }
                source.setValue(doc);
                var b = layer.sourceRectAtTime(ready[i].start, false), transform = layer.property("ADBE Transform Group");
                tasSetValue(transform.property("ADBE Anchor Point"), [b.left + b.width / 2, b.top + b.height / 2, 0]);
                tasSetValue(transform.property("ADBE Position"), [comp.width / 2, comp.height * 0.84, 0]);
                layer.inPoint = ready[i].start; layer.outPoint = ready[i].end;
                layer.comment = "[GOAT FX Captions v1] Reviewed wording and timing; " + (anchor.path ? anchor.name : "imported captions");
                applyLabel(layer, "text");
            }
        } catch (error) {
            for (i = created.length - 1; i >= 0; i--) { try { created[i].remove(); } catch (cleanupError) { /* Undo remains available if AE prevents removal. */ } }
            throw error;
        }
        return {count: created.length, message: "Created " + created.length + " editable caption layers. Undo once to remove."};
    });
}


// Source: src/core/autoCaptions.jsx
// Only new Auto Caption layers receive an ownership tag. Other caption tools are independent.
function acFonts() {
    return runAction("Caption fonts", function () {
        var groups = app.fonts ? app.fonts.allFonts : [], result = [], seen = {}, i, j, font;
        for (i = 0; groups && i < groups.length; i++) {
            for (j = 0; j < groups[i].length; j++) {
                font = groups[i][j];
                if (!font.isSubstitute && font.postScriptName && !seen["$" + font.postScriptName]) {
                    seen["$" + font.postScriptName] = true;
                    result.push({name:font.postScriptName, label:font.fullName || font.postScriptName});
                }
            }
        }
        return result;
    }, {undo:false});
}

function acExisting(comp) {
    var items = [], i, layer, match, offset = 0;
    for (i = 1; i <= comp.numLayers; i++) {
        layer = comp.layer(i);
        match = /^\[GOAT FX Auto Captions v1\] (\d+) ([\d.eE+-]+) (\d+)(?:\s|$)/.exec(layer.comment);
        if (!match || Number(match[3]) !== (layer.id || 0) || !layer.property("ADBE Text Properties")) { continue; }
        offset = Number(match[2]);
        if (!isFinite(offset) || offset < 0) { throw new Error("Invalid caption start."); }
        items.push({layer:layer, index:Number(match[1])});
    }
    items.sort(function (a,b) { return a.index-b.index; });
    return {items:items, offset:offset};
}

function acPlan(comp, words, style, offset, skipped) {
    var result = [], group = [], frame = comp.frameDuration, previous = -1, i, word, lastSkipped = -1;
    function skip(line, reason) {
        if (line !== lastSkipped) { skipped.push("Line " + line + " · " + reason); lastSkipped = line; }
    }
    function finish() {
        if (!group.length) { return; }
        var first = group[0], last = group[group.length-1], j, text = "";
        var start = Math.round((offset + first.start) / frame) * frame;
        var end = Math.min(comp.duration, Math.round((offset + last.end) / frame) * frame);
        if (end - start < frame - 0.000001) {
            for (j = 0; j < group.length; j++) { skip(group[j].line, "shorter than one frame"); }
        } else {
            for (j = 0; j < group.length; j++) {
                if (j) { text += j % style.wordsPerLine === 0 ? "\r" : " "; }
                text += group[j].text;
            }
            result.push({text:text, start:start, end:end});
        }
        group = [];
    }
    for (i = 0; i < words.length; i++) {
        word = words[i];
        if (!word || typeof word.text !== "string" || !/^\S+$/.test(word.text) ||
            typeof word.start !== "number" || typeof word.end !== "number" || !isFinite(word.start) ||
            !isFinite(word.end) || word.start < 0 || word.end <= word.start || word.start < previous ||
            !acInteger(word.line,1,2147483647)) { throw new Error("Invalid transcript timing."); }
        if (offset + word.start >= comp.duration) {
            finish();
            skip(word.line, "outside comp");
            previous = word.end;
            continue;
        }
        if (word.start - previous > 0.500000001) { finish(); }
        group.push(word);
        previous = word.end;
        if (group.length === style.wordsPerLine * style.maxLines ||
            /[.!?…。！？।॥؟][”’"'»\])}]*$/.test(word.text)) { finish(); }
    }
    finish();
    return result;
}

function acInteger(value, min, max) {
    return typeof value === "number" && value >= min && value <= max && Math.floor(value) === value;
}

function acProperties(layer) {
    var transform = layer.property("ADBE Transform Group");
    return [layer.property("ADBE Text Properties").property("ADBE Text Document"),
        transform.property("ADBE Anchor Point"), transform.property("ADBE Position"), transform.property("ADBE Scale")];
}

function acBackup(layer) {
    if (layer.locked) { throw new Error("Unlock " + layer.name + " first."); }
    if (layer.parent || layer.threeDLayer) { throw new Error("Use unparented 2D captions."); }
    var props = acProperties(layer), values = [], i;
    for (i = 0; i < props.length; i++) {
        if (props[i].numKeys || props[i].expressionEnabled || (i === 2 && props[i].dimensionsSeparated)) {
            throw new Error("Check animation on " + layer.name + ".");
        }
        values.push(props[i].value);
    }
    return {layer:layer, name:layer.name, start:layer.inPoint, end:layer.outPoint, props:props, values:values};
}

function acWrite(layer, cue, number, style, color, font, comp) {
    var step = "source text", nativeComposer = false;
    try {
        var props = acProperties(layer), source = props[0], doc = source.value;
        // Commit replacement text separately. Re-read the composed document before styling.
        if (doc.text !== cue.text) {
            doc.text = cue.text;
            source.setValue(doc);
            doc = source.value;
        }
        if (typeof ComposerEngine !== "undefined") {
            try {
                if (doc.composerEngine !== ComposerEngine.UNIVERSAL_TYPE_ENGINE) {
                    doc.composerEngine = ComposerEngine.UNIVERSAL_TYPE_ENGINE;
                    source.setValue(doc);
                    doc = source.value;
                }
            } catch (composerError) {
                // Some AE hosts reject composer changes even on layer-owned documents.
                nativeComposer = true;
                doc = source.value;
            }
        }
        step = "font";
        if (font) { doc.font = font; }
        doc.fontSize = style.size;
        step = "paragraph";
        doc.justification = ParagraphJustification.CENTER_JUSTIFY;
        step = "color";
        doc.applyStroke = false;
        doc.applyFill = true;
        doc.fillColor = color;
        step = "apply text";
        source.setValue(doc);
        step = "timing";
        layer.name = "Caption " + (number < 10 ? "00" : number < 100 ? "0" : "") + number;
        layer.outPoint = comp.duration;
        layer.inPoint = cue.start;
        layer.outPoint = cue.end;
        // Center measured glyphs, including accents and descenders, within title-safe bounds.
        step = "measure";
        var b = layer.sourceRectAtTime(cue.start, false);
        var scale = Math.min(1, comp.width * 0.8 / Math.max(1,b.width), comp.height * 0.8 / Math.max(1,b.height));
        var margin = comp.height * 0.1 + b.height * scale / 2;
        var y = style.position === "Top" ? margin : style.position === "Bottom" ? comp.height-margin : comp.height/2;
        step = "transform";
        props = acProperties(layer);
        tasSetValue(props[1], [b.left+b.width/2,b.top+b.height/2,0]);
        tasSetValue(props[2], [comp.width/2,y,0]);
        tasSetValue(props[3], [100*scale,100*scale,100]);
        return nativeComposer;
    } catch (error) {
        throw new Error("Caption " + number + " · " + step + " · " + error.toString());
    }
}

function acApply(a) {
    return runAction(a.update ? "Update captions" : "Create auto captions", function () {
        var comp = getActiveComp(), style = a.style, existing = acExisting(comp), old = existing.items;
        if (typeof a.update !== "boolean" || !style || !acInteger(style.wordsPerLine,1,10) ||
            !acInteger(style.maxLines,1,3) || !acInteger(style.size,1,1296) ||
            !/^(Top|Center|Bottom)$/.test(style.position) || !/^(Comp start|Playhead)$/.test(style.origin) ||
            typeof style.font !== "string" || !(a.words instanceof Array) || !a.words.length) {
            throw new Error("Check transcript and caption options.");
        }
        if (a.update && !old.length) { throw new Error("Create Auto Captions first."); }
        if (!a.update && old.length) { throw new Error("Use Update captions for this comp."); }
        var offset = a.update ? existing.offset : style.origin === "Playhead" ? comp.time : 0;
        if (a.aligned) {
            if (!app.project.file || a.aligned.project !== app.project.file.fsName || a.aligned.compId !== comp.id ||
                typeof a.aligned.offset !== "number" || !isFinite(a.aligned.offset) || a.aligned.offset < 0 ||
                a.aligned.offset >= comp.duration) { throw new Error("Return to the aligned comp."); }
            if (a.update && Math.abs(offset-a.aligned.offset) > 0.000001) { throw new Error("Align from the original caption start."); }
            offset = a.aligned.offset;
        }
        var skipped = [], cues = acPlan(comp,a.words,style,offset,skipped);
        if (!cues.length) { return {count:0, skipped:skipped, message:"No captions fit in the comp."}; }
        var color = tasColor(style.color), font = style.font, face = font ? bcPairFont(font) : null;
        if (font && !face) { throw new Error("Choose an installed font."); }
        var i, j, layer, backup = [], created = [], entry, fallback = false, nativeComposer = false;
        for (i = 0; i < cues.length; i++) {
            if (/[\u0900-\u097f]/.test(cues[i].text)) {
                if (!face || (face.hasGlyphsFor && !face.hasGlyphsFor("क"))) {
                    fallback = !!font;
                    font = bcNepaliFont("unicode");
                }
                break;
            }
        }
        for (i = 0; i < old.length; i++) { backup.push(acBackup(old[i].layer)); }
        try {
            for (i = 0; i < cues.length; i++) {
                if (i < old.length) { layer = old[i].layer; }
                else {
                    layer = comp.layers.addText(cues[i].text);
                    created.push(layer);
                    if (old.length) {
                        // Keep newly split captions adjacent even if other layers were added above the set.
                        layer.moveBefore(created.length > 1 ? created[created.length-2] : old[old.length-1].layer);
                    }
                    layer.comment = "[GOAT FX Auto Captions v1] " + (i+1) + " " + offset + " " + (layer.id || 0);
                    applyLabel(layer,"text");
                }
                if (acWrite(layer,cues[i],i+1,style,color,font,comp)) { nativeComposer = true; }
            }
            // Remove surplus generated layers only after every replacement has succeeded.
            for (i = old.length-1; i >= cues.length; i--) { old[i].layer.remove(); }
        } catch (error) {
            for (i = created.length-1; i >= 0; i--) { try { created[i].remove(); } catch (removeError) {} }
            for (i = 0; i < backup.length; i++) {
                entry = backup[i];
                try {
                    entry.layer.name = entry.name;
                    entry.layer.outPoint = comp.duration;
                    entry.layer.inPoint = entry.start;
                    entry.layer.outPoint = entry.end;
                    for (j = 0; j < entry.props.length; j++) { entry.props[j].setValue(entry.values[j]); }
                } catch (restoreError) { /* The shared undo group remains available. */ }
            }
            throw error;
        }
        return {count:cues.length, skipped:skipped, message:(a.update ? "Updated " : "Created ") +
            cues.length + (cues.length === 1 ? " caption" : " captions") + (fallback ? " · " + font : "") +
            (nativeComposer ? " · Using AE composer. Check shaping." : "")};
    });
}

// aerender reads the saved project independently. Never queue or save the user's project here.
function acAudioContext(origin) {
    return runAction("Align Words", function () {
        var comp = getActiveComp(), p = app.project, i, item;
        if (!p.file || p.dirty) { throw new Error("Save the project before aligning."); }
        if (!comp.hasAudio) { throw new Error("Enable comp audio first."); }
        for (i = 1; i <= p.numItems; i++) {
            item = p.item(i);
            if (item instanceof CompItem && item.name === comp.name && item.id !== comp.id) {
                throw new Error("Give this comp a unique name.");
            }
        }
        var offset = origin === "Playhead" ? comp.time : 0;
        var start = Math.round(offset / comp.frameDuration), count = Math.round(comp.duration / comp.frameDuration);
        if (start < 0 || start >= count) { throw new Error("Move inside the comp."); }
        var base = comp.displayStartFrame || 0;
        return {project:p.file.fsName, compId:comp.id, name:comp.name, offset:offset, duration:comp.duration-offset,
            renderer:"/Applications/Adobe After Effects 20" + parseInt(app.version,10) + "/aerender", first:base+start, last:base+count-1};
    }, {undo:false});
}


// Source: src/core/organizer.jsx
// Project-panel organization is project-wide: it does not require an active comp.
var bcOrgPlan = null, bcOrgUndo = null, bcOrgSerial = 0;
var BC_ORG_TAG = "[GOAT FX Organizer v1] ";
function bcOrgItems() {
    if (!app.project) { throw new Error("Open a project first."); }
    var a = [], i; for (i = 1; i <= app.project.numItems; i++) { a.push(app.project.item(i)); } return a;
}
function bcOrgId(item) { return item === app.project.rootFolder ? 0 : item.id; }
function bcOrgFind(items, id) {
    if (id === 0) { return app.project.rootFolder; }
    for (var i = 0; i < items.length; i++) { if (items[i].id === id) { return items[i]; } } return null;
}
function bcOrgOwned(item) { return item instanceof FolderItem && currentPanelComment(item.comment).indexOf(BC_ORG_TAG) === 0; }
function bcOrgPath(item) {
    var parts = [], p = item, guard = 0;
    while (p && p !== app.project.rootFolder && guard++ < 100) { parts.unshift(p.name); p = p.parentFolder; } return parts.join(" / ");
}
function bcOrgBucket(item, mains) {
    if (item instanceof CompItem) { return tasContains(mains, item.id) ? "01 Main Comps" : "02 Precomps"; }
    if (!(item instanceof FootageItem)) { return "03 Assets/Data & Other"; }
    if (item.mainSource instanceof SolidSource) { return "04 Solids"; }
    if (item.footageMissing) { return "99 Missing Media"; }
    var file = item.file, ext = file ? String(file.name).toLowerCase().replace(/^.*\./, "") : "";
    if (/^(psd|psb|ai|eps|pdf)$/.test(ext)) { return "03 Assets/Design Files"; }
    if (/^(json|csv|tsv|mgjson|txt|xml|c4d|obj|glb|gltf)$/.test(ext)) { return "03 Assets/Data & Other"; }
    if (!item.hasVideo && item.hasAudio) { return "03 Assets/Audio"; }
    if (item.mainSource.isStill) { return "03 Assets/Images"; }
    return item.hasVideo ? "03 Assets/Video" : "03 Assets/Data & Other";
}
function bcOrgSignature(items) {
    var a = [], i, item;
    for (i = 0; i < items.length; i++) {
        item = items[i]; a.push([item.id, bcOrgId(item.parentFolder), item.name, currentPanelComment(item.comment), item instanceof FolderItem ? "folder" : item instanceof CompItem ? "comp" : bcOrgBucket(item, [])]);
    } return JSON.stringify(a);
}
function bcOrgContext() {
    var items = bcOrgItems(), folders = [], comps = [], i, item;
    for (i = 0; i < items.length; i++) {
        item = items[i];
        if (item instanceof FolderItem && !bcOrgOwned(item)) { folders.push({id:item.id, name:bcOrgPath(item)}); }
        if (item instanceof CompItem) { comps.push({id:item.id, name:bcOrgPath(item), suggested:item.usedIn.length === 0}); }
    }
    return {folders:folders, comps:comps, undoAvailable:!!(bcOrgUndo && bcOrgUndo.project === app.project), message:"Choose scope, main compositions and folders to protect."};
}
function bcOrgProtected(item, ids) {
    var p = item.parentFolder, guard = 0;
    while (p && p !== app.project.rootFolder && guard++ < 100) { if (tasContains(ids,p.id)) { return true; } p = p.parentFolder; } return false;
}
// Resolve display paths without creating folders, including existing-name conflicts.
function bcOrgDestination(bucket, items, cache) {
    var parts = bucket.split("/"), parent = app.project.rootFolder, path = "", display = "", i, j, found, name, suffix, conflict;
    for (i = 0; i < parts.length; i++) {
        path += (i ? "/" : "") + parts[i];
        if (!cache[path]) {
            found = null; name = parts[i]; suffix = 0;
            for (j = 0; j < items.length; j++) { if (parent && items[j] instanceof FolderItem && items[j].parentFolder === parent && currentPanelComment(items[j].comment) === BC_ORG_TAG + path) { found = items[j]; break; } }
            if (found) { name = found.name; }
            else {
                do { conflict = false; for (j = 0; j < items.length; j++) { if (parent && items[j].parentFolder === parent && items[j].name === name) { conflict = true; break; } } if (conflict) { suffix++; name = parts[i] + " (GOAT FX" + (suffix > 1 ? " " + suffix : "") + ")"; } } while (conflict);
            }
            cache[path] = {folder:found, display:display + (i ? " / " : "") + name};
        }
        parent = cache[path].folder; display = cache[path].display;
    } return display;
}
function bcOrgPreview(options) {
    var items = bcOrgItems(), o = options || {}, i, item, bucket, moves = [], counts = {}, rows = [], untouched = 0, targets = {}, destination;
    if (o.scope !== "loose" && o.scope !== "all") { throw new Error("Choose loose items or the entire project."); }
    if (!(o.protectedIds instanceof Array) || !(o.mainIds instanceof Array)) { throw new Error("Invalid folder or composition selection."); }
    for (i = 0; i < o.protectedIds.length; i++) { if (!(bcOrgFind(items,o.protectedIds[i]) instanceof FolderItem)) { throw new Error("Folders changed. Refresh the organizer."); } }
    for (i = 0; i < o.mainIds.length; i++) { if (!(bcOrgFind(items,o.mainIds[i]) instanceof CompItem)) { throw new Error("Compositions changed. Refresh the organizer."); } }
    for (i = 0; i < items.length; i++) {
        item = items[i]; if (item instanceof FolderItem) { continue; }
        if ((o.scope === "loose" && item.parentFolder !== app.project.rootFolder) || bcOrgProtected(item,o.protectedIds)) { untouched++; continue; }
        bucket = bcOrgBucket(item,o.mainIds);
        if (bcOrgOwned(item.parentFolder) && currentPanelComment(item.parentFolder.comment) === BC_ORG_TAG + bucket) { untouched++; continue; }
        moves.push({id:item.id, from:bcOrgId(item.parentFolder), bucket:bucket});
        counts[bucket] = (counts[bucket] || 0) + 1;
        destination = bcOrgDestination(bucket,items,targets);
        rows.push({id:item.id, name:item.name, from:bcOrgPath(item.parentFolder) || "Project root", to:destination});
    }
    bcOrgPlan = {token:String(++bcOrgSerial), project:app.project, signature:bcOrgSignature(items), moves:moves};
    var groups = []; for (bucket in counts) { if (counts.hasOwnProperty(bucket)) { groups.push({name:bucket,destination:bcOrgDestination(bucket,items,targets),count:counts[bucket]}); } }
    groups.sort(function(a,b){ return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
    return {token:bcOrgPlan.token, count:moves.length, untouched:untouched, groups:groups, rows:rows};
}
function bcOrgFolder(path, created) {
    var parts = path.split("/"), parent = app.project.rootFolder, key = "", items, i, j, found, name, suffix, conflict, folder;
    for (i = 0; i < parts.length; i++) {
        key += (i ? "/" : "") + parts[i]; items = bcOrgItems(); found = null;
        for (j = 0; j < items.length; j++) { if (items[j] instanceof FolderItem && items[j].parentFolder === parent && currentPanelComment(items[j].comment) === BC_ORG_TAG + key) { found = items[j]; break; } }
        if (!found) {
            name = parts[i]; suffix = 0;
            do { conflict = false; for (j = 0; j < items.length; j++) { if (items[j].parentFolder === parent && items[j].name === name) { conflict = true; break; } } if (conflict) { suffix++; name = parts[i] + " (GOAT FX" + (suffix > 1 ? " " + suffix : "") + ")"; } } while (conflict);
            folder = app.project.items.addFolder(name); created.push(folder); folder.comment = BC_ORG_TAG + key; folder.parentFolder = parent; found = folder;
        } parent = found;
    } return parent;
}
function bcOrgClean(created) {
    var retained = 0;
    for (var i = created.length - 1; i >= 0; i--) { try { if (created[i].numItems === 0) { created[i].remove(); } else { retained++; } } catch (e) { retained++; } } return retained;
}
function bcOrgApply(token) {
    return runAction("Organize Project", function () {
        var plan = bcOrgPlan, items = bcOrgItems(), created = [], changed = [], destinations = {}, i, move, item, folder;
        if (!plan || plan.project !== app.project || plan.token !== String(token) || plan.signature !== bcOrgSignature(items)) { throw new Error("Project changed. Review a fresh organization preview first."); }
        if (!plan.moves.length) { return {message:"Everything in this scope is already organized.",count:0}; }
        try {
            for (i = 0; i < plan.moves.length; i++) {
                move = plan.moves[i]; item = bcOrgFind(items,move.id); folder = destinations[move.bucket];
                if (!folder) { folder = bcOrgFolder(move.bucket,created); destinations[move.bucket] = folder; }
                changed.push({id:move.id, from:move.from, to:folder.id}); item.parentFolder = folder;
            }
        } catch (error) {
            var failed = 0;
            for (i = changed.length - 1; i >= 0; i--) { try { bcOrgFind(items,changed[i].id).parentFolder = bcOrgFind(items,changed[i].from); } catch (restoreError) { failed++; } }
            bcOrgClean(created); if (failed) { throw new Error("Organization failed. Use Edit > Undo to restore all moves. " + error.toString()); } throw error;
        }
        var made = []; for (i = 0; i < created.length; i++) { made.push(created[i].id); }
        bcOrgUndo = {project:app.project, moves:changed, folders:made}; bcOrgPlan = null;
        return {message:"Organized " + changed.length + " items. Undo Organization is available for this session.",count:changed.length};
    });
}
function bcOrgRestore() {
    return runAction("Undo Organization", function () {
        var snapshot = bcOrgUndo, items = bcOrgItems(), restored = [], skipped = [], already = 0, i, m, item, original, folders = [];
        if (!snapshot || snapshot.project !== app.project) { throw new Error("No organization to restore in this project during this session."); }
        try {
            for (i = 0; i < snapshot.moves.length; i++) {
                m = snapshot.moves[i]; item = bcOrgFind(items,m.id); original = bcOrgFind(items,m.from);
                if (item && bcOrgId(item.parentFolder) === m.from) { already++; continue; }
                if (!item || !original || bcOrgId(item.parentFolder) !== m.to) { skipped.push(item ? item.name : "Deleted item #"+m.id); continue; }
                restored.push({item:item, parent:item.parentFolder}); item.parentFolder = original;
            }
        } catch (error) {
            for (i = restored.length - 1; i >= 0; i--) { try { restored[i].item.parentFolder = restored[i].parent; } catch (rollbackError) { /* Native Undo remains available. */ } } throw error;
        }
        for (i = 0; i < snapshot.folders.length; i++) { item = bcOrgFind(items,snapshot.folders[i]); if (item && bcOrgOwned(item)) { folders.push(item); } }
        var retained = bcOrgClean(folders); bcOrgUndo = null; bcOrgPlan = null;
        return {message:"Restored " + restored.length + " items; " + already + " already restored; " + skipped.length + " skipped. " + retained + " created folders retained because they are not empty or could not be removed.",skipped:skipped};
    });
}


// Source: src/lib/transition-data.js
// Shared by CEP and ExtendScript.
var GoatFXTransitionData = (function () {
    var catalog = [
        {id:"dissolve", soundLabel:"Air swell", name:"Cross Dissolve", source:"shots"},
        {id:"dip", soundLabel:"Low impact", name:"Dip to Black", source:"adjustment"},
        {id:"push", soundLabel:"Directional whoosh", name:"Push Frame", source:"shots"},
        {id:"zoom", soundLabel:"Rising rush", name:"Zoom In", source:"scene"},
        {id:"blur", soundLabel:"Soft wash", name:"Blur", source:"adjustment"},
        {id:"flashSlide", name:"Flash Slide", source:"sequence"},
        {id:"shutterBlur", name:"Shutter Blur", source:"sequence", frames:20, cue:"vinyl", amount:100},
        {id:"filmBurn", name:"Film Burn", source:"sequence", frames:6, cue:"burn", amount:30},
        {id:"gridReveal", name:"Grid Reveal", source:"sequence", frames:24, cue:"grid", amount:85, control:"Flash", audio:"Tile clicks"},
        {id:"flashBlock", name:"Flash Block", source:"sequence", frames:5, steps:true, cue:"blocks", amount:75, control:"Gain", audio:"Relay clicks", hint:"Five bright vertical blocks jump across the frame."},
        {id:"invertStrobe", name:"Invert Blur Strobe", source:"sequence", frames:4, steps:true, cue:"strobe", amount:100, control:"Intensity", audio:"Static burst", hint:"Flashing imagery. Four fast cuts combine inversion, directional blur and a monochrome frame."},
        {id:"punchCut", name:"Multi-Frame Punch Cut", source:"sequence", frames:6, steps:true, cue:"punch", amount:75, control:"Punch", audio:"Impact hits", hint:"Three punch-ins on each side of CUT with changing crops, blur and inversion."},
        {id:"filmScan", name:"Film Scan", scan:"down", source:"sequence", frames:16, steps:true, cue:"strobe", amount:100, control:"Flash", audio:"Static burst", hint:"Flashing imagery. Blue-white blocks, film numbers and horizontal scan lines."},
        {id:"filmRise", name:"Film Rise", scan:"up", source:"sequence", frames:16, steps:true, cue:"strobe", amount:100, control:"Flash", audio:"Static burst", hint:"Flashing imagery. The film flash runs from bottom to top."},
        {id:"filmSweep", name:"Film Sweep", scan:"side", source:"sequence", frames:16, steps:true, cue:"strobe", amount:100, control:"Flash", audio:"Static burst", hint:"Flashing imagery. Vertical strips flash across the cut."},
        {id:"filmSplit", name:"Film Split", scan:"split", source:"sequence", frames:16, steps:true, cue:"strobe", amount:100, control:"Flash", audio:"Static burst", hint:"Flashing imagery. Mirrored bands meet in the center."}
    ];
    // Reference sampled at 30 fps. Rectangles use fractions of the frame.
    function scanFrames(mode) {
        var frames = [], i, frame;
        function band(x,y,w,h,alpha) {
            if (mode === "up") { frame.bands.push([x,1-y-h,w,h,alpha]); }
            else if (mode === "side") { frame.bands.push([y,x,h,w,alpha]); }
            else if (mode === "split") {
                frame.bands.push([x,y/2,w,h/2,alpha],[x,1-(y+h)/2,w,h/2,alpha]);
            } else { frame.bands.push([x,y,w,h,alpha]); }
        }
        for (i=0; i<16; i++) {
            frame={bands:[]};
            frames.push(frame);
            if (i===0) { band(0,0,1,.26,.32); band(0,.12,1,.045,.88); }
            if (i===1) { band(0,0,1,.26,1); frame.code=[.51,.025,.22]; }
            if (i===2) { band(0,.345,1,.655,.79); band(.77,0,.23,.26,.47); }
            if (i===3 || i===4) { band(0,.27,1,.012,.95); }
            if (i===5) { band(0,.32,1,.009,.95); band(.64,.27,.36,.006,.86); }
            if (i===6) { band(0,0,.2,1,.57); band(0,.735,1,.265,.98); band(.78,0,.22,.36,.45); }
            if (i===7 || i===12) { band(0,0,1,1,1); }
            if (i===8) { band(0,0,1,.92,1); frame.code=[.32,.67,.13]; }
            if (i===9 || i===10) { band(0,0,1,.56,1); band(.22,.56,.78,.03,.64); frame.code=[.5,.30,.13]; }
            if (i===11) { band(0,0,1,1,.61); band(0,0,1,.79,1); frame.code=[.47,.94,.69]; }
            if (i===13) { band(.4,.49,.6,.51,.78); band(0,.56,.81,.009,.94); }
            if (i===14) { band(0,.89,1,.007,.93); band(0,.96,.94,.009,.89); }
            if (frame.code && mode==="up") { frame.code[1]=1-frame.code[1]; }
            if (frame.code && mode==="side") { frame.code=[frame.code[1],frame.code[0],frame.code[2]]; }
        }
        return frames;
    }
    // Shared ordering keeps gallery previews and native mask timing consistent.
    var gridStyles = ["Scatter","Diagonal","Center Ripple","Spiral","Snake"];
    function gridLayout(width,height,aspect,density,style) {
        var ratio = width*(aspect || 1)/height, cols = density, rows = density;
        if (ratio >= 1) { cols = Math.min(24,Math.round(rows*ratio)); }
        else { rows = Math.min(24,Math.round(cols/ratio)); }
        cols = Math.min(width,cols); rows = Math.min(height,rows);
        var cells = [], x, y, id, score, dx, dy, ring, w, h, a, b;
        for (y=0; y<rows; y++) {
            for (x=0; x<cols; x++) {
                id = y*cols+x;
                dx = x-(cols-1)/2; dy = y-(rows-1)/2;
                if (style === "Diagonal") { score = x+y; }
                else if (style === "Center Ripple") { score = dx*dx+dy*dy; }
                else if (style === "Snake") { score = y*cols+(y%2 ? cols-1-x : x); }
                else if (style === "Spiral") {
                    ring = Math.min(x,y,cols-1-x,rows-1-y);
                    a=x-ring; b=y-ring; w=cols-1-2*ring; h=rows-1-2*ring;
                    score = ring*100;
                    if (b===0) { score += a; }
                    else if (a===w) { score += w+b; }
                    else if (b===h) { score += w+h+w-a; }
                    else { score += 2*w+2*h-b; }
                } else {
                    score = Math.sin((id+1)*78.233)*43758.5453;
                    score -= Math.floor(score);
                }
                cells.push({x:x,y:y,id:id,score:score});
            }
        }
        cells.sort(function (l,r) { return l.score-r.score || l.id-r.id; });
        for (id=0; id<cells.length; id++) {
            cells[id].phase = id/Math.max(1,cells.length-1);
        }
        return {cols:cols,rows:rows,cells:cells};
    }
    // Positive axes point right and down in both AE and CSS.
    function pushVector(direction) {
        if (direction === undefined || direction === "left") { return [-1,0]; }
        if (direction === "right") { return [1,0]; }
        if (direction === "top") { return [0,-1]; }
        if (direction === "bottom") { return [0,1]; }
        throw new Error("Choose a push direction.");
    }
    function checkAmount(value) {
        if (value !== undefined && (typeof value !== "number" || !isFinite(value) || value < 0 || value > 100)) {
            throw new Error("Choose blur and fade amounts between 0 and 100.");
        }
    }
    function flashSettings(options) {
        var stills = options.stills === undefined ? 3 : options.stills;
        var crop = options.crop === undefined ? 145 : options.crop;
        var noise = options.noise === undefined ? 40 : options.noise;
        var sound = options.sound === undefined ? true : options.sound;
        if (options.target === "layers") { throw new Error("Use Flash Slide at the playhead."); }
        if ((stills !== 2 && stills !== 3) || options.frames < 4 * stills || options.frames % stills !== 0) {
            throw new Error("Choose two or three stills with at least four whole frames each.");
        }
        if (typeof crop !== "number" || !isFinite(crop) || crop < 120 || crop > 200 ||
                typeof noise !== "number" || !isFinite(noise) || noise < 0 || noise > 100 || typeof sound !== "boolean") {
            throw new Error("Check the detail zoom, noise and sound settings.");
        }
        return {stills:stills, crop:crop, noise:noise, sound:sound};
    }
    function sequenceSettings(preset, options) {
        if (preset.id === "flashSlide") { return flashSettings(options); }
        var amount = options.amount === undefined ? preset.amount : options.amount;
        var sound = options.sound === undefined ? true : options.sound;
        if (options.target === "layers") { throw new Error("Use " + preset.name + " at the playhead."); }
        if (typeof amount !== "number" || !isFinite(amount) || amount < 0 ||
                amount > (preset.id === "shutterBlur" ? 200 : 100) || typeof sound !== "boolean") {
            throw new Error("Check the transition strength and sound settings.");
        }
        if (preset.id === "gridReveal") {
            var style = options.style === undefined ? gridStyles[0] : options.style;
            var density = options.density === undefined ? 4 : options.density;
            var lines = options.lines === undefined ? true : options.lines;
            var i;
            for (i=0; i<gridStyles.length; i++) { if (gridStyles[i] === style) { break; } }
            if (i === gridStyles.length || typeof density !== "number" || density !== Math.round(density) ||
                    density < 2 || density > 8 || typeof lines !== "boolean") { throw new Error("Check the grid style and density."); }
            return {amount:amount,sound:sound,style:style,density:density,lines:lines};
        }
        return {amount:amount, sound:sound};
    }
    function validate(options) {
        var i, frames = options && options.frames;
        if (typeof frames !== "number" || frames !== Math.floor(frames) || frames < 4 || frames > 120) {
            throw new Error("Use a whole number from 4 to 120 frames.");
        }
        if (options.target !== undefined && options.target !== "playhead" && options.target !== "layers") {
            throw new Error("Choose the playhead or two selected layers.");
        }
        if (options.sound !== undefined && typeof options.sound !== "boolean") { throw new Error("Choose sound on or off."); }
        if (options.id === "push") {
            pushVector(options.direction);
            checkAmount(options.blur);
            checkAmount(options.fadeIn);
        }
        for (i = 0; i < catalog.length; i++) {
            if (catalog[i].id === options.id) {
                if (catalog[i].source === "sequence") { sequenceSettings(catalog[i], options); }
                return catalog[i];
            }
        }
        throw new Error("Choose a transition from the gallery.");
    }
    return {scanFrames:scanFrames, gridLayout:gridLayout, gridStyles:gridStyles, catalog:catalog, validate:validate, pushVector:pushVector, sequenceSettings:sequenceSettings};
}());


// Source: src/core/flashSlide.jsx
// CEP can preload host.jsx without setting $.fileName to the extension path.
var flashHostRoot = typeof File !== "undefined" && $.fileName ? new File($.fileName).parent.fsName : "";

function flashSound(name, root, imports) {
    var roots = [root, flashHostRoot], file, i, item;
    for (i = 0; i < roots.length; i++) {
        if (typeof roots[i] !== "string" || !roots[i]) { continue; }
        file = new File(roots[i].replace(/[\\\/]+$/, "") + "/assets/" + name + ".wav");
        if (file.exists) { break; }
    }
    if (!file || !file.exists) { return null; }
    for (i = 1; i <= app.project.numItems; i++) {
        item = app.project.item(i);
        if (item instanceof FootageItem && item.file && item.file.fsName === file.fsName && !item.footageMissing) { return item; }
    }
    item = app.project.importFile(new ImportOptions(file));
    imports.push(item);
    return item;
}

function flashCue(name, root, imports, skipped) {
    var item;
    try { item = flashSound("flash-" + name, root, imports); }
    catch (error) { /* A failed optional audio import must not cancel the stills. */ }
    if (!item) { skipped.push(name); }
    return item;
}

// Sample the same quick cubic ease-out for motion, exposure and highlights.
function flashRamp(prop, start, duration, from, to, steps) {
    var i, t, mix, value, key;
    if (!prop || !prop.canVaryOverTime) { throw new Error("Flash Slide needs editable Lumetri and Transform controls."); }
    for (i = 0; i <= steps; i++) {
        t = i / steps;
        mix = 1 - Math.pow(1 - t, 3);
        if (typeof from === "number") {
            value = from + (to - from) * mix;
        } else {
            value = [from[0] + (to[0] - from[0]) * mix, from[1] + (to[1] - from[1]) * mix];
        }
        key = start + t * duration;
        prop.setValueAtTime(key, value);
        prop.setInterpolationTypeAtKey(prop.nearestKeyIndex(key), KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
    }
}

function flashStill(sequence, scene, index, capture, start, end, settings) {
    var still = sequence.layers.add(scene), frame = sequence.frameDuration;
    var w = sequence.width, h = sequence.height, sign = index % 2 ? -1 : 1;
    var scale = settings.crop, room = (scale / 100 - 1) / 2;
    var x = w * (0.5 + room * [0.48,-0.51,0.06][index]);
    var y = h * (0.5 + room * [-0.22,0.34,-0.53][index]);
    var group, fx, amount, remap, k, count = Math.round((end - start) / frame);
    var steps = Math.min(7, count - 2, Math.round(count * 0.7));
    still.name = "Detail " + (index + 1);
    if (still.hasAudio) { still.audioEnabled = false; }
    still.timeRemapEnabled = true;
    remap = still.property("ADBE Time Remapping");
    // One time-remap key freezes the frame and stays editable in the precomp.
    while (remap.numKeys > 1) { remap.removeKey(remap.numKeys); }
    remap.setValueAtTime(remap.keyTime(1), capture);
    still.startTime = start;
    still.inPoint = start;
    still.outPoint = end;
    still.motionBlur = true;
    var size = bcMotionProperty(still, "ADBE Scale");
    size.setValue(size.value.length === 3 ? [scale,scale,100] : [scale,scale]);
    flashRamp(bcMotionProperty(still, "ADBE Position"), start, steps * frame,
        [x - sign * w * Math.min(room * 0.55, 0.085),y], [x,y], steps);
    group = still.property("ADBE Effect Parade");
    if (!group || !group.canAddProperty("ADBE Lumetri") || !group.canAddProperty("ADBE Noise")) {
        throw new Error("Flash Slide requires Lumetri Color and Noise.");
    }
    fx = group.addProperty("ADBE Lumetri");
    flashRamp(fx.property("ADBE Lumetri-0011"), start, steps * frame, 3.5, 0, steps);
    flashRamp(fx.property("ADBE Lumetri-0013"), start, steps * frame, 95, 0, steps);
    if (index === settings.stills - 1) {
        // A final white flash dissolves into the live composition.
        k = Math.max(start + steps * frame, end - 3 * frame);
        fx.property("ADBE Lumetri-0011").setValueAtTime(k, 0);
        fx.property("ADBE Lumetri-0011").setValueAtTime(end - frame, 4.5);
        fx.property("ADBE Lumetri-0013").setValueAtTime(k, 0);
        fx.property("ADBE Lumetri-0013").setValueAtTime(end - frame, 100);
    }
    amount = group.addProperty("ADBE Noise").property("ADBE Noise-0001");
    if (!amount) { throw new Error("Noise amount is unavailable."); }
    amount.setValue(settings.noise);
}

function buildFlashSlide(sequence, scene, start, settings, imports, skipped) {
    var frame = sequence.frameDuration, i, first, last, capture, shutter, printer;
    var length = Math.round(sequence.duration / frame);
    sequence.motionBlur = true;
    sequence.shutterAngle = 360;
    sequence.shutterPhase = -180;
    if (settings.sound) {
        shutter = flashCue("shutter", settings.extensionRoot, imports, skipped);
        printer = flashCue("printer", settings.extensionRoot, imports, skipped);
    }
    for (i = 0; i < settings.stills; i++) {
        first = Math.round(i * length / settings.stills);
        last = Math.round((i + 1) * length / settings.stills);
        capture = Math.min(scene.duration - frame, start + Math.floor((first + last) / 2) * frame);
        flashStill(sequence, scene, i, capture, first * frame, last * frame, settings);
        if (shutter) {
            transitionSoundLayer(sequence,shutter,first*frame,(last-first)*frame*0.54);
        }
    }
    if (printer) {
        transitionSoundLayer(sequence,printer,sequence.duration*0.51,sequence.duration*0.49);
    }
}


// Source: src/core/gridReveal.jsx
// All tiles share two scene samples. No footage copies per tile.
function gridSurface(sequence,name) {
    var layer = sequence.layers.addShape();
    layer.name = name;
    layer.startTime = 0;
    layer.inPoint = 0;
    layer.outPoint = sequence.duration;
    bcMotionProperty(layer,"ADBE Anchor Point").setValue([0,0]);
    bcMotionProperty(layer,"ADBE Position").setValue([0,0]);
    return layer;
}

function gridRectangle(layer,x,y,w,h,color) {
    var group = layer.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    var contents = group.property("ADBE Vectors Group");
    var rect = contents.addProperty("ADBE Vector Shape - Rect");
    rect.property("ADBE Vector Rect Size").setValue([w,h]);
    rect.property("ADBE Vector Rect Position").setValue([x+w/2,y+h/2]);
    var fill = contents.addProperty("ADBE Vector Graphic - Fill");
    fill.property("ADBE Vector Fill Color").setValue(color);
    return fill.property("ADBE Vector Fill Opacity");
}

function buildGridReveal(c,overlay,seq,scene,o,cut) {
    var w=seq.width, h=seq.height, f=seq.frameDuration, frames=Math.round(seq.duration/f);
    var layout=GoatFXTransitionData.gridLayout(w,h,c.pixelAspect,o.density,o.style);
    var i, cell, x, y, right, bottom, start, mask, shape, opacity, lines;
    var black=[0.02,0.025,0.035,1], thickness=Math.max(1,Math.round(Math.min(w,h)/540));
    // Hold the opposite shot at the original edit while CUT moves the reveal midpoint.
    filmImage(seq,scene,filmSourceClock(c,overlay,"Math.min(sampleTime,"+Math.max(0,cut-f)+")"),"Grid / Outgoing");
    var incoming=filmImage(seq,scene,filmSourceClock(c,overlay,"Math.max(sampleTime,"+cut+")"),"Grid / Incoming");
    var flashes=o.amount ? gridSurface(seq,"Grid / Flashes") : null;
    for (i=0; i<layout.cells.length; i++) {
        cell=layout.cells[i];
        x=Math.round(w*cell.x/layout.cols); right=Math.round(w*(cell.x+1)/layout.cols);
        y=Math.round(h*cell.y/layout.rows); bottom=Math.round(h*(cell.y+1)/layout.rows);
        start=(1+Math.round(cell.phase*(frames-3)))*f;
        mask=incoming.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        mask.name="Tile "+(cell.id+1);
        mask.maskMode=MaskMode.ADD;
        shape=new Shape();
        shape.vertices=[[x,y],[right,y],[right,bottom],[x,bottom]];
        shape.closed=true;
        shape.inTangents=[[0,0],[0,0],[0,0],[0,0]];
        shape.outTangents=shape.inTangents;
        mask.property("ADBE Mask Shape").setValue(shape);
        opacity=mask.property("ADBE Mask Opacity");
        filmHold(opacity,0,0);
        filmHold(opacity,start,100);
        if (flashes) {
            opacity=gridRectangle(flashes,x,y,right-x,bottom-y,[1,1,1,1]);
            filmHold(opacity,0,0);
            opacity.setValueAtTime(start,o.amount);
            opacity.setValueAtTime(Math.min(seq.duration-f,start+Math.max(1,Math.round(frames/10))*f),0);
        }
    }
    if (o.lines) {
        lines=gridSurface(seq,"Grid / Lines");
        for (i=1; i<layout.cols; i++) {
            gridRectangle(lines,Math.round(w*i/layout.cols)-thickness/2,0,thickness,h,black);
        }
        for (i=1; i<layout.rows; i++) {
            gridRectangle(lines,0,Math.round(h*i/layout.rows)-thickness/2,w,thickness,black);
        }
        opacity=bcMotionProperty(lines,"ADBE Opacity");
        opacity.setValueAtTime(0,0);
        opacity.setValueAtTime(f,52);
        opacity.setValueAtTime(seq.duration-2*f,52);
        opacity.setValueAtTime(seq.duration-f,0);
    }
}

// Layer effect: the matte follows the source transform, including text and shape offsets.
function gridFadeTile(prop, start, length, phase, softness, outgoing, frame) {
    var fade = Math.max(frame,Math.min(length,length*softness/100));
    var at = start + phase*(length-fade);
    prop.setValueAtTime(at,outgoing ? 100 : 0);
    prop.setValueAtTime(at+fade,outgoing ? 0 : 100);
}

function applyGridEffect(raw) {
    return runAction("Apply Grid Reveal",function () {
        var comp=getActiveComp(), layers=getSelectedLayers(comp), frame=comp.frameDuration;
        var o=GoatFXTransitionData.sequenceSettings({id:"gridReveal",amount:0}, {density:Number(raw.density),style:raw.style});
        var frames=Number(raw.frames), softness=Number(raw.softness);
        var both=raw.mode==="Show + Hide", hide=raw.mode==="Hide";
        if (!both && !hide && raw.mode!=="Show") { throw new Error("Choose Show, Hide or Show + Hide."); }
        if (!isFinite(frames) || frames!==Math.floor(frames) || frames<2 || frames>600 ||
                !isFinite(softness) || softness<0 || softness>100 || raw.softness==="") {
            throw new Error("Use 2–600 frames and 0–100% softness.");
        }
        var i,j,src,first,last,length,r,layout,cell,matte,origin,tr,opacity,x,y,w,h,phase;
        var created=[],linked=[],skipped=0;
        try {
            for (i=0;i<layers.length;i++) {
                src=layers[i];
                if (!src.hasVideo || !src.enabled || src.nullLayer || src.adjustmentLayer || src.hasTrackMatte || src.isTrackMatte) {
                    skipped++; continue;
                }
                if (!src.setTrackMatte) { throw new Error("Grid Reveal needs After Effects 23 or newer."); }
                first=Math.max(0,src.inPoint);
                last=Math.min(comp.duration,src.outPoint);
                if (raw.playhead) {
                    if (comp.time<first || comp.time>=last) { skipped++; continue; }
                    first=comp.time;
                }
                // The final key must land on a visible frame, before the exclusive out-point.
                last-=frame;
                if (last-first < (both ? 2 : 1)*frame-0.000001) { skipped++; continue; }
                length=Math.min((frames-1)*frame,(last-first)/(both ? 2 : 1));
                if (hide && !raw.playhead) { first=last-length; }
                r=bcMotionBounds(src,first);
                layout=GoatFXTransitionData.gridLayout(Math.ceil(r.width),Math.ceil(r.height),
                    (src.source && src.source.pixelAspect) || comp.pixelAspect,o.density,o.style);
                matte=comp.layers.addShape();
                created.push(matte);
                matte.name="Grid Reveal / "+o.style+" · "+src.name;
                matte.moveBefore(src);
                matte.threeDLayer=src.threeDLayer;
                matte.setParentWithJump(src);
                origin=src.threeDLayer ? [0,0,0] : [0,0];
                tr=matte.property("ADBE Transform Group");
                tr.property("ADBE Anchor Point").setValue(origin);
                tr.property("ADBE Position").setValue(origin);
                matte.startTime=src.inPoint;
                matte.inPoint=src.inPoint;
                matte.outPoint=src.outPoint;
                w=r.width/layout.cols; h=r.height/layout.rows;
                for (j=0;j<layout.cells.length;j++) {
                    cell=layout.cells[j];
                    phase=raw.reverse ? 1-cell.phase : cell.phase;
                    x=r.left+cell.x*w; y=r.top+cell.y*h;
                    // Overlap by one source pixel so anti-aliasing cannot leave a visible seam.
                    opacity=gridRectangle(matte,x-0.5,y-0.5,w+1,h+1,[1,1,1,1]);
                    gridFadeTile(opacity,first,length,phase,softness,hide,frame);
                    if (both) { gridFadeTile(opacity,last-length,length,1-phase,softness,true,frame); }
                }
                src.setTrackMatte(matte,TrackMatteType.ALPHA);
                linked.push(src);
                matte.enabled=false;
                matte.selected=false;
            }
            if (!linked.length) { throw new Error("Select visible layers with enough frames and no existing track matte. Pre-compose matted layers first."); }
            for (i=0;i<linked.length;i++) { linked[i].selected=true; }
        } catch (error) {
            for (i=linked.length-1;i>=0;i--) { try { linked[i].removeTrackMatte(); } catch (unlinkError) {} }
            for (i=created.length-1;i>=0;i--) { try { created[i].remove(); } catch (removeError) {} }
            throw error;
        }
        return {message:"Grid Reveal applied to "+linked.length+" layer(s)."+(skipped ? " Skipped "+skipped+" incompatible layer(s)." : "")};
    });
}


// Source: src/core/liquidGlass.jsx
// The first mask is the only editable outline. Both children use its local coordinates.
function glassOutline(c,o) {
    var w=c.width*o.width/100,h=c.height*o.height/100,x=(c.width-w)/2,y=(c.height-h)/2;
    var aspect=c.pixelAspect || 1;
    var r=Math.min(w*aspect,h)*o.roundness/200,rx=r/aspect,k=r*0.55228475,kx=k/aspect,z=[0,0],s=new Shape();
    if (o.shape==="Ellipse") {
        var a=w*.276142375,b=h*.276142375;
        s.vertices=[[x+w/2,y],[x+w,y+h/2],[x+w/2,y+h],[x,y+h/2]];
        s.inTangents=[[-a,0],[0,-b],[a,0],[0,b]];
        s.outTangents=[[a,0],[0,b],[-a,0],[0,-b]];
    } else if (!r) {
        s.vertices=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
        s.inTangents=s.outTangents=[z,z,z,z];
    } else {
        s.vertices=[[x+rx,y],[x+w-rx,y],[x+w,y+r],[x+w,y+h-r],[x+w-rx,y+h],[x+rx,y+h],[x,y+h-r],[x,y+r]];
        s.inTangents=[[-kx,0],z,[0,-k],z,[kx,0],z,[0,k],z];
        s.outTangents=[z,[kx,0],z,[0,k],z,[-kx,0],z,[0,-k]];
    }
    s.closed=true;
    return s;
}

function glassLink(prop,expression) {
    if (!prop || !prop.canSetExpression) { throw new Error("Could not link a Liquid Glass control."); }
    prop.expression=expression;
    prop.expressionEnabled=true;
    if (prop.expressionError) { throw new Error("Liquid Glass link failed. "+prop.expressionError); }
}

function glassEffect(layer,id,name) {
    var group=layer.property("ADBE Effect Parade");
    if (!group.canAddProperty(id)) { throw new Error("This installation is missing "+id+"."); }
    var fx=group.addProperty(id);
    fx.name=name;
    return fx;
}

// Red and green encode the horizontal and vertical slope of the softened mask.
// Bake both channels into a comp because Displacement Map samples the raw source.
function glassSlopeMap(map,c,base,unit) {
    var neutral=gridSurface(map,"Neutral");
    gridRectangle(neutral,0,0,c.width,c.height,[.5,.5,.5,1]);
    var owner="var g=comp("+JSON.stringify(c.name)+").layer("+JSON.stringify(base.name)+");\n";
    var width=owner+"var w=(6+clamp(g.effect('Thickness')(1),0,100)*.42)*"+unit+";\n";
    var path=owner+"var s=g.mask(1).maskPath,p=s.points(),a=s.inTangents(),b=s.outTangents();\n"+
        "for(var i=0;i<p.length;i++){p[i]=g.toComp(p[i]);a[i]=g.toCompVec(a[i]);b[i]=g.toCompVec(b[i]);}\n"+
        "createPath(p,a,b,true);";
    var i,horiz,positive,layer,root,fill,blur;
    for (i=0;i<4;i++) {
        horiz=i<2;positive=i%2===0;
        layer=gridSurface(map,(horiz ? "Horizontal" : "Vertical")+(positive ? " +" : " -"));
        layer.blendingMode=positive ? BlendingMode.ADD : BlendingMode.SUBTRACT;
        root=layer.property("ADBE Root Vectors Group");
        glassLink(root.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape"),path);
        fill=root.addProperty("ADBE Vector Graphic - Fill");
        fill.property("ADBE Vector Fill Color").setValue(horiz ? [.48,0,0,1] : [0,.48,0,1]);
        glassLink(bcMotionProperty(layer,"ADBE Position"),width+"var d=w*"+(positive ? ".32" : "-.32")+";"+(horiz ? "[d,0];" : "[0,d];"));
        blur=glassEffect(layer,"ADBE Gaussian Blur 2","Curve softness");
        glassLink(blur.property(1),width+"Math.min(500,w*.86);");
    }
}

function glassRefraction(edge,mapLayer,unit) {
    var fx=glassEffect(edge,"ADBE Displacement Map","Curved glass");
    fx.property(1).setValue(mapLayer.index);
    fx.property(2).setValue(1);
    fx.property(4).setValue(2);
    fx.property(7).setValue(false);
    var strength="var g=thisLayer.parent;\n"+
        "var w=6+clamp(g.effect('Thickness')(1),0,100)*.42;\n"+
        "Math.min(1000,clamp(g.effect('Refraction')(1),0,100)*w*"+(.036*unit)+");";
    glassLink(fx.property(3),strength);
    glassLink(fx.property(5),strength);
}

function glassChild(child,base,label) {
    child.name=base.name+" / "+label;
    child.startTime=0;
    child.inPoint=0;
    child.outPoint=base.containingComp.duration;
    child.parent=base;
    applyLabel(child,"adjustment");
    glassLink(bcMotionProperty(child,"ADBE Opacity"),"var g=thisLayer.parent; g.active ? g.transform.opacity : 0;");
    child.selected=false;
}

// Subtract a shifted copy of the silhouette to catch light along facing edges.
// The path follows custom Bezier handles, including animated Pen-tool edits.
function glassReflection(layer,unit,side,soft) {
    var outline=layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    outline.maskMode=MaskMode.ADD;
    glassLink(outline.property("ADBE Mask Shape"),"thisLayer.parent.mask(1).maskPath;");
    var cut=layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    cut.maskMode=MaskMode.SUBTRACT;
    var code="var g=thisLayer.parent,s=g.mask(1).maskPath,p=s.points();\n"+
        "var a=degreesToRadians(g.effect('Light angle')(1)),d="+(side*unit)+"*"+
        (soft ? "(2+clamp(g.effect('Thickness')(1),0,100)*.15)" : "(1.5+clamp(g.effect('Thickness')(1),0,100)*.032)")+";\n"+
        "for(var i=0;i<p.length;i++){p[i]=[p[i][0]+d*Math.cos(a),p[i][1]+d*Math.sin(a)];}\n"+
        "createPath(p,s.inTangents(),s.outTangents(),true);";
    glassLink(cut.property("ADBE Mask Shape"),code);
    var feather=(soft ? 16 : 1.4)*unit;
    cut.property("ADBE Mask Feather").setValue([feather,feather]);
    glassLink(bcMotionProperty(layer,"ADBE Opacity"),"var g=thisLayer.parent;\n"+
        "g.active ? g.transform.opacity*clamp(g.effect('Reflection')(1),0,100)*"+(soft ? .0028 : (side>0 ? .01 : .0065))+" : 0;");
}

// Cast a feathered silhouette away from the light and cut out the entire face.
function glassShadow(layer,c,unit) {
    gridRectangle(layer,0,0,c.width,c.height,[.005,.012,.035,1]);
    var masks=layer.property("ADBE Mask Parade"),m=masks.addProperty("ADBE Mask Atom");
    m.maskMode=MaskMode.ADD;
    glassLink(m.property("ADBE Mask Shape"),"var g=thisLayer.parent,s=g.mask(1).maskPath,p=s.points();\n"+
        "var a=degreesToRadians(g.effect('Light angle')(1)),d=(4+clamp(g.effect('Thickness')(1),0,100)*.16)*"+unit+";\n"+
        "for(var i=0;i<p.length;i++){p[i]=[p[i][0]+d*Math.cos(a),p[i][1]+d*Math.sin(a)];}\n"+
        "createPath(p,s.inTangents(),s.outTangents(),true);");
    m.property("ADBE Mask Feather").setValue([32*unit,32*unit]);
    m=masks.addProperty("ADBE Mask Atom");
    m.maskMode=MaskMode.SUBTRACT;
    glassLink(m.property("ADBE Mask Shape"),"thisLayer.parent.mask(1).maskPath;");
    glassLink(bcMotionProperty(layer,"ADBE Opacity"),"var g=thisLayer.parent; g.active ? g.transform.opacity*clamp(g.effect('Shadow')(1),0,100)/100 : 0;");
}

// Mild central magnification keeps the face legible.
function glassLens(layer) {
    var fx=glassEffect(layer,"ADBE Corner Pin","Glass magnification"),i;
    var code="var g=thisLayer;\n"+
        "var p=g.mask(1).maskPath.points(), x=p[0][0], y=p[0][1], u=x, v=y;\n"+
        "for(var i=1;i<p.length;i++){x=Math.min(x,p[i][0]);y=Math.min(y,p[i][1]);u=Math.max(u,p[i][0]);v=Math.max(v,p[i][1]);}\n"+
        "var t=clamp(g.effect('Refraction')(1),0,100)*.0007;\n"+
        "[value[0]+(value[0]-(x+u)/2)*t,value[1]+(value[1]-(y+v)/2)*t];";
    for (i=1;i<=4;i++) { glassLink(fx.property(i),code); }
}

function glassFinish(layer,unit) {
    var root=layer.property("ADBE Root Vectors Group");
    var path=root.addProperty("ADBE Vector Shape - Group");
    glassLink(path.property("ADBE Vector Shape"),"thisLayer.parent.mask(1).maskPath;");
    function stroke(name,width,color,alpha) {
        var pen=root.addProperty("ADBE Vector Graphic - Stroke");
        pen.name=name;
        pen.property("ADBE Vector Stroke Color").setValue(color);
        pen.property("ADBE Vector Stroke Width").setValue(width*unit);
        glassLink(pen.property("ADBE Vector Stroke Opacity"),"clamp(thisLayer.parent.effect('Rim')(1),0,100)*"+alpha+";");
    }
    stroke("Silhouette",1.6,[1,1,1,1],.38);
    stroke("Inner shade",5,[.01,.025,.06,1],.46);
    stroke("Soft rim",13,[.88,.96,1,1],.12);
    var fill=root.addProperty("ADBE Vector Graphic - Fill");
    glassLink(fill.property("ADBE Vector Fill Color"),"thisLayer.parent.effect('Glass color')(1);");
    glassLink(fill.property("ADBE Vector Fill Opacity"),"clamp(thisLayer.parent.effect('Tint')(1),0,100);");
}

// Only update an identified glass controller. Validate every property before writing.
function glassUpdate(c,o,names,labels) {
    var layers=c.selectedLayers,base=layers[0],i;
    if (layers.length!==1 || !base.adjustmentLayer || base.locked) {
        throw new Error("Select the unlocked Liquid Glass adjustment layer.");
    }
    var mask=base.property("ADBE Mask Parade").property(1),effects=base.property("ADBE Effect Parade");
    if (!mask || mask.name!=="Glass outline" || !effects.property("Glass magnification")) {
        throw new Error("Select the main Liquid Glass layer with the Glass outline mask.");
    }
    var props=[mask.property("ADBE Mask Shape")],values=[glassOutline(c,o)],old=[],fx;
    if (mask.locked) { throw new Error("Unlock Glass outline first."); }
    for (i=0;i<=labels.length;i++) {
        fx=effects.property(i===labels.length ? "Glass color" : labels[i]);
        if (!fx || fx.matchName!==(i===labels.length ? "ADBE Color Control" : "ADBE Slider Control")) {
            throw new Error("This glass has different controls. Create a new Liquid Glass layer.");
        }
        props.push(fx.property(1));
        values.push(i===labels.length ? colorToRGB(parseInt(o.color.substring(1),16)).concat([1]) : o[names[i+3]]);
    }
    for (i=0;i<props.length;i++) {
        if (props[i].numKeys || props[i].expressionEnabled) { throw new Error("This glass has animated controls. Create a new layer to preserve them."); }
        old.push(props[i].value);
    }
    try {
        for (i=0;i<props.length;i++) { props[i].setValue(values[i]); }
    } catch (err) {
        while (i>0) { i--; props[i].setValue(old[i]); }
        throw err;
    }
    return {message:"Updated "+base.name+" mask and finish."};
}

function applyLiquidGlass(o,update) {
    return runAction(update ? "Update Liquid Glass" : "Create Liquid Glass",function () {
        var c=getActiveComp(),selected=c.selectedLayers,unit=Math.min(c.width,c.height)/1080;
        var names=["width","height","roundness","intensity","refraction","blur","rim","tint","thickness","reflection","angle","shadow"];
        var labels=["Intensity","Refraction","Blur","Rim","Tint","Thickness","Reflection","Light angle","Shadow"],i,n;
        if (!o || (o.shape!=="Rectangle" && o.shape!=="Ellipse") || typeof o.color!=="string" || !/^#[0-9a-f]{6}$/i.test(o.color)) {
            throw new Error("Choose a glass shape and a six-digit tint color.");
        }
        if (o.thickness===undefined) { o.thickness=52; }
        if (o.reflection===undefined) { o.reflection=90; }
        if (o.shadow===undefined) { o.shadow=38; }
        if (o.angle===undefined) { o.angle=72; }
        for (i=0;i<names.length;i++) {
            n=o[names[i]];
            if (typeof n!=="number" || !isFinite(n) || n<(i<2 ? 1 : 0) || n>(names[i]==="angle" ? 360 : 100)) { throw new Error("Check the glass "+names[i]+" setting."); }
        }
        if (update) { return glassUpdate(c,o,names,labels); }
        var base,edge,finish,source,mask,fx,child,j,map,mapLayer,lights=[];
        var title="Liquid Glass",suffix=1;
        while (c.layers.byName(title)) { title="Liquid Glass "+(++suffix); }
        try {
            base=c.layers.addSolid([1,1,1],title,c.width,c.height,c.pixelAspect,c.duration);
            source=base.source;
            base.name=title;
            base.startTime=0;
            base.adjustmentLayer=true;
            applyLabel(base,"adjustment");
            mask=base.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            mask.name="Glass outline";
            mask.maskMode=MaskMode.ADD;
            mask.property("ADBE Mask Shape").setValue(glassOutline(c,o));
            for (i=0;i<labels.length;i++) {
                glassEffect(base,"ADBE Slider Control",labels[i]).property(1).setValue(o[names[i+3]]);
            }
            glassEffect(base,"ADBE Color Control","Glass color").property(1).setValue(colorToRGB(parseInt(o.color.substring(1),16)).concat([1]));
            glassLink(bcMotionProperty(base,"ADBE Opacity"),"clamp(effect('Intensity')(1),0,100);");
            glassLens(base);
            fx=glassEffect(base,"ADBE Gaussian Blur 2","Frost");
            fx.property("ADBE Gaussian Blur 2-0003").setValue(true);
            glassLink(fx.property(1),"clamp(effect('Blur')(1),0,100)*"+unit+";");
            edge=c.layers.add(source);
            edge.adjustmentLayer=true;
            finish=gridSurface(c,title+" / Finish");
            glassChild(edge,base,"Edge");
            glassChild(finish,base,"Finish");
            for (j=0;j<2;j++) {
                mask=edge.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
                mask.maskMode=j ? MaskMode.SUBTRACT : MaskMode.ADD;
                glassLink(mask.property("ADBE Mask Shape"),"thisLayer.parent.mask(1).maskPath;");
                if (j) {
                    glassLink(mask.property("ADBE Mask Offset"),"-(6+clamp(thisLayer.parent.effect('Thickness')(1),0,100)*.42)*"+unit+";");
                    mask.property("ADBE Mask Feather").setValue([8*unit,8*unit]);
                }
            }
            map=app.project.items.addComp(title+" / Optics",c.width,c.height,c.pixelAspect,c.duration,c.frameRate);
            glassSlopeMap(map,c,base,unit);
            mapLayer=c.layers.add(map);
            mapLayer.name=title+" / Refraction map";
            mapLayer.startTime=0;
            mapLayer.enabled=false;
            mapLayer.shy=true;
            mapLayer.selected=false;
            child=gridSurface(c,title+" / Shadow");
            lights.push(child);
            glassChild(child,base,"Shadow");
            glassShadow(child,c,unit);
            for (i=0;i<3;i++) {
                child=c.layers.add(source);
                lights.push(child);
                glassChild(child,base,["Soft reflection","Lower glint","Upper glint"][i]);
                glassReflection(child,unit,i===1 ? -1 : 1,i===0);
            }
            glassRefraction(edge,mapLayer,unit);
            glassFinish(finish,unit);
            for (i=0;i<selected.length;i++) { if (!selected[i].locked) { selected[i].selected=false; } }
            base.selected=true;
            return {message:title+" created. Press M to reshape the mask or F3 to adjust the glass."};
        } catch (err) {
            for (i=lights.length-1;i>=0;i--) { try { lights[i].remove(); } catch (ignoreLight) {} }
            try { if (mapLayer) { mapLayer.remove(); } } catch (ignoreLayer) {}
            try { if (map) { map.remove(); } } catch (ignoreMap) {}
            try { if (finish) { finish.remove(); } } catch (ignoreFinish) {}
            try { if (edge) { edge.remove(); } } catch (ignoreEdge) {}
            try { if (base) { base.remove(); } } catch (ignoreBase) {}
            try { if (source) { source.remove(); } } catch (ignoreSource) {}
            for (i=0;i<selected.length;i++) { if (!selected[i].locked) { selected[i].selected=true; } }
            throw err;
        }
    });
}


// Source: src/core/textGlow.jsx
// Isolate the luminous letters on a child so settled type never blooms.
var glowProgress="GOAT FX / Glow progress";
function glowSlider(layer,name,value) {
    var fx=tasEffects(layer).addProperty("ADBE Slider Control");
    fx.name=name;
    fx.property(1).setValue(value);
    return fx.property(1);
}
function glowAnimator(layer,name,values,code) {
    var animator=tasAnimators(layer).addProperty("ADBE Text Animator"),i;
    animator.name="GOAT FX / "+name;
    var props=animator.property("ADBE Text Animator Properties");
    for (i=0;i<values.length;i+=2) { tasSetValue(props.addProperty(values[i]),values[i+1]); }
    var selectors=animator.property("ADBE Text Selectors");
    while (selectors.numProperties) { selectors.property(1).remove(); }
    var selector=selectors.addProperty("ADBE Text Expressible Selector");
    selector.property("ADBE Text Range Type2").setValue(1);
    tasExpression(selector.property("ADBE Text Expressible Amount"),code);
}

function glowClock(child,o) {
    // Measured in glyphs. Ease out toward the last letter, then clear the halo.
    return 'var g='+(child ? 'thisLayer.parent' : 'thisLayer')+';\n'+
        'var p=Math.max(0,Math.min(1,g.effect("'+glowProgress+'")(1)/100));\n'+
        'var n=textTotal, i='+(o.reverse ? 'n-textIndex' : 'textIndex-1')+';\n'+
        'var w=Math.min('+o.width+',Math.max(1,n*.65));\n'+
        'var d=((n+w-1)*(1-Math.pow(1-p,2.25))-i)/w;\n'+
        'function ramp(a,b){var v=Math.max(0,Math.min(1,(d-a)/(b-a)));return v*v*(3-2*v);}\n';
}

function glowChild(layer,base) {
    // Replace only the copy's transforms. Parenting keeps later edits in sync.
    if (layer.setParentWithJump) { layer.setParentWithJump(base); }
    else { layer.parent=base; }
    var tr=layer.property("ADBE Transform Group"),i,p,j;
    var names=["ADBE Anchor Point","ADBE Position","ADBE Scale","ADBE Rotate Z","ADBE Rotate X","ADBE Rotate Y","ADBE Orientation"];
    for (i=0;i<names.length;i++) {
        p=tr.property(names[i]);
        if (!p) { continue; }
        if (i===1 && p.dimensionsSeparated) {
            for (j=0;j<(base.threeDLayer ? 3 : 2);j++) { tasExpression(p.getSeparationFollower(j),"0;"); }
        } else if (!p.canSetExpression) { continue; }
        else if (i<3 || i===6) {
            tasExpression(p,p.value.length===3 ? (i===2 ? "[100,100,100];" : "[0,0,0];") : (i===2 ? "[100,100];" : "[0,0];"));
        } else { tasExpression(p,"0;"); }
    }
    tasExpression(tr.property("ADBE Opacity"),"var g=thisLayer.parent; g.active ? g.transform.opacity : 0;");
    tasExpression(tasSource(layer),"thisLayer.parent.text.sourceText;");
}

function buildTextGlow(plan,o) {
    var base=plan.layer, halo=base.duplicate(), size=plan.size, i,fx;
    plan.halo=halo;
    halo.name="GOAT FX / Text Glow · "+base.name;
    applyLabel(halo,"text");
    glowChild(halo,base);
    var progress=glowSlider(base,glowProgress,0);
    tasKeys(progress,[[plan.start,0],[plan.end,100]],"Linear");
    glowSlider(base,"GOAT FX / Glow intensity",o.intensity);
    var clock=glowClock(true,o);
    glowAnimator(base,"Glow reveal",["ADBE Text Opacity",0],glowClock(false,o)+"100*(1-ramp(.66,1));");
    glowAnimator(halo,"Traveling light",["ADBE Text Opacity",0],clock+"100*(1-ramp(0,.22)*(1-ramp(.65,1)));");
    glowAnimator(halo,"Blue edge",["ADBE Text Fill Color",tasColor(o.edge)],"100;");
    glowAnimator(halo,"Hot core",["ADBE Text Fill Color",tasColor(o.core)],clock+"100*ramp(.12,.52)*(1-ramp(.65,.95));");
    glowAnimator(halo,"Soft leading edge",["ADBE Text Blur",[size*.13,size*.13]],clock+"100*(1-ramp(.18,.75));");
    // Tight electric core plus the broad falloff visible on the dark background.
    for (i=0;i<2;i++) {
        fx=tasEffects(halo).addProperty("ADBE Glo2");
        fx.name=i ? "Ambient bloom" : "Electric core";
        fx.property("ADBE Glo2-0002").setValue(i ? 12 : 8);
        fx.property("ADBE Glo2-0003").setValue(Math.min(1000,size*(i ? 1.15 : .17)));
        tasExpression(fx.property("ADBE Glo2-0004"),'Math.min(300,Math.max(0,thisLayer.parent.effect("GOAT FX / Glow intensity")(1)))*'+(i ? ".0045" : ".011")+';');
    }
    halo.selected=false;
    base.selected=true;
}

function applyTextGlow(o) {
    return runAction("Apply Text Glow",function () {
        var c=getActiveComp(),layers=getSelectedLayers(c),plans=[],i,j,base,source,start,plan;
        if (!o || typeof o.duration!=="number" || typeof o.width!=="number" || typeof o.intensity!=="number" ||
                typeof o.reverse!=="boolean" || typeof o.playhead!=="boolean") { throw new Error("Check the Text Glow controls."); }
        tasNumber(o.duration,"Duration",.2,10);
        tasNumber(o.width,"Glow width",1,12);
        tasNumber(o.intensity,"Intensity",0,300);
        tasColor(o.edge);tasColor(o.core);
        for (i=0;i<layers.length;i++) {
            base=layers[i];source=tasSource(base);
            if (!source || !/\S/.test(source.value.text)) { throw new Error("Select nonempty text layers only."); }
            if (tasEffects(base).property(glowProgress) || tasEffects(base).property("GOAT FX / Glow intensity") ||
                    tasAnimators(base).property("GOAT FX / Traveling light")) { throw new Error("Text Glow is already applied. Adjust the original layer's Effect Controls."); }
            start=o.playhead ? c.time : base.inPoint;
            if (start<base.inPoint || start+o.duration>base.outPoint+c.frameDuration/1000) { throw new Error(base.name+" needs more time. Shorten the glow or extend the layer."); }
            if (!tasEffects(base).canAddProperty("ADBE Glo2") || base.effectsActive===false) { throw new Error("Enable effects and check that native Glow is available."); }
            plans.push({layer:base,size:source.value.fontSize || 80,start:start,end:start+o.duration,
                effects:tasEffects(base).numProperties,animators:tasAnimators(base).numProperties});
        }
        try {
            for (i=0;i<plans.length;i++) { buildTextGlow(plans[i],o); }
        } catch (err) {
            for (j=plans.length-1;j>=0;j--) {
                plan=plans[j];
                try { if (plan.halo) { plan.halo.remove(); } } catch (removeError) {}
                var anim=tasAnimators(plan.layer),fx=tasEffects(plan.layer);
                while (anim.numProperties>plan.animators) { anim.property(anim.numProperties).remove(); }
                while (fx.numProperties>plan.effects) { fx.property(fx.numProperties).remove(); }
                plan.layer.selected=true;
            }
            throw err;
        }
        return {message:"Text Glow applied to "+plans.length+" layer(s). Adjust progress and intensity on the original text."};
    });
}


// Source: src/lib/break-data.js
// Shared source-space partitions for the sample and the native fragment masks.
var GoatFXBreakData=(function () {
    var styles=["Crumble","Glass","Tiles","Strips"];
    function random(seed) {
        return function () { seed=seed*16807%2147483647;return seed/2147483647; };
    }
    // Clip the convex cell to the side containing its seed.
    function clip(poly,x,y,dx,dy) {
        var result=[],i,a=poly[poly.length-1],b,d=(a[0]-x)*dx+(a[1]-y)*dy,e,t;
        for (i=0;i<poly.length;i++) {
            b=poly[i];e=(b[0]-x)*dx+(b[1]-y)*dy;
            if ((d<0)!==(e<0)) {
                t=d/(d-e);
                result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
            }
            if (e<=0) { result.push(b); }
            a=b;d=e;
        }
        return result;
    }
    function layout(box,count,o,seed) {
        var left=box[0],top=box[1],w=box[2]-left,h=box[3]-top;
        var rand=random(seed+7949),cells=[],points=[],i,j,x,y,poly,a,b,p,q;
        var cols=Math.max(1,Math.min(count,Math.round(Math.sqrt(count*w/h))));
        var rows=Math.max(1,Math.floor(count/cols));
        function rect(x0,y0,x1,y1) { return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]; }
        function piece(vertices) {
            var cx=0,cy=0,k;
            for (k=0;k<vertices.length;k++) { cx+=vertices[k][0];cy+=vertices[k][1]; }
            cx/=vertices.length;cy/=vertices.length;
            var angle=Math.atan2((cy-top)/h-.5,(cx-left)/w-.5)+(rand()-.5)*1.35;
            if (o.direction!=="Outward") {
                angle=({Right:0,Down:1,Left:2,Up:3})[o.direction]*Math.PI/2+(rand()-.5)*1.75;
            }
            var speed=(.06+Math.pow(rand(),1.4)*.94)*o.force/100;
            cells.push({vertices:vertices,x:cx,y:cy,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,
                delay:rand()*.38,spin:(rand()-.5)*(o.style==="Strips"?95:560),shrink:o.style==="Crumble" ? .22+rand()*.7 : .08+rand()*.4});
        }
        if (o.style==="Crumble") {
            // Cluster small chips among the larger chunks.
            for (i=0;i<count;i++) {
                if (i%4===3) {
                    a=points[i-1];
                    x=a[0]+(rand()-.5)*w/cols*.55;y=a[1]+(rand()-.5)*h/rows*.55;
                    if (x<=left || x>=left+w || y<=top || y>=top+h) { x=left+rand()*w;y=top+rand()*h; }
                } else { x=left+rand()*w;y=top+rand()*h; }
                points.push([x,y]);
            }
            for (i=0;i<count;i++) {
                a=points[i];poly=rect(left,top,left+w,top+h);
                for (j=0;j<count;j++) {
                    if (i===j) { continue; }
                    b=points[j];
                    poly=clip(poly,(a[0]+b[0])/2,(a[1]+b[1])/2,b[0]-a[0],b[1]-a[1]);
                }
                piece(poly);
            }
        } else if (o.style==="Glass") {
            // Split alternating edges to form long angular shards with no gaps.
            poly=rect(left,top,left+w,top+h);
            var triangles=[[poly[0],poly[1],poly[2]],[poly[0],poly[2],poly[3]]];
            while (triangles.length<count) {
                p=triangles.shift();
                var longest=-1,index=0;
                for (i=0;i<3;i++) {
                    a=p[i];b=p[(i+1)%3];
                    var length=Math.pow(a[0]-b[0],2)+Math.pow(a[1]-b[1],2);
                    if (length>longest) { longest=length;index=i; }
                }
                a=p[index];b=p[(index+1)%3];q=p[(index+2)%3];
                var f=.16+.68*rand(),mid=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
                triangles.push([a,mid,q],[mid,b,q]);
            }
            for (i=0;i<triangles.length;i++) { piece(triangles[i]); }
        } else {
            if (o.style==="Strips") { cols=1;rows=count; }
            for (i=0;i<rows;i++) {
                var across=Math.floor(count/rows)+(i<count%rows ? 1 : 0);
                for (j=0;j<across;j++) {
                    piece(rect(left+w*j/across,top+h*i/rows,left+w*(j+1)/across,top+h*(i+1)/rows));
                }
            }
        }
        return cells;
    }
    return {layout:layout,styles:styles};
}());


// Source: src/core/break.jsx
// Keep the original available for re-editing. Only the duplicate enters the precomp.
function breakTarget() {
    var c=getActiveComp(),layers=getSelectedLayers(c),l=layers[0];
    if (layers.length!==1 || !l.enabled || l.nullLayer || l.adjustmentLayer || !l.property("ADBE Mask Parade") || l.hasVideo===false) {
        throw new Error("Select one visible image, video, text or shape layer.");
    }
    if (l.hasTrackMatte || l.isTrackMatte || l.threeDLayer || l.parent || l.solo) {
        throw new Error("Pre-compose the object first and select its unparented 2D layer without a matte or solo.");
    }
    if (c.time<l.inPoint || c.time>=l.outPoint) { throw new Error("Move the playhead inside the selected layer."); }
    return l;
}

function breakStarter() {
    return runAction("Add Break mask",function () {
        var l=breakTarget(),r=l.sourceRectAtTime(getActiveComp().time,false),mask,shape;
        var x=r.left+r.width*.68,y=r.top+r.height*.44,w=r.width*.31,h=r.height*.37;
        if (!(w>0 && h>0)) { throw new Error("The layer has no visible bounds."); }
        try {
            mask=l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            mask.name="Break Area";
            mask.maskMode=MaskMode.NONE;
            shape=new Shape();
            shape.closed=true;
            shape.vertices=[[x,y-h],[x+w,y],[x,y+h],[x-w,y]];
            shape.inTangents=[[-w*.552,0],[0,-h*.552],[w*.552,0],[0,h*.552]];
            shape.outTangents=[[w*.552,0],[0,h*.552],[-w*.552,0],[0,-h*.552]];
            mask.property("ADBE Mask Shape").setValue(shape);
            mask.selected=true;
            return {message:"Break Area added. Press M, reshape the mask, then click Apply Break."};
        } catch (err) { if (mask) { mask.remove(); } throw err; }
    });
}

function breakRegions(l,time) {
    var group=l.property("ADBE Mask Parade"),chosen=[],named=[],all=[],i,j,m,s,regions=[];
    for (i=1;i<=group.numProperties;i++) {
        m=group.property(i);
        all.push(i);
        if (/^Break Area( [0-9]+)?$/.test(m.name)) { named.push(i); }
        if (m.selected || m.property("ADBE Mask Shape").selected) { chosen.push(i); }
    }
    var indices=chosen.length ? chosen : (named.length ? named : all);
    if (!indices.length) { throw new Error("Draw a closed mask with the Pen tool or click Add Break Mask first."); }
    if (indices.length>8) { throw new Error("Select up to eight break masks."); }
    for (i=0;i<indices.length;i++) {
        m=group.property(indices[i]);
        s=m.property("ADBE Mask Shape").valueAtTime(time,false);
        if (!s.closed || s.vertices.length<2) { throw new Error("Close the outline of "+m.name+" before breaking it."); }
        var box=[Infinity,Infinity,-Infinity,-Infinity],v=s.vertices,ins=s.inTangents,outs=s.outTangents;
        // The Bezier control hull covers curves that extend past their vertices.
        for (j=0;j<v.length;j++) {
            var x=v[j][0],y=v[j][1],a=ins && ins[j] || [0,0],b=outs && outs[j] || [0,0];
            box[0]=Math.min(box[0],x,x+a[0],x+b[0]);box[1]=Math.min(box[1],y,y+a[1],y+b[1]);
            box[2]=Math.max(box[2],x,x+a[0],x+b[0]);box[3]=Math.max(box[3],y,y+a[1],y+b[1]);
        }
        if (box[2]-box[0]<1 || box[3]-box[1]<1) { throw new Error("Draw a larger break mask."); }
        regions.push({index:indices[i],shape:s,box:box});
    }
    return regions;
}

function breakMask(layer,shape,mode,name) {
    var mask=layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    mask.maskMode=mode;
    mask.name=name;
    mask.property("ADBE Mask Shape").setValue(shape);
}

function breakFragment(layer,piece,unit,o) {
    var shape=new Shape(),zeros=[],i;
    for (i=0;i<piece.vertices.length;i++) { zeros.push([0,0]); }
    shape.vertices=piece.vertices;shape.closed=true;
    shape.inTangents=zeros;shape.outTangents=zeros;
    breakMask(layer,shape,MaskMode.INTERSECT,"Fragment");
    var tr=layer.property("ADBE Transform Group");
    var timing='var base=thisComp.layer("Break / Remainder");\n'+
        'var t=clamp((base.effect("Break progress")(1)/100-'+piece.delay+')/'+(1-piece.delay)+',0,1);\n'+
        'var u=1-Math.pow(1-t,2);\n';
    // Compensate for the moving pivot without changing any source keyframes.
    var move=timing+'var dx=('+piece.x+'-transform.anchorPoint[0])*'+unit.aspect+',dy='+piece.y+'-transform.anchorPoint[1];\n'+
        'function pivot(tr){var r=degreesToRadians(tr.rotation),x=dx*tr.scale[0]/100,y=dy*tr.scale[1]/100;return [x*Math.cos(r)-y*Math.sin(r),x*Math.sin(r)+y*Math.cos(r)];}\n'+
        'var a=pivot(base.transform),b=pivot(transform);\n'+
        '[value[0]+a[0]-b[0]+('+piece.dx+')*u*'+unit.distance+',value[1]+a[1]-b[1]+('+piece.dy+')*u*'+unit.distance+'+t*t*'+unit.gravity+'];';
    tasExpression(tr.property("ADBE Rotate Z"),timing+'value+('+piece.spin+')*t;');
    tasExpression(tr.property("ADBE Scale"),timing+'value*(1-u*'+piece.shrink+');');
    tasExpression(tr.property("ADBE Position"),move);
    if (o.fade) { tasExpression(tr.property("ADBE Opacity"),timing+'value*(1-ease(t,.52,1,0,1));'); }
    layer.motionBlur=true;
}

function applyBreak(o) {
    return runAction("Apply Break",function () {
        var src=breakTarget(),c=getActiveComp(),start=c.time,i,j,k,prop;
        if (!o || typeof o.style!=="string" || typeof o.direction!=="string" || !/^(Crumble|Glass|Tiles|Strips)$/.test(o.style) || !/^(Outward|Up|Down|Left|Right)$/.test(o.direction) ||
                typeof o.fade!=="boolean") { throw new Error("Choose a break style and direction."); }
        var limits={amount:[1,100],pieces:[8,240],duration:[.1,10],force:[0,200],gravity:[0,200],seed:[1,9999]};
        for (k in limits) {
            if (typeof o[k]!=="number" || !isFinite(o[k]) || o[k]<limits[k][0] || o[k]>limits[k][1] ||
                    ((k==="pieces" || k==="seed") && Math.floor(o[k])!==o[k])) { throw new Error("Check the break "+k+" setting."); }
        }
        var end=start+o.duration;
        if (end>Math.min(src.outPoint,c.duration)+c.frameDuration/1000) { throw new Error("Move the playhead earlier or shorten the break duration."); }
        var names=["ADBE Position","ADBE Rotate Z","ADBE Scale","ADBE Opacity"];
        for (i=0;i<names.length;i++) {
            prop=bcMotionProperty(src,names[i]);
            if (!prop || prop.expressionEnabled || (!i && prop.dimensionsSeparated)) { throw new Error("Pre-compose the layer first to preserve its transform expressions or separated dimensions."); }
        }
        var regions=breakRegions(src,start),copy,comp,output,base,before,part,maskGroup,fx,template;
        var size=Math.min(c.width,c.height);
        var unit={aspect:((src.source && src.source.pixelAspect)||1)/c.pixelAspect,distance:size*.48,gravity:o.gravity*size*.005};
        if (o.pieces<regions.length*2) { throw new Error("Choose at least two pieces per mask."); }
        var count=0,oldSelected=src.selected;
        try {
            copy=src.duplicate();
            if (copy.hasAudio) { copy.audioEnabled=false; }
            maskGroup=copy.property("ADBE Mask Parade");
            for (i=regions.length-1;i>=0;i--) {
                var mask=maskGroup.property(regions[i].index);
                mask.locked=false;mask.remove();
            }
            var index=copy.index;
            comp=c.layers.precompose([index],"Break / "+o.style+" · "+src.name,true);
            copy=null;
            output=c.layer(index);
            output.inPoint=src.inPoint;output.outPoint=src.outPoint;
            base=comp.layer(1);
            if (base.inPoint<start) {
                before=base.duplicate();before.name="Before break";before.outPoint=start;
            }
            base.inPoint=start;
            template=base.duplicate();
            template.name="Break / Template";
            base.name="Break / Remainder";
            fx=tasEffects(base).addProperty("ADBE Slider Control");
            fx.name="Break progress";
            tasKeys(fx.property(1),[[start,0],[end,o.amount]],"Linear");
            for (i=0;i<regions.length;i++) {
                breakMask(base,regions[i].shape,MaskMode.SUBTRACT,"Break area "+(i+1));
                var cells=GoatFXBreakData.layout(regions[i].box,Math.max(2,Math.floor(o.pieces/regions.length)+(i<o.pieces%regions.length?1:0)),o,o.seed+i*313);
                for (j=0;j<cells.length;j++) {
                    part=template.duplicate();
                    part.name=o.style+" / "+(++count);
                    var existing=part.property("ADBE Mask Parade").numProperties;
                    breakMask(part,regions[i].shape,existing ? MaskMode.INTERSECT : MaskMode.ADD,"Break area");
                    for (k=0;k<i;k++) { breakMask(part,regions[k].shape,MaskMode.SUBTRACT,"Overlap"); }
                    breakFragment(part,cells[j],unit,o);
                }
            }
            template.remove();
            src.selected=false;src.enabled=false;
            output.selected=true;
            return {message:"Created "+count+" fragments in one Break precomp. The original layer is disabled. Undo once to revise the mask."};
        } catch (err) {
            try { if (output) { output.remove(); } } catch (ignoreOutput) {}
            try { if (comp) { comp.remove(); } } catch (ignoreComp) {}
            try { if (copy) { copy.remove(); } } catch (ignoreCopy) {}
            src.enabled=true;src.selected=oldSelected;
            throw err;
        }
    });
}


// Source: src/core/uiSlicer.jsx
// Coordinates are always in source pixels. AE applies the source transform after masking.
function uiSliceSource() {
    var comp=getActiveComp(), selected=comp.selectedLayers, layer=selected[0];
    if (selected.length!==1 || layer.locked || !layer.enabled || layer.nullLayer || layer.adjustmentLayer) {
        throw new Error("Select one unlocked, visible screenshot layer.");
    }
    var item=layer.source;
    if (!item || !item.file || !item.file.exists || !item.mainSource || !item.mainSource.isStill ||
            !/\.(png|jpe?g|webp|bmp)$/i.test(item.file.name) || item.useProxy) {
        throw new Error("Select a local PNG, JPEG, WebP or BMP still without a proxy.");
    }
    if (layer.hasTrackMatte || layer.isTrackMatte || layer.property("ADBE Mask Parade").numProperties) {
        throw new Error("Use a screenshot without existing masks or track mattes.");
    }
    return {path:item.file.fsName,width:item.width,height:item.height,
        token:[comp.id,layer.id || layer.index,item.id,item.width,item.height,item.file.fsName].join("|")};
}

function uiSliceMask(layer,box,subtract) {
    var mask=layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    var shape=new Shape();
    shape.closed=true;
    shape.vertices=[[box[0],box[1]],[box[2],box[1]],[box[2],box[3]],[box[0],box[3]]];
    shape.inTangents=[[0,0],[0,0],[0,0],[0,0]];
    shape.outTangents=shape.inTangents;
    mask.name=subtract ? "Cutout" : "Element";
    mask.maskMode=subtract ? MaskMode.SUBTRACT : MaskMode.ADD;
    mask.property("ADBE Mask Shape").setValue(shape);
}

// Keep animated transforms untouched. Static 2D copies pivot around their own element.
function uiSlicePivot(layer,box) {
    if (layer.threeDLayer || layer.parent || layer.source.pixelAspect!==1 || layer.containingComp.pixelAspect!==1) { return; }
    var tr=layer.property("ADBE Transform Group"), a=tr.property("ADBE Anchor Point"), p=tr.property("ADBE Position");
    var s=tr.property("ADBE Scale"), r=tr.property("ADBE Rotate Z");
    if (!a || !p || !s || !r || p.dimensionsSeparated || a.numKeys || p.numKeys || s.numKeys || r.numKeys ||
            a.expressionEnabled || p.expressionEnabled || s.expressionEnabled || r.expressionEnabled) { return; }
    var x=(box[0]+box[2])/2, y=(box[1]+box[3])/2, angle=r.value*Math.PI/180;
    var dx=(x-a.value[0])*s.value[0]/100, dy=(y-a.value[1])*s.value[1]/100;
    var pos=p.value, anchor=a.value;
    pos[0]+=dx*Math.cos(angle)-dy*Math.sin(angle);
    pos[1]+=dx*Math.sin(angle)+dy*Math.cos(angle);
    anchor[0]=x;anchor[1]=y;
    a.setValue(anchor);p.setValue(pos);
}

function applyUiSlices(request) {
    return runAction("Split UI screenshot",function () {
        var info=uiSliceSource(), src=getActiveComp().selectedLayers[0], boxes=request.boxes;
        var i,j,b,other,layer,made=[],background;
        if (info.token!==request.token) { throw new Error("Selection changed. Scan the screenshot again."); }
        if (!boxes || !boxes.length || boxes.length>200) { throw new Error("Select 1–200 elements."); }
        for (i=0;i<boxes.length;i++) {
            b=boxes[i];
            if (!b || b.length!==4) { throw new Error("Invalid element bounds."); }
            for (j=0;j<4;j++) {
                if (typeof b[j]!=="number" || !isFinite(b[j])) { throw new Error("Invalid element coordinates."); }
            }
            if (b[0]<0 || b[1]<0 || b[2]>info.width || b[3]>info.height || b[2]<=b[0] || b[3]<=b[1]) {
                throw new Error("Element outside the screenshot.");
            }
        }
        // Smaller elements own shared pixels, so labels can move independently of a panel.
        boxes.sort(function (a,b) {return (a[2]-a[0])*(a[3]-a[1])-(b[2]-b[0])*(b[3]-b[1]);});
        try {
            if (request.background) {
                background=src.duplicate();made.push(background);
                background.name="UI / Background";
            }
            for (i=0;i<boxes.length;i++) {
                b=boxes[i];
                layer=src.duplicate();made.push(layer);
                layer.name="UI "+(i+1)+" / "+(b[2]-b[0])+" × "+(b[3]-b[1]);
                uiSliceMask(layer,b,false);
                for (j=0;j<i;j++) {
                    other=boxes[j];
                    if (other[0]<b[2] && other[2]>b[0] && other[1]<b[3] && other[3]>b[1]) {
                        uiSliceMask(layer,other,true);
                    }
                }
                uiSlicePivot(layer,b);
                if (background) { uiSliceMask(background,b,true); }
            }
            // AE inserts each duplicate immediately above the source. Keep the background
            // underneath all pieces so animated elements remain visible when moved.
            if (background) { background.moveBefore(src); }
            src.selected=false;
            src.enabled=false;
            for (i=0;i<made.length;i++) { made[i].selected=made[i]!==background; }
        } catch (error) {
            for (i=made.length-1;i>=0;i--) { try { made[i].remove(); } catch (ignored) {} }
            src.enabled=true;src.selected=true;
            throw error;
        }
        return {message:"Created "+boxes.length+" masked UI layers. The original is hidden. Undo once to restore."};
    });
}


// Source: src/core/filmTransitions.jsx
// The compact precomp plays the effect and its cue on the shared CUT clock.
// Invert that clock for the image layers so scene frames stay in sync with
// the underlying timeline, even after a trim or an off-center CUT.
function filmSourceClock(comp, overlay, limit) {
    var owner = "comp(" + JSON.stringify(comp.name) + ").layer(" + JSON.stringify(overlay.name) + ")";
    return transitionClock(owner) +
        "var phase = Math.max(0, Math.min(1, time / thisComp.duration));\n" +
        "var left = phase < 0.5, d = Math.abs(phase - 0.5);\n" +
        "var side = left ? cut-first : last-cut, r = side/(last-first);\n" +
        "var u = 2*d/(r+Math.sqrt(Math.max(0,r*r+4*(0.5-r)*d)));\n" +
        "var sampleTime = Math.max(0, Math.min(thisLayer.source.duration-thisComp.frameDuration, cut+(left ? -side : side)*u));\n" +
        (limit || "sampleTime") + ";";
}

function filmImage(sequence, scene, clock, name) {
    var image = sequence.layers.add(scene);
    image.name = name;
    if (image.hasAudio) { image.audioEnabled = false; }
    image.timeRemapEnabled = true;
    image.startTime = 0;
    image.inPoint = 0;
    image.outPoint = sequence.duration;
    transitionExpression(image.property("ADBE Time Remapping"), clock);
    return image;
}

function filmEffect(layer, id, label) {
    var group = layer.property("ADBE Effect Parade");
    if (!group.canAddProperty(id)) { throw new Error(label + " is unavailable in this version of After Effects."); }
    var effect = group.addProperty(id);
    effect.name = label;
    return effect;
}

function filmHold(prop, time, value) {
    prop.setValueAtTime(time, value);
    prop.setInterpolationTypeAtKey(prop.nearestKeyIndex(time), KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
}

// A small lateral separation of the red and blue highlights at the cut.
function filmFringe(sequence, scene, clock, sign, steps) {
    var layer = filmImage(sequence, scene, clock, sign < 0 ? "Red fringe" : "Blue fringe");
    var tint = filmEffect(layer, "ADBE Tint", "Highlight tint");
    var rgb = sign < 0 ? [1,0,0,1] : [0,0.32,1,1];
    tint.property("ADBE Tint-0002").setValue(rgb);
    layer.blendingMode = BlendingMode.SCREEN;
    var position = bcMotionProperty(layer, "ADBE Position"), center = position.value;
    var i, t;
    for (i = 0; i < steps.length; i++) {
        t = sequence.duration * i / 10;
        filmHold(position, t, [center[0]+sign*sequence.width*0.004*steps[i],center[1]]);
        filmHold(bcMotionProperty(layer, "ADBE Opacity"), t, 27 * steps[i]);
    }
}

function buildShutterBlur(sequence, scene, clock, peak) {
    var highlights = filmImage(sequence, scene, clock, "Shutter / Highlights");
    var group = highlights.property("ADBE Effect Parade"), fx, i, t;
    // Screen keeps dark areas clear even on hosts without the legacy keyer.
    highlights.blendingMode = BlendingMode.SCREEN;
    if (group.canAddProperty("ADBE Luma Key")) {
        fx = filmEffect(highlights, "ADBE Luma Key", "Luma Key");
        fx.property("ADBE Luma Key-0001").setValue(1);
        fx.property("ADBE Luma Key-0002").setValue(55);
    }
    fx = filmEffect(highlights, "ADBE Motion Blur", "Directional Blur");
    fx.property("ADBE Motion Blur-0001").setValue(0);
    var steps = [0,0.12,0.24,0.45,0.72,1,0.68,0.38,0.18,0.06,0];
    for (i = 0; i < steps.length; i++) {
        t = sequence.duration * i / 10;
        filmHold(fx.property("ADBE Motion Blur-0002"), t, peak * steps[i]);
        filmHold(bcMotionProperty(highlights,"ADBE Opacity"), t, 93 * Math.sqrt(steps[i]));
    }
    fx = filmEffect(highlights, "ADBE Channel Blur", "Chromatic fringe");
    fx.property("ADBE Channel Blur-0001").setValue(12);
    fx.property("ADBE Channel Blur-0003").setValue(3);
    fx = filmEffect(highlights, "ADBE Brightness & Contrast 2", "Highlight contrast");
    fx.property("ADBE Brightness & Contrast 2-0001").setValue(18);
    fx.property("ADBE Brightness & Contrast 2-0002").setValue(44);
    filmFringe(sequence, scene, clock, -1, steps);
    filmFringe(sequence, scene, clock, 1, steps);
}

function buildFilmBurn(sequence, scene, clock, noise) {
    var burn = filmImage(sequence, scene, clock, "Film / Negative");
    var mid = sequence.duration / 2, w = sequence.width, h = sequence.height;
    // Reverse the tonal palette: black becomes amber, highlights become deep red.
    var fx = filmEffect(burn, "ADBE Tritone", "Amber negative");
    fx.property("ADBE Tritone-0001").setValue([0.16,0.018,0.04,1]);
    fx.property("ADBE Tritone-0002").setValue([0.84,0.12,0.032,1]);
    fx.property("ADBE Tritone-0003").setValue([1,0.56,0.055,1]);
    filmEffect(burn, "ADBE Noise", "Film grain").property("ADBE Noise-0001").setValue(noise);
    burn.outPoint = mid;
    var leak = filmImage(sequence, scene, clock, "Film / Light leak");
    leak.blendingMode = BlendingMode.SCREEN;
    fx = filmEffect(leak, "ADBE Ramp", "Warm flare");
    fx.property("ADBE Ramp-0001").setValueAtTime(0, [w * 1.2,h * 0.06]);
    fx.property("ADBE Ramp-0001").setValueAtTime(mid, [w * 0.72,h * 0.22]);
    fx.property("ADBE Ramp-0002").setValue([1,0.86,0.49,1]);
    fx.property("ADBE Ramp-0003").setValue([w * 0.03,h * 0.96]);
    fx.property("ADBE Ramp-0004").setValue([0,0,0,1]);
    fx.property("ADBE Ramp-0005").setValue(2);
    var opacity = bcMotionProperty(leak,"ADBE Opacity");
    opacity.setValueAtTime(0, 3);
    opacity.setValueAtTime(mid * 2 / 3, 36);
    opacity.setValueAtTime(mid, 100);
    opacity.setValueAtTime(mid * 4 / 3, 8);
    opacity.setValueAtTime(sequence.duration, 0);
}

function buildFilmTransition(c, overlay, sequence, scene, preset, settings, imports, skipped, cut) {
    var clock = filmSourceClock(c, overlay);
    if (preset.id === "gridReveal") {
        buildGridReveal(c,overlay,sequence,scene,settings,cut);
    } else {
        filmImage(sequence, scene, clock, "Scene");
        if (preset.scan) { buildFilmScan(sequence,preset,settings.amount); }
        else if (preset.steps) { buildFrameCuts(sequence,scene,clock,preset,settings.amount); }
        else if (preset.id === "shutterBlur") { buildShutterBlur(sequence, scene, clock, settings.amount); }
        else { buildFilmBurn(sequence, scene, clock, settings.amount); }
    }
    if (settings.sound) {
        var cue = flashCue(preset.cue, settings.extensionRoot, imports, skipped);
        if (cue) {
            transitionSoundLayer(sequence,cue,0,sequence.duration);
        }
    }
}

// One editable slice per beat. The parent sequence maps the whole pattern to CUT.
function buildFrameCuts(sequence, scene, clock, preset, amount) {
    var w = sequence.width, h = sequence.height, f = sequence.frameDuration, strength = amount/100;
    var blocks = [0.67,0.11,0.44,0.81,0.25];
    var crops = [[0.45,-0.55,0.2],[1.4,0.4,-0.42],[2.5,-0.2,-0.55],
                 [1.7,0.25,0.6],[1.1,-0.65,-0.18],[0.42,0.28,0.35]];
    var i, image, mask, shape, x, zoom, crop, blur, fx, angle, invert, scale;
    for (i = 0; i < preset.frames; i++) {
        image = filmImage(sequence,scene,clock,preset.name + " / " + (i+1));
        image.inPoint = i*f;
        image.outPoint = (i+1)*f;
        if (preset.id === "flashBlock") {
            x = blocks[i]*w;
            mask = image.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            mask.maskMode = MaskMode.ADD;
            shape = new Shape();
            shape.vertices = [[x,0],[x+w*0.19,0],[x+w*0.19,h],[x,h]];
            shape.closed = true;
            shape.inTangents = [[0,0],[0,0],[0,0],[0,0]];
            shape.outTangents = shape.inTangents;
            mask.property("ADBE Mask Shape").setValue(shape);
            filmEffect(image,"ADBE Lumetri","Block exposure").property("ADBE Lumetri-0011").setValue(4*strength);
            continue;
        }
        if (preset.id === "invertStrobe") {
            blur = i < 3 ? 0.32 : 0;
            angle = 48;
            invert = i === 0 || i === 3;
            if (i === 2) { filmEffect(image,"ADBE Tint","Monochrome").property("ADBE Tint-0003").setValue(amount); }
        } else {
            crop = crops[i];
            zoom = 1+crop[0]*strength;
            scale = bcMotionProperty(image,"ADBE Scale");
            scale.setValue(scale.value.length === 3 ? [zoom*100,zoom*100,100] : [zoom*100,zoom*100]);
            bcMotionProperty(image,"ADBE Position").setValue([w*(1+crop[1]*(zoom-1))/2,h*(1+crop[2]*(zoom-1))/2]);
            blur = i === 1 || i === 3 ? 0.06 : 0;
            angle = i === 1 ? 65 : -45;
            invert = i === 0 || i === 4;
        }
        if (blur) {
            fx = filmEffect(image,"ADBE Motion Blur","Directional Blur");
            fx.property("ADBE Motion Blur-0001").setValue(angle);
            fx.property("ADBE Motion Blur-0002").setValue(Math.min(1000,Math.min(w,h)*blur*strength));
        }
        if (invert) { filmEffect(image,"ADBE Invert","Negative").property("ADBE Invert-0002").setValue(100-amount); }
    }
}

// Use native shapes for hard film-gate edges and a soft blue halo beneath.
function buildFilmScan(seq,preset,amount) {
    var frames=GoatFXTransitionData.scanFrames(preset.scan), w=seq.width, h=seq.height;
    var f=seq.frameDuration, size=Math.min(w,h), i,j,layer,band,halo,code;
    function expose(item) {
        item.inPoint=i*f;
        item.outPoint=(i+1)*f;
        item.blendingMode=BlendingMode.SCREEN;
        bcMotionProperty(item,"ADBE Opacity").setValue(amount);
    }
    for (i=0;i<frames.length;i++) {
        if (!frames[i].bands.length) { continue; }
        halo=gridSurface(seq,"Blue spill / "+(i+1));
        layer=gridSurface(seq,"Film gate / "+(i+1));
        expose(halo);
        expose(layer);
        for (j=0;j<frames[i].bands.length;j++) {
            band=frames[i].bands[j];
            gridRectangle(halo,w*band[0],h*band[1],w*band[2],h*band[3],[.18,.39,1,1]).setValue(90*band[4]);
            gridRectangle(layer,w*band[0],h*band[1],w*band[2],h*band[3],[.95,.99,1,1]).setValue(100*band[4]);
        }
        filmEffect(halo,"ADBE Gaussian Blur 2","Blue bloom").property("ADBE Gaussian Blur 2-0001").setValue(Math.min(400,size*.065));
        code=frames[i].code;
        if (code) {
            layer=seq.layers.addText("00A");
            layer.name="Film number / "+(i+1);
            expose(layer);
            layer.blendingMode=BlendingMode.NORMAL;
            var text=layer.property("ADBE Text Properties").property("ADBE Text Document"), doc=text.value;
            doc.fontSize=Math.max(1,Math.min(1296,size*.25));
            doc.applyFill=true;
            doc.applyStroke=false;
            doc.fillColor=[.08,.16,.42];
            text.setValue(doc);
            var bounds=layer.sourceRectAtTime(i*f,false);
            bcMotionProperty(layer,"ADBE Anchor Point").setValue([bounds.left+bounds.width/2,bounds.top+bounds.height/2]);
            bcMotionProperty(layer,"ADBE Position").setValue([w*code[0],h*code[1]]);
            bcMotionProperty(layer,"ADBE Opacity").setValue(amount*code[2]);
            filmEffect(layer,"ADBE Gaussian Blur 2","Soft print").property("ADBE Gaussian Blur 2-0001").setValue(Math.min(200,size*.023));
        }
    }
}


// Source: src/core/transitions.jsx
// Plan both sides before writing any native keys. No layer moves or trim changes.
function transitionTransform(layer, name, times, incoming, offset) {
    var prop = bcMotionProperty(layer, name);
    if (!prop || (name === "ADBE Position" && prop.dimensionsSeparated) || prop.numKeys || prop.expressionEnabled || prop.expression) {
        throw new Error(layer.name + ": choose an unanimated, combined " + name.substring(5) + " property.");
    }
    var base = prop.value, edge = 0;
    if (name === "ADBE Position") {
        var sign = incoming ? -1 : 1;
        edge = [base[0] + sign * offset[0], base[1] + sign * offset[1]];
    } else if (name === "ADBE Scale") {
        edge = base.slice(0);
        edge[0] *= 1.35;
        edge[1] *= 1.35;
    }
    return {layer:layer, name:name, times:times, values:incoming ? [edge, base] : [base, edge]};
}

function transitionEffect(layer, preset, times, incoming, pushBlur) {
    var dip = preset.id === "dip", id = dip ? "ADBE Tint" : "ADBE Gaussian Blur 2";
    var group = layer.property("ADBE Effect Parade"), name = "GOAT FX / " + preset.name;
    if (!group || !group.canAddProperty(id) || layer.effectsActive === false) {
        throw new Error(layer.name + ": enable effects and check that " + id + " is available.");
    }
    if (group.property(name)) { throw new Error(layer.name + ": undo or remove the existing " + name + " first."); }
    var peak = dip ? 100 : 45, params = [];
    if (dip) {
        params.push({key:id+"-0001", value:[0,0,0,1]});
        params.push({key:id+"-0002", value:[0,0,0,1]});
    } else {
        params.push({key:id+"-0003", value:true});
    }
    var values = incoming ? [peak,0] : [0,peak];
    if (preset.id === "push") { values = [0,pushBlur,0]; }
    params.push({key:id+(dip ? "-0003" : "-0001"), times:times, values:values});
    return {layer:layer, id:id, name:name, index:0, params:params};
}

function planPushFrame(c, a, b, preset, options, start, end, plans, effects) {
    var direction = GoatFXTransitionData.pushVector(options.direction);
    var offset = [direction[0] * c.width, direction[1] * c.height];
    var times = [start,end], fade;
    plans.push(transitionTransform(a, "ADBE Position", times, false, offset));
    plans.push(transitionTransform(b, "ADBE Position", times, true, offset));
    if (options.fadeIn) {
        fade = transitionTransform(b, "ADBE Opacity", times, true);
        fade.values[0] = fade.values[1] * (1 - options.fadeIn / 100);
        plans.push(fade);
    }
    if (options.blur) {
        times = [start, start + Math.floor((end - start) / (2 * c.frameDuration) + 0.0001) * c.frameDuration, end];
        effects.push(transitionEffect(a, preset, times, false, options.blur));
        effects.push(transitionEffect(b, preset, times, true, options.blur));
    }
}

// Remap only generated layers. Each side plays normally up to its boundary,
// then holds the nearest real frame while the other side is visible.
function transitionSide(wrapper, source, incoming, cut, frame) {
    var layer = wrapper.layers.add(source);
    layer.name = incoming ? "Incoming" : "Outgoing";
    layer.startTime = 0;
    layer.inPoint = 0;
    layer.outPoint = wrapper.duration;
    if (layer.hasAudio) { layer.audioEnabled = false; }
    layer.timeRemapEnabled = true;
    var remap = layer.property("ADBE Time Remapping");
    var edge = incoming ? cut : Math.max(0, cut - frame), i;
    remap.setValueAtTime(0, incoming ? edge : 0);
    remap.setValueAtTime(edge, edge);
    remap.setValueAtTime(wrapper.duration, incoming ? wrapper.duration : edge);
    for (i = 1; i <= remap.numKeys; i++) {
        remap.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
    }
    return layer;
}

function transitionExpression(prop, text) {
    if (!prop || !prop.canSetExpression) { throw new Error("This layer cannot link transition timing."); }
    prop.expression = text;
    prop.expressionEnabled = true;
    if (prop.expressionError) { throw new Error("Could not link transition timing: " + prop.expressionError); }
}

function transitionClock(owner) {
    return "var shot = " + owner + ";\n" +
        "var first = shot.inPoint, last = shot.outPoint, cut = (first + last) / 2;\n" +
        "try { var mark = shot.marker.key('CUT').time; if (mark > first && mark < last) cut = mark; } catch (missing) {}\n";
}

function linkTransitionTiming(c, layer, wrapper, plans, effects, sourceCut, sequence) {
    var owner = "thisLayer", i, j, fx, param, remap;
    if (wrapper) {
        // AE updates literal layer references on rename. Give each instance a
        // distinct name so successive pushes have independent controllers.
        owner = "comp(" + JSON.stringify(c.name) + ").layer(" + JSON.stringify(layer.name) + ")";
    }
    // Map the layer's edges to 0 and 1 and CUT to 0.5. The quadratic
    // correction has zero slope at CUT, so both sides cross at the same
    // speed (one cycle per layer duration) even after an asymmetric trim.
    var timing = transitionClock(owner) +
        "var span = last - first, before = time < cut;\n" +
        "var side = before ? cut - first : last - cut;\n" +
        "var u = Math.min(1, Math.abs(time - cut) / side);\n" +
        "var ratio = side / span;\n" +
        "var distance = u * (ratio + (0.5 - ratio) * u);\n";
    var curve = timing +
        "var a = key(1).time, b = key(numKeys).time;\n" +
        "var pivot = numKeys === 3 ? key(2).time : (a + b) / 2;\n" +
        "valueAtTime(pivot + 2 * distance * ((before ? a : b) - pivot));";
    if (sequence) {
        // Retime the entire strip, including its sound cues, from the same CUT curve.
        transitionExpression(layer.property("ADBE Time Remapping"), timing +
            "thisLayer.source.duration * (0.5 + (before ? -distance : distance));");
    } else if (!layer.adjustmentLayer) {
        // Dragging the entire overlay must also keep the scene in sync.
        transitionExpression(layer.property("ADBE Time Remapping"), "time;");
    }
    if (wrapper) {
        // The scene copy is sampled in main-comp time. Sliding the overlay
        // to realign CUT must not also slide the edit inside that copy.
        var origin = "var shot = " + owner + ", edit = " + sourceCut + ";\n" +
            "var coversEdit = shot.inPoint <= edit && edit < shot.outPoint;\n" +
            "var split = coversEdit ? edit : edit + shot.startTime;\n";
        for (i = 1; i <= 2; i++) {
            remap = wrapper.layer(i).property("ADBE Time Remapping");
            transitionExpression(remap, origin + (i === 1 ?
                "Math.min(thisComp.duration - thisComp.frameDuration, Math.max(time, split));" :
                "Math.max(0, Math.min(time, split - thisComp.frameDuration));"));
        }
    }
    for (i = 0; i < plans.length; i++) {
        transitionExpression(bcMotionProperty(plans[i].layer, plans[i].name), curve);
    }
    for (i = 0; i < effects.length; i++) {
        fx = effects[i];
        for (j = 0; j < fx.params.length; j++) {
            param = fx.params[j];
            if (param.times) {
                transitionExpression(fx.layer.property("ADBE Effect Parade").property(fx.index).property(param.key), curve);
            }
        }
    }
}

// Fit the sound once in local time. The outer CUT remap then drives audio and picture together.
function transitionSoundLayer(sequence, cue, start, duration) {
    var audio = sequence.layers.add(cue);
    try {
        audio.stretch = Math.max(1, Math.min(9900,100*duration/cue.duration));
        audio.startTime = start;
        audio.inPoint = start;
        audio.outPoint = start+duration;
        audio.audioEnabled = true;
        return audio;
    } catch (error) { audio.remove(); throw error; }
}

function transitionSoundComp(c, preset, options, duration, imports, skipped) {
    var seq, cue;
    if (!preset.soundLabel || !options.sound) { return null; }
    try {
        var asset = "transition-" + preset.id;
        if (preset.id === "push") {
            if (options.direction === "right") { asset += "-right"; }
            if (options.direction === "top" || options.direction === "bottom") { asset += "-vertical"; }
        }
        cue = flashSound(asset,options.extensionRoot,imports);
        if (!cue) { throw new Error("Missing audio"); }
        seq = app.project.items.addComp("GOAT FX / " + preset.name + " / Mix",c.width,c.height,c.pixelAspect,duration,c.frameRate);
        seq.parentFolder = c.parentFolder;
        transitionSoundLayer(seq,cue,0,duration);
        return seq;
    } catch (error) {
        if (seq) { seq.remove(); }
        if (imports.length && !imports[0].usedIn.length) { imports[0].remove(); imports.pop(); }
        skipped.push(preset.soundLabel);
        return null;
    }
}

// Direct edits have no visual overlay. Give their cue an independent trimmable CUT layer.
function directTransitionSound(c, preset, options, start, end, cut) {
    var imports = [], skipped = [], layer, seq = transitionSoundComp(c,preset,options,end-start,imports,skipped);
    if (seq) {
        try {
            layer = c.layers.add(seq);
            layer.name = "GOAT FX / " + preset.name + " / Sound";
            layer.startTime = start;
            layer.timeRemapEnabled = true;
            layer.inPoint = start;
            layer.outPoint = end;
            layer.audioEnabled = true;
            layer.property("ADBE Marker").setValueAtTime(cut,new MarkerValue("CUT"));
            linkTransitionTiming(c,layer,null,[],[],cut,seq);
            layer.selected = false;
            return "";
        } catch (error) {
            if (layer) { layer.remove(); }
            seq.remove();
        }
    }
    if (imports.length && !imports[0].usedIn.length) { imports[0].remove(); }
    return " Audio unavailable.";
}

// Presets supply native animation plans only. The shared application path
// owns source sampling, layer trims, CUT, timing expressions and rollback.
function planPlayheadPreset(preset, options, layer, windowTimes, plans, effects, wrapper) {
    var start = windowTimes[0], end = windowTimes[2], plan, shots;
    // Frame cuts are timed entirely by the sequence remap.
    if (preset.steps || preset.id === "gridReveal") { return; }
    if (preset.id === "push") {
        shots = wrapper;
        planPushFrame(shots, shots.layer(2), shots.layer(1), preset, options, start, end, plans, effects);
    } else if (preset.cue) {
        var mid = (start + end) / 2, width = (end - start) / preset.frames;
        effects.push({layer:layer,id:"ADBE Brightness & Contrast 2",name:"GOAT FX / Cut flash",index:0,
            params:[{key:"ADBE Brightness & Contrast 2-0001",times:[start,mid-width,mid,mid+width,end],
                values:[0,0,preset.id === "filmBurn" ? 88 : 40,0,0]}]});
    } else if (preset.id === "flashSlide") {
        var tail = Math.min(2 * layer.source.frameDuration, (end - start) / 4);
        plans.push({layer:layer, name:"ADBE Opacity", times:[start,start + tail,end - tail,end], values:[100,100,100,0]});
    } else if (preset.id === "dissolve") {
        plans.push(transitionTransform(wrapper.layer(1), "ADBE Opacity", [start,end], true));
    } else if (preset.id === "zoom") {
        plan = transitionTransform(layer, "ADBE Scale", windowTimes, false);
        plan.values.push(plan.values[0]);
        plans.push(plan);
    } else if (preset.id === "dip" || preset.id === "blur") {
        plan = transitionEffect(layer, preset, windowTimes, false);
        plan.params[plan.params.length - 1].values.push(0);
        effects.push(plan);
    } else {
        throw new Error("No animation plan for " + preset.name + ".");
    }
}

function applyPlayheadTransition(c, preset, options) {
    var frame = c.frameDuration, count = Math.round(c.duration / frame);
    var at = Math.max(0, Math.min(count - 1, Math.round(c.time / frame)));
    var size = Math.min(options.frames, count);
    var first = Math.max(0, Math.min(count - size, at - Math.floor(size / 2)));
    var start = first * frame, end = Math.min(c.duration, (first + size) * frame), cut = at * frame;
    var middle = Math.max(first + 1, Math.min(first + size - 1, at)) * frame;
    var original = c.selectedLayers, solo = false, i, source, wrapper, layer;
    var name = "GOAT FX / " + preset.name, plans = [], effects = [];
    var sequence, imports = [], skipped = [], settings;
    if (preset.source === "sequence") {
        settings = GoatFXTransitionData.sequenceSettings(preset, options);
        settings.extensionRoot = options.extensionRoot;
        if (size < options.frames) { throw new Error("Shorten the transition to fit the composition."); }
    }
    if (preset.source === "shots" || preset.cue || options.sound) {
        var suffix = 2;
        while (c.layers.byName(name)) { name = "GOAT FX / " + preset.name + " " + suffix++; }
    }
    if (size < 2) { throw new Error("Use a composition at least two frames long."); }
    for (i = 1; i <= c.numLayers; i++) {
        if (c.layer(i).solo) { solo = true; break; }
    }
    try {
        sequence = transitionSoundComp(c,preset,options,size*frame,imports,skipped);
        if (preset.source === "adjustment") {
            if (sequence) {
                source = sequence.layers.addSolid([1,1,1],name,c.width,c.height,c.pixelAspect,sequence.duration).source;
                layer = c.layers.add(sequence);
                layer.timeRemapEnabled = true;
            } else {
                layer = c.layers.addSolid([1,1,1], name, c.width, c.height, c.pixelAspect, c.duration);
                source = layer.source;
            }
            layer.adjustmentLayer = true;
        } else if (preset.source === "scene" || preset.source === "shots" || settings) {
            // Duplicate before adding the overlay so the scene never references itself.
            source = c.duplicate();
            source.name = name + " / Scene";
            if (preset.source === "shots") {
                wrapper = app.project.items.addComp(name, c.width, c.height, c.pixelAspect, c.duration, c.frameRate);
                wrapper.parentFolder = c.parentFolder;
                transitionSide(wrapper, source, false, cut, frame);
                transitionSide(wrapper, source, true, cut, frame);
            }
            if (settings) {
                sequence = app.project.items.addComp(name, c.width, c.height, c.pixelAspect, (preset.steps ? preset.frames : size) * frame, c.frameRate);
                sequence.parentFolder = c.parentFolder;
                if (preset.id === "flashSlide") { buildFlashSlide(sequence, source, start, settings, imports, skipped); }
            }
            layer = c.layers.add(sequence || wrapper || source);
            layer.timeRemapEnabled = true;
        } else {
            throw new Error("Unknown transition source for " + preset.name + ".");
        }
        layer.name = name;
        layer.startTime = sequence ? start : 0;
        layer.inPoint = start;
        layer.outPoint = end;
        layer.moveToBeginning();
        if (sequence && !settings && !layer.adjustmentLayer) {
            filmImage(sequence,wrapper || source,filmSourceClock(c,layer),"Scene");
        }
        if (preset.cue) { buildFilmTransition(c, layer, sequence, source, preset, settings, imports, skipped, cut); }
        if (layer.hasAudio) {
            layer.audioEnabled = !!(sequence && (!settings || (settings.sound && skipped.length < (preset.cue ? 1 : 2))));
        }
        if (solo) { layer.solo = true; }
        layer.property("ADBE Marker").setValueAtTime(cut, new MarkerValue("CUT"));
        planPlayheadPreset(preset, options, layer, [start,middle,end], plans, effects, wrapper);
        bcMotionCommit(plans, effects, [], wrapper || c, false);
        linkTransitionTiming(c, layer, wrapper, plans, effects, cut, sequence);
        for (i = 0; i < original.length; i++) { original[i].selected = false; }
        layer.selected = true;
        return {message:"Applied " + preset.name + " at the playhead · " + size + " frames. Undo once to restore." +
            (skipped.length ? " Audio unavailable: " + skipped.join(" and ") + "." : "")};
    } catch (error) {
        // Only resources created in this invocation can be removed.
        try { if (layer) { layer.remove(); } } catch (layerError) {}
        try { if (wrapper) { wrapper.remove(); } } catch (wrapperError) {}
        try { if (sequence) { sequence.remove(); } } catch (sequenceError) {}
        try { if (source) { source.remove(); } } catch (sourceError) {}
        for (i = imports.length - 1; i >= 0; i--) {
            try { if (!imports[i].usedIn.length) { imports[i].remove(); } } catch (audioError) {}
        }
        for (i = 0; i < original.length; i++) {
            try { original[i].selected = true; } catch (selectionError) {}
        }
        throw error;
    }
}

function applyBasicTransition(options) {
    return runAction("Apply Transition", function () {
        var preset = GoatFXTransitionData.validate(options), c = getActiveComp(), layers = c.selectedLayers;
        if (options.target !== "layers") { return applyPlayheadTransition(c, preset, options); }
        if (layers.length !== 2) { throw new Error("Select exactly two layers in the active composition."); }
        var a = layers[0], b = layers[1], i, layer;
        if (a.inPoint > b.inPoint || (a.inPoint === b.inPoint && a.index < b.index)) {
            a = layers[1]; b = layers[0];
        }
        for (i = 0; i < 2; i++) {
            layer = layers[i];
            bcMotionVisual(layer);
            if (layer.locked || !layer.enabled || layer.adjustmentLayer || layer.threeDLayer || layer.parent) {
                throw new Error(layer.name + ": use unlocked, visible, unparented 2D shots.");
            }
        }
        var frame = c.frameDuration, length = options.frames * frame, epsilon = frame / 1000;
        var overlap = a.outPoint - b.inPoint, incomingAbove = b.index < a.index;
        var start, end, cut, times, plans = [], effects = [];
        if (a.outPoint > b.outPoint + epsilon) { throw new Error("End the first shot before the second shot ends."); }
        if (preset.source === "shots") {
            if (overlap + epsilon < length) { throw new Error("Overlap the two layers by at least " + options.frames + " frames for " + preset.name + "."); }
            start = b.inPoint + Math.floor((overlap - length + epsilon) / (2 * frame)) * frame;
            end = start + length;
        } else {
            if (Math.abs(overlap) > epsilon) { throw new Error("Align the first layer’s end with the second layer’s start for " + preset.name + "."); }
            cut = b.inPoint;
            start = cut - Math.floor(options.frames / 2) * frame;
            end = start + length;
        }
        if (start < Math.max(0, a.inPoint) - epsilon || end > Math.min(c.duration, b.outPoint) + epsilon) {
            throw new Error("Shorten the duration or give both shots more room in the composition.");
        }
        if (preset.id === "dissolve") {
            // Fade only the upper shot to avoid darkening the midpoint.
            plans.push(transitionTransform(incomingAbove ? b : a, "ADBE Opacity", [start,end], incomingAbove));
        } else if (preset.id === "push") {
            planPushFrame(c, a, b, preset, options, start, end, plans, effects);
        } else {
            for (i = 0; i < 2; i++) {
                layer = i ? b : a;
                times = i ? [cut,end] : [start,cut];
                if (preset.id === "zoom") {
                    plans.push(transitionTransform(layer, "ADBE Scale", times, i === 1));
                } else {
                    effects.push(transitionEffect(layer, preset, times, i === 1));
                }
            }
        }
        bcMotionCommit(plans, effects, [], c, false);
        var note = options.sound ? directTransitionSound(c,preset,options,start,end,cut === undefined ? (start+end)/2 : cut) : "";
        return {message:"Applied " + preset.name + " · " + options.frames + " frames. Undo once to restore." + note};
    });
}


// Source: src/core/pixelScan.jsx
// The two precomps keep the source render separate from the refracted alpha rim.
function pixelScanNumber(value, low, high, label) {
    var n = Number(value);
    if (value === "" || !isFinite(n) || n < low || n > high) {
        throw new Error(label + " must be between " + low + " and " + high + ".");
    }
    return Math.round(n);
}

function pixelScanEffect(layer, id, settings) {
    var effects = layer.property("ADBE Effect Parade"), i, prop;
    if (!effects.canAddProperty(id)) { throw new Error("Required effect unavailable: " + id); }
    var fx = effects.addProperty(id);
    for (i = 0; i < settings.length; i += 2) {
        prop = fx.property(settings[i]);
        if (!prop) { throw new Error("Missing " + id + " parameter " + settings[i]); }
        try { prop.setValue(settings[i+1]); }
        catch (error) { throw new Error(id + " / " + prop.name + " (" + prop.matchName + ") — " + error.toString()); }
    }
    return fx;
}

// Fill can expose an extra numeric mask option before Color. Locate vector
// parameters by their native value type instead of assuming a panel position.
function pixelScanVector(fx, value) {
    var i, prop, type;
    for (i = 1; i <= fx.numProperties; i++) {
        prop = fx.property(i);
        type = prop.propertyValueType;
        if (value.length === 4 ? type === PropertyValueType.COLOR :
                (type === PropertyValueType.TwoD || type === PropertyValueType.TwoD_SPATIAL)) {
            prop.setValue(value);
            return;
        }
    }
    throw new Error("Missing " + (value.length === 4 ? "color" : "point") + " control in " + fx.matchName);
}

function pixelScanMatte(comp, source, o) {
    var matte = comp.layers.addShape(), w = comp.width, h = comp.height;
    matte.startTime = 0;
    matte.inPoint = 0;
    matte.outPoint = comp.duration;
    var body = matte.property("ADBE Root Vectors Group");
    var rect = body.addProperty("ADBE Vector Shape - Rect");
    rect.property("ADBE Vector Rect Size").setValue([w,h]);
    body.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue([1,1,1,1]);
    matte.name = "Pixel Scan / Sweep";
    var tr = matte.property("ADBE Transform Group"), pos = tr.property("ADBE Position");
    tr.property("ADBE Anchor Point").setValue([0,0]);
    var center = [w/2,h/2], off = [w/2,h/2];
    if (o.direction === "Left" || o.direction === "Right") { off[0] += o.direction === "Right" ? -w : w; }
    else { off[1] += o.direction === "Down" ? -h : h; }
    pos.setValueAtTime(0, o.out ? center : off);
    pos.setValueAtTime(comp.duration, o.out ? [w-off[0],h-off[1]] : center);
    // Leave Turbulent, Pin All and Low at their native defaults.
    pixelScanVector(pixelScanEffect(matte,"ADBE Turbulent Displace",[2,o.amount,3,25,5,10]),center);
    pixelScanEffect(matte,"ADBE Mosaic",[1,o.columns,2,o.rows,3,0]);
    source.setTrackMatte(matte,TrackMatteType.ALPHA);
    matte.enabled = false;
}

function pixelScanRim(comp, logo) {
    var bottom = comp.layers.add(logo), top = comp.layers.add(logo);
    bottom.startTime = 0;
    top.startTime = 0;
    bottom.inPoint = top.inPoint = 0;
    bottom.outPoint = top.outPoint = comp.duration;
    bottom.name = "White silhouette";
    top.name = "Alpha maximum";
    pixelScanVector(pixelScanEffect(bottom,"ADBE Fill",[]),[1,1,1,1]);
    pixelScanVector(pixelScanEffect(top,"ADBE Fill",[]),[1,1,1,1]);
    pixelScanEffect(top,"ADBE Minimax",[1,2,2,1,3,6,4,1]);
    bottom.setTrackMatte(top,TrackMatteType.ALPHA_INVERTED);
    top.enabled = false;
}

// AE represents checkboxes and popup menus as OneD. A popup cannot accept zero.
function pixelScanSwitch(prop) {
    return prop.propertyValueType === PropertyValueType.OneD &&
        (!prop.hasMin || prop.minValue === 0) && (!prop.hasMax || prop.maxValue === 1);
}

function pixelScanColor(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) { throw new Error("Choose a valid Pixel Scan color."); }
    return colorToRGB(parseInt(hex.substring(1),16)).concat([1]);
}

function pixelScanFinish(light, glow, palette) {
    // CC Glass includes a Surface group header before the bump source.
    var id = light.index, i, p, q, phase = 0, modify = false;
    var glass = pixelScanEffect(light,"CC Glass",[]);
    for (i = 1; i <= glass.numProperties; i++) {
        if (glass.property(i).propertyValueType === PropertyValueType.LAYER_INDEX) { break; }
    }
    glass.property(i).setValue(id);
    glass.property(i+1).setValue(4);
    glass.property(i+2).setValue(1);
    glass.property(i+3).setValue(-50);
    glass.property(i+4).setValue(200);
    pixelScanEffect(light,"ADBE Displacement Map",[1,id,2,1,3,100,4,2,5,0,6,1,7,0,8,1]);
    pixelScanEffect(light,"ADBE Displacement Map",[1,id,2,1,3,-200,4,2,5,0,6,1,7,0,8,1]);
    var color = pixelScanEffect(light,"APC Colorama",[]);
    // Find Add Phase before Mask Layer, then the paired Modify Alpha / Change Empty Pixels
    // switches. Palette controls and group markers can vary between host versions.
    for (i = 1; i < color.numProperties; i++) {
        p = color.property(i);
        if (!phase && p.propertyValueType === PropertyValueType.LAYER_INDEX) {
            p.setValue(id);
            phase = i;
        }
        // Skip Add Phase From, Add Mode and Phase Shift even if AE omits their ranges.
        if (!phase || i <= phase+3 || i+2 > color.numProperties || p.propertyValueType !== PropertyValueType.OneD) { continue; }
        q = color.property(i+1);
        if (pixelScanSwitch(q) && pixelScanSwitch(color.property(i+2)) &&
                (p.hasMax ? p.maxValue > 4 : color.property(i-1).propertyValueType !== PropertyValueType.OneD)) {
            q.setValue(0);
            color.property(i+2).setValue(0);
            modify = true;
            break;
        }
    }
    if (!phase || !modify) { throw new Error("Could not identify Colorama phase and alpha controls in this version of After Effects."); }
    // Map only the rim before both glows, preserving the original footage.
    var tint = pixelScanEffect(light,"ADBE Tritone",[1,palette.high,2,palette.mid,3,palette.low]);
    tint.name = "Pixel Scan Colors";
    tint.enabled = palette.enabled;
    pixelScanEffect(light,"ADBE Glo2",[2,60,3,80,4,glow/100]);
    pixelScanEffect(light,"ADBE Glo2",[2,60,3,200,4,glow/100]);
}

// Approximate a linear amplitude fade using editable stereo dB keyframes.
function pixelScanLevels(cue, mix, frameDuration) {
    var levels = cue.property("ADBE Audio Group").property("ADBE Audio Levels");
    var start = cue.inPoint, end = cue.outPoint;
    var unit = Math.min(frameDuration,(end-start)/Math.max(1,mix.fadeIn+mix.fadeOut));
    function stereo(fraction) {
        var gain = mix.volume*fraction/100;
        var db = gain > 0 ? Math.max(-96,20*Math.log(gain)/Math.LN10) : -96;
        return [db,db];
    }
    function ramp(time, span) {
        var steps = Math.min(8,Math.max(1,Math.round(Math.abs(span)/frameDuration))), j;
        for (j = 0; j <= steps; j++) {
            levels.setValueAtTime(time+span*j/steps,stereo(j/steps));
        }
    }
    if (!mix.fadeIn && !mix.fadeOut) { levels.setValue(stereo(1)); return; }
    if (mix.fadeIn) { ramp(start,mix.fadeIn*unit); }
    if (mix.fadeOut) { ramp(end,-mix.fadeOut*unit); }
}

// One independent sound layer per start time, even when multiple images scan together.
function pixelScanAudio(comp, windows, raw, mix, outputs) {
    var imports = [], sound, cue, starts = {}, i, start, duration, key, missed = false;
    try { sound = flashSound("pixel-scan-readout",raw.extensionRoot,imports); }
    catch (error) { return false; }
    if (!sound) { return false; }
    for (i = 0; i < windows.length; i++) {
        start = windows[i].start;
        duration = windows[i].duration;
        key = String(Math.round(start/comp.frameDuration));
        if (starts[key]) { continue; }
        cue = null;
        try {
            cue = outputs[i].source.layers.add(sound);
            cue.name = "Pixel Scan / Sound";
            cue.stretch = Math.max(1, Math.min(9900,100*duration/sound.duration));
            cue.startTime = 0;
            cue.inPoint = 0;
            cue.outPoint = duration;
            pixelScanLevels(cue,mix,comp.frameDuration);
            cue.audioEnabled = true;
            cue.selected = false;
            outputs[i].audioEnabled = true;
            starts[key] = true;
        } catch (error) {
            missed = true;
            if (cue) { try { cue.remove(); } catch (ignored) {} }
        }
    }
    for (i = imports.length-1; i >= 0; i--) {
        try { if (!imports[i].usedIn.length) { imports[i].remove(); } } catch (ignoredImport) {}
    }
    return !missed;
}

// Hide the source only on the unrevealed side of the scan. A separate effect
// leaves the original trim, audio, opacity keys and expressions intact.
function pixelScanVisibility(src, window, out, made) {
    var boundary = out ? window.start : window.end;
    if (out ? boundary <= src.inPoint : boundary >= src.outPoint) {
        src.enabled = false;
        return;
    }
    if (src.effectsActive === false) { throw new Error("Enable effects on " + src.name + " before applying Pixel Scan."); }
    var gate = pixelScanEffect(src,"ADBE Linear Wipe",[]);
    made.push(gate);
    gate.name = "Pixel Scan / Source visibility";
    var completion = gate.property(1);
    completion.setValueAtTime(src.inPoint,out ? 0 : 100);
    completion.setValueAtTime(boundary,out ? 100 : 0);
    completion.setInterpolationTypeAtKey(1,KeyframeInterpolationType.HOLD,KeyframeInterpolationType.HOLD);
}

function applyPixelScan(raw) {
    return runAction("Apply Pixel Scan", function () {
        var comp = getActiveComp(), layers = getSelectedLayers(comp), targets = [], made = [], outputs = [];
        var o = {
            palette:{
                enabled:raw.customColors === true,
                high:pixelScanColor(raw.high || "#dcff82"),
                mid:pixelScanColor(raw.mid || "#34eaff"),
                low:pixelScanColor(raw.low || "#6534ce")
            },
            frames:pixelScanNumber(raw.frames,1,600,"Duration"),
            amount:pixelScanNumber(raw.amount,0,1000,"Turbulence"),
            columns:pixelScanNumber(raw.columns,1,1000,"Horizontal blocks"),
            rows:pixelScanNumber(raw.rows,1,1000,"Vertical blocks"),
            glow:pixelScanNumber(raw.glow,0,500,"Glow"), out:raw.out, direction:raw.direction
        };
        var mix = raw.sound === true ? {
            volume:pixelScanNumber(raw.volume === undefined ? 100 : raw.volume,0,100,"Volume"),
            fadeIn:pixelScanNumber(raw.fadeIn === undefined ? 3 : raw.fadeIn,0,600,"Fade in"),
            fadeOut:pixelScanNumber(raw.fadeOut === undefined ? 6 : raw.fadeOut,0,600,"Fade out")
        } : null;
        var i, src, start, end, copy, index, logo, rim, base, light, inside, windows = [];
        if (!/^(Right|Left|Down|Up)$/.test(o.direction)) { throw new Error("Choose a scan direction."); }
        for (i = 0; i < layers.length; i++) {
            src = layers[i];
            if (!src.source || !src.hasVideo || src.nullLayer || src.adjustmentLayer || src.hasTrackMatte || src.isTrackMatte || !src.enabled) { continue; }
            if (!src.setTrackMatte) { throw new Error("Pixel Scan requires After Effects 23 or newer."); }
            start = raw.playhead ? comp.time : src.inPoint;
            end = Math.min(src.outPoint,comp.duration,start + o.frames*comp.frameDuration);
            if (start < src.inPoint || end-start < comp.frameDuration-0.000001) { continue; }
            windows.push({start:start,end:end,duration:end-start});
            targets.push(src);
        }
        if (!targets.length) { throw new Error("Select visible image or video layers without existing track mattes. Check the start time is inside the layer."); }
        try {
            for (i = 0; i < targets.length; i++) {
                src = targets[i];
                start = windows[i].start;
                end = windows[i].end;
                copy = src.duplicate();
                made.push(copy);
                if (copy.hasAudio) { copy.audioEnabled = false; }
                index = copy.index;
                logo = comp.layers.precompose([index],"Logo 1 · " + src.name,true);
                made.pop();
                made.push(logo);
                base = comp.layer(index);
                made.push(base);
                // Both generated comps use local zero for the first frame of the scan.
                inside = logo.layer(1);
                inside.startTime = inside.startTime - start;
                inside.inPoint = 0;
                inside.outPoint = windows[i].duration;
                logo.workAreaStart = 0;
                logo.workAreaDuration = windows[i].duration;
                logo.duration = windows[i].duration;
                base.startTime = start;
                base.inPoint = start;
                base.outPoint = end;
                pixelScanMatte(logo,inside,o);
                rim = app.project.items.addComp("Logo 2 · " + src.name,comp.width,comp.height,comp.pixelAspect,windows[i].duration,comp.frameRate);
                made.push(rim);
                pixelScanRim(rim,logo);
                light = comp.layers.add(rim);
                made.push(light);
                light.moveBefore(base);
                light.startTime = start;
                light.inPoint = start;
                light.outPoint = end;
                pixelScanFinish(light,o.glow,o.palette);
                outputs.push(light);
            }
            for (i = 0; i < targets.length; i++) {
                pixelScanVisibility(targets[i],windows[i],o.out,made);
                targets[i].selected = false;
                outputs[i].selected = true;
            }
        } catch (error) {
            for (i = made.length-1; i >= 0; i--) { try { made[i].remove(); } catch (ignored) {} }
            for (i = 0; i < targets.length; i++) { targets[i].enabled = true; targets[i].selected = true; }
            throw error;
        }
        var silent = mix && mix.volume > 0 && !pixelScanAudio(comp,windows,raw,mix,outputs);
        return {message:"Pixel Scan applied to " + targets.length + " layer(s). Edit Sweep in Logo 1 and the effects on Logo 2." +
            (silent ? " Scan sound unavailable for one or more layers." : "") +
            (targets.length < layers.length ? " Skipped " + (layers.length-targets.length) + " incompatible layer(s)." : "")};
    });
}


// Source: src/lib/font-pairing-data.js
/* Shared typography recipes. Sizes are relative to a 1920px composition. */
var GoatFXFontPairingData = (function () {
    var catalog = [
        {id:"compressed", name:"Compressed Contrast", lines:[
            {text:"COLLVETICA HEAVY COMPRESSED", font:"Coolvetica-HeavyComp", label:"Coolvetica Heavy Compressed", size:235, tracking:0, color:[0.8,0,0]},
            {text:"POPPINS LIGHT", font:"Poppins-Light", label:"Poppins Light", size:66, tracking:320, color:[0,0,0]}], leading:90},
        {id:"headliner", name:"Headline Authority", lines:[
            {text:"SF PRO DISPLAY BLACK", font:"SFProDisplay-Black", label:"SF Pro Display Black", size:54, tracking:-35, color:[0,0,0]},
            {text:"HEADLINER FONT", font:"HeadlinerNo.45", label:"Headliner No.45", size:400, tracking:0, color:[0.8,0,0]}], leading:390},
        {id:"editorial", name:"Editorial Classic", lines:[
            {text:"Playfair Display", font:"PlayfairDisplayRoman-Regular", label:"Playfair Display Regular", size:235, tracking:-65, color:[0.8,0,0]},
            {text:"Gilroy Light", font:"Gilroy-Light", label:"Gilroy Light", size:86, tracking:-40, color:[0,0,0]}], leading:115},
        {id:"poster", name:"Poster Precision", lines:[
            {text:"BEBAS NEUE", font:"BebasNeue-Regular", label:"Bebas Neue Regular", size:290, tracking:10, color:[0.08,0.24,0.2]},
            {text:"INTER REGULAR", font:"Inter-Regular", label:"Inter Regular", size:58, tracking:240, color:[0.12,0.16,0.15]}], leading:150, baselines:[550,700]},
        {id:"modern-serif", name:"Modern Serif", lines:[
            {text:"DM Serif Display", font:"DMSerifDisplay-Regular", label:"DM Serif Display Regular", size:185, tracking:-20, color:[0.48,0.16,0.12]},
            {text:"MONTSERRAT MEDIUM", font:"Montserrat-Medium", label:"Montserrat Medium", size:52, tracking:180, color:[0.12,0.16,0.15]}], leading:145, baselines:[530,675]},
        {id:"literary", name:"Literary Contrast", lines:[
            {text:"Abril Fatface", font:"AbrilFatface-Regular", label:"Abril Fatface Regular", size:215, tracking:-20, color:[0.18,0.18,0.32]},
            {text:"Lora Regular", font:"Lora-Regular", label:"Lora Regular", size:78, tracking:35, color:[0.16,0.16,0.2]}], leading:150, baselines:[530,680]},
        {id:"geometric", name:"Geometric Signal", lines:[
            {text:"SPACE GROTESK", font:"SpaceGrotesk-Bold", label:"Space Grotesk Bold", size:170, tracking:-35, color:[0.08,0.25,0.38]},
            {text:"POPPINS REGULAR", font:"Poppins-Regular", label:"Poppins Regular", size:56, tracking:180, color:[0.12,0.16,0.2]}], leading:145, baselines:[530,675]},
        {id:"studio", name:"Studio Display", lines:[
            {text:"Clash Display", font:"ClashDisplay-Semibold", label:"Clash Display Semibold", size:215, tracking:-30, color:[0.42,0.16,0.25]},
            {text:"SATOSHI REGULAR", font:"Satoshi-Regular", label:"Satoshi Regular", size:58, tracking:220, color:[0.16,0.12,0.15]}], leading:150, baselines:[530,680]},
        {id:"bubble-trouble", name:"Bubble Trouble", lines:[
            {text:"GOOD MOOD", font:"Modak", label:"Modak Regular", size:290, tracking:0, color:[0.75,0.12,0.35]},
            {text:"a little weird, a lot of fun", font:"Kalam-Regular", label:"Kalam Regular", size:92, tracking:10, color:[0.24,0.15,0.42]}], leading:170, baselines:[535,705]},
        {id:"disco-doodle", name:"Disco Doodle", lines:[
            {text:"STAY WEIRD", font:"Matemasie-Regular", label:"Matemasie Regular", size:220, tracking:-10, color:[0.3,0.16,0.65]},
            {text:"MAKE SOME HAPPY NOISE", font:"SpaceGrotesk-Bold", label:"Space Grotesk Bold", size:62, tracking:140, color:[0.76,0.24,0.06]}], leading:170, baselines:[530,700]},
        {id:"sugar-rush", name:"Sugar Rush", lines:[
            {text:"Sweet & Wild", font:"Lobster-Regular", label:"Lobster Regular", size:250, tracking:0, color:[0.79,0.15,0.15]},
            {text:"A LITTLE EXTRA, ALWAYS", font:"Poppins-Regular", label:"Poppins Regular", size:58, tracking:180, color:[0.1,0.35,0.35]}], leading:180, baselines:[530,710]},
        {id:"comic-voltage", name:"Comic Voltage", lines:[
            {text:"SMALL WORDS. BIG ENERGY.", font:"Kalam-Regular", label:"Kalam Regular", size:74, tracking:20, color:[0.2,0.18,0.4]},
            {text:"OH, SNAP!", font:"Bangers-Regular", label:"Bangers Regular", size:350, tracking:10, color:[0.82,0.27,0.04]}], leading:355, baselines:[340,695]},
        {id:"storm-signal", name:"Storm Signal", lines:[
            {text:"LOUDER", font:"RubikStorm-Regular", label:"Rubik Storm Regular", size:305, tracking:0, color:[0.12,0.26,0.58]},
            {text:"BREAK THE QUIET", font:"Montserrat-Medium", label:"Montserrat Medium", size:62, tracking:260, color:[0.7,0.16,0.3]}], leading:165, baselines:[555,720]},
        {id:"pixel-romance", name:"Pixel Romance", lines:[
            {text:"DIGITAL HEART / ANALOG SOUL", font:"Inter-Regular", label:"Inter Regular", size:52, tracking:130, color:[0.1,0.3,0.25]},
            {text:"Soft Glitch", font:"Redaction70-Italic", label:"Redaction 70 Italic", size:270, tracking:-15, color:[0.65,0.16,0.42]}], leading:290, baselines:[345,635]},
        {id:"future-funk", name:"Future Funk", lines:[
            {text:"NEXT LEVEL", font:"Sarpanch-Black", label:"Sarpanch Black", size:220, tracking:-20, color:[0.12,0.38,0.26]},
            {text:"LESS ORDINARY. MORE YOU.", font:"Satoshi-Regular", label:"Satoshi Regular", size:58, tracking:150, color:[0.32,0.19,0.58]}], leading:170, baselines:[535,705]}
    ];
    function find(id) { for(var i=0;i<catalog.length;i++){if(catalog[i].id===id)return catalog[i];}return null; }
    return {catalog:catalog, find:find};
}());
if(typeof module!=="undefined" && module.exports)module.exports=GoatFXFontPairingData;


// Source: src/core/fontPairings.jsx
/* One point-text layer, with native character styles for each line. */
function bcPairFont(name) {
    if (!app.fonts || !app.fonts.getFontsByPostScriptName) { return null; }
    var faces = app.fonts.getFontsByPostScriptName(name), i;
    for(i=0;faces && i<faces.length;i++) { if(faces[i].postScriptName===name && !faces[i].isSubstitute)return faces[i]; }
    return null;
}
function bcPairContext() {
    var result=[], catalog=GoatFXFontPairingData.catalog, i,j,missing;
    for(i=0;i<catalog.length;i++) { missing=[];for(j=0;j<catalog[i].lines.length;j++){if(!bcPairFont(catalog[i].lines[j].font))missing.push(catalog[i].lines[j].label);}result.push({id:catalog[i].id,missing:missing}); }
    return result;
}
// Match native 2D/3D property dimensions instead of assuming three components.
function bcPairVector(property, x, y, z) {
    var value=property.value, result=[x,y];
    if(value.length>2)result.push(z);
    property.setValue(result);
}
function bcPairCreate(id) {
    return runAction("Create Font Pairing", function () {
        var comp=getActiveComp();if(!comp)return null;
        var recipe=GoatFXFontPairingData.find(id),fonts=[],missing=[],i,line,layer=null;
        if(!recipe)throw new Error("Unknown font pairing.");
        for(i=0;i<recipe.lines.length;i++){fonts[i]=bcPairFont(recipe.lines[i].font);if(!fonts[i])missing.push(recipe.lines[i].label);}
        if(missing.length)throw new Error("Install these exact fonts, then restart After Effects: "+missing.join(", ")+". No substitute fonts were applied.");
        var text=recipe.lines[0].text+"\r"+recipe.lines[1].text, doc=new TextDocument(text);
        if(!doc.characterRange)throw new Error("Font Pairings requires After Effects 24.3 or newer for mixed fonts on one text layer.");
        try {
            // CharacterRange setters require a TextDocument retrieved from a layer.
            layer=comp.layers.addText(text);layer.name="Font Pairing / "+recipe.name;
            var source=layer.property("ADBE Text Properties").property("ADBE Text Document");
            doc=source.value;
            var factor=Math.min(comp.width/1920,comp.height/1080),start=0,end,range;
            doc.justification=ParagraphJustification.CENTER_JUSTIFY;
            doc.applyFill=true;doc.applyStroke=false;doc.fauxBold=false;doc.fauxItalic=false;
            doc.autoLeading=false;doc.leading=recipe.leading*factor;
            source.setValue(doc);
            for(i=0;i<recipe.lines.length;i++){
                // Commit each run and reacquire the native document before the next edit.
                // Include the paragraph break so typing at the first line end inherits its style.
                doc=source.value;line=recipe.lines[i];
                end=start+line.text.length+(i<recipe.lines.length-1?1:0);
                range=doc.characterRange(start,end);
                range.fontSize=line.size*factor;range.tracking=line.tracking;
                range.fillColor=line.color;range.applyStroke=false;range.fauxBold=false;range.fauxItalic=false;
                // Use the native PostScript-name setter, after all other character changes.
                range.font=fonts[i].postScriptName;
                source.setValue(doc);
                start=end;
            }
            var read=source.value;start=0;
            for(i=0;i<recipe.lines.length;i++){line=recipe.lines[i];if(read.characterRange(start,start+line.text.length).font!==fonts[i].postScriptName)throw new Error("After Effects substituted "+line.label+". Check that the exact font is enabled.");start+=line.text.length+1;}
            layer.inPoint=comp.time;layer.outPoint=comp.duration;layer.label=9;
            // Fit the reference layout to the active frame while preserving type proportions.
            var rect=layer.sourceRectAtTime(comp.time,false),scale=Math.min(1,comp.width*.84/Math.max(1,rect.width),comp.height*.7/Math.max(1,rect.height));
            var transform=layer.property("ADBE Transform Group");
            bcPairVector(transform.property("ADBE Anchor Point"),rect.left+rect.width/2,rect.top+rect.height/2,0);
            bcPairVector(transform.property("ADBE Position"),comp.width/2,comp.height/2,0);
            bcPairVector(transform.property("ADBE Scale"),scale*100,scale*100,100);
            for(i=1;i<=comp.numLayers;i++)comp.layer(i).selected=false;
            layer.selected=true;
            return {message:"Created "+recipe.name+" — both fonts on one editable text layer. Select only the line you want to replace to preserve the other font."};
        } catch(error){if(layer){try{layer.remove();}catch(cleanup){}}throw error;}
    });
}


// Source: src/core/youtube.jsx
// Project context is rechecked after the asynchronous download, before importing.
function bcYoutubeContext() {
    if (!app.project || !app.project.file) { throw new Error("Save your After Effects project before downloading."); }
    return {projectPath: app.project.file.fsName, folder: app.project.file.parent.fsName};
}
function bcYoutubeFitLayer(layer, item, comp) {
    if (!item.hasVideo || !(item.width > 0) || !(item.height > 0)) { return; }
    var sourceAspect = item.pixelAspect > 0 ? item.pixelAspect : 1;
    var compAspect = comp.pixelAspect > 0 ? comp.pixelAspect : 1;
    var scale = 100 * Math.min(comp.width * compAspect / (item.width * sourceAspect), comp.height / item.height);
    var transform = layer.property("ADBE Transform Group");
    var anchor = transform.property("ADBE Anchor Point"), position = transform.property("ADBE Position");
    var size = transform.property("ADBE Scale");
    anchor.setValue(anchor.value.length === 3 ? [item.width / 2, item.height / 2, 0] : [item.width / 2, item.height / 2]);
    position.setValue(position.value.length === 3 ? [comp.width / 2, comp.height / 2, 0] : [comp.width / 2, comp.height / 2]);
    size.setValue(size.value.length === 3 ? [scale, scale, scale] : [scale, scale]);
}
function bcYoutubeImport(args) {
    return runAction("Add Video Download", function () {
        var context = bcYoutubeContext();
        if (context.projectPath !== args.projectPath) { throw new Error("The active project changed. Your download is saved at: " + args.path + ". Import it into the intended project manually."); }
        var file = new File(args.path);
        if (!file.exists || !/\.(mp4|mp3)$/i.test(file.name)) { throw new Error("The downloaded MP4 or MP3 file could not be found."); }
        var comp = app.project.activeItem instanceof CompItem ? app.project.activeItem : null;
        var time = comp ? comp.time : 0, bin = null, i, item, layer;
        for (i = 1; i <= app.project.numItems; i++) {
            item = app.project.item(i);
            if (item instanceof FolderItem && item.name === "GOAT FX" && item.parentFolder === app.project.rootFolder) { bin = item; break; }
        }
        item = app.project.importFile(new ImportOptions(file));
        if (!bin) { bin = app.project.items.addFolder("GOAT FX"); }
        item.parentFolder = bin;
        if (comp) {
            layer = comp.layers.add(item);
            layer.startTime = time;
            bcYoutubeFitLayer(layer, item, comp);
            for (i = 1; i <= comp.numLayers; i++) { if (!comp.layer(i).locked) { comp.layer(i).selected = false; } }
            layer.selected = true;
        }
        return {message: comp ? "Imported to " + comp.name + " at " + time + " seconds." : "Imported into the GOAT FX project bin. No active composition; no timeline layer added."};
    });
}


// Source: src/core/clipDrop.jsx
function clipContext(a) {
    return runAction("ClipDrop", function () {
        var p = app.project, i, item, high = 0, pick = 0;
        if (a.action === "Swap") {
            // Snapshot Project selection before bringing the timeline viewer forward.
            var selected = p.selection;
            for (i = 0; i < selected.length; i++) {
                if (selected[i] instanceof FootageItem) {
                    if (pick) { throw new Error("Select one image or video in the Project panel."); }
                    pick = clipMedia(selected[i]).id;
                }
            }
            if (!(p.activeItem instanceof CompItem) && app.activeViewer &&
                app.activeViewer.type === ViewerType.VIEWER_COMPOSITION) { app.activeViewer.setActive(); }
        }
        var comp = getActiveComp();
        if (a.save && !p.file) {
            if (comp.id !== a.comp || !p.saveWithDialog() || !p.file) { return null; }
        }
        function scan(name) {
            var m = /^CopyPista_(\d+)(?:\.|$)/i.exec(name);
            if (m) { high = Math.max(high, Number(m[1])); }
        }
        for (i = 1; i <= p.numItems; i++) {
            item = p.item(i);
            scan(item.name);
            if (item instanceof FootageItem && item.file) { scan(item.file.name); }
        }
        var context = {project:p.file ? p.file.fsName : "", highest:high, comp:comp.id, time:comp.time};
        if (a.action && a.action !== "Paste") {
            var layer = clipLayer(comp), source = clipSource(layer.source, a.action);
            if (a.action === "Swap") {
                if (!p.file && (!p.saveWithDialog() || !p.file)) { return null; }
                context.project = p.file.fsName;
                context.pick = pick;
            }
            context.layer = layer.id;
            context.source = layer.source.id;
            context.path = source.file.fsName;
        }
        return context;
    }, {undo:false});
}

function clipImport(path) {
    var file = new File(path), project = app.project.file;
    if (!project || !file.exists || !/^CopyPista_\d{4,}\.png$/.test(file.name) ||
        file.parent.fsName !== project.parent.fsName + "/CopyPista") { throw new Error("Check CopyPista file."); }
    var options = new ImportOptions(file);
    options.sequence = false;
    options.importAs = ImportAsType.FOOTAGE;
    return app.project.importFile(options);
}

function clipApply(a) {
    return runAction("ClipDrop", function () {
        var comp = getActiveComp(), c = a.context, layer, bounds, transform;
        if (comp.id !== c.comp || (app.project.file ? app.project.file.fsName : "") !== c.project) {
            throw new Error("Project or comp changed.");
        }
        if (a.action !== "Paste") {
            layer = clipLayer(comp);
            if (layer.id !== c.layer || layer.source.id !== c.source || clipSource(layer.source, a.action).file.fsName !== c.path) {
                throw new Error("Selection changed.");
            }
            return clipChange(a, layer);
        }
        if (c.time < 0 || c.time >= comp.duration) { throw new Error("Move inside the comp."); }
        if (a.file) {
            layer = comp.layers.add(clipImport(a.file));
            bounds = {left:0, top:0, width:layer.width, height:layer.height};
        } else {
            if (!a.text) { throw new Error("Copy an image or text."); }
            layer = comp.layers.addText(a.text);
            applyLabel(layer, "text");
            bounds = layer.sourceRectAtTime(c.time, false);
        }
        layer.moveToBeginning();
        layer.startTime = c.time;
        layer.outPoint = comp.duration;
        layer.inPoint = c.time;
        transform = layer.property("ADBE Transform Group");
        transform.property("ADBE Anchor Point").setValue([bounds.left + bounds.width / 2, bounds.top + bounds.height / 2]);
        transform.property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        if (a.file) {
            var scale = clipScale(comp, layer.width, layer.height, a.size);
            transform.property("ADBE Scale").setValue([scale, scale]);
        }
        return true;
    });
}

function clipScale(comp, width, height, size) {
    if (size === "Center") { return 100; }
    return (size === "Fit" ? 100 : 90) * Math.min(comp.width * comp.pixelAspect / width, comp.height / height);
}

function clipLayer(comp) {
    var layers = comp.selectedLayers;
    if (layers.length !== 1 || !layers[0].source) { throw new Error("Select one footage layer."); }
    if (layers[0].locked) { throw new Error("Unlock the footage layer."); }
    return layers[0];
}

// Keep the existing pixel coordinate system for masks, effects and animated anchors.
function clipCanvas(old, image, layer) {
    if (old.width === image.width && old.height === image.height && old.pixelAspect === image.pixelAspect) {
        return image;
    }
    var comp = layer.containingComp;
    var span = Math.abs(layer.outPoint - layer.startTime) * 100 / Math.abs(layer.stretch || 100);
    var duration = Math.min(10800, Math.max(comp.duration, span + comp.frameDuration, image.duration || 0));
    var canvas = app.project.items.addComp("ClipDrop · " + image.name, old.width, old.height,
        old.pixelAspect, duration, comp.frameRate);
    canvas.comment = "ClipDrop canvas";
    var inner = canvas.layers.add(image);
    inner.startTime = 0;
    inner.inPoint = 0;
    // Fit the frame without stretching playback or extending a movie past its end.
    inner.outPoint = image.mainSource.isStill ? canvas.duration : Math.min(image.duration, canvas.duration);
    var transform = inner.property("ADBE Transform Group");
    var scale = clipScale(canvas, image.width * image.pixelAspect, image.height, "Fit");
    transform.property("ADBE Scale").setValue([scale, scale]);
    transform.property("ADBE Position").setValue([canvas.width / 2, canvas.height / 2]);
    return canvas;
}

function clipSource(item, action) {
    return action === "Swap" ? clipMedia(item) : clipStill(item);
}

function clipStill(item) {
    item = clipMedia(item);
    if (!item.mainSource.isStill) { throw new Error("Choose a still image."); }
    return item;
}

function clipMedia(item) {
    if (item instanceof CompItem && item.comment === "ClipDrop canvas" && item.numLayers === 1) {
        item = item.layer(1).source;
    }
    if (!(item instanceof FootageItem) || !item.file || !item.hasVideo || item.footageMissing) {
        throw new Error("Choose an available image or video file.");
    }
    return item;
}

function clipItem(id, optional) {
    var p = app.project, i;
    for (i = 1; i <= p.numItems; i++) {
        if (p.item(i).id === id) { return p.item(i); }
    }
    if (optional) { return null; }
    throw new Error("Source missing from project.");
}

function clipChange(a, layer) {
    var old = layer.source, image = clipSource(old, a.action), next, match;
    if (a.action === "Swap") {
        next = clipSwap(layer, a.context);
    } else if (a.action === "Restore") {
        match = /^ClipDrop original (\d+)$/.exec(image.comment);
        if (!match) { throw new Error("No original to restore."); }
        next = clipItem(Number(match[1]));
        clipStill(next);
    } else if (a.action === "Replace") {
        next = clipCanvas(old, clipImport(a.file), layer);
    } else if (a.action === "Remove BG") {
        next = clipImport(a.file);
        // Only annotate our newly imported Project item. Leave timeline comments intact.
        next.comment = "ClipDrop original " + old.id;
        next = clipCanvas(old, next, layer);
    } else { throw new Error("Unknown ClipDrop action."); }
    if (next.width !== old.width || next.height !== old.height || next.pixelAspect !== old.pixelAspect) {
        throw new Error("Image dimensions changed.");
    }
    var first = layer.inPoint, last = layer.outPoint, start = layer.startTime;
    layer.replaceSource(next, false);
    if (layer.startTime !== start) { layer.startTime = start; }
    if (layer.outPoint !== last) { layer.outPoint = last; }
    if (layer.inPoint !== first) { layer.inPoint = first; }
    return true;
}

// Store both endpoints so Undo and reopening derive direction from the actual source.
function clipSwap(layer, context) {
    var path = context.project, hash = 0, i, old = layer.source, pick = context.pick;
    for (i = 0; i < path.length; i++) { hash = (hash * 31 + path.charCodeAt(i)) | 0; }
    var key = "ClipDrop." + hash + "." + context.comp + "." + layer.id;
    var pair = JSON.parse(loadSetting(key, "null")), other, target;
    if (pair && pair.path === path && (old.id === pair.a || old.id === pair.b) &&
        (!pick || pick === pair.left || pick === pair.right)) {
        other = clipItem(old.id === pair.a ? pair.b : pair.a, true);
        if (other) {
            if (clipMedia(other).id !== (old.id === pair.a ? pair.right : pair.left)) {
                throw new Error("Swap source changed.");
            }
            return other;
        }
        // Undo can remove a canvas created by the first swap but leave the preferences.
        if (!pick && old.id === pair.a) { pick = pair.right; }
    }
    if (!pick || pick === clipMedia(old).id) { throw new Error("Select another image or video in the Project panel."); }
    target = clipMedia(clipItem(pick));
    other = clipCanvas(old, target, layer);
    pair = {path:path, a:old.id, b:other.id, left:clipMedia(old).id, right:target.id};
    if (!saveSetting(key, JSON.stringify(pair))) { throw new Error("Can't remember Swap."); }
    return other;
}


// Source: src/lib/motion-data.js
/* Shared ES3 motion definitions: normalized offsets are used by AE and Canvas. */
var GoatFXMotionData = (function () {
    var categories=['Slide In','Pop In','Zoom','Drop & Bounce','Rotate','Fade & Reveal','Spring & Elastic','Swing','Glitch & Distortion','Cinematic'];
    // name, x/y travel, initial scale multiplier, Z angle, curve, treatment, X/Y angle, loopable
    var rows=[
        [['Slide From Top',0,-1,1,0,'smooth'],['Slide From Bottom',0,1,1,0,'smooth'],['Slide From Left',-1,0,1,0,'smooth'],['Slide From Right',1,0,1,0,'smooth'],['Diagonal Slide',-1,1,1,0,'smooth'],['Slide + Fade',-0.65,0,1,0,'smooth','fade'],['Slide + Blur',1,0,1,0,'swift','blur'],['Smooth Overshoot',-1,0,1,0,'back']],
        [['Soft Pop',0,0,.7,0,'smooth','fade'],['Elastic Pop',0,0,.25,0,'elastic','fade'],['Overshoot Pop',0,0,.2,0,'back','fade'],['Back Pop',0,0,.5,0,'anticipate','fade'],['Quick Pop',0,0,.1,0,'swift','fade'],['3D Pop',0,0,.3,0,'back','fade',65,0],['Blur Pop',0,0,.45,0,'smooth','blur'],['Micro Pop',0,0,.9,0,'back','fade']],
        [['Zoom In',0,0,.5,0,'smooth','fade'],['Zoom Out',0,0,1.65,0,'smooth','fade'],['Punch Zoom',0,0,2.2,0,'swift','blur'],['Soft Zoom',0,0,.85,0,'soft','fade'],['Zoom + Blur',0,0,.3,0,'smooth','blur'],['Zoom Bounce',0,0,.45,0,'bounce','fade'],['Zoom Through',0,0,3,0,'swift','blur'],['Zoom + Fade',0,0,1.25,0,'soft','fade']],
        [['Drop Down',0,-1,1,0,'gravity','fade'],['Drop + Bounce',0,-1,1,0,'bounce','fade'],['Heavy Drop',0,-1.4,1,-4,'heavy','fade'],['Soft Landing',0,-.6,1,0,'soft','fade'],['Drop + Squash',0,-1,1,0,'bounce','squash'],['Drop + Rotation',0,-1,1,-35,'back','fade'],['Gravity Bounce',0,-1.3,1,0,'gravityBounce','fade'],['Double Bounce',0,-1,1,0,'double','fade']],
        [['Rotate Clockwise',0,0,1,-90,'smooth','fade'],['Rotate Counterclockwise',0,0,1,90,'smooth','fade'],['3D Flip X',0,0,1,0,'smooth','fade',90,0],['3D Flip Y',0,0,1,0,'smooth','fade',0,90],['Spin In',0,0,.6,-270,'swift','fade'],['Tilt & Settle',0,0,1,-18,'back','fade'],['Rotate + Scale',0,0,.3,130,'smooth','fade'],['3D Swing',0,0,1,0,'elastic','fade',0,-65]],
        [['Smooth Fade',0,0,1,0,'smooth','fade'],['Fade + Scale',0,0,.9,0,'smooth','fade'],['Fade + Blur',0,0,1,0,'smooth','blur'],['Fade + Slide',0,.3,1,0,'smooth','fade'],['Soft Focus Reveal',0,0,1.08,0,'soft','focus'],['Directional Blur Reveal',-.2,0,1,0,'swift','directional'],['Light Reveal',0,0,1,0,'smooth','light'],['Cinematic Dissolve',0,.05,1.03,0,'soft','focus']],
        [['Spring Up',0,1,1,0,'spring','fade'],['Spring Down',0,-1,1,0,'spring','fade'],['Elastic Slide',-1,0,1,0,'elastic','fade'],['Elastic Scale',0,0,.2,0,'elastic','fade'],['Rubber Band',0,0,.55,0,'elastic','squash',0,0,true],['Overshoot Settle',0,.7,.85,0,'back','fade'],['Wobble In',0,0,.8,22,'spring','fade',0,0,true],['Smooth Spring',0,.4,.9,0,'spring','fade',0,0,true]],
        [['Swing Left',0,0,1,-45,'elastic','fade'],['Swing Right',0,0,1,45,'elastic','fade'],['Pendulum',0,0,1,-30,'spring','fade',0,0,true],['Hanging Drop',0,-.8,1,24,'bounce','fade'],['3D Swing In',0,-.2,1,0,'spring','fade',-65,20],['Rock & Settle',0,0,1,12,'spring','fade',0,0,true],['Rotate Swing',0,0,.8,80,'elastic','fade'],['Gentle Float Swing',0,.2,1,-8,'soft','fade',0,0,true]],
        [['RGB Glitch In',.18,0,1,0,'glitch','rgb'],['Digital Flicker',0,0,1,0,'smooth','flicker'],['Displacement Reveal',.2,.1,1,0,'glitch','warp'],['Chromatic Pop',0,0,.6,0,'back','rgb'],['Pixel Reveal',0,0,1,0,'smooth','pixel'],['Signal Distortion',.35,0,1,0,'glitch','directional'],['Glitch + Slide',-1,0,1,0,'glitch','fade'],['Glitch + Scale',0,0,.4,0,'glitch','pixel']],
        [['Cinematic Rise',0,.4,1,0,'soft','fade'],['Slow Parallax',-.25,0,1.06,0,'soft','fade'],['Floating Entrance',0,.3,.98,0,'soft','fade',0,0,true],['Smooth Drift',.3,-.1,1,0,'soft','fade',0,0,true],['Depth Push',0,0,1.4,0,'soft','depth'],['Elegant Reveal',0,.15,1,-3,'soft','fade'],['Motion Blur Entrance',-.7,0,1,0,'swift','directional'],['Magnetic Settle',.6,.1,.9,10,'back','fade']]
    ],catalog=[],i,j;
    for(i=0;i<rows.length;i++){for(j=0;j<rows[i].length;j++){var r=rows[i][j];catalog.push({id:'motion-'+i+'-'+j,name:r[0],category:categories[i],variation:j+1,x:r[1],y:r[2],scale:r[3],rotation:r[4],curve:r[5],effect:r[6]||'',rx:r[7]||0,ry:r[8]||0,loop:!!r[9]});}}
    function find(id){for(var k=0;k<catalog.length;k++){if(catalog[k].id===id)return catalog[k];}return null;}
    function defaults(){return {id:catalog[0].id,duration:.7,intensity:100,direction:'preset',easing:'preset',overshoot:15,stagger:.08,motionBlur:true,delay:0,startOffset:0,startAt:'current',mode:'entrance',reverse:false,loop:false,cycles:3};}
    function number(o,k,min,max){var n=Number(o[k]);if(!isFinite(n)||n<min||n>max)throw new Error(k+' must be between '+min+' and '+max+'.');return n;}
    function validate(raw){var o=defaults(),k;for(k in o){if(o.hasOwnProperty(k)&&raw&&raw[k]!==undefined)o[k]=raw[k];}if(!find(o.id))throw new Error('Choose a motion preset.');
        o.duration=number(o,'duration',.08,30);o.intensity=number(o,'intensity',1,200);o.overshoot=number(o,'overshoot',0,50);o.stagger=number(o,'stagger',0,10);o.delay=number(o,'delay',0,60);o.startOffset=number(o,'startOffset',-60,60);o.cycles=number(o,'cycles',1,20);if(o.cycles!==Math.floor(o.cycles))throw new Error('Loop cycles must be a whole number.');
        if(!/^(preset|left|right|up|down)$/.test(o.direction)||!/^(preset|smooth|soft|swift|back|spring)$/.test(o.easing)||!/^(entrance|exit|both)$/.test(o.mode)||!/^(current|inPoint)$/.test(o.startAt))throw new Error('Invalid motion settings.');
        o.motionBlur=o.motionBlur===true;o.reverse=o.reverse===true;o.loop=o.loop===true;if(o.loop&&!find(o.id).loop)throw new Error('This preset does not support looping.');if(o.loop&&o.mode!=='entrance')throw new Error('Use Entrance mode for a finite motion loop.');return o;
    }
    function ease(t,kind,over){t=Math.max(0,Math.min(1,t));if(t===0||t===1)return t;var q=1-t,a=over/15;
        if(kind==='swift')return 1-Math.pow(q,5);
        if(kind==='soft')return t*t*t*(t*(t*6-15)+10);
        if(kind==='back')return 1+(1+1.7*a)*Math.pow(t-1,3)+1.7*a*Math.pow(t-1,2);
        if(kind==='anticipate')return t<.2?-Math.sin(t/.2*Math.PI)*.14*a:ease((t-.2)/.8,'back',over);
        if(kind==='spring'||kind==='elastic')return 1-q*q*(Math.cos(t*Math.PI*(kind==='spring'?5:7)))*(1+a*.25);
        if(kind==='gravity')return t*t;
        if(kind==='bounce'||kind==='heavy'||kind==='gravityBounce'||kind==='double'){var land=kind==='heavy'?.45:.52;if(t<land)return Math.pow(t/land,2);var z=(t-land)/(1-land);return 1-Math.abs(Math.sin(z*Math.PI*(kind==='double'?2:(kind==='gravityBounce'?3:1))))*Math.pow(1-z,2)*(kind==='heavy'?.18:.5)*a;}
        if(kind==='glitch')return Math.min(1,Math.max(0,t+Math.sin(Math.floor(t*12)*23)*q*.3));
        return t*t*(3-2*t);
    }
    function sample(p,t,o){t=Math.max(0,Math.min(1,t));if(o.reverse)t=1-t;var intensity=o.intensity/100,curve=o.easing==='preset'?p.curve:o.easing,u=ease(t,curve,o.overshoot),q=1-u;
        if(o.loop)q=t===0||t===1?0:Math.sin(t*Math.PI*2)*.25;
        var x=p.x,y=p.y,d=Math.sqrt(x*x+y*y);if(o.direction!=='preset'&&d){x=o.direction==='left'?-d:(o.direction==='right'?d:0);y=o.direction==='up'?-d:(o.direction==='down'?d:0);}
        var m={x:x*q*intensity,y:y*q*intensity,z:p.effect==='depth'?q*300*intensity:0,sx:1+(p.scale-1)*q*intensity,sy:1+(p.scale-1)*q*intensity,rotation:p.rotation*q*intensity,rx:p.rx*q*intensity,ry:p.ry*q*intensity,opacity:o.loop?1:Math.max(0,Math.min(1,t/.22)),blur:0,warp:0,pixel:0,rgb:0,light:0};
        if(p.effect==='fade'||p.effect==='focus'||p.effect==='light')m.opacity=o.loop?1:Math.max(0,Math.min(1,ease(t,'smooth',0)));
        if(p.effect==='flicker')m.opacity=t===1?1:Math.max(0,Math.min(1,t+(Math.sin(Math.floor(t*18)*17)>.1?.25:-.45)*(1-t)));
        if(p.effect==='squash'){var squash=Math.sin(t*Math.PI*3)*(1-t)*.22*intensity;m.sx+=squash;m.sy-=squash;}
        if(/^(blur|focus|directional)$/.test(p.effect))m.blur=Math.abs(q)*(p.effect==='focus'?50:30)*intensity;
        if(p.effect==='warp')m.warp=Math.sin(t*Math.PI)*50*intensity;
        if(p.effect==='pixel')m.pixel=(1-t)*28*intensity;
        if(p.effect==='rgb')m.rgb=Math.sin(t*Math.PI)*intensity;
        if(p.effect==='light')m.light=Math.sin(t*Math.PI)*1.5*intensity;
        m.sx=Math.max(.01,m.sx);m.sy=Math.max(.01,m.sy);return m;
    }
    return {catalog:catalog,categories:categories,find:find,defaults:defaults,validate:validate,sample:sample,ease:ease};
}());
if(typeof module!=='undefined'&&module.exports)module.exports=GoatFXMotionData;


// Source: src/core/motion.jsx
function bcStudioSelection(expected,c){if(!expected)return;var s=c.selectedLayers,ids=[],i;for(i=0;i<s.length;i++)ids.push(s[i].id);ids.sort();var want=expected.ids.slice(0);want.sort();if(expected.compId!==c.id||ids.join(',')!==want.join(','))throw new Error('The composition or selection changed. Refresh the studio and review the source layers.');}
// Universal native-keyframe engine. No expressions or changes to anchor points.
function bcMotionArray(v){return v!==null&&typeof v==='object'&&typeof v.length==='number';}
function bcMotionContext(){var c=tasActiveComp(),layers=[],i,l;if(c){for(i=0;i<c.selectedLayers.length;i++){l=c.selectedLayers[i];layers.push({id:l.id,index:l.index,name:l.name,locked:!!l.locked,threeD:!!l.threeDLayer,inPoint:l.inPoint,outPoint:l.outPoint});}}return {comp:c?c.name:null,compId:c?c.id:null,time:c?c.time:0,fps:c?c.frameRate:30,width:c?c.width:1920,height:c?c.height:1080,layers:layers};}
function bcMotionBounds(l,t){var r;try{r=l.sourceRectAtTime(t,true);}catch(e){}if(!r||!isFinite(r.width)||r.width<=0||r.height<=0)r={left:0,top:0,width:l.width||(l.source?l.source.width:0),height:l.height||(l.source?l.source.height:0)};if(!r.width||!r.height)throw new Error(l.name+': no visible source bounds.');return r;}
function bcMotionProperty(l,name,dim){var g=l.property('ADBE Transform Group'),p=g?g.property(name):null;if(p&&dim!==undefined&&p.dimensionsSeparated){if(dim===2&&!l.threeDLayer)return null;return p.getSeparationFollower(dim);}return p;}
function bcMotionClean(p,windows,label){if(!p||!p.canVaryOverTime)throw new Error(label+': property cannot be animated.');if(p.expressionEnabled)throw new Error(label+': disable or bake the existing expression first.');for(var k=1;k<=p.numKeys;k++){for(var j=0;j<windows.length;j++){if(p.keyTime(k)>=windows[j][0]-.000001&&p.keyTime(k)<=windows[j][1]+.000001)throw new Error(label+': existing keys overlap this time range. Undo the previous application or choose a clear time range.');}}}
function bcMotionVisual(l){var g=l.property('ADBE Transform Group');if(!g||!g.property('ADBE Opacity')||l.hasVideo===false||l.nullLayer)throw new Error(l.name+': choose a visible image, video, text, shape, solid, adjustment or precomp layer.');}
function bcMotionPlan(l,name,windows,values,dim,virtual){var p=bcMotionProperty(l,name,dim);if(p)bcMotionClean(p,windows,l.name+' / '+name);else if(!virtual)throw new Error(l.name+': missing '+name);return {layer:l,name:name,dim:dim,prop:p,windows:windows,times:[],values:values||[],oldValue:p?p.value:null};}
function bcMotionFxPlan(l,id,params,windows){var g=l.property('ADBE Effect Parade'),name='GOAT FX / '+id,fx=null,i;
    if(!g)throw new Error(l.name+': effects are unavailable.');for(i=1;i<=g.numProperties;i++){if(g.property(i).name===name){fx=g.property(i);break;}}
    if(fx&&fx.matchName!==id)throw new Error('Rename the conflicting effect '+name+'.');
    if(!fx&&!g.canAddProperty(id))throw new Error('Required native effect is unavailable: '+id+'.');
    if(fx){for(i=0;i<params.length;i++){var existing=fx.property(params[i].key);bcMotionClean(existing,windows,l.name+' / '+id);if(!params[i].times&&(existing.numKeys||JSON.stringify(existing.value)!==JSON.stringify(params[i].value)))throw new Error(l.name+': the existing '+id+' uses different fixed settings. Undo/remove that effect or keep its settings.');}}
    return {layer:l,id:id,name:name,params:params,windows:windows,index:fx?fx.propertyIndex:0};
}
function bcMotionWrite(p,times,values,changes){var old=p.value,record={prop:p,times:[],value:old,hadKeys:p.numKeys>0};changes.push(record);var i,j,dt,n,spatial=p.propertyValueType===PropertyValueType.TwoD_SPATIAL||p.propertyValueType===PropertyValueType.ThreeD_SPATIAL;
    for(i=0;i<times.length;i++){p.setValueAtTime(times[i],values[i]);record.times.push(times[i]);}
    for(i=0;i<times.length;i++){var key=p.nearestKeyIndex(times[i]),v=values[i],a=[],b=[],count=bcMotionArray(v)&&!spatial?v.length:1;
        // Match the sampled curve's tangent, rather than easing to a stop at every sample.
        for(j=0;j<count;j++){var speed=0;if(i>0&&i<times.length-1&&(typeof v==='number'||bcMotionArray(v))){dt=times[i+1]-times[i-1];if(Math.max(times[i]-times[i-1],times[i+1]-times[i])>1.5*Math.min(times[i]-times[i-1],times[i+1]-times[i])){dt=Infinity;}if(spatial){for(n=0;n<v.length;n++){speed+=Math.pow(values[i+1][n]-values[i-1][n],2);}speed=Math.sqrt(speed)/dt;}else speed=((bcMotionArray(v)?values[i+1][j]:values[i+1])-(bcMotionArray(v)?values[i-1][j]:values[i-1]))/dt;}a.push(new KeyframeEase(speed,33.333));b.push(new KeyframeEase(speed,33.333));}
        p.setInterpolationTypeAtKey(key,KeyframeInterpolationType.BEZIER,KeyframeInterpolationType.BEZIER);p.setTemporalEaseAtKey(key,a,b);
        if(spatial){try{p.setSpatialAutoBezierAtKey(key,false);var zero=v.length===3?[0,0,0]:[0,0];p.setSpatialTangentsAtKey(key,zero,zero);}catch(e){}}
    }
}
function bcMotionRollback(changes,created,flags,c,oldBlur){var i,j,r;for(i=changes.length-1;i>=0;i--){r=changes[i];try{for(j=r.prop.numKeys;j>=1;j--){for(var k=0;k<r.times.length;k++){if(Math.abs(r.prop.keyTime(j)-r.times[k])<.000001){r.prop.removeKey(j);break;}}}if(!r.hadKeys)r.prop.setValue(r.value);}catch(e){}}
    for(i=created.length-1;i>=0;i--){r=created[i];try{r.layer.property(r.group).property(r.index).remove();}catch(e2){}}
    for(i=flags.length-1;i>=0;i--){r=flags[i];try{r.layer.threeDLayer=r.threeD;r.layer.motionBlur=r.blur;if(r.inPoint!==undefined){r.layer.inPoint=r.inPoint;r.layer.outPoint=r.outPoint;}}catch(e3){}}c.motionBlur=oldBlur;
}
function bcMotionCommit(plans,fxPlans,flags,c,blur,extra){var changes=[],created=[],oldBlur=c.motionBlur,i,j,f,p;
    try{
        for(i=0;i<flags.length;i++){f=flags[i];if(f.enable3D)f.layer.threeDLayer=true;f.layer.motionBlur=blur;}
        if(blur)c.motionBlur=true;
        // Add all effects before retaining child references (AE invalidates indexed groups).
        for(i=0;i<fxPlans.length;i++){f=fxPlans[i];if(!f.index){var fx=f.layer.property('ADBE Effect Parade').addProperty(f.id);fx.name=f.name;f.index=fx.propertyIndex;created.push({layer:f.layer,group:'ADBE Effect Parade',index:f.index});}}
        for(i=0;i<plans.length;i++){p=plans[i];p.prop=bcMotionProperty(p.layer,p.name,p.dim);bcMotionWrite(p.prop,p.times,p.values,changes);}
        for(i=0;i<fxPlans.length;i++){f=fxPlans[i];for(j=0;j<f.params.length;j++){p=f.params[j];var nativeProp=f.layer.property('ADBE Effect Parade').property(f.index).property(p.key);if(!nativeProp)throw new Error('Missing native effect parameter: '+f.id+' / '+p.key);if(p.times)bcMotionWrite(nativeProp,p.times,p.values,changes);else{changes.push({prop:nativeProp,times:[],value:nativeProp.value,hadKeys:false});nativeProp.setValue(p.value);}}}
        if(extra)extra(changes,created);
    }catch(error){bcMotionRollback(changes,created,flags,c,oldBlur);throw error;}
}
function bcMotionWindows(l,c,o,index){var start=(o.startAt==='current'?c.time:l.inPoint)+o.delay+o.startOffset+index*o.stagger,d=o.duration,w=[],i;
    if(o.loop){for(i=0;i<o.cycles;i++)w.push([start+i*d,start+(i+1)*d,false]);}
    else if(o.mode==='exit'){var exit=o.startAt==='inPoint'?l.outPoint-d-o.delay-o.startOffset-index*o.stagger:start;w.push([exit,exit+d,true]);}
    else{w.push([start,start+d,false]);if(o.mode==='both'){var end=l.outPoint-o.delay-index*o.stagger;w.push([end-d,end,true]);if(w[1][0]<=w[0][1])throw new Error(l.name+': entrance and exit overlap.');}}
    for(i=0;i<w.length;i++){if(w[i][0]<Math.max(0,l.inPoint)-.000001||w[i][1]>Math.min(c.duration,l.outPoint)+.000001)throw new Error(l.name+': animation does not fit the visible layer range. Shorten duration, delay or stagger.');}return w;
}
function bcMotionApply(raw,expected){return runAction('Universal Motion',function(){var o=GoatFXMotionData.validate(raw),preset=GoatFXMotionData.find(o.id),c=getActiveComp(),layers=getSelectedLayers(c),plans=[],fxPlans=[],flags=[],i,j,k,n,warning=[];
    bcStudioSelection(expected,c);layers.sort(function(a,b){return a.index-b.index;});if(layers.length>100)throw new Error('Select at most 100 layers per application.');
    for(i=0;i<layers.length;i++){var l=layers[i];bcMotionVisual(l);var windows=bcMotionWindows(l,c,o,i),r=bcMotionBounds(l,windows[0][0]),tr=l.property('ADBE Transform Group'),pos=tr.property('ADBE Position'),sc=tr.property('ADBE Scale'),needs3D=!!(preset.rx||preset.ry||preset.effect==='depth'),local=[],steps=Math.max(4,Math.min(32,Math.round(o.duration*c.frameRate))),channels=[],fx=[];
        flags.push({layer:l,threeD:l.threeDLayer,blur:l.motionBlur,enable3D:needs3D});
        if(needs3D&&!l.threeDLayer)warning.push(l.name+' enabled 3D; check placement if the comp has a camera.');
        if(l.parent)warning.push(l.name+' moves in its parent coordinate space.');
        if(preset.x||preset.y||preset.effect==='depth'){if(pos.dimensionsSeparated){channels.push(['ADBE Position',0],['ADBE Position',1]);if(l.threeDLayer||needs3D)channels.push(['ADBE Position',2]);}else channels.push(['ADBE Position']);}
        if(preset.scale!==1||preset.effect==='squash')channels.push(['ADBE Scale']);if(preset.rotation)channels.push(['ADBE Rotate Z']);if(preset.rx)channels.push(['ADBE Rotate X']);if(preset.ry)channels.push(['ADBE Rotate Y']);if(!o.loop)channels.push(['ADBE Opacity']);
        for(j=0;j<channels.length;j++){local.push(bcMotionPlan(l,channels[j][0],windows,[],channels[j][1],needs3D));}
        var times=[],samples=[],baseTime=windows[0][0],scaleValue=sc.valueAtTime(baseTime,false),travelX=Math.max(c.width*.22,r.width*Math.abs(scaleValue[0])/100),travelY=Math.max(c.height*.22,r.height*Math.abs(scaleValue[1])/100);
        for(j=0;j<windows.length;j++){var win=windows[j];for(k=0;k<=steps;k++){if(o.loop&&j>0&&k===0)continue;var t=win[0]+(win[1]-win[0])*k/steps,m=GoatFXMotionData.sample(preset,win[2]?1-k/steps:k/steps,o);times.push(t);samples.push(m);
            for(n=0;n<local.length;n++){var plan=local[n],p=plan.prop,base=p?p.valueAtTime(win[0],false):0,v=bcMotionArray(base)?base.slice(0):base;if(plan.name==='ADBE Position'){var offsets=[m.x*travelX,m.y*travelY,m.z];if(plan.dim!==undefined)v=base+offsets[plan.dim];else{if(needs3D&&v.length<3)v.push(0);for(var d=0;d<v.length;d++)v[d]+=offsets[d];}}
                else if(plan.name==='ADBE Scale'){v[0]*=m.sx;v[1]*=m.sy;if(needs3D&&v.length<3)v.push(100);}
                else if(plan.name==='ADBE Opacity')v*=m.opacity;
                else v+=plan.name==='ADBE Rotate X'?m.rx:(plan.name==='ADBE Rotate Y'?m.ry:m.rotation);
                plan.times.push(t);plan.values.push(v);
            }
        }}
        var param=function(key,field,mult,offset){var values=[];for(var z=0;z<samples.length;z++)values.push((offset||0)+samples[z][field]*(mult===undefined?1:mult));return {key:key,times:times,values:values};};
        if(/^(blur|focus)$/.test(preset.effect))fx.push(bcMotionFxPlan(l,'ADBE Gaussian Blur 2',[param('ADBE Gaussian Blur 2-0001','blur')],windows));
        if(preset.effect==='directional')fx.push(bcMotionFxPlan(l,'ADBE Motion Blur',[{key:'ADBE Motion Blur-0001',value:o.direction==='up'||o.direction==='down'?0:90},param('ADBE Motion Blur-0002','blur')],windows));
        if(preset.effect==='warp')fx.push(bcMotionFxPlan(l,'ADBE Spherize',[param('ADBE Spherize-0001','warp'),{key:'ADBE Spherize-0002',value:[r.left+r.width/2,r.top+r.height/2]}],windows));
        if(preset.effect==='pixel'){var hvals=[],vvals=[];for(k=0;k<samples.length;k++){hvals.push(Math.max(1,Math.round(r.width/(1+samples[k].pixel))));vvals.push(Math.max(1,Math.round(r.height/(1+samples[k].pixel))));}fx.push(bcMotionFxPlan(l,'ADBE Mosaic',[{key:'ADBE Mosaic-0001',times:times,values:hvals},{key:'ADBE Mosaic-0002',times:times,values:vvals}],windows));}
        if(preset.effect==='rgb')fx.push(bcMotionFxPlan(l,'ADBE Channel Blur',[param('ADBE Channel Blur-0001','rgb',18),param('ADBE Channel Blur-0003','rgb',5)],windows));
        if(preset.effect==='light')fx.push(bcMotionFxPlan(l,'ADBE Brightness & Contrast 2',[param('ADBE Brightness & Contrast 2-0001','light',35)],windows));
        plans=plans.concat(local);fxPlans=fxPlans.concat(fx);
    }
    var count=0;for(i=0;i<plans.length;i++)count+=plans[i].times.length;if(count>30000)throw new Error('Reduce layers or loop cycles; this application exceeds 30,000 transform keys.');
    bcMotionCommit(plans,fxPlans,flags,c,o.motionBlur);
    return {message:'Applied '+preset.name+' to '+layers.length+' layer(s). Native keys are editable; Undo once to restore.'+(warning.length?' '+warning.join(' '):''),count:layers.length,keys:count};
});}

    function state() {
        var catalog = tasCatalog(), i;
        for (i = 0; i < catalog.length; i++) { catalog[i].directions = tasDirections(catalog[i].id); }
        var composition = tasCompositionStatus();
        try {
            var comp = tasActiveComp();
            if (comp) { tasWriteDiagnostic(comp, comp.selectedLayers, {operation: "inspect"}, String($.global.GoatFXCEP.version), "GoatFX-text-inspect.json"); }
        } catch (diagnosticError) { /* Read-only diagnostics are best effort. */ }
        return {catalog: catalog, library: tasFilterPresets("", "All", "All"), defaults: tasDefaults(), options: tasLoadOptions(),
            shortcuts: bcLoadShortcuts(), actions: bcDefaultShortcuts(), compPresets: getCompPresets(),
            compName: loadSetting("compName", "New Comp"), compDuration: getCompDuration(), keyframeDuration: getKeyframeDuration(),
            solidColor: colorToHex(getLastSolidColor()), status: composition.status, fps: composition.fps};
    }
    function invoke(command, a) {
        if (command === "masterExportSource") { return masterExportSource(); }
        var result, o, i;
        if (command === "autoSaveNow") { return bcAutoSaveController().saveNow(); }
        if (command === "autoSaveOpenFolder") { return bcAutoSaveController().openFolder(); }
        if (command === "autoSaveInterval") { return bcAutoSaveController().setInterval(a.seconds); }
        if (command === "autoSaveStatus") { return bcAutoSaveController().status(); }
        if (command === "autoSaveStart") { return bcAutoSaveController().start(); }
        if (command === "autoSaveStop") { return bcAutoSaveController().stop(); }
        if (command === "motionContext") { return bcMotionContext(); }
        if (command === "motionApply") { return bcMotionApply(a.options, a.expected); }
        if (command === "alignContext") { return acAudioContext(a.origin); }
        if (command === "autoCaptionFonts") { return acFonts(); }
        if (command === "autoCaptions") { return acApply(a); }
        if (command === "clipContext") { return clipContext(a); }
        if (command === "clipApply") { return clipApply(a); }
        if (command === "youtubeContext") { return bcYoutubeContext(); }
        if (command === "youtubeImport") { return bcYoutubeImport(a); }
        if (command === "fontPairingContext") { return bcPairContext(); }
        if (command === "fontPairingCreate") { return bcPairCreate(a.id); }
        if (command === "gridInfo") {
            var activeGridComp = tasActiveComp();
            return activeGridComp ? {width:activeGridComp.width,height:activeGridComp.height,aspect:activeGridComp.pixelAspect,fps:activeGridComp.frameRate} : {};
        }
        if (command === "transitionApply") { return applyBasicTransition(a.options); }
        if (command === "uiSliceSource") { return runAction("Scan screenshot",uiSliceSource,{undo:false}); }
        if (command === "uiSliceApply") { return applyUiSlices(a); }
        if (command === "breakMask") { return breakStarter(); }
        if (command === "breakApply") { return applyBreak(a.options); }
        if (command === "textGlowApply") { return applyTextGlow(a.options); }
        if (command === "glassUpdate") { return applyLiquidGlass(a.options,true); }
        if (command === "glassApply") { return applyLiquidGlass(a.options); }
        if (command === "gridEffectApply") { return applyGridEffect(a.options); }
        if (command === "pixelScanApply") { return applyPixelScan(a.options); }
        if (command === "organizerContext") { return bcOrgContext(); }
        if (command === "organizerPreview") { return bcOrgPreview(a.options); }
        if (command === "organizerApply") { return bcOrgApply(a.token); }
        if (command === "organizerRestore") { return bcOrgRestore(); }
        if (command === "init") {
            runAction("Initialize Auto Save", function () { bcAutoSaveController(); }, {undo: false});
            return state();
        }
        if (command === "spellDictionary") { return runAction("Spell dictionary",function () { return spellDictionary(a.word); },{undo:false}); }
        if (command === "socialToggle") { return runAction("Safe Zones",function(){return socialToggle(a);}); }
        if (command === "socialCheck") { return runAction("Check text",function(){return socialCheck(a);},{undo:false}); }
        if (command === "socialJump") { return runAction("Locate text",function(){return socialJump(a);},{undo:false}); }
        if (command === "socialExport") { return runAction("Social Export",socialExport,{undo:false}); }
        if (command === "spellRead") { return runAction("Scan spelling",function () { return spellRead(a); },{undo:false}); }
        if (command === "spellJump") { return runAction("Locate spelling",function () { return spellJump(a); },{undo:false}); }
        if (command === "spellFix") { return runAction("Fix spelling",function () { return spellFix(a); }); }
        if (command === "nepaliSelection") { return bcNepaliLive(a, false); }
        if (command === "nepaliEdit") { return bcNepaliLive(a, true); }
        if (command === "nepaliRead") { return bcNepaliRead(); }
        if (command === "nepaliApply") { return bcNepaliApply(a); }
        if (command === "captionContext") { return bcCaptionContext(); }
        if (command === "captionSource") { return bcCaptionSource(); }
        if (command === "createCaptions") { return bcCreateCaptions(a.cues, a.anchor, a.style, a.nepali); }
        if (command === "status") { return tasCompositionStatus(); }
        if (command === "library") { return tasFilterPresets("", "All", "All"); }
        if (command === "favorite") { return tasFavoriteAction(a.id); }
        if (command === "savePreset") { return tasSaveUserPreset(a.name, a.options); }
        if (command === "shortcuts") {
            return runAction("Save Quick Actions", function () {
                if (!(a.ids instanceof Array)) { throw new Error("Invalid shortcuts."); }
                var valid = bcDefaultShortcuts(), ids = [];
                for (i = 0; i < a.ids.length; i++) { if (tasContains(valid, a.ids[i]) && !tasContains(ids, a.ids[i])) { ids.push(a.ids[i]); } }
                if (!bcSaveShortcuts(ids)) { throw new Error("Could not save shortcuts."); } return ids;
            });
        }
        if (command === "studio") {
            o = tasCopy(a.options);
            if (a.direct || a.edgeTiming) { o.target = "Selected text"; o.duplicate = false; o.newComp = false; }
            if (a.kind === "create") { o.target = "New text"; }
            if (!tasContains(["apply", "create", "preview"], a.kind)) { throw new Error("Unknown Studio operation."); }
            // The browser's Create animated text action must run the renderer too.
            result = tasApply(o, a.kind === "create" ? "apply" : a.kind, a.edgeTiming);
            try {
                var diagnosticComp = tasActiveComp();
                if (diagnosticComp) { tasWriteDiagnostic(diagnosticComp, diagnosticComp.selectedLayers,
                    {operation: a.kind, edge: a.edgeTiming || "", preset: o.preset, phase: o.phase},
                    String($.global.GoatFXCEP.version), "GoatFX-text-apply.json"); }
            } catch (diagnosticError) { /* Never interrupt the user's animation. */ }
            return result;
        }
        if (command === "closePreview") { tasClosePreview(); return true; }
        if (command === "color") { return tasChooseColor(a.hex); }
        if (command === "duration") { return rememberKeyframeDuration(a.value); }
        if (command === "action") {
            if (a.id === "Add Text Layer") { result = addTextLayer(a.text); }
            else if (a.id === "Add Solid") { result = addSolid(); return result === null ? null : {solidColor: colorToHex(result)}; }
            else if (a.id === "Add Null") { result = addNull(); }
            else if (a.id === "Add Adjustment Layer") { result = addAdjustmentLayer(); }
            else if (a.id === "Color Corrector") { result = addColorCorrector(); }
            else if (a.id === "New Composition") { result = createComp(a.name, a.duration, Number(a.presetIndex), a.compSettings); }
            else if (a.id === "Pre-compose Selected Layers") { result = precomposeSelectedLayers(a.name); }
            else if (a.id === "Set Work Area to Selection") { result = setWorkAreaToSelectedLayers(); }
            else if (a.id === "Fade In") { return fadeIn(a.duration, a.startAt); }
            else if (a.id === "Fade Out") { return fadeOut(a.duration, a.startAt); }
            else if (a.id === "Slide In") { return slideIn(a.duration, a.startAt, a.direction); }
            else if (a.id === "Zoom Loop") { return zoomLoop(a.from, a.to, a.interval); }
            else if (a.id === "Pop Scale") { return popScale(a.duration, a.startAt); }
            else { throw new Error("Unknown action."); }
            // Do not serialize native Layer/Comp objects across the bridge.
            return result ? {name: result.name} : null;
        }
        throw new Error("Unknown panel command.");
    }
    $.global.GoatFXCEP = {
        version: "b36e102c2d0c3e90",
        dispatch: function (encoded) {
            notices = [];
            try {
                var request = JSON.parse(decodeURIComponent(encoded));
                if (!request || typeof request.command !== "string") { throw new Error("Invalid panel request."); }
                var result = invoke(request.command, request.args || {});
                return JSON.stringify({ok: result !== null, canceled: result === null && !notices.length,
                    value: result === undefined ? true : result, notices: notices});
            } catch (error) { return JSON.stringify({ok: false, error: error.toString(), notices: notices}); }
        }
    };
}());
