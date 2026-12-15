// Shared by CEP and ExtendScript.
var GoatFXTransitionData = (function () {
    var catalog = [
        {id:"dissolve", name:"Cross Dissolve", source:"shots"},
        {id:"dip", name:"Dip to Black", source:"adjustment"},
        {id:"push", name:"Push Frame", source:"shots"},
        {id:"zoom", name:"Zoom In", source:"scene"},
        {id:"blur", name:"Blur", source:"adjustment"}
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
    function validate(options) {
        var i, frames = options && options.frames;
        if (typeof frames !== "number" || frames !== Math.floor(frames) || frames < 4 || frames > 120) {
            throw new Error("Use a whole number from 4 to 120 frames.");
        }
        if (options.target !== undefined && options.target !== "playhead" && options.target !== "layers") {
            throw new Error("Choose the playhead or two selected layers.");
        }
        if (options.id === "push") {
            pushVector(options.direction);
            checkAmount(options.blur);
            checkAmount(options.fadeIn);
        }
        for (i = 0; i < catalog.length; i++) {
            if (catalog[i].id === options.id) { return catalog[i]; }
        }
        throw new Error("Choose a transition from the gallery.");
    }
    return {catalog:catalog, validate:validate, pushVector:pushVector};
}());
