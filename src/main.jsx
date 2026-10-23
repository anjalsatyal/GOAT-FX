// Development entry point; build.js expands includes inside this one scope.
(function (thisObj) {
    #include "lib/json2.js"
    #include "core/utils.jsx"
    #include "core/comps.jsx"
    #include "core/layers.jsx"
    #include "core/keyframes.jsx"
    #include "ui.jsx"
    buildPanel(thisObj);
}(this));
