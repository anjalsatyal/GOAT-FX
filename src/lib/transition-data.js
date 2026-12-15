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
        {id:"flashBlock", name:"Flash Block", source:"sequence", frames:5, steps:true, cue:"blocks", amount:75, control:"Gain", audio:"Relay clicks", hint:"Five bright vertical blocks jump across the frame."},
        {id:"invertStrobe", name:"Invert Blur Strobe", source:"sequence", frames:4, steps:true, cue:"strobe", amount:100, control:"Intensity", audio:"Static burst", hint:"Flashing imagery. Four fast cuts combine inversion, directional blur and a monochrome frame."},
        {id:"punchCut", name:"Multi-Frame Punch Cut", source:"sequence", frames:6, steps:true, cue:"punch", amount:75, control:"Punch", audio:"Impact hits", hint:"Three punch-ins on each side of CUT with changing crops, blur and inversion."}
    ];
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
    return {catalog:catalog, validate:validate, pushVector:pushVector, sequenceSettings:sequenceSettings};
}());
