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
function bcCreateCaptions(cues, anchor, style) {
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
        var created = [];
        try {
            for (i = 0; i < ready.length; i++) {
                var layer = comp.layers.addBoxText([comp.width * 0.86, comp.height * 0.28], ready[i].text); created.push(layer);
                layer.name = "Caption / " + (i + 1) + " / " + ready[i].text.substr(0, 30).replace(/\r/g, " ");
                var source = layer.property("ADBE Text Properties").property("ADBE Text Document"), doc = source.value;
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


// Source: src/lib/documentary-data.js
/* Shared ES3 data/validation/number formatting for the host and browser sketch. */
var GoatFXDocData = (function () {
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
if (typeof module !== "undefined" && module.exports) { module.exports = GoatFXDocData; }


// Source: src/core/documentary.jsx
// Original documentary/explainer layouts. Native editable text, shapes and expressions.
var BC_DOC_MARKER = "[GOAT FX Documentary v1]";
var bcDocLastCreate = null;
function bcDocString(value) { return JSON.stringify(String(value)); }
function bcDocColor(hex) { return colorToRGB(parseInt(hex, 16)); }
function bcDocSelected() {
    var comp = getActiveComp(), selected = comp.selectedLayers;
    if (selected.length !== 1 || selected[0].locked || !(selected[0].source instanceof CompItem) || currentPanelComment(selected[0].comment).indexOf(BC_DOC_MARKER + "\n") !== 0) { throw new Error("Select one unlocked Documentary layout layer in its parent composition."); }
    var layer = selected[0], meta;
    try { meta = JSON.parse(layer.comment.substr(layer.comment.indexOf("\n") + 1)); } catch (error) { throw new Error("The selected layout's saved setup is damaged. Create a new layout."); }
    if (!meta.id || currentPanelComment(layer.source.comment) !== BC_DOC_MARKER + " " + meta.id) { throw new Error("The selected layer no longer refers to its original generated layout."); }
    return {comp: comp, layer: layer, meta: meta};
}
function bcDocRead() { var selected = bcDocSelected(); return {options: selected.meta.options, message: "Stored setup loaded. Update replaces this generated precomp; manual source edits are not read back into the form."}; }
function bcDocContext() { var comp = getActiveComp(); return {width: comp.width, height: comp.height, fps: comp.frameRate, name: comp.name, time:comp.time, duration:comp.duration}; }
function bcDocOpen() { var selected = bcDocSelected(); selected.layer.source.openInViewer(); return {message: "Layout opened. Edit its text layers; linked backing shapes and stacked positions follow their text bounds."}; }
function bcDocBounds(name) { return 'thisComp.layer(' + bcDocString(name) + ').sourceRectAtTime(time,false)'; }
function bcDocX(ctx, name, extra) {
    var margin = ctx.comp.width * 0.07, w = bcDocBounds(name) + '.width';
    return (ctx.o.placement === "right" ? ctx.comp.width - margin + '-(' + w + ')' : ctx.o.placement === "center" ? '(' + ctx.comp.width + '-(' + w + '))/2' : String(margin)) + (extra ? '+(' + extra + ')' : '');
}
function bcDocMotion(layer, ctx, x, y, delay) {
    var o = ctx.o, d = o.duration, start = delay || 0;
    var transform = layer.property("ADBE Transform Group");
    tasKeys(transform.property("ADBE Opacity"), [[start, 0], [start + d, 100], [o.onScreen - d, 100], [o.onScreen, 0]], "Smooth");
    var main = /^(Quote|Name|Date|Next date)$/.test(layer.name), entry = o.motion === "tracking" || (o.motion === "peek" && main) ? 0 : o.travel;
    var expression = 'var x=' + x + ',y=' + y + ';var a=Math.max(0,Math.min(1,(time-' + start + ')/' + d + '));a=a*a*(3-2*a);var z=Math.max(0,Math.min(1,(time-' + (o.onScreen - d) + ')/' + d + '));z=z*z*(3-2*z);y+=(1-a)*' + entry + '+z*' + (o.motion === "tracking" ? 0 : o.travel) + ';value.length>2?[x,y,0]:[x,y];';
    tasExpression(transform.property("ADBE Position"), expression, ctx);
}
function bcDocFit(layer, maxWidth, maxHeight, wrapText) {
    var source = tasSource(layer), doc = source.value, upper = doc.fontSize, lower = 14, tries;
    function fits(size) {
        doc.fontSize = size; doc.leading = size * 1.22;
        source.setValue(doc);
        if (wrapText !== undefined) {
            doc.text = bcDocWrap(layer, wrapText, maxWidth).join("\r");
            source.setValue(doc);
        }
        var bounds = layer.sourceRectAtTime(0, false);
        return bounds.width <= maxWidth + 1 && bounds.height <= maxHeight + 1;
    }
    if (fits(upper)) { return; }
    // Reflow at each size: the old line count overestimates height after shrinking.
    if (!fits(lower)) { throw new Error("This text would become too small to read. Add line breaks, shorten it, or increase the layout width."); }
    for (tries = 0; tries < 12; tries++) {
        var middle = (lower + upper) / 2;
        if (fits(middle)) { lower = middle; } else { upper = middle; }
    }
    fits(lower);
}
function bcDocWrap(layer, text, width) {
    var source = tasSource(layer), doc = source.value;
    return GoatFXDocData.wrapLines(text, width, function (candidate) {
        doc.text = candidate; source.setValue(doc);
        return layer.sourceRectAtTime(0, false).width;
    });
}
function bcDocText(ctx, name, text, size, y, delay, point) {
    size = Math.max(14, size);
    // Point fragments and short statistic captions use glyph alignment.
    point = point || name === "Label" || (name === "Source" && ctx.o.kind === "statistic");
    // Measure actual point-text glyphs. Paragraph sourceRect can include the empty box.
    var layer = ctx.comp.layers.addText(String(text).replace(/\n/g, "\r"));
    layer.name = name; applyLabel(layer, "text");
    var source = tasSource(layer), doc = source.value, currentFont = doc.font;
    if (typeof doc.resetCharStyle === "function") { doc.resetCharStyle(); }
    if (typeof doc.resetParagraphStyle === "function") { doc.resetParagraphStyle(); }
    doc.font = currentFont;
    doc.horizontalScale = 100; doc.verticalScale = 100; doc.tracking = 0; doc.baselineShift = 0; doc.tsume = 0;
    doc.startIndent = 0; doc.endIndent = 0; doc.firstLineIndent = 0; doc.spaceBefore = 0; doc.spaceAfter = 0;
    doc.fontSize = size; doc.justification = point || ctx.o.kind === "highlight" || ctx.o.placement === "left" ? ParagraphJustification.LEFT_JUSTIFY : ctx.o.placement === "right" ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY; doc.applyFill = true; doc.fillColor = bcDocColor(ctx.o.color); doc.applyStroke = false;
    try { doc.fauxBold = name === "Name" || name === "Number" || name === "Date" || name === "Next date"; } catch (weightError) {}
    doc.autoLeading = false; doc.leading = size * 1.22;
    if (ctx.o.font) { try { doc.font = ctx.o.font; if (doc.font !== ctx.o.font) { ctx.fontFallback = true; } } catch (fontError) { ctx.fontFallback = true; } }
    source.setValue(doc);
    var wrap = !point || name === "Label" || name === "Source";
    if (wrap) {
        var wrapped = bcDocWrap(layer, text, ctx.width);
        doc.text = wrapped.join("\r"); source.setValue(doc);
    }
    bcDocFit(layer, ctx.width, ctx.comp.height * (name === "Quote" ? 0.43 : 0.42), wrap ? text : undefined);
    tasExpression(layer.property("ADBE Transform Group").property("ADBE Anchor Point"), 'var b=sourceRectAtTime(time,false);value.length>2?[b.left,b.top,0]:[b.left,b.top];', ctx);
    bcDocMotion(layer, ctx, bcDocX(ctx, name), y, delay);
    layer.inPoint = 0; layer.outPoint = ctx.o.onScreen;
    if (/^(Quote|Name|Date|Next date)$/.test(name)) { if (ctx.o.motion === "peek") { bcDocPeek(ctx, layer, delay || 0); } bcDocTracking(ctx, layer, delay || 0); }
    return layer;
}
function bcDocEvidenceLines(ctx, size) {
    var original = GoatFXDocData.highlightLines(ctx.o.text, ctx.o.phrase, ctx.o.occurrence), result = [], row, i, j;
    var measure = bcDocText(ctx, "Evidence measurement", "|", size, "0", 0, true);
    try {
        for (row = 0; row < original.length; row++) {
            var text = "", marks = [], offset = 0;
            for (i = 0; i < original[row].length; i++) {
                var part = original[row][i]; text += part.text;
                for (j = 0; j < part.text.length; j++) { marks.push(part.marked); }
            }
            var wrapped = bcDocWrap(measure, text, ctx.width);
            for (i = 0; i < wrapped.length; i++) {
                var parts = [];
                for (j = 0; j < wrapped[i].length; j++) {
                    var marked = marks[offset++];
                    if (!parts.length || parts[parts.length - 1].marked !== marked) { parts.push({text: "", marked: marked}); }
                    parts[parts.length - 1].text += wrapped[i].charAt(j);
                }
                result.push(parts);
            }
        }
    } finally { measure.remove(); }
    return result;
}
function bcDocPeek(ctx, layer, delay) {
    var bounds = layer.sourceRectAtTime(0, false), mask = tasMask({layer: layer}, "Documentary reveal window", tasRect({left: bounds.left - 2, top: bounds.top - 2, width: bounds.width + 4, height: bounds.height + 4}), 0);
    var rest = ctx.o.onScreen - ctx.o.duration;
    var animator = tasAnimators(layer).addProperty("ADBE Text Animator"); animator.name = "Documentary peek up"; var index = animator.propertyIndex;
    tasSetValue(animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Position 3D"), [0, ctx.o.travel, 0]);
    var selectors = tasAnimators(layer).property(index).property("ADBE Text Selectors"); while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
    var selector = selectors.addProperty("ADBE Text Expressible Selector"); selector.property("ADBE Text Range Type2").setValue(1);
    tasExpression(selector.property("ADBE Text Expressible Amount"), 'var p=Math.max(0,Math.min(1,(time-' + delay + ')/' + ctx.o.duration + '));p=p*p*(3-2*p);(1-p)*100;', ctx);
    tasExpression(layer.property("ADBE Transform Group").property("ADBE Anchor Point"), 'var b=sourceRectAtTime(' + rest + ',false);value.length>2?[b.left,b.top,0]:[b.left,b.top];', ctx);
    tasExpression(layer.property("ADBE Mask Parade").property(mask).property("ADBE Mask Shape"), 'var b=sourceRectAtTime(' + rest + ',false);createPath([[b.left-2,b.top-2],[b.left+b.width+2,b.top-2],[b.left+b.width+2,b.top+b.height+2],[b.left-2,b.top+b.height+2]],[],[],true);', ctx);
}
function bcDocTracking(ctx, layer, delay) {
    var animator = tasAnimators(layer).addProperty("ADBE Text Animator"); animator.name = "Restrained tracking";
    var index = animator.propertyIndex;
    animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Tracking Amount").setValue(8);
    var selectors = tasAnimators(layer).property(index).property("ADBE Text Selectors"); while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
    var selector = selectors.addProperty("ADBE Text Expressible Selector"); selector.property("ADBE Text Range Type2").setValue(1);
    tasExpression(selector.property("ADBE Text Expressible Amount"), 'var p=Math.max(0,Math.min(1,(time-' + delay + ')/' + ctx.o.duration + '));p=p*p*(3-2*p);(1-p)*100;', ctx);
}
function bcDocUnion(names, padding) {
    return 'var names=' + JSON.stringify(names) + ',L=1e9,T=1e9,R=-1e9,B=-1e9;for(var i=0;i<names.length;i++){var a=thisComp.layer(names[i]),b=a.sourceRectAtTime(time,false),p=a.transform.position,q=a.transform.anchorPoint,s=a.transform.scale;var x=p[0]+(b.left-q[0])*s[0]/100,y=p[1]+(b.top-q[1])*s[1]/100;L=Math.min(L,x);T=Math.min(T,y);R=Math.max(R,x+b.width*s[0]/100);B=Math.max(B,y+b.height*s[1]/100);}var pad=' + padding + ',w=Math.max(1,R-L+2*pad),h=Math.max(1,B-T+2*pad);';
}
function bcDocRect(ctx, name, names, mode, delay) {
    var layer = ctx.comp.layers.addShape(); layer.name = name; layer.moveToEnd(); applyLabel(layer, "solid");
    var contents = layer.property("ADBE Root Vectors Group"), group = contents.addProperty("ADBE Vector Group"); group.name = "Editable backing";
    var idx = group.propertyIndex;
    var rect = contents.property(idx).property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect"); rect.name = "Bounds";
    var base = bcDocUnion(names, ctx.o.padding), sweep = mode === "panel" || mode === "accent" || mode === "dot" ? '1' : 'Math.max(0,Math.min(1,(time-' + (delay || 0) + ')/' + ctx.o.duration + '))';
    var width = mode === "accent" ? '4' : mode === "dot" ? '14' : 'w*e';
    var height = mode === "underline" ? String(Math.max(3, ctx.size * 0.055)) : mode === "marker" ? 'h*0.72' : mode === "dot" ? '14' : 'h';
    var gx = mode === "accent" || mode === "dot" ? 'L-pad-12' : 'L-pad+(' + width + ')/2';
    var gy = mode === "underline" ? 'B+pad*0.4' : '(T+B)/2';
    var vectors = contents.property(idx).property("ADBE Vectors Group");
    tasExpression(vectors.property("Bounds").property("ADBE Vector Rect Size"), base + 'var e=' + sweep + ';[Math.max(0.01,' + width + '),' + height + '];', ctx);
    tasExpression(vectors.property("Bounds").property("ADBE Vector Rect Position"), base + 'var e=' + sweep + ';[' + gx + ',' + gy + '];', ctx);
    vectors.property("Bounds").property("ADBE Vector Rect Roundness").setValue(mode === "dot" ? 7 : mode === "panel" ? 8 : 0);
    var fill = contents.property(idx).property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill"); fill.name = "Fill";
    tasSetValue(contents.property(idx).property("ADBE Vectors Group").property("Fill").property("ADBE Vector Fill Color"), bcDocColor(mode === "panel" ? ctx.o.background : ctx.o.accent));
    contents.property(idx).property("ADBE Vectors Group").property("Fill").property("ADBE Vector Fill Opacity").setValue(mode === "box" ? 0 : mode === "marker" ? 38 : 100);
    if (mode === "box") {
        var stroke = contents.property(idx).property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke"); stroke.name = "Outline";
        tasSetValue(contents.property(idx).property("ADBE Vectors Group").property("Outline").property("ADBE Vector Stroke Color"), bcDocColor(ctx.o.accent));
        contents.property(idx).property("ADBE Vectors Group").property("Outline").property("ADBE Vector Stroke Width").setValue(3);
    }
    tasSetValue(layer.property("ADBE Transform Group").property("ADBE Position"), [0, 0, 0]);
    tasKeys(layer.property("ADBE Transform Group").property("ADBE Opacity"), [[delay || 0, 0], [(delay || 0) + Math.min(0.15, ctx.o.duration), 100], [ctx.o.onScreen - ctx.o.duration, 100], [ctx.o.onScreen, 0]], "Smooth");
    return layer;
}
function bcDocBacking(ctx, names) {
    if (ctx.o.style === "panel") { bcDocRect(ctx, "Auto-fit panel", names, "panel", 0); }
    if (ctx.o.style === "accent") { bcDocRect(ctx, "Accent line", names, "accent", 0); }
}
function bcDocMeasurement(ctx, name) {
    // Guard glyphs make trailing spaces measurable. Copy native text style at runtime.
    var labels = ["Measure / " + name, "Guard / " + name, "Leading / " + name], i;
    for (i = 0; i < labels.length; i++) {
        var helper = ctx.comp.layers.addText("|"); helper.name = labels[i]; helper.guideLayer = true; helper.shy = true;
        helper.property("ADBE Transform Group").property("ADBE Opacity").setValue(0);
        tasSetValue(helper.property("ADBE Transform Group").property("ADBE Position"), [0, 0, 0]);
        tasExpression(tasSource(helper), 'var s=thisComp.layer(' + bcDocString(name) + ').text.sourceText;s.getStyleAt(0,time).setText(' + (i === 0 ? 's.toString()+"|"' : i === 1 ? '"|"' : '(s.toString().match(/^[ \\t]+/)||[""])[0]+"|"') + ');', ctx);
        helper.inPoint = 0; helper.outPoint = ctx.o.onScreen;
    }
}
function bcDocAdvance(name) {
    var measured = bcDocBounds("Measure / " + name), guard = bcDocBounds("Guard / " + name);
    return 'Math.max(0,(' + measured + '.left+' + measured + '.width)-(' + guard + '.left+' + guard + '.width))';
}
function bcDocLeading(name) {
    var leading = bcDocBounds("Leading / " + name), guard = bcDocBounds("Guard / " + name);
    return 'Math.max(0,(' + leading + '.left+' + leading + '.width)-(' + guard + '.left+' + guard + '.width))';
}
function bcDocEmphasis(ctx, layer, fullText, phrase) {
    if (!phrase) { return; }
    var start = GoatFXDocData.matches(fullText, phrase)[0];
    if (start === undefined) { throw new Error("The emphasized phrase is missing from the quote."); }
    var before = fullText.substr(0, start).replace(/[\r\n]/g, "").length, length = phrase.replace(/[\r\n]/g, "").length;
    var animator = tasAnimators(layer).addProperty("ADBE Text Animator"); animator.name = "Emphasized phrase";
    var index = animator.propertyIndex;
    tasSetValue(animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color"), bcDocColor(ctx.o.accent));
    var selectors = tasAnimators(layer).property(index).property("ADBE Text Selectors"); while (selectors.numProperties) { selectors.property(selectors.numProperties).remove(); }
    var selector = selectors.addProperty("ADBE Text Expressible Selector"); selector.property("ADBE Text Range Type2").setValue(1);
    tasExpression(selector.property("ADBE Text Expressible Amount"), 'textIndex>' + before + '&&textIndex<=' + (before + length) + '?100:0;', ctx);
}
function bcDocBuild(ctx) {
    var o = ctx.o, size = ctx.size, gap = size * 0.28, y = ctx.comp.height * (o.kind === "lowerThird" ? 0.65 : o.kind === "quote" ? 0.25 : 0.34), names = [], layer;
    if (o.kind === "statistic") {
        var end = GoatFXDocData.format(o.end, o.decimals, o.grouping, o.prefix, o.suffix), first = GoatFXDocData.format(o.start, o.decimals, o.grouping, o.prefix, o.suffix);
        layer = bcDocText(ctx, "Number", first.length > end.length ? first : end, size * 1.4, String(y), 0, true); names.push("Number");
        var expression = 'var format=' + GoatFXDocData.format.toString() + ';var u=Math.max(0,Math.min(1,(time-' + o.duration + ')/' + o.countDuration + '));u=u*u*(3-2*u);var n=u<=0?' + bcDocString(o.start) + ':u>=1?' + bcDocString(o.end) + ':(' + Number(o.start) + '+(' + (Number(o.end) - Number(o.start)) + ')*u).toFixed(' + (o.decimals + 3) + ');format(n,' + o.decimals + ',' + bcDocString(o.grouping) + ',' + bcDocString(o.prefix) + ',' + bcDocString(o.suffix) + ');';
        tasExpression(tasSource(layer), expression, ctx);
        var nextY = y + '+' + bcDocBounds("Number") + '.height+' + gap;
        if (o.label) { bcDocText(ctx, "Label", o.label, size * 0.55, nextY, 0, false); names.push("Label"); nextY += '+' + bcDocBounds("Label") + '.height+' + gap; }
        if (o.source) { bcDocText(ctx, "Source", o.source, size * 0.35, nextY, 0, false); names.push("Source"); }
        var total = bcDocBounds("Number") + '.height' + (o.label ? '+' + bcDocBounds("Label") + '.height+' + gap : '') + (o.source ? '+' + bcDocBounds("Source") + '.height+' + gap : '');
        var numberY = '(' + ctx.comp.height + '-(' + total + '))/2';
        bcDocMotion(ctx.comp.layer("Number"), ctx, bcDocX(ctx, "Number"), numberY, 0);
        var labelY = numberY + '+' + bcDocBounds("Number") + '.height+' + gap;
        if (o.label) { bcDocMotion(ctx.comp.layer("Label"), ctx, bcDocX(ctx, "Label"), labelY, 0); labelY += '+' + bcDocBounds("Label") + '.height+' + gap; }
        if (o.source) { bcDocMotion(ctx.comp.layer("Source"), ctx, bcDocX(ctx, "Source"), labelY, 0); }
    } else if (o.kind === "lowerThird") {
        bcDocText(ctx, "Name", o.name, size, String(y), 0, false); names.push("Name");
        var roleY = y + '+' + bcDocBounds("Name") + '.height+' + gap;
        bcDocText(ctx, "Role", o.role, size * 0.55, roleY, 0, false); names.push("Role");
        if (o.location) { bcDocText(ctx, "Location", o.location, size * 0.4, roleY + '+' + bcDocBounds("Role") + '.height+' + gap, 0, false); names.push("Location"); }
        var stack = bcDocBounds("Name") + '.height+' + bcDocBounds("Role") + '.height+' + gap + (o.location ? '+' + bcDocBounds("Location") + '.height+' + gap : '');
        var nameY = ctx.comp.height * 0.86 + '-(' + stack + ')';
        bcDocMotion(ctx.comp.layer("Name"), ctx, bcDocX(ctx, "Name"), nameY, 0);
        roleY = nameY + '+' + bcDocBounds("Name") + '.height+' + gap;
        bcDocMotion(ctx.comp.layer("Role"), ctx, bcDocX(ctx, "Role"), roleY, 0);
        if (o.location) { bcDocMotion(ctx.comp.layer("Location"), ctx, bcDocX(ctx, "Location"), roleY + '+' + bcDocBounds("Role") + '.height+' + gap, 0); }
    } else if (o.kind === "quote") {
        var quoteText = '\u201c' + o.quote + '\u201d';
        layer = bcDocText(ctx, "Quote", quoteText, size * 0.78, String(y), 0, false); names.push("Quote"); bcDocEmphasis(ctx, layer, quoteText, o.emphasis);
        var attrY = y + '+' + bcDocBounds("Quote") + '.height+' + gap * 1.5;
        bcDocText(ctx, "Speaker", '\u2014 ' + o.speaker, size * 0.5, attrY, o.duration * 0.8, false); names.push("Speaker");
        if (o.role) { bcDocText(ctx, "Role", o.role, size * 0.36, attrY + '+' + bcDocBounds("Speaker") + '.height+' + gap * 0.5, o.duration * 0.9, false); names.push("Role"); }
        if (o.source) { bcDocText(ctx, "Source", o.source, size * 0.3, attrY + '+' + bcDocBounds("Speaker") + '.height+' + (o.role ? bcDocBounds("Role") + '.height+' : '') + gap * 2, o.duration, false); names.push("Source"); }
    } else if (o.kind === "date") {
        layer = bcDocText(ctx, "Date", o.date, size, String(y), 0, false); names.push("Date");
        var eventY = y + '+' + bcDocBounds("Date") + '.height+' + gap;
        var eventLayer = bcDocText(ctx, "Event", o.event, size * 0.55, eventY, o.duration * 0.35, false); names.push("Event");
        if (o.marker) { bcDocRect(ctx, "Date marker", ["Date"], "dot", 0); }
        if (o.nextDate) {
            var mid = o.onScreen / 2, keys = [[0, 0], [o.duration, 100], [mid - o.duration / 2, 100], [mid + o.duration / 2, 0]];
            var oldDateOpacity = layer.property("ADBE Transform Group").property("ADBE Opacity"), oldEventOpacity = eventLayer.property("ADBE Transform Group").property("ADBE Opacity");
            while (oldDateOpacity.numKeys) { oldDateOpacity.removeKey(oldDateOpacity.numKeys); }
            while (oldEventOpacity.numKeys) { oldEventOpacity.removeKey(oldEventOpacity.numKeys); }
            tasKeys(layer.property("ADBE Transform Group").property("ADBE Opacity"), keys, "Smooth");
            tasKeys(eventLayer.property("ADBE Transform Group").property("ADBE Opacity"), keys, "Smooth");
            bcDocText(ctx, "Next date", o.nextDate, size, String(y), mid - o.duration / 2, false);
            bcDocText(ctx, "Next event", o.nextEvent || o.event, size * 0.55, y + '+' + bcDocBounds("Next date") + '.height+' + gap, mid - o.duration / 2, false);
            names.push("Next date"); names.push("Next event");
        }
    } else if (o.kind === "highlight") {
        var lines = bcDocEvidenceLines(ctx, size * 0.72), row, i, lineHeads = [];
        for (row = 0; row < lines.length; row++) {
            var preceding = [], rowNames = [], rowY = String(y), head;
            for (head = 0; head < lineHeads.length; head++) { rowY += '+' + lineHeads[head] + '+' + gap * 0.5; }
            for (i = 0; i < lines[row].length; i++) {
                var part = lines[row][i]; if (!part.text.length) { continue; }
                var name = "Evidence " + (row + 1) + "." + (i + 1);
                layer = bcDocText(ctx, name, part.text, size * 0.72, rowY, 0, true); names.push(name); rowNames.push(name);
                bcDocMeasurement(ctx, name);
                var left = String(ctx.comp.width * 0.07), j;
                for (j = 0; j < preceding.length; j++) { left += '+' + bcDocBounds(preceding[j]) + '.width'; }
                bcDocMotion(layer, ctx, left, rowY, 0); preceding.push(name);
                if (part.marked) { bcDocRect(ctx, "Phrase highlight " + (row + 1), [name], o.highlight, 0); }
            }
            // Fit fragments together to avoid font-metric/kerning differences between runs.
            var width = 0; for (i = 0; i < rowNames.length; i++) { width += ctx.comp.layer(rowNames[i]).sourceRectAtTime(0, false).width; }
            if (width > ctx.width) {
                for (i = 0; i < rowNames.length; i++) {
                    var rowSource = tasSource(ctx.comp.layer(rowNames[i])), rowDoc = rowSource.value;
                    rowDoc.fontSize *= ctx.width / width * 0.99; rowDoc.leading = rowDoc.fontSize * 1.22; rowSource.setValue(rowDoc);
                }
            }
            var rowWidth = '0'; for (i = 0; i < rowNames.length; i++) { rowWidth += '+' + bcDocAdvance(rowNames[i]); }
            var rowLeft = o.placement === "right" ? ctx.comp.width * 0.93 + '-(' + rowWidth + ')' : o.placement === "center" ? '(' + ctx.comp.width + '-(' + rowWidth + '))/2' : String(ctx.comp.width * 0.07);
            for (i = 0; i < rowNames.length; i++) { bcDocMotion(ctx.comp.layer(rowNames[i]), ctx, rowLeft + '+' + bcDocLeading(rowNames[i]), rowY, 0); rowLeft += '+' + bcDocAdvance(rowNames[i]); }
            var rowHeight = 'Math.max(0';
            for (i = 0; i < rowNames.length; i++) { rowHeight += ',' + bcDocBounds(rowNames[i]) + '.height'; }
            lineHeads.push(rowNames.length ? rowHeight + ')' : String(size));
        }
    }
    bcDocBacking(ctx, names);
    // Fit the whole stack vertically, retaining dynamic spacing and a readable minimum.
    var pass, k, fits = false;
    for (pass = 0; pass < 10; pass++) {
        var maxBottom = 0, minTop = ctx.comp.height;
        for (k = 1; k <= ctx.comp.numLayers; k++) {
            var item = ctx.comp.layer(k); if (item.guideLayer || !tasSource(item)) { continue; }
            var pos = item.property("ADBE Transform Group").property("ADBE Position").valueAtTime(o.onScreen / 2, false), bounds = item.sourceRectAtTime(o.onScreen / 2, false);
            maxBottom = Math.max(maxBottom, pos[1] + bounds.height);
            minTop = Math.min(minTop, pos[1]);
        }
        if (maxBottom <= ctx.comp.height * 0.94 && minTop >= ctx.comp.height * 0.06) { fits = true; break; }
        var scale = minTop < ctx.comp.height * 0.06 ? Math.min(0.9, ctx.comp.height * 0.88 / Math.max(1, maxBottom - minTop)) : Math.min(0.9, (ctx.comp.height * 0.94 - y) / Math.max(1, maxBottom - y));
        for (k = 1; k <= ctx.comp.numLayers; k++) {
            var textSource = tasSource(ctx.comp.layer(k)); if (ctx.comp.layer(k).guideLayer || !textSource) { continue; }
            var document = textSource.value; document.fontSize = Math.max(14, document.fontSize * scale); document.leading = document.fontSize * 1.22; textSource.setValue(document);
        }
    }
    if (!fits) { throw new Error("This layout cannot fit at a readable size. Shorten the text or use fewer lines."); }
}
function bcDocCreate(input, mode, startAt) {
    return runAction(mode === "update" ? "Update Documentary Layout" : "Create Documentary Layout", function () {
        var comp = getActiveComp(), existing = null, previous = null;
        if (mode !== "new" && mode !== "update") { throw new Error("Choose Create new or Update selected."); }
        if (mode === "update") {
            existing = bcDocSelected().layer;
            if (existing.timeRemapEnabled || Math.abs(existing.stretch - 100) > 0.000001 || Math.abs(existing.inPoint - existing.startTime) > 0.000001) { throw new Error("Update needs the generated layout at 100% speed with its in-point at its start time. Restore its trim or create a new layout."); }
        }
        var requested = GoatFXDocData.validate(input), frame = comp.frameDuration;
        if (startAt && startAt !== "compStart") { throw new Error("Choose a valid layout start position."); }
        var start = existing ? existing.startTime : startAt === "compStart" ? 0 : Math.round(comp.time / frame) * frame;
        if (start < 0 || start >= comp.duration) { throw new Error("The playhead is outside the composition. Create at composition start or move the playhead earlier."); }
        var o = GoatFXDocData.fitTiming(requested, comp.frameRate, comp.duration - start);
        var adjusted = o.onScreen < requested.onScreen - frame * 0.51 || o.duration < requested.duration - frame * 0.51 || o.countDuration < requested.countDuration - frame * 0.51;
        var signature = JSON.stringify(o) + "|" + comp.id + "|" + start;
        if (mode === "new" && bcDocLastCreate && bcDocLastCreate.signature === signature) {
            var alive = false; try { alive = bcDocLastCreate.layer.containingComp === comp; } catch (deletedError) {}
            if (alive) { throw new Error("This exact layout was just created here. Update selected, change the content, move the playhead, or Undo before creating it again."); }
        }
        var source = null, master = null, id = String(new Date().getTime()) + "-" + Math.floor(Math.random() * 1000000), ctx;
        try {
            source = app.project.items.addComp("GOAT FX Documentary / " + o.kind, comp.width, comp.height, comp.pixelAspect, o.onScreen, comp.frameRate); source.comment = BC_DOC_MARKER + " " + id;
            ctx = {comp: source, o: o, width: comp.width * o.width / 100, size: o.fontSize || GoatFXDocData.autoSize(comp.width, comp.height, o.kind), fontFallback: false};
            bcDocBuild(ctx);
            if (existing) {
                previous = {source: existing.source, comment: existing.comment, outPoint: existing.outPoint, name: existing.name}; master = existing;
                master.replaceSource(source, false);
            } else { master = comp.layers.add(source); master.startTime = start; master.inPoint = start; applyLabel(master, "precomp"); }
            master.outPoint = start + o.onScreen; master.name = "Documentary / " + o.kind;
            master.comment = BC_DOC_MARKER + "\n" + JSON.stringify({id: id, options: o});
            if (previous && previous.source.usedIn && previous.source.usedIn.length === 0) { try { previous.source.remove(); } catch (cleanupError) { /* Keep a recoverable old source if AE prevents deletion. */ } }
            if (mode === "new") { bcDocLastCreate = {signature: signature, layer: master}; }
            return {message: (existing ? "Updated selected" : "Created") + " editable documentary layout. Open its precomp to edit text. Undo once to restore." + (adjusted ? " Auto-fit to " + o.onScreen.toFixed(2) + "s; motion was shortened where needed and a readable hold preserved." : "") + (ctx.fontFallback ? " Requested font was unavailable; AE used its current font." : ""), name: master.name, options:o, start:start, timingAdjusted:adjusted};
        } catch (error) {
            if (previous && master) { try { master.replaceSource(previous.source, false); master.comment = previous.comment; master.outPoint = previous.outPoint; master.name = previous.name; } catch (restoreError) { /* Undo is the recovery path if AE prevents restoration. */ } }
            else if (master) { try { master.remove(); } catch (masterError) {} }
            if (source) { try { source.remove(); } catch (sourceError) {} }
            throw error;
        }
    });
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
/* Original transition catalog and shared normalized motion/mask geometry. ES3 host compatible. */
var GoatFXTransitionData = (function () {
    var catalog = [
        ['punch','Punch Zoom','Motion','Push into the next shot with a short blur.'],
        ['pullback','Pullback Zoom','Motion','Pull back into the incoming frame.'],
        ['whip','Whip Pan','Motion','Directional sweep with a blurred hand-off.'],
        ['spin','Spin Blur','Motion','A short rotation settles into the next shot.'],
        ['shake','Impact Shake','Motion','A restrained burst of shake around the cut.'],
        ['defocus','Soft Defocus','Clean','Defocus, blend shots, then regain focus.'],
        ['lens','Lens Warp','Motion','Rounded lens distortion at the hand-off.'],
        ['ripple','Ripple Reveal','Organic','A rippling circular edge opens the next frame.'],
        ['glitch','Digital Glitch','Digital','Offset horizontal slices across the cut.'],
        ['rgb','RGB Split','Digital','Red and cyan luminance echoes with a clean finish.'],
        ['pixel','Pixel Break','Digital','Coarse pixel blocks resolve into the incoming shot.'],
        ['leak','Light Leak','Light','A feathered warm light sweep crosses the cut.'],
        ['burn','Film Burn','Light','A soft irregular burn edge reveals the next shot.'],
        ['flash','Flash Cut','Light','A brief adjustable color flash bridges the edit.'],
        ['lightWhite','White Burst','Light Flashes','A sharp full-frame light burst at the cut.'],
        ['lightWarm','Golden Bloom','Light Flashes','A warm expanding halo with a bright central pulse.'],
        ['lightCool','Ice Flash','Light Flashes','A cool cyan wash with a soft off-center bloom.'],
        ['lightDouble','Double Flash','Light Flashes','Two clean light pulses straddle the cut.'],
        ['lightStrobe','Triple Strobe','Light Flashes','Three short rhythmic flashes bridge the shots.'],
        ['lightAnamorphic','Anamorphic Flare','Light Flashes','A horizontal light streak expands across a central halo.'],
        ['lightPrism','Prism Flash','Light Flashes','Pink, violet and cyan blooms sweep across the frame.'],
        ['paper','Paper Tear','Organic','A jagged reveal with a paper-colored leading edge.'],
        ['ink','Ink Spread','Organic','An uneven ink-like blot expands across the frame.'],
        ['split','Split Slide','Motion','Two outgoing panels slide apart.'],
        ['circle','Circle Reveal','Clean','A clean circular iris opens the next shot.'],
        ['luma','Luma Dissolve','Clean','Outgoing luminance guides the incoming reveal.'],
        ['dissolve','Smooth Crossfade','Clean','A quiet dissolve for interviews and explainers.']
    ];
    function find(id) { for (var i=0;i<catalog.length;i++) { if (catalog[i][0]===id) { return catalog[i]; } } return null; }
    function validate(raw) {
        var o=raw||{}, n={id:String(o.id||''),duration:Number(o.duration),strength:Number(o.strength),direction:String(o.direction||'left'),color:String(o.color||'FFF3E0').replace(/^#/,'').toUpperCase(),handles:String(o.handles||'hold'),sourceMode:String(o.sourceMode||'composition')};
        if (!/^(composition|shots)$/.test(n.sourceMode)) { throw new Error('Choose Whole composition or Selected shots.'); }
        if (!find(n.id)) { throw new Error('Choose a transition.'); }
        if (!isFinite(n.duration)||n.duration<0.08||n.duration>10) { throw new Error('Duration must be between 0.08 and 10 seconds.'); }
        if (!isFinite(n.strength)||n.strength<1||n.strength>100) { throw new Error('Strength must be between 1 and 100%.'); }
        if (!/^(left|right|up|down)$/.test(n.direction)||!/^([0-9A-F]{6})$/.test(n.color)||!/^(hold|strict)$/.test(n.handles)) { throw new Error('Invalid direction, color or footage-handle choice.'); } return n;
    }
    // The same function drives native wrapper expressions and Canvas sketches.
    function motion(id,p,s,dir,aspect) {
        p=Math.max(0,Math.min(1,p));var boost=2,rawStrength=s,u=Math.max(0,Math.min(1,(p*p*(3-2*p)-.5)*boost+.5)),pulse=Math.sin(Math.PI*p),dx=dir==='left'?-1:dir==='right'?1:0,dy=dir==='up'?-1:dir==='down'?1:0;
        s*=boost;
        var m={ax:0,ay:0,as:1,ar:0,ao:1,bx:0,by:0,bs:1,br:0,bo:u,blur:0,flash:0};
        if(id==='punch'){m.as=1+u*.5*s;m.bs=1-(1-u)*.12*s;m.blur=pulse*22*s;}
        if(id==='pullback'){m.as=1+u*.12*s;m.bs=1+(1-u)*.5*s;m.blur=pulse*22*s;}
        if(id==='whip'){m.ax=dx*u*.35*s;m.ay=dy*u*.35*s;m.bx=-dx*(1-u)*.35*s;m.by=-dy*(1-u)*.35*s;var extra=pulse*.04*Math.max(aspect||16/9,1/(aspect||16/9));m.as=1+2*Math.abs(m.ax)+2*Math.abs(m.ay)+extra;m.bs=1+2*Math.abs(m.bx)+2*Math.abs(m.by)+extra;m.blur=pulse*60*s;}
        if(id==='spin'){m.ar=-u*30*s;m.br=(1-u)*30*s;var ratio=Math.max(aspect||16/9,1/(aspect||16/9)),ra=Math.abs(m.ar)*Math.PI/180,rb=Math.abs(m.br)*Math.PI/180;m.as=Math.cos(ra)+ratio*Math.sin(ra)+pulse*.04*ratio;m.bs=Math.cos(rb)+ratio*Math.sin(rb)+pulse*.04*ratio;m.blur=pulse*24*s;}
        if(id==='shake'){m.ax=m.bx=Math.sin(p*35)*pulse*.018*s;m.ay=m.by=Math.cos(p*43)*pulse*.012*s;m.as=m.bs=1+pulse*.08*s;m.blur=pulse*6*s;}
        if(id==='defocus'){m.blur=pulse*44*s;}
        if(id==='lens'){m.as=m.bs=1+pulse*.1*s;m.blur=pulse*8*s;}
        if(id==='flash'){m.flash=Math.min(1,Math.pow(pulse,4)*(.25+.65*rawStrength)*boost);}
        if(id==='ripple'||id==='paper'||id==='burn'||id==='ink'||id==='circle'||id==='luma'){m.bo=1;}
        if(id==='split'){m.bo=1;m.ao=0;}
        return m;
    }
    function isLightFlash(id) { return /^(lightWhite|lightWarm|lightCool|lightDouble|lightStrobe|lightAnamorphic|lightPrism)$/.test(id); }
    // Normalized descriptors drive the browser and editable native shape overlays.
    function lightProfile(id,p,s,color) {
        p=Math.max(0,Math.min(1,p));s=Math.max(0,Math.min(1,s));
        var pulse=Math.max(0,Math.sin(Math.PI*p)),env=p===0||p===1?0:pulse*pulse,gain=(.5+.5*s)*2,out=[];
        function bump(center,width) { return Math.exp(-Math.pow((p-center)/width,2)); }
        function add(kind,alpha,tint,cx,cy,rx,ry,feather) { out.push({kind:kind,alpha:Math.max(0,Math.min(1,alpha*gain*env)),color:tint,cx:cx,cy:cy,rx:rx,ry:ry,feather:feather}); }
        color=color||'FFFFFF';
        if(id==='lightWhite')add('full',Math.pow(pulse,8),color,.5,.5,1,1,0);
        if(id==='lightWarm'){add('ellipse',.9,'FFB45F',.5,.5,.12+.75*p,.12+.75*p,.13);add('full',.6*Math.pow(pulse,6),color,.5,.5,1,1,0);}
        if(id==='lightCool'){add('full',.7*Math.pow(pulse,2),'A5E8FF',.5,.5,1,1,0);add('ellipse',Math.pow(pulse,6),color,.65,.35,.4,.55,.12);}
        if(id==='lightDouble')add('full',Math.max(bump(.35,.065),bump(.65,.065)),color,.5,.5,1,1,0);
        if(id==='lightStrobe')add('full',Math.max(bump(.25,.06),bump(.5,.06),bump(.75,.06)),color,.5,.5,1,1,0);
        if(id==='lightAnamorphic'){add('ellipse',1,'AFDFFF',.5,.5,.25+.95*p,.035,.04);add('ellipse',.8*Math.pow(pulse,4),color,.5,.5,.13,.25,.08);}
        if(id==='lightPrism'){add('ellipse',.9,'FF649F',-.2+1.4*p,.35,.32,.65,.1);add('ellipse',.8,'B68AFF',.5,.5,.3,.7,.12);add('ellipse',.9,'79EAFF',1.2-1.4*p,.65,.32,.65,.1);}
        return out;
    }
    function lightGeometry(part,w,h) {
        var pts=[],i,a;for(i=0;i<64;i++){a=i/64*Math.PI*2;pts.push([(part.cx+Math.cos(a)*part.rx)*w,(part.cy+Math.sin(a)*part.ry)*h]);}return pts;
    }
    function geometry(kind,p,w,h,s,dir,offset) {
        p=Math.max(0,Math.min(1,p));s*=2;var u=Math.max(0,Math.min(1,(p*p*(3-2*p)-.5)*2+.5)),pts=[],i,x,y,a,r,edge,vertical=dir==='up'||dir==='down',reverse=dir==='right'||dir==='down';offset=(offset||0)*2*Math.sin(Math.PI*p);
        if(kind==='paper'||kind==='burn') {
            var size=vertical?h:w,other=vertical?w:h,amp=(kind==='paper'?.025:.08)*size*s,reach=u*(size+amp*4)-amp*2+offset;
            pts.push([-size,-other]);pts.push([reach,-other]);
            for(i=0;i<=32;i++){y=i/32*other;edge=reach+amp*(Math.sin(i*2.37)*.6+Math.sin(i*5.11)*.4);pts.push([edge,y]);}
            pts.push([reach,other*2]);pts.push([-size,other*2]);
            for(i=0;i<pts.length;i++){x=pts[i][0];y=pts[i][1];if(reverse)x=size-x;pts[i]=vertical?[y,x]:[x,y];}return pts;
        }
        var cx=w/2,cy=h/2,diag=Math.sqrt(w*w+h*h),base=u*diag*(kind==='ink'?.8:.62);
        if(p<=0)base=0;if(p>=1)base=diag;
        for(i=0;i<64;i++){a=i/64*Math.PI*2;r=base;if(kind==='ink')r*=1+s*(.16*Math.sin(a*7+1)+.1*Math.sin(a*13));if(kind==='ripple')r*=1+s*.055*Math.sin(a*9-p*12);pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}return pts;
    }
    // A transition's hand-off is always p=.5, even when the marker is off-center.
    function progressAt(time,start,peak,end) {
        if(time<=peak){return .5*Math.max(0,Math.min(1,(time-start)/Math.max(.000001,peak-start)));}
        return .5+.5*Math.max(0,Math.min(1,(time-peak)/Math.max(.000001,end-peak)));
    }
    function clipTime(time,start,outPoint,peak,frame,sourceStart,sourcePeak,sourceEnd) {
        var end=Math.max(start+.000002,outPoint-frame);
        peak=Math.max(start+.000001,Math.min(end-.000001,peak));
        var p=progressAt(time,start,peak,end);
        return p<=.5?sourceStart+(sourcePeak-sourceStart)*p*2:sourcePeak+(sourceEnd-sourcePeak)*(p-.5)*2;
    }
    return {catalog:catalog,find:find,validate:validate,motion:motion,isLightFlash:isLightFlash,lightProfile:lightProfile,lightGeometry:lightGeometry,geometry:geometry,progressAt:progressAt,clipTime:clipTime};
}());
if (typeof module !== 'undefined' && module.exports) { module.exports=GoatFXTransitionData; }


// Source: src/core/transitions.jsx
// Two-shot visual transitions. Originals and their audio are never modified.
var BC_TR_TAG = '[GOAT FX Transition v1] ';
function bcTrExpressions(group) {
    var i,p;if(group.numProperties){for(i=1;i<=group.numProperties;i++){p=group.property(i);if(!p)continue;if(p.numProperties){bcTrExpressions(p);}else{if(p.expressionEnabled&&p.expression){throw new Error('Bake expressions or precompose the selected shots before applying a transition.');}if(typeof PropertyValueType.LAYER_INDEX!=='undefined'&&p.propertyValueType===PropertyValueType.LAYER_INDEX&&p.value!==0){throw new Error('Precompose shots with layer-control dependencies first.');}}}}
}
function bcTrIsShot(layer) {
    return layer && (layer.source instanceof CompItem || layer.source instanceof FootageItem) &&
        layer.hasVideo !== false && layer.enabled !== false && !layer.guideLayer && !layer.adjustmentLayer && !layer.nullLayer &&
        currentPanelComment(layer.comment).indexOf(BC_TR_TAG) !== 0;
}
function bcTrFindShots(c, selected, options) {
    if (selected.length === 2) { return selected; }
    var frames = Math.max(3, Math.round(options.duration * c.frameRate));
    var start = c.time - Math.floor(frames / 2) * c.frameDuration;
    var end = c.time + Math.ceil(frames / 2) * c.frameDuration;
    var tolerance = c.frameDuration * .01, best = null, distance = Infinity, ambiguous = false, i, x, y, a, b, delta;
    if (!isFinite(c.time)) { throw new Error('Move the playhead to the desired transition peak.'); }
    for (i = 1; i < c.numLayers; i++) {
        x = c.layer(i); y = c.layer(i + 1);
        if (!bcTrIsShot(x) || !bcTrIsShot(y)) { continue; }
        a = x.inPoint < y.inPoint ? x : y; b = a === x ? y : x;
        if (Math.abs(a.outPoint - b.inPoint) > tolerance || b.inPoint < start - tolerance || b.inPoint > end + tolerance) { continue; }
        delta = Math.abs(b.inPoint - c.time);
        if (delta < distance - tolerance) { best = [a, b]; distance = delta; ambiguous = false; }
        else if (Math.abs(delta - distance) <= tolerance) { ambiguous = true; }
    }
    if (ambiguous) { throw new Error('More than one footage edit is near the playhead. Select the two shots you want to transition.'); }
    if (!best) { throw new Error('No adjoining footage edit was found at the playhead. Move the playhead to a cut between two footage/precomp shots, or select both shots explicitly.'); }
    return best;
}
// Default mode captures the whole scene, including text, shapes, parenting,
// expressions and non-adjacent layers. An actual footage cut is not required.
function bcTrCompositionCheck(c,o) {
    var cut=c.time,frames=Math.max(3,Math.round(o.duration*c.frameRate)),i,l,visible=0,solo=false;
    if(!isFinite(cut)){throw new Error('Move the playhead to the desired peak.');}
    var start=cut-Math.floor(frames/2)*c.frameDuration,end=cut+Math.ceil(frames/2)*c.frameDuration;
    if(start<0||end>c.duration){throw new Error('Shorten the duration or move the playhead away from the composition edges.');}
    for(i=1;i<=c.numLayers;i++){
        l=c.layer(i);
        if(currentPanelComment(l.comment).indexOf(BC_TR_TAG)===0){
            if(l.inPoint<end-.00001&&l.outPoint>start+.00001){throw new Error('A GOAT FX transition already overlaps this position. Remove it before applying another.');}
        }else{if(l.solo){solo=true;}if(l.enabled!==false&&!l.guideLayer&&!l.nullLayer){visible++;}}
    }
    if(!visible){throw new Error('Add visible text, shapes or footage to this composition first.');}
    return {c:c,o:o,start:start,end:end,cut:cut,frames:frames,held:[],holdLayers:[],scene:true,solo:solo};
}
function bcTrCheck(raw) {
    var o=GoatFXTransitionData.validate(raw),c=getActiveComp(),layers=c.selectedLayers,a,b,i,l,start,end,cut,frames,held=[],holdLayers=[];
    if(o.sourceMode==='composition'){return bcTrCompositionCheck(c,o);}
    layers=bcTrFindShots(c,layers,o);
    for(i=0;i<2;i++){
        l=layers[i];
        if(l.locked){throw new Error('Unlock both selected shots first.');}
        if(!(l.source instanceof CompItem)&&!(l.source instanceof FootageItem)){throw new Error('Select footage or precomp layers. Precompose text and shapes first.');}
        if(l.hasVideo===false||l.enabled===false||l.solo||l.guideLayer||l.threeDLayer||l.parent||l.adjustmentLayer||l.nullLayer||l.hasTrackMatte||l.isTrackMatte||l.collapseTransformation||l.preserveTransparency){throw new Error('Use ordinary enabled 2D shots with no parenting, mattes, solo or collapse transformations. Precompose complex shots first.');}
        if(l.timeRemapEnabled||l.stretch!==100||l.blendingMode!==BlendingMode.NORMAL){throw new Error('Precompose retimed or blended shots first. Transitions require 100% speed and Normal blending.');}
        if(l.source.footageMissing){throw new Error('Relink missing footage before applying a transition.');}
        bcTrExpressions(l);
    }
    if(Math.abs(layers[0].index-layers[1].index)!==1){throw new Error('The two shots must be adjacent in the layer stack. Keep titles above both shots.');}
    a=layers[0].inPoint<layers[1].inPoint?layers[0]:layers[1];b=a===layers[0]?layers[1]:layers[0];cut=c.time;
    if(Math.abs(a.outPoint-b.inPoint)>c.frameDuration*.01){throw new Error('The outgoing end and incoming start must meet at one cut, with no gap or overlap.');}
    if(!isFinite(cut)){throw new Error('Move the playhead to the desired transition peak.');}
    frames=Math.max(3,Math.round(o.duration*c.frameRate));start=cut-Math.floor(frames/2)*c.frameDuration;end=cut+Math.ceil(frames/2)*c.frameDuration;
    if(start<0||end>c.duration||start<a.inPoint||end>b.outPoint){throw new Error('Move the playhead inside the selected shots or shorten the transition so its full length fits in the composition.');}
    for(i=0;i<2;i++){
        l=i?a:b;
        if(l.source instanceof FootageItem&&(l.source.mainSource.isStill||l.source.mainSource instanceof SolidSource)){continue;}
        var last=Math.max(0,l.source.duration-1/(l.source.frameRate||c.frameRate));
        if(start-l.startTime<-.00001||end-c.frameDuration-l.startTime>last+.00001){if(o.handles==='strict'){throw new Error('Not enough extra footage around the cut. Trim from longer shots, shorten the duration, or choose Hold edge frames.');}if(!l.canSetTimeRemapEnabled){throw new Error('This shot cannot hold edge frames. Precompose it first.');}held.push(l.name);holdLayers.push(l);}
    }
    for(i=1;i<=c.numLayers;i++){l=c.layer(i);if(currentPanelComment(l.comment).indexOf(BC_TR_TAG)===0&&l.inPoint<end-.00001&&l.outPoint>start+.00001){throw new Error('A GOAT FX transition already overlaps this cut. Remove it before applying another.');}}
    return {c:c,a:a,b:b,o:o,start:start,end:end,cut:cut,held:held,holdLayers:holdLayers,frames:frames};
}
function bcTrInspect(raw){var x=bcTrCheck(raw);if(x.scene){return {scope:'composition',cut:x.cut,start:x.start,end:x.end,frames:x.frames,held:[],message:'Whole composition, including text and backgrounds. CUT at playhead '+x.cut.toFixed(3)+' s; '+x.frames+' frames. No selection or edit boundary is required.'};}return {outgoing:x.a.name,incoming:x.b.name,cut:x.cut,start:x.start,end:x.end,frames:x.frames,held:x.held,message:'A: '+x.a.name+' → B: '+x.b.name+'. Peak at playhead '+x.cut.toFixed(3)+' s; '+x.frames+' frames'+(x.held.length?'. Edge frames will hold for: '+x.held.join(', '):'. Extra source frames are available.')};}
function bcTrTransform(l,name){return l.property('ADBE Transform Group').property(name);}
function bcTrExpr(prop,code){if(!prop||!prop.canSetExpression){throw new Error('A required native property is unavailable.');}prop.expression=code;prop.expressionEnabled=true;if(prop.expressionError){throw new Error(prop.expressionError);}}
function bcTrHeader(x){return 'var p=('+GoatFXTransitionData.progressAt.toString()+')(time,'+x.start+','+x.cut+','+(x.end-x.c.frameDuration)+'),s='+x.o.strength/100+',boost=2,u=Math.max(0,Math.min(1,(p*p*(3-2*p)-.5)*boost+.5)),pulse=Math.sin(Math.PI*p);\n';}
function bcTrEditablePeak(layer,x) {
    layer.timeRemapEnabled=true;
    layer.inPoint=x.start;layer.outPoint=x.end;
    var remap=layer.property('ADBE Time Remapping');
    // Keep AE's initial keys so Time Remap stays enabled. The expression below
    // supplies the source time directly and does not depend on their values.
    var marker=new MarkerValue('CUT');
    marker.duration=0;
    layer.property('ADBE Marker').setValueAtTime(x.cut,marker);
    // Only this layer's marker and handles are referenced: renaming or moving
    // the layer/comp cannot break the link to the generated source animation.
    var code='var peak=(inPoint+outPoint)/2;try{peak=thisLayer.marker.key("CUT").time;}catch(e){}\n';
    code+='var progressAt='+GoatFXTransitionData.progressAt.toString()+';\n';
    code+='('+GoatFXTransitionData.clipTime.toString()+')(time,inPoint,outPoint,peak,thisComp.frameDuration,'+x.start+','+x.cut+','+(x.end-x.c.frameDuration)+');';
    bcTrExpr(remap,code);
}

function bcTrMotion(l,x,side){
    var code=bcTrHeader(x)+'var m=('+GoatFXTransitionData.motion.toString()+')('+JSON.stringify(x.o.id)+',p,s,'+JSON.stringify(x.o.direction)+','+(x.c.width/x.c.height)+');\n',w=x.c.width,h=x.c.height;
    bcTrExpr(bcTrTransform(l,'ADBE Position'),code+'['+w+'*(.5+m.'+side+'x),'+h+'*(.5+m.'+side+'y)]');
    bcTrExpr(bcTrTransform(l,'ADBE Scale'),code+'[100*m.'+side+'s,100*m.'+side+'s]');
    bcTrExpr(bcTrTransform(l,'ADBE Rotate Z'),code+'m.'+side+'r');
    bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'100*m.'+side+'o');
}
function bcTrFx(l,name){var effects=l.property('ADBE Effect Parade');if(!effects.canAddProperty(name)){throw new Error('Required built-in effect unavailable: '+name+'. No transition was applied.');}var fx=effects.addProperty(name);fx.name='Transition / '+name;return fx;}
function bcTrBlur(l,x,directional){var fx=bcTrFx(l,directional?'ADBE Motion Blur':'ADBE Gaussian Blur 2'),code=bcTrHeader(x),amp=x.o.id==='whip'?60:x.o.id==='spin'?24:x.o.id==='defocus'?44:x.o.id==='shake'?6:22;
    if(directional){fx.property(1).setValue(x.o.direction==='up'||x.o.direction==='down'?0:90);bcTrExpr(fx.property(2),code+'pulse*'+amp+'*s*boost*'+x.c.width/1920+';');}
    else{bcTrExpr(fx.property(1),code+'pulse*'+amp+'*s*boost*'+x.c.width/1920+';');fx.property(3).setValue(true);}
}
function bcTrMask(l,x,kind,offset,feather){var masks=l.property('ADBE Mask Parade'),m=masks.addProperty('ADBE Mask Atom');m.name='Transition / '+kind;m.maskMode=MaskMode.ADD;var index=m.propertyIndex;bcTrExpr(m.property('ADBE Mask Shape'),bcTrHeader(x)+'var pts=('+GoatFXTransitionData.geometry.toString()+')('+JSON.stringify(kind)+',p,'+x.c.width+','+x.c.height+',s,'+JSON.stringify(x.o.direction)+','+(offset||0)+');createPath(pts,[],[],true);');bcTrExpr(masks.property(index).property('ADBE Mask Feather'),bcTrHeader(x)+'var f='+(feather||0)+'*pulse*boost;[f,f];');return index;}
function bcTrRectMask(l,pts){var m=l.property('ADBE Mask Parade').addProperty('ADBE Mask Atom'),shape=new Shape();shape.vertices=pts;shape.inTangents=[];shape.outTangents=[];for(var i=0;i<pts.length;i++){shape.inTangents.push([0,0]);shape.outTangents.push([0,0]);}shape.closed=true;m.maskMode=MaskMode.ADD;m.property('ADBE Mask Shape').setValue(shape);}
function bcTrColor(hex){var n=parseInt(hex,16);return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];}
function bcTrShape(c,name,color){var l=c.layers.addShape();l.name=name;var v=l.property('ADBE Root Vectors Group'),g=v.addProperty('ADBE Vector Group'),idx=g.propertyIndex,r=g.property('ADBE Vectors Group').addProperty('ADBE Vector Shape - Rect');r.property('ADBE Vector Rect Size').setValue([c.width,c.height]);tasSetValue(v.property(idx).property('ADBE Vectors Group').addProperty('ADBE Vector Graphic - Fill').property('ADBE Vector Fill Color'),[color[0],color[1],color[2]]);bcTrTransform(l,'ADBE Position').setValue([0,0]);v.property(idx).property('ADBE Vectors Group').property('ADBE Vector Shape - Rect').property('ADBE Vector Rect Position').setValue([c.width/2,c.height/2]);return l;}
// Seven light treatments use generated shapes only; source layers stay untouched.
function bcTrLightFlash(t,x) {
    var parts=GoatFXTransitionData.lightProfile(x.o.id,.5,x.o.strength/100,x.o.color),i,l,m,code,base=bcTrHeader(x),w=x.c.width,h=x.c.height;
    for(i=0;i<parts.length;i++){
        l=bcTrShape(t,'Light flash / '+GoatFXTransitionData.find(x.o.id)[1]+' / '+(i+1),bcTrColor(parts[i].color));l.blendingMode=BlendingMode.SCREEN;
        code=base+'var part=('+GoatFXTransitionData.lightProfile.toString()+')('+JSON.stringify(x.o.id)+',p,s,'+JSON.stringify(x.o.color)+')['+i+'];\n';
        bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'part.alpha*100;');
        if(parts[i].kind!=='full'){
            m=l.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');m.name='Light flash envelope';m.maskMode=MaskMode.ADD;
            bcTrExpr(m.property('ADBE Mask Shape'),code+'var pts=('+GoatFXTransitionData.lightGeometry.toString()+')(part,'+w+','+h+');createPath(pts,[],[],true);');
            m.property('ADBE Mask Feather').setValue([parts[i].feather*w,parts[i].feather*h]);
        }
    }
}
function bcTrWrapper(c,source,name,x){var l=c.layers.add(source);l.name=name;l.startTime=0;l.inPoint=x.start;l.outPoint=x.end;l.audioEnabled=false;bcTrTransform(l,'ADBE Anchor Point').setValue([c.width/2,c.height/2]);bcTrTransform(l,'ADBE Position').setValue([c.width/2,c.height/2]);return l;}
function bcTrBuild(x,resources,folder){
    var c=x.c,w=c.width,h=c.height,code=bcTrHeader(x),id=x.o.id,i,l,shot,copy,shots=[],t,a,b,fx,overlay,top,mask,shift;
    function comp(name){var result=app.project.items.addComp('Transition / '+name,w,h,c.pixelAspect,c.duration,c.frameRate);resources.push(result);result.parentFolder=folder;result.comment=BC_TR_TAG;result.displayStartTime=0;result.time=x.cut;result.motionBlur=c.motionBlur;result.frameBlending=c.frameBlending;result.shutterAngle=c.shutterAngle;result.shutterPhase=c.shutterPhase;return result;}
    if(x.scene){
        // Duplicate before inserting the new overlay, so the graph cannot contain
        // that overlay. Keep the complete scene hierarchy and local expressions.
        var snapshot=c.duplicate();resources.push(snapshot);snapshot.name='Transition / Scene snapshot';snapshot.comment=BC_TR_TAG;snapshot.parentFolder=folder;
        for(i=snapshot.numLayers;i>=1;i--){if(currentPanelComment(snapshot.layer(i).comment).indexOf(BC_TR_TAG)===0){snapshot.layer(i).locked=false;snapshot.layer(i).remove();}}
        for(i=0;i<2;i++){
            shot=comp(i?'B / after CUT':'A / before CUT');copy=shot.layers.add(snapshot);copy.name=i?'Scene after CUT':'Scene before CUT';copy.startTime=0;copy.audioEnabled=false;copy.timeRemapEnabled=true;
            var sceneTime=i?'Math.max(time,'+x.cut+')':'Math.min(time,'+Math.max(0,x.cut-c.frameDuration)+')';
            bcTrExpr(copy.property('ADBE Time Remapping'),'Math.max(0,Math.min('+Math.max(0,c.duration-c.frameDuration)+','+sceneTime+'));');
            copy.inPoint=x.start;copy.outPoint=x.end;copy.selected=false;shots.push(shot);
        }
    }else{
    for(i=0;i<2;i++){
        l=i?x.b:x.a;shot=comp(i?'B / '+l.name:'A / '+l.name);l.copyToComp(shot);copy=shot.layer(1);copy.locked=false;copy.audioEnabled=false;copy.selected=false;copy.inPoint=x.start;copy.outPoint=x.end;
        if(tasContains(x.holdLayers,l)){
            copy.timeRemapEnabled=true;
            var last=Math.max(0,l.source.duration-1/(l.source.frameRate||c.frameRate));bcTrExpr(copy.property('ADBE Time Remapping'),'Math.max(0,Math.min('+last+',time-'+l.startTime+'));');copy.inPoint=x.start;copy.outPoint=x.end;
        }shots.push(shot);
    }
    }
    t=comp(GoatFXTransitionData.find(id)[1]);bcTrShape(t,'Opaque transition backing',c.bgColor||[0,0,0]);a=bcTrWrapper(t,shots[0],'A / outgoing',x);b=bcTrWrapper(t,shots[1],'B / incoming',x);bcTrMotion(a,x,'a');bcTrMotion(b,x,'b');
    if(/^(punch|pullback|whip|spin|shake|defocus)$/.test(id)){bcTrBlur(a,x,id==='whip');bcTrBlur(b,x,id==='whip');}
    if(id==='lens'){for(i=0;i<2;i++){l=i?b:a;fx=bcTrFx(l,'ADBE Spherize');bcTrExpr(fx.property(1),code+'pulse*90*s;');fx.property(2).setValue([w/2,h/2]);}}
    if(/^(circle|ripple|ink|paper|burn)$/.test(id)){
        if(id==='paper'||id==='burn'){
            var colors=id==='paper'?[[.12,.1,.08],bcTrColor(x.o.color)]:[[.85,.12,.015],bcTrColor(x.o.color)];
            for(i=0;i<2;i++){l=bcTrShape(t,id==='paper'?'Paper edge '+i:'Burn glow '+i,colors[i]);l.moveAfter(b);bcTrMask(l,x,id,(i?8:16)*w/1920,id==='burn'?(i?25:65)*w/1920:0);if(id==='burn')l.blendingMode=BlendingMode.SCREEN;}
        }
        bcTrMask(b,x,id,0,id==='burn'?18*w/1920:id==='ink'?2*w/1920:0);
    }
    if(id==='glitch'){
        for(i=0;i<8;i++){l=bcTrWrapper(t,i%2?shots[1]:shots[0],'Glitch slice '+(i+1),x);bcTrRectMask(l,[[0,h*i/8],[w,h*i/8],[w,h*(i+1)/8],[0,h*(i+1)/8]]);bcTrExpr(bcTrTransform(l,'ADBE Position'),code+'['+w+'*(.5+Math.sin(Math.floor(p*18)*17+'+i+')*pulse*.13*s),'+h/2+'];');bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'Math.min(100,Math.pow(pulse,2)*160*s);');}
    }
    if(id==='rgb'){
        for(i=0;i<2;i++){l=bcTrWrapper(t,i?shots[1]:shots[0],i?'Cyan luminance echo':'Red luminance echo',x);l.blendingMode=BlendingMode.ADD;fx=bcTrFx(l,'ADBE Tint');tasSetValue(fx.property(1),[0,0,0]);tasSetValue(fx.property(2),i?[0,1,1]:[1,0,0]);bcTrExpr(bcTrTransform(l,'ADBE Position'),code+'['+w+'*(.5+'+(i?-1:1)+'*pulse*.036*s),'+h/2+'];');bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'pulse*90*s;');}
    }
    if(id==='pixel'){for(i=0;i<2;i++){fx=bcTrFx(i?b:a,'ADBE Mosaic');bcTrExpr(fx.property(1),code+'Math.round('+w+'/(1+pulse*60*s));');bcTrExpr(fx.property(2),code+'Math.round('+h+'/(1+pulse*60*s));');fx.property(3).setValue(true);}}
    if(GoatFXTransitionData.isLightFlash(id)){bcTrLightFlash(t,x);}
    if(id==='flash'){l=bcTrShape(t,'Flash color',bcTrColor(x.o.color));bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'Math.min(100,Math.pow(pulse,4)*(25+65*s)*boost);');}
    if(id==='leak'){
        for(i=0;i<2;i++){l=bcTrShape(t,'Light sweep '+(i+1),i?bcTrColor(x.o.color):[1,.25,.08]);l.blendingMode=BlendingMode.SCREEN;mask=l.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');mask.maskMode=MaskMode.ADD;
            bcTrExpr(mask.property('ADBE Mask Shape'),code+'var cx=(-.4+1.8*u)*'+w+',cy='+h*(i?.35:.7)+',r='+w*(i?.4:.28)+';var pts=[];for(var k=0;k<48;k++){var ang=k/48*Math.PI*2;pts.push([cx+Math.cos(ang)*r,cy+Math.sin(ang)*r]);}createPath(pts,[],[],true);');mask.property('ADBE Mask Feather').setValue([w*.18,w*.18]);bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'Math.min(100,pulse*(20+55*s)*boost);');}
    }
    if(id==='split'){
        var vert=x.o.direction==='up'||x.o.direction==='down';
        for(i=0;i<2;i++){l=bcTrWrapper(t,shots[0],'Outgoing panel '+(i+1),x);bcTrRectMask(l,vert?[[0,h*i/2],[w,h*i/2],[w,h*(i+1)/2],[0,h*(i+1)/2]]:[[w*i/2,0],[w*(i+1)/2,0],[w*(i+1)/2,h],[w*i/2,h]]);shift=(i?1:-1);bcTrExpr(bcTrTransform(l,'ADBE Position'),code+'['+w/2+(vert?'':('+'+shift+'*u*'+w/2))+','+h/2+(vert?('+'+shift+'*u*'+h/2):'')+'];');}
    }
    if(id==='luma'){fx=bcTrFx(b,'ADBE Gradient Wipe');bcTrExpr(fx.property(1),code+'100*(1-u);');fx.property(2).setValue(8+x.o.strength*.6);fx.property(3).setValue(a.index);}
    // Put the fully built overlay immediately above the selected pair; titles above it remain visible.
    top=x.scene?c.layer(1):(x.a.index<x.b.index?x.a:x.b);overlay=c.layers.add(t);resources.push(overlay);overlay.name='Transition / '+GoatFXTransitionData.find(id)[1];overlay.startTime=0;overlay.inPoint=x.start;overlay.outPoint=x.end;overlay.audioEnabled=false;if(x.scene&&x.solo){overlay.solo=true;}overlay.label=8;overlay.comment=BC_TR_TAG+JSON.stringify({folder:folder.id,comp:t.id,peak:x.cut,version:2,sourceMode:x.o.sourceMode});bcTrEditablePeak(overlay,x);overlay.moveBefore(top);return overlay;
}
function bcTrApply(raw){return runAction('Apply Transition',function(){var x=bcTrCheck(raw),resources=[],folder,root,i;
    try{folder=app.project.items.addFolder('GOAT FX Transition / '+GoatFXTransitionData.find(x.o.id)[1]);folder.comment=BC_TR_TAG;root=bcTrBuild(x,resources,folder);for(i=1;i<=x.c.numLayers;i++){x.c.layer(i).selected=false;}root.selected=true;x.c.openInViewer();x.c.time=x.cut;return {message:'Applied '+GoatFXTransitionData.find(x.o.id)[1]+(x.scene?' to the whole composition':'')+' at the playhead ('+x.frames+' frames). Drag its CUT marker to move the peak; trim either clip edge to change its length.'+(x.held.length?' Held edge frames: '+x.held.join(', ')+'.':'')+' Undo once to remove.',held:x.held};}
    catch(error){for(i=resources.length-1;i>=0;i--){try{resources[i].remove();}catch(e){}}if(folder){try{if(folder.numItems===0)folder.remove();}catch(f){}}throw error;}
});}
function bcTrRemove(){return runAction('Remove Transition',function(){var c=getActiveComp(),s=c.selectedLayers;if(s.length!==1||s[0].locked||currentPanelComment(s[0].comment).indexOf(BC_TR_TAG)!==0){throw new Error('Select one unlocked GOAT FX transition layer to remove.');}var root=s[0],meta=JSON.parse(root.comment.substr(root.comment.indexOf('] ') + 2)),source=root.source,folder=source.parentFolder,i,items=[],removed=0;
    if(source.id!==meta.comp||folder.id!==meta.folder||currentPanelComment(folder.comment)!==BC_TR_TAG){throw new Error('The generated resources changed. Remove the overlay manually or use native Undo.');}root.remove();
    for(i=1;i<=folder.numItems;i++){items.push(folder.item(i));}
    var passes=items.length;for(var pass=0;pass<passes;pass++){for(i=items.length-1;i>=0;i--){try{if(items[i] instanceof CompItem&&currentPanelComment(items[i].comment)===BC_TR_TAG&&items[i].usedIn.length===0){items[i].remove();items.splice(i,1);removed++;}}catch(e){}}}
    if(folder.numItems===0)folder.remove();return {message:'Transition removed. Original shots and audio remain unchanged. Shared generated resources were retained.'};
});}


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
        var result, o, i;
        if (command === "autoSaveNow") { return bcAutoSaveController().saveNow(); }
        if (command === "autoSaveOpenFolder") { return bcAutoSaveController().openFolder(); }
        if (command === "autoSaveInterval") { return bcAutoSaveController().setInterval(a.seconds); }
        if (command === "autoSaveStatus") { return bcAutoSaveController().status(); }
        if (command === "autoSaveStart") { return bcAutoSaveController().start(); }
        if (command === "autoSaveStop") { return bcAutoSaveController().stop(); }
        if (command === "youtubeContext") { return bcYoutubeContext(); }
        if (command === "youtubeImport") { return bcYoutubeImport(a); }
        if (command === "fontPairingContext") { return bcPairContext(); }
        if (command === "fontPairingCreate") { return bcPairCreate(a.id); }
        if (command === "transitionContext") { var transitionComp = tasActiveComp(); return {width: transitionComp ? transitionComp.width : 1920, height: transitionComp ? transitionComp.height : 1080, fps: transitionComp ? transitionComp.frameRate : 30}; }
        if (command === "transitionInspect") { return bcTrInspect(a.options); }
        if (command === "transitionApply") { return bcTrApply(a.options); }
        if (command === "transitionRemove") { return bcTrRemove(); }
        if (command === "organizerContext") { return bcOrgContext(); }
        if (command === "organizerPreview") { return bcOrgPreview(a.options); }
        if (command === "organizerApply") { return bcOrgApply(a.token); }
        if (command === "organizerRestore") { return bcOrgRestore(); }
        if (command === "init") {
            runAction("Initialize Auto Save", function () { bcAutoSaveController(); }, {undo: false});
            return state();
        }
        if (command === "captionContext") { return bcCaptionContext(); }
        if (command === "captionSource") { return bcCaptionSource(); }
        if (command === "createCaptions") { return bcCreateCaptions(a.cues, a.anchor, a.style); }
        if (command === "documentary") { return bcDocCreate(a.options, a.mode, a.startAt); }
        if (command === "documentaryRead") { return bcDocRead(); }
        if (command === "documentaryContext") { return bcDocContext(); }
        if (command === "documentaryOpen") { return bcDocOpen(); }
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
        version: "b5847a1e567392dc",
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
