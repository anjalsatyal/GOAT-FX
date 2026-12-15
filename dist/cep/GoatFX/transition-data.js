// Shared by CEP and ExtendScript.
var GoatFXTransitionData = (function () {
    var catalog = [
        {id:"dissolve", name:"Cross Dissolve", overlap:true},
        {id:"dip", name:"Dip to Black"},
        {id:"push", name:"Push Left", overlap:true},
        {id:"zoom", name:"Zoom In"},
        {id:"blur", name:"Blur"}
    ];
    function validate(options) {
        var i, frames = options && options.frames;
        if (typeof frames !== "number" || frames !== Math.floor(frames) || frames < 4 || frames > 120) {
            throw new Error("Use a whole number from 4 to 120 frames.");
        }
        for (i = 0; i < catalog.length; i++) {
            if (catalog[i].id === options.id) { return catalog[i]; }
        }
        throw new Error("Choose a transition from the gallery.");
    }
    return {catalog:catalog, validate:validate};
}());
