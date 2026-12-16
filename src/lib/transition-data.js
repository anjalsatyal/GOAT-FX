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
        {id:"gridReveal", name:"Grid Reveal", source:"sequence", frames:24, cue:"grid", amount:85, control:"Flash", audio:"Tile clicks"},
        {id:"flashBlock", name:"Flash Block", source:"sequence", frames:5, steps:true, cue:"blocks", amount:75, control:"Gain", audio:"Relay clicks", hint:"Five bright vertical blocks jump across the frame."},
        {id:"invertStrobe", name:"Invert Blur Strobe", source:"sequence", frames:4, steps:true, cue:"strobe", amount:100, control:"Intensity", audio:"Static burst", hint:"Flashing imagery. Four fast cuts combine inversion, directional blur and a monochrome frame."},
        {id:"punchCut", name:"Multi-Frame Punch Cut", source:"sequence", frames:6, steps:true, cue:"punch", amount:75, control:"Punch", audio:"Impact hits", hint:"Three punch-ins on each side of CUT with changing crops, blur and inversion."},
        {id:"filmScan", name:"Film Scan", scan:"down", source:"sequence", frames:16, steps:true, cue:"strobe", amount:100, control:"Flash", audio:"Static burst", hint:"Flashing imagery. Blue-white blocks, film numbers and horizontal scan lines."},
        {id:"filmRise", name:"Film Rise", scan:"up", source:"sequence", frames:16, steps:true, cue:"strobe", amount:100, control:"Flash", audio:"Static burst", hint:"Flashing imagery. The film flash runs from bottom to top."},
        {id:"filmSweep", name:"Film Sweep", scan:"side", source:"sequence", frames:16, steps:true, cue:"strobe", amount:100, control:"Flash", audio:"Static burst", hint:"Flashing imagery. Vertical strips flash across the cut."},
        {id:"filmSplit", name:"Film Split", scan:"split", source:"sequence", frames:16, steps:true, cue:"strobe", amount:100, control:"Flash", audio:"Static burst", hint:"Flashing imagery. Mirrored bands meet in the center."}
    ];
    // Reference sampled at 30 fps. Rectangles use fractions of the frame.
    function scanFrames(mode) {
        var frames = [], i, frame;
        function band(x,y,w,h,alpha) {
            if (mode === "up") { frame.bands.push([x,1-y-h,w,h,alpha]); }
            else if (mode === "side") { frame.bands.push([y,x,h,w,alpha]); }
            else if (mode === "split") {
                frame.bands.push([x,y/2,w,h/2,alpha],[x,1-(y+h)/2,w,h/2,alpha]);
            } else { frame.bands.push([x,y,w,h,alpha]); }
        }
        for (i=0; i<16; i++) {
            frame={bands:[]};
            frames.push(frame);
            if (i===0) { band(0,0,1,.26,.32); band(0,.12,1,.045,.88); }
            if (i===1) { band(0,0,1,.26,1); frame.code=[.51,.025,.22]; }
            if (i===2) { band(0,.345,1,.655,.79); band(.77,0,.23,.26,.47); }
            if (i===3 || i===4) { band(0,.27,1,.012,.95); }
            if (i===5) { band(0,.32,1,.009,.95); band(.64,.27,.36,.006,.86); }
            if (i===6) { band(0,0,.2,1,.57); band(0,.735,1,.265,.98); band(.78,0,.22,.36,.45); }
            if (i===7 || i===12) { band(0,0,1,1,1); }
            if (i===8) { band(0,0,1,.92,1); frame.code=[.32,.67,.13]; }
            if (i===9 || i===10) { band(0,0,1,.56,1); band(.22,.56,.78,.03,.64); frame.code=[.5,.30,.13]; }
            if (i===11) { band(0,0,1,1,.61); band(0,0,1,.79,1); frame.code=[.47,.94,.69]; }
            if (i===13) { band(.4,.49,.6,.51,.78); band(0,.56,.81,.009,.94); }
            if (i===14) { band(0,.89,1,.007,.93); band(0,.96,.94,.009,.89); }
            if (frame.code && mode==="up") { frame.code[1]=1-frame.code[1]; }
            if (frame.code && mode==="side") { frame.code=[frame.code[1],frame.code[0],frame.code[2]]; }
        }
        return frames;
    }
    // Shared ordering keeps gallery previews and native mask timing consistent.
    var gridStyles = ["Scatter","Diagonal","Center Ripple","Spiral","Snake"];
    function gridLayout(width,height,aspect,density,style) {
        var ratio = width*(aspect || 1)/height, cols = density, rows = density;
        if (ratio >= 1) { cols = Math.min(24,Math.round(rows*ratio)); }
        else { rows = Math.min(24,Math.round(cols/ratio)); }
        cols = Math.min(width,cols); rows = Math.min(height,rows);
        var cells = [], x, y, id, score, dx, dy, ring, w, h, a, b;
        for (y=0; y<rows; y++) {
            for (x=0; x<cols; x++) {
                id = y*cols+x;
                dx = x-(cols-1)/2; dy = y-(rows-1)/2;
                if (style === "Diagonal") { score = x+y; }
                else if (style === "Center Ripple") { score = dx*dx+dy*dy; }
                else if (style === "Snake") { score = y*cols+(y%2 ? cols-1-x : x); }
                else if (style === "Spiral") {
                    ring = Math.min(x,y,cols-1-x,rows-1-y);
                    a=x-ring; b=y-ring; w=cols-1-2*ring; h=rows-1-2*ring;
                    score = ring*100;
                    if (b===0) { score += a; }
                    else if (a===w) { score += w+b; }
                    else if (b===h) { score += w+h+w-a; }
                    else { score += 2*w+2*h-b; }
                } else {
                    score = Math.sin((id+1)*78.233)*43758.5453;
                    score -= Math.floor(score);
                }
                cells.push({x:x,y:y,id:id,score:score});
            }
        }
        cells.sort(function (l,r) { return l.score-r.score || l.id-r.id; });
        for (id=0; id<cells.length; id++) {
            cells[id].phase = id/Math.max(1,cells.length-1);
        }
        return {cols:cols,rows:rows,cells:cells};
    }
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
        if (preset.id === "gridReveal") {
            var style = options.style === undefined ? gridStyles[0] : options.style;
            var density = options.density === undefined ? 4 : options.density;
            var lines = options.lines === undefined ? true : options.lines;
            var i;
            for (i=0; i<gridStyles.length; i++) { if (gridStyles[i] === style) { break; } }
            if (i === gridStyles.length || typeof density !== "number" || density !== Math.round(density) ||
                    density < 2 || density > 8 || typeof lines !== "boolean") { throw new Error("Check the grid style and density."); }
            return {amount:amount,sound:sound,style:style,density:density,lines:lines};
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
    return {scanFrames:scanFrames, gridLayout:gridLayout, gridStyles:gridStyles, catalog:catalog, validate:validate, pushVector:pushVector, sequenceSettings:sequenceSettings};
}());
