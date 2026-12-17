window.GoatFXTextGlow=(function () {
  'use strict';
  var o={duration:1.7,width:4,intensity:100,edge:'#154aff',core:'#18faff',reverse:false,playhead:false};
  var sample='Text Glow Effect';
  function ramp(d,a,b) {
    var t=Math.max(0,Math.min(1,(d-a)/(b-a)));
    return t*t*(3-2*t);
  }
  function mix(t) {
    var rgb=[1,3,5].map(function (i) {
      var a=parseInt(o.edge.slice(i,i+2),16),b=parseInt(o.core.slice(i,i+2),16);
      return Math.round(a+(b-a)*t);
    });
    return 'rgb('+rgb.join(',')+')';
  }
  function draw(canvas,p) {
    var g=canvas.getContext('2d'), letters=Array.from(sample.trim()||'Text Glow Effect');
    var n=letters.length,w=Math.min(o.width,Math.max(1,n*.65)),light=o.intensity/100;
    var sky=g.createLinearGradient(0,0,650,300);
    sky.addColorStop(0,'#040408');sky.addColorStop(1,'#1f1b22');
    g.fillStyle=sky;g.fillRect(0,0,720,300);
    g.font='600 78px "Inter Tight",sans-serif';g.textBaseline='middle';
    var widths=letters.map(function (ch) {return g.measureText(ch).width;});
    var total=widths.reduce(function (a,b) {return a+b;},0),x=-total/2;
    g.save();g.translate(360,150);
    var scale=Math.min(1,656/Math.max(1,total));g.scale(scale,scale);
    letters.forEach(function (ch,index) {
      var i=o.reverse?n-1-index:index,d=((n+w-1)*(1-Math.pow(1-p,2.25))-i)/w;
      var settled=ramp(d,.66,1),alpha=ramp(d,0,.22)*(1-ramp(d,.65,1));
      g.save();
      if (settled>0) {
        g.fillStyle='#fafaff';g.globalAlpha=settled;g.fillText(ch,x,0);
      }
      if (alpha>0) {
        var color=mix(ramp(d,.12,.52)*(1-ramp(d,.65,.95)));
        g.fillStyle=g.shadowColor=color;
        g.filter='blur('+(8*(1-ramp(d,.18,.75)))+'px)';
        g.shadowBlur=70;g.globalAlpha=Math.min(1,alpha*light*.65);g.fillText(ch,x,0);
        g.globalAlpha=alpha;g.shadowBlur=light*13;g.fillText(ch,x,0);
      }
      g.restore();x+=widths[index];
    });
    g.restore();
  }
  function build(parent,run) {
    var card=document.createElement('section'),frame,progress=.37;
    card.className='surface pixel-scan text-glow';
    card.innerHTML='<h3>Text Glow</h3><canvas width="720" height="300" aria-label="Text Glow sample preview"></canvas>'+
      '<div class="glow-play"><button type="button">Replay</button><input type="range" aria-label="Preview progress" min="0" max="1000"></div>'+
      '<label class="field"><span>Preview text</span><input type="text" maxlength="60"></label>'+
      '<div class="glass-sliders"></div><div class="fields"><label class="glass-color">Leading edge<input type="color" name="edge"></label>'+
      '<label class="glass-color">Bright core<input type="color" name="core"></label>'+
      '<label class="check"><input type="checkbox" name="reverse">Right to left</label>'+
      '<label class="check"><input type="checkbox" name="playhead">Start at playhead</label></div>'+
      '<p>Select text layers. The glow starts at each layer’s in point by default and resolves to its original color.</p>'+
      '<button type="button" class="primary">Apply Text Glow</button>';
    parent.appendChild(card);
    var canvas=card.querySelector('canvas'),scrub=card.querySelector('.glow-play input'),text=card.querySelector('[type=text]');
    function render(p) {
      progress=p;scrub.value=Math.round(1000*p);draw(canvas,p);
    }
    function update() {
      cancelAnimationFrame(frame);
      render((progress===1 || progress===0) ? .37 : progress);
    }
    function play() {
      cancelAnimationFrame(frame);
      var start=performance.now();
      function tick(now) {
        if (!card.isConnected) return;
        render(Math.max(0,Math.min(1,(now-start)/(1000*o.duration))));
        if (progress<1) frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    }
    text.value=sample;
    text.oninput=function () {sample=text.value;update();};
    scrub.oninput=function () {cancelAnimationFrame(frame);render(scrub.valueAsNumber/1000);};
    card.querySelector('.glow-play button').onclick=play;
    [['duration','Duration',.2,10,.1,' s'],['width','Width',1,12,1,' ch'],['intensity','Intensity',0,300,1,'%']].forEach(function (spec) {
      var row=document.createElement('label'),key=spec[0];
      row.innerHTML='<span>'+spec[1]+'</span><input type="range" aria-label="'+spec[1]+'" min="'+spec[2]+'" max="'+spec[3]+'" step="'+spec[4]+'"><output></output>';
      var input=row.querySelector('input'),output=row.querySelector('output');
      input.value=o[key];output.textContent=o[key]+spec[5];
      input.oninput=function () {o[key]=input.valueAsNumber;output.textContent=o[key]+spec[5];update();};
      card.querySelector('.glass-sliders').appendChild(row);
    });
    card.querySelectorAll('[name]').forEach(function (input) {
      var prop=input.type==='checkbox'?'checked':'value';
      input[prop]=o[input.name];
      input.oninput=function () {o[input.name]=input[prop];update();};
    });
    card.querySelector('.primary').onclick=function () {run('textGlowApply',{options:o});};
    render(progress);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) play();
  }
  return {build:build};
}());
