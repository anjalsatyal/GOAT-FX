/* Shared ES3 motion definitions: normalized offsets are used by AE and Canvas. */
var GoatFXMotionData = (function () {
    var categories=['Slide In','Pop In','Zoom','Drop & Bounce','Rotate','Fade & Reveal','Spring & Elastic','Swing','Glitch & Distortion','Cinematic'];
    // name, x/y travel, initial scale multiplier, Z angle, curve, treatment, X/Y angle, loopable
    var rows=[
        [['Slide From Top',0,-1,1,0,'smooth'],['Slide From Bottom',0,1,1,0,'smooth'],['Slide From Left',-1,0,1,0,'smooth'],['Slide From Right',1,0,1,0,'smooth'],['Diagonal Slide',-1,1,1,0,'smooth'],['Slide + Fade',-0.65,0,1,0,'smooth','fade'],['Slide + Blur',1,0,1,0,'swift','blur'],['Smooth Overshoot',-1,0,1,0,'back']],
        [['Soft Pop',0,0,.7,0,'smooth','fade'],['Elastic Pop',0,0,.25,0,'elastic','fade'],['Overshoot Pop',0,0,.2,0,'back','fade'],['Back Pop',0,0,.5,0,'anticipate','fade'],['Quick Pop',0,0,.1,0,'swift','fade'],['3D Pop',0,0,.3,0,'back','fade',65,0],['Blur Pop',0,0,.45,0,'smooth','blur'],['Micro Pop',0,0,.9,0,'back','fade']],
        [['Zoom In',0,0,.5,0,'smooth','fade'],['Zoom Out',0,0,1.65,0,'smooth','fade'],['Punch Zoom',0,0,2.2,0,'swift','blur'],['Soft Zoom',0,0,.85,0,'soft','fade'],['Zoom + Blur',0,0,.3,0,'smooth','blur'],['Zoom Bounce',0,0,.45,0,'bounce','fade'],['Zoom Through',0,0,3,0,'swift','blur'],['Zoom + Fade',0,0,1.25,0,'soft','fade']],
        [['Drop Down',0,-1,1,0,'gravity','fade'],['Drop + Bounce',0,-1,1,0,'bounce','fade'],['Heavy Drop',0,-1.4,1,-4,'heavy','fade'],['Soft Landing',0,-.6,1,0,'soft','fade'],['Drop + Squash',0,-1,1,0,'bounce','squash'],['Drop + Rotation',0,-1,1,-35,'back','fade'],['Gravity Bounce',0,-1.3,1,0,'gravityBounce','fade'],['Double Bounce',0,-1,1,0,'double','fade']],
        [['Rotate Clockwise',0,0,1,-90,'smooth','fade'],['Rotate Counterclockwise',0,0,1,90,'smooth','fade'],['3D Flip X',0,0,1,0,'smooth','fade',90,0],['3D Flip Y',0,0,1,0,'smooth','fade',0,90],['Spin In',0,0,.6,-270,'swift','fade'],['Tilt & Settle',0,0,1,-18,'back','fade'],['Rotate + Scale',0,0,.3,130,'smooth','fade'],['3D Swing',0,0,1,0,'elastic','fade',0,-65]],
        [['Smooth Fade',0,0,1,0,'smooth','fade'],['Fade + Scale',0,0,.9,0,'smooth','fade'],['Fade + Blur',0,0,1,0,'smooth','blur'],['Fade + Slide',0,.3,1,0,'smooth','fade'],['Soft Focus Reveal',0,0,1.08,0,'soft','focus'],['Directional Blur Reveal',-.2,0,1,0,'swift','directional'],['Light Reveal',0,0,1,0,'smooth','light'],['Cinematic Dissolve',0,.05,1.03,0,'soft','focus']],
        [['Spring Up',0,1,1,0,'spring','fade'],['Spring Down',0,-1,1,0,'spring','fade'],['Elastic Slide',-1,0,1,0,'elastic','fade'],['Elastic Scale',0,0,.2,0,'elastic','fade'],['Rubber Band',0,0,.55,0,'elastic','squash',0,0,true],['Overshoot Settle',0,.7,.85,0,'back','fade'],['Wobble In',0,0,.8,22,'spring','fade',0,0,true],['Smooth Spring',0,.4,.9,0,'spring','fade',0,0,true]],
        [['Swing Left',0,0,1,-45,'elastic','fade'],['Swing Right',0,0,1,45,'elastic','fade'],['Pendulum',0,0,1,-30,'spring','fade',0,0,true],['Hanging Drop',0,-.8,1,24,'bounce','fade'],['3D Swing In',0,-.2,1,0,'spring','fade',-65,20],['Rock & Settle',0,0,1,12,'spring','fade',0,0,true],['Rotate Swing',0,0,.8,80,'elastic','fade'],['Gentle Float Swing',0,.2,1,-8,'soft','fade',0,0,true]],
        [['RGB Glitch In',.18,0,1,0,'glitch','rgb'],['Digital Flicker',0,0,1,0,'smooth','flicker'],['Displacement Reveal',.2,.1,1,0,'glitch','warp'],['Chromatic Pop',0,0,.6,0,'back','rgb'],['Pixel Reveal',0,0,1,0,'smooth','pixel'],['Signal Distortion',.35,0,1,0,'glitch','directional'],['Glitch + Slide',-1,0,1,0,'glitch','fade'],['Glitch + Scale',0,0,.4,0,'glitch','pixel']],
        [['Cinematic Rise',0,.4,1,0,'soft','fade'],['Slow Parallax',-.25,0,1.06,0,'soft','fade'],['Floating Entrance',0,.3,.98,0,'soft','fade',0,0,true],['Smooth Drift',.3,-.1,1,0,'soft','fade',0,0,true],['Depth Push',0,0,1.4,0,'soft','depth'],['Elegant Reveal',0,.15,1,-3,'soft','fade'],['Motion Blur Entrance',-.7,0,1,0,'swift','directional'],['Magnetic Settle',.6,.1,.9,10,'back','fade']]
    ],catalog=[],i,j;
    for(i=0;i<rows.length;i++){for(j=0;j<rows[i].length;j++){var r=rows[i][j];catalog.push({id:'motion-'+i+'-'+j,name:r[0],category:categories[i],variation:j+1,x:r[1],y:r[2],scale:r[3],rotation:r[4],curve:r[5],effect:r[6]||'',rx:r[7]||0,ry:r[8]||0,loop:!!r[9]});}}
    function find(id){for(var k=0;k<catalog.length;k++){if(catalog[k].id===id)return catalog[k];}return null;}
    function defaults(){return {id:catalog[0].id,duration:.7,intensity:100,direction:'preset',easing:'preset',overshoot:15,stagger:.08,motionBlur:true,delay:0,startOffset:0,startAt:'current',mode:'entrance',reverse:false,loop:false,cycles:3};}
    function number(o,k,min,max){var n=Number(o[k]);if(!isFinite(n)||n<min||n>max)throw new Error(k+' must be between '+min+' and '+max+'.');return n;}
    function validate(raw){var o=defaults(),k;for(k in o){if(o.hasOwnProperty(k)&&raw&&raw[k]!==undefined)o[k]=raw[k];}if(!find(o.id))throw new Error('Choose a motion preset.');
        o.duration=number(o,'duration',.08,30);o.intensity=number(o,'intensity',1,200);o.overshoot=number(o,'overshoot',0,50);o.stagger=number(o,'stagger',0,10);o.delay=number(o,'delay',0,60);o.startOffset=number(o,'startOffset',-60,60);o.cycles=number(o,'cycles',1,20);if(o.cycles!==Math.floor(o.cycles))throw new Error('Loop cycles must be a whole number.');
        if(!/^(preset|left|right|up|down)$/.test(o.direction)||!/^(preset|smooth|soft|swift|back|spring)$/.test(o.easing)||!/^(entrance|exit|both)$/.test(o.mode)||!/^(current|inPoint)$/.test(o.startAt))throw new Error('Invalid motion settings.');
        o.motionBlur=o.motionBlur===true;o.reverse=o.reverse===true;o.loop=o.loop===true;if(o.loop&&!find(o.id).loop)throw new Error('This preset does not support looping.');if(o.loop&&o.mode!=='entrance')throw new Error('Use Entrance mode for a finite motion loop.');return o;
    }
    function ease(t,kind,over){t=Math.max(0,Math.min(1,t));if(t===0||t===1)return t;var q=1-t,a=over/15;
        if(kind==='swift')return 1-Math.pow(q,5);
        if(kind==='soft')return t*t*t*(t*(t*6-15)+10);
        if(kind==='back')return 1+(1+1.7*a)*Math.pow(t-1,3)+1.7*a*Math.pow(t-1,2);
        if(kind==='anticipate')return t<.2?-Math.sin(t/.2*Math.PI)*.14*a:ease((t-.2)/.8,'back',over);
        if(kind==='spring'||kind==='elastic')return 1-q*q*(Math.cos(t*Math.PI*(kind==='spring'?5:7)))*(1+a*.25);
        if(kind==='gravity')return t*t;
        if(kind==='bounce'||kind==='heavy'||kind==='gravityBounce'||kind==='double'){var land=kind==='heavy'?.45:.52;if(t<land)return Math.pow(t/land,2);var z=(t-land)/(1-land);return 1-Math.abs(Math.sin(z*Math.PI*(kind==='double'?2:(kind==='gravityBounce'?3:1))))*Math.pow(1-z,2)*(kind==='heavy'?.18:.5)*a;}
        if(kind==='glitch')return Math.min(1,Math.max(0,t+Math.sin(Math.floor(t*12)*23)*q*.3));
        return t*t*(3-2*t);
    }
    function sample(p,t,o){t=Math.max(0,Math.min(1,t));if(o.reverse)t=1-t;var intensity=o.intensity/100,curve=o.easing==='preset'?p.curve:o.easing,u=ease(t,curve,o.overshoot),q=1-u;
        if(o.loop)q=t===0||t===1?0:Math.sin(t*Math.PI*2)*.25;
        var x=p.x,y=p.y,d=Math.sqrt(x*x+y*y);if(o.direction!=='preset'&&d){x=o.direction==='left'?-d:(o.direction==='right'?d:0);y=o.direction==='up'?-d:(o.direction==='down'?d:0);}
        var m={x:x*q*intensity,y:y*q*intensity,z:p.effect==='depth'?q*300*intensity:0,sx:1+(p.scale-1)*q*intensity,sy:1+(p.scale-1)*q*intensity,rotation:p.rotation*q*intensity,rx:p.rx*q*intensity,ry:p.ry*q*intensity,opacity:o.loop?1:Math.max(0,Math.min(1,t/.22)),blur:0,warp:0,pixel:0,rgb:0,light:0};
        if(p.effect==='fade'||p.effect==='focus'||p.effect==='light')m.opacity=o.loop?1:Math.max(0,Math.min(1,ease(t,'smooth',0)));
        if(p.effect==='flicker')m.opacity=t===1?1:Math.max(0,Math.min(1,t+(Math.sin(Math.floor(t*18)*17)>.1?.25:-.45)*(1-t)));
        if(p.effect==='squash'){var squash=Math.sin(t*Math.PI*3)*(1-t)*.22*intensity;m.sx+=squash;m.sy-=squash;}
        if(/^(blur|focus|directional)$/.test(p.effect))m.blur=Math.abs(q)*(p.effect==='focus'?50:30)*intensity;
        if(p.effect==='warp')m.warp=Math.sin(t*Math.PI)*50*intensity;
        if(p.effect==='pixel')m.pixel=(1-t)*28*intensity;
        if(p.effect==='rgb')m.rgb=Math.sin(t*Math.PI)*intensity;
        if(p.effect==='light')m.light=Math.sin(t*Math.PI)*1.5*intensity;
        m.sx=Math.max(.01,m.sx);m.sy=Math.max(.01,m.sy);return m;
    }
    return {catalog:catalog,categories:categories,find:find,defaults:defaults,validate:validate,sample:sample,ease:ease};
}());
if(typeof module!=='undefined'&&module.exports)module.exports=GoatFXMotionData;
