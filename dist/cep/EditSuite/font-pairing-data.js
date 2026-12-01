/* Shared typography recipes. Sizes are relative to a 1920px composition. */
var EditSuiteFontPairingData = (function () {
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
if(typeof module!=="undefined" && module.exports)module.exports=EditSuiteFontPairingData;
