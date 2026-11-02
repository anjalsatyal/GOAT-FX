/* Shared typography recipes. Sizes are relative to a 1920px composition. */
var BokaFontPairingData = (function () {
    var catalog = [
        {id:"compressed", name:"Compressed Contrast", lines:[
            {text:"COLLVETICA HEAVY COMPRESSED", font:"Coolvetica-HeavyComp", label:"Coolvetica Heavy Compressed", size:235, tracking:0, color:[0.8,0,0]},
            {text:"POPPINS LIGHT", font:"Poppins-Light", label:"Poppins Light", size:66, tracking:320, color:[0,0,0]}], leading:90},
        {id:"headliner", name:"Headline Authority", lines:[
            {text:"SF PRO DISPLAY BLACK", font:"SFProDisplay-Black", label:"SF Pro Display Black", size:54, tracking:-35, color:[0,0,0]},
            {text:"HEADLINER FONT", font:"HeadlinerNo.45", label:"Headliner No.45", size:400, tracking:0, color:[0.8,0,0]}], leading:390},
        {id:"editorial", name:"Editorial Classic", lines:[
            {text:"Playfair Display", font:"PlayfairDisplayRoman-Regular", label:"Playfair Display Regular", size:235, tracking:-65, color:[0.8,0,0]},
            {text:"Gilroy Regular", font:"Gilroy-Regular", label:"Gilroy Regular", size:86, tracking:-40, color:[0,0,0]}], leading:115}
    ];
    function find(id) { for(var i=0;i<catalog.length;i++){if(catalog[i].id===id)return catalog[i];}return null; }
    return {catalog:catalog, find:find};
}());
if(typeof module!=="undefined" && module.exports)module.exports=BokaFontPairingData;
