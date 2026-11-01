/* Original transition catalog and shared normalized motion/mask geometry. ES3 host compatible. */
var BokaTransitionData = (function () {
    var catalog = [
        ['punch','Punch Zoom','Motion','Push into the next shot with a short blur.'],
        ['pullback','Pullback Zoom','Motion','Pull back into the incoming frame.'],
        ['whip','Whip Pan','Motion','Directional sweep with a blurred hand-off.'],
        ['spin','Spin Blur','Motion','A short rotation settles into the next shot.'],
        ['shake','Impact Shake','Motion','A restrained burst of shake around the cut.'],
        ['defocus','Soft Defocus','Clean','Defocus, blend shots, then regain focus.'],
        ['lens','Lens Warp','Motion','Rounded lens distortion at the hand-off.'],
        ['ripple','Ripple Reveal','Organic','A rippling circular edge opens the next frame.'],
        ['glitch','Digital Glitch','Digital','Offset horizontal slices across the cut.'],
        ['rgb','RGB Split','Digital','Red and cyan luminance echoes with a clean finish.'],
        ['pixel','Pixel Break','Digital','Coarse pixel blocks resolve into the incoming shot.'],
        ['leak','Light Leak','Light','A feathered warm light sweep crosses the cut.'],
        ['burn','Film Burn','Light','A soft irregular burn edge reveals the next shot.'],
        ['flash','Flash Cut','Light','A brief adjustable color flash bridges the edit.'],
        ['paper','Paper Tear','Organic','A jagged reveal with a paper-colored leading edge.'],
        ['ink','Ink Spread','Organic','An uneven ink-like blot expands across the frame.'],
        ['split','Split Slide','Motion','Two outgoing panels slide apart.'],
        ['circle','Circle Reveal','Clean','A clean circular iris opens the next shot.'],
        ['luma','Luma Dissolve','Clean','Outgoing luminance guides the incoming reveal.'],
        ['dissolve','Smooth Crossfade','Clean','A quiet dissolve for interviews and explainers.']
    ];
    function find(id) { for (var i=0;i<catalog.length;i++) { if (catalog[i][0]===id) { return catalog[i]; } } return null; }
    function validate(raw) {
        var o=raw||{}, n={id:String(o.id||''),duration:Number(o.duration),strength:Number(o.strength),direction:String(o.direction||'left'),color:String(o.color||'FFF3E0').replace(/^#/,'').toUpperCase(),handles:String(o.handles||'hold'),sourceMode:String(o.sourceMode||'composition')};
        if (!/^(composition|shots)$/.test(n.sourceMode)) { throw new Error('Choose Whole composition or Selected shots.'); }
        if (!find(n.id)) { throw new Error('Choose a transition.'); }
        if (!isFinite(n.duration)||n.duration<0.08||n.duration>10) { throw new Error('Duration must be between 0.08 and 10 seconds.'); }
        if (!isFinite(n.strength)||n.strength<1||n.strength>100) { throw new Error('Strength must be between 1 and 100%.'); }
        if (!/^(left|right|up|down)$/.test(n.direction)||!/^([0-9A-F]{6})$/.test(n.color)||!/^(hold|strict)$/.test(n.handles)) { throw new Error('Invalid direction, color or footage-handle choice.'); } return n;
    }
    // The same function drives native wrapper expressions and Canvas sketches.
    function motion(id,p,s,dir,aspect) {
        p=Math.max(0,Math.min(1,p));var u=p*p*(3-2*p),pulse=Math.sin(Math.PI*p),dx=dir==='left'?-1:dir==='right'?1:0,dy=dir==='up'?-1:dir==='down'?1:0;
        var m={ax:0,ay:0,as:1,ar:0,ao:1,bx:0,by:0,bs:1,br:0,bo:u,blur:0,flash:0};
        if(id==='punch'){m.as=1+u*.5*s;m.bs=1-(1-u)*.12*s;m.blur=pulse*22*s;}
        if(id==='pullback'){m.as=1+u*.12*s;m.bs=1+(1-u)*.5*s;m.blur=pulse*22*s;}
        if(id==='whip'){m.ax=dx*u*.35*s;m.ay=dy*u*.35*s;m.bx=-dx*(1-u)*.35*s;m.by=-dy*(1-u)*.35*s;var extra=pulse*.04*Math.max(aspect||16/9,1/(aspect||16/9));m.as=1+2*Math.abs(m.ax)+2*Math.abs(m.ay)+extra;m.bs=1+2*Math.abs(m.bx)+2*Math.abs(m.by)+extra;m.blur=pulse*60*s;}
        if(id==='spin'){m.ar=-u*30*s;m.br=(1-u)*30*s;var ratio=Math.max(aspect||16/9,1/(aspect||16/9)),ra=Math.abs(m.ar)*Math.PI/180,rb=Math.abs(m.br)*Math.PI/180;m.as=Math.cos(ra)+ratio*Math.sin(ra)+pulse*.04*ratio;m.bs=Math.cos(rb)+ratio*Math.sin(rb)+pulse*.04*ratio;m.blur=pulse*24*s;}
        if(id==='shake'){m.ax=m.bx=Math.sin(p*35)*pulse*.018*s;m.ay=m.by=Math.cos(p*43)*pulse*.012*s;m.as=m.bs=1+pulse*.08*s;m.blur=pulse*6*s;}
        if(id==='defocus'){m.blur=pulse*44*s;}
        if(id==='lens'){m.as=m.bs=1+pulse*.1*s;m.blur=pulse*8*s;}
        if(id==='flash'){m.flash=Math.pow(pulse,4)*(.25+.65*s);}
        if(id==='ripple'||id==='paper'||id==='burn'||id==='ink'||id==='circle'||id==='luma'){m.bo=1;}
        if(id==='split'){m.bo=1;m.ao=0;}
        return m;
    }
    function geometry(kind,p,w,h,s,dir,offset) {
        p=Math.max(0,Math.min(1,p));var u=p*p*(3-2*p),pts=[],i,x,y,a,r,edge,vertical=dir==='up'||dir==='down',reverse=dir==='right'||dir==='down';offset=(offset||0)*Math.sin(Math.PI*p);
        if(kind==='paper'||kind==='burn') {
            var size=vertical?h:w,other=vertical?w:h,amp=(kind==='paper'?.025:.08)*size*s,reach=u*(size+amp*4)-amp*2+offset;
            pts.push([-size,-other]);pts.push([reach,-other]);
            for(i=0;i<=32;i++){y=i/32*other;edge=reach+amp*(Math.sin(i*2.37)*.6+Math.sin(i*5.11)*.4);pts.push([edge,y]);}
            pts.push([reach,other*2]);pts.push([-size,other*2]);
            for(i=0;i<pts.length;i++){x=pts[i][0];y=pts[i][1];if(reverse)x=size-x;pts[i]=vertical?[y,x]:[x,y];}return pts;
        }
        var cx=w/2,cy=h/2,diag=Math.sqrt(w*w+h*h),base=u*diag*(kind==='ink'?.8:.62);
        if(p<=0)base=0;if(p>=1)base=diag;
        for(i=0;i<64;i++){a=i/64*Math.PI*2;r=base;if(kind==='ink')r*=1+s*(.16*Math.sin(a*7+1)+.1*Math.sin(a*13));if(kind==='ripple')r*=1+s*.055*Math.sin(a*9-p*12);pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}return pts;
    }
    // A transition's hand-off is always p=.5, even when the marker is off-center.
    function progressAt(time,start,peak,end) {
        if(time<=peak){return .5*Math.max(0,Math.min(1,(time-start)/Math.max(.000001,peak-start)));}
        return .5+.5*Math.max(0,Math.min(1,(time-peak)/Math.max(.000001,end-peak)));
    }
    function clipTime(time,start,outPoint,peak,frame,sourceStart,sourcePeak,sourceEnd) {
        var end=Math.max(start+.000002,outPoint-frame);
        peak=Math.max(start+.000001,Math.min(end-.000001,peak));
        var p=progressAt(time,start,peak,end);
        return p<=.5?sourceStart+(sourcePeak-sourceStart)*p*2:sourcePeak+(sourceEnd-sourcePeak)*(p-.5)*2;
    }
    return {catalog:catalog,find:find,validate:validate,motion:motion,geometry:geometry,progressAt:progressAt,clipTime:clipTime};
}());
if (typeof module !== 'undefined' && module.exports) { module.exports=BokaTransitionData; }
