// Development entry point; build.js expands includes inside this one scope.
(function (thisObj) {
    #include "lib/json2.js"
    #include "core/utils.jsx"
    #include "core/comps.jsx"
    #include "core/layers.jsx"
    #include "core/keyframes.jsx"
    #include "core/textCatalog.jsx"
    #include "core/textStudio.jsx"
    #include "core/textAnimation.jsx"
    #include "core/textPresets.jsx"
    #include "core/workspace.jsx"
    #include "ui/preview.jsx"
    #include "ui/workspace.jsx"
    #include "ui/textStudio.jsx"
    #include "ui.jsx"
    buildPanel(thisObj);
}(this));
