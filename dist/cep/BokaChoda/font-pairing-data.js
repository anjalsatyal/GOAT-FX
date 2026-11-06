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
            {text:"SATOSHI REGULAR", font:"Satoshi-Regular", label:"Satoshi Regular", size:58, tracking:220, color:[0.16,0.12,0.15]}], leading:150, baselines:[530,680]}
    ];
    function find(id) { for(var i=0;i<catalog.length;i++){if(catalog[i].id===id)return catalog[i];}return null; }
    return {catalog:catalog, find:find};
}());
if(typeof module!=="undefined" && module.exports)module.exports=BokaFontPairingData;
