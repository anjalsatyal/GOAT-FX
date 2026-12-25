// CEP host entry. The existing engines stay ES3 and run in After Effects.
(function () {
    #include "../lib/json2.js"
    var notices = [];
    // Keep core alerts visible in the panel's persistent feedback area.
    function alert(message) { notices.push(String(message)); }
    #include "../core/utils.jsx"
    #include "../core/autoSave.jsx"
    #include "../core/comps.jsx"
    #include "../core/layers.jsx"
    #include "../core/keyframes.jsx"
    #include "../core/textCatalog.jsx"
    #include "../core/textStudio.jsx"
    #include "../core/textAnimation.jsx"
    #include "../core/textPresets.jsx"
    #include "../core/workspace.jsx"
    #include "../core/nepali.jsx"
    #include "../core/spell.jsx"
    #include "../lib/safe-guides.js"
    #include "../core/social.jsx"
    #include "../core/masterExport.jsx"
    #include "../core/captions.jsx"
    #include "../core/autoCaptions.jsx"
    #include "../core/organizer.jsx"
    #include "../lib/transition-data.js"
    #include "../core/flashSlide.jsx"
    #include "../core/gridReveal.jsx"
    #include "../core/liquidGlass.jsx"
    #include "../core/textGlow.jsx"
    #include "../lib/break-data.js"
    #include "../core/break.jsx"
    #include "../core/uiSlicer.jsx"
    #include "../core/filmTransitions.jsx"
    #include "../core/transitions.jsx"
    #include "../core/pixelScan.jsx"
    #include "../lib/font-pairing-data.js"
    #include "../core/fontPairings.jsx"
    #include "../core/youtube.jsx"
    #include "../core/clipDrop.jsx"
    #include "../lib/motion-data.js"
    #include "../core/motion.jsx"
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
        version: "__GOAT_FX_BUILD_ID__",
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
