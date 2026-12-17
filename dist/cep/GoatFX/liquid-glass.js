window.GoatFXGlass=(function () {
  'use strict';
  var shapes={
    Card:['Rectangle',62,54,36],
    Pill:['Rectangle',72,34,100],
    Lens:['Ellipse',35,84,0],
    Background:['Rectangle',100,100,0]
  };
  var o={intensity:90,refraction:48,blur:18,rim:75,tint:12,color:'#d5edff'};
  var active='Card';
  function shape(name) {
    active=name;
    var v=shapes[name];
    Object.assign(o,{shape:v[0],width:v[1],height:v[2],roundness:v[3]});
  }
  shape(active);

  function sample() {
    var art=document.createElement('canvas'), g=art.getContext('2d');
    art.width=720;art.height=300;
    var sky=g.createLinearGradient(90,0,630,300);
    sky.addColorStop(0,'#14244f');sky.addColorStop(.57,'#7358df');sky.addColorStop(1,'#fd926b');
    g.fillStyle=sky;g.fillRect(0,0,720,300);
    for (var i=0;i<3;i++) {
      g.save();g.translate([165,425,570][i],[280,0,230][i]);g.rotate(-.64);
      var paint=g.createLinearGradient(0,-100,0,100);
      paint.addColorStop(0,['#88ffe5','#ffa895','#f9c4f1'][i]);paint.addColorStop(1,['#245cca','#c03985','#3539bd'][i]);
      g.fillStyle=paint;g.beginPath();g.ellipse(0,0,235,98,0,0,2*Math.PI);g.fill();g.restore();
    }
    g.strokeStyle='#ffffff70';g.lineWidth=2;
    for(var j=0;j<8;j++){
      g.beginPath();g.moveTo(0,160+j*9);g.bezierCurveTo(320,320+j*8,375,-72+j*9,720,94+j*8);g.stroke();
    }
    return art;
  }

  function draw(canvas,art) {
    var g=canvas.getContext('2d'), w=7.2*o.width,h=3*o.height, r=Math.min(w,h)*o.roundness/200;
    var a=o.intensity/100;
    g.drawImage(art,0,0);
    g.save();g.translate(360,150);g.beginPath();
    if (o.shape==='Ellipse') g.ellipse(0,0,w/2,h/2,0,0,2*Math.PI);
    else {
      var x=w/2,y=h/2;
      g.moveTo(0,-y);g.arcTo(x,-y,x,y,r);g.arcTo(x,y,-x,y,r);
      g.arcTo(-x,y,-x,-y,r);g.arcTo(-x,-y,x,-y,r);g.closePath();
    }
    g.save();g.clip();
    function lens(scale) {
      g.globalAlpha=a;g.filter='blur('+(o.blur*.27)+'px)';
      g.drawImage(art,-360*scale,-150*scale,720*scale,300*scale);g.filter='none';
    }
    lens(1+o.refraction*.0034);
    g.fillStyle=o.color;g.globalAlpha=a*o.tint/100;g.fill();
    g.restore();
    var light=g.createLinearGradient(0,-h/2,0,h/2);
    light.addColorStop(0,'white');light.addColorStop(.5,'#ffffff80');light.addColorStop(1,'#ecf9ff');
    g.globalAlpha=a*o.rim/100;g.strokeStyle=light;g.lineWidth=2.4;
    g.shadowColor='#102249';g.shadowBlur=8;g.stroke();g.restore();
  }

  function build(parent,run) {
    var card=document.createElement('section'),art=sample();
    card.className='surface pixel-scan liquid-glass';
    card.innerHTML='<h3>Liquid Glass</h3><canvas width="720" height="300" aria-label="Glass preview on sample artwork"></canvas>'+
      '<div class="glass-shapes" role="group" aria-label="Starting shape"></div><div class="glass-sliders"></div>'+
      '<label class="glass-color">Glass color<input aria-label="Glass color" type="color"></label>'+
      '<p>Place text and icons above the glass. Select Liquid Glass and press M to edit the mask or F3 for Effect Controls.</p>'+
      '<button type="button" class="primary">Create Liquid Glass</button>';
    parent.appendChild(card);
    var canvas=card.querySelector('canvas'),color=card.querySelector('input'), controls=[];
    function refresh() {
      controls.forEach(function (item) {
        item.input.value=o[item.key];item.value.textContent=o[item.key]+(item.key==='blur'?'':'%');
        item.row.hidden=item.key==='roundness'&&o.shape==='Ellipse';
      });
      card.querySelectorAll('[data-shape]').forEach(function (b) {b.setAttribute('aria-pressed',String(active===b.dataset.shape));});
      draw(canvas,art);
    }
    Object.keys(shapes).forEach(function (name) {
      var b=document.createElement('button');
      b.type='button';b.textContent=name;b.dataset.shape=name;
      b.onclick=function () { shape(name);refresh(); };
      card.querySelector('.glass-shapes').appendChild(b);
    });
    ['width','height','roundness','intensity','refraction','blur','rim','tint'].forEach(function (key,index) {
      var row=document.createElement('label'), name=key.charAt(0).toUpperCase()+key.slice(1);
      row.innerHTML='<span>'+name+'</span><input type="range" aria-label="'+name+'" min="'+(index<2?1:0)+'" max="100"><output></output>';
      var input=row.querySelector('input');
      input.oninput=function () {o[key]=input.valueAsNumber;refresh();};
      controls.push({row:row,key:key,input:input,value:row.querySelector('output')});
      card.querySelector('.glass-sliders').appendChild(row);
    });
    color.value=o.color;
    color.oninput=function () {o.color=color.value;refresh();};
    card.querySelector('.primary').onclick=function () {run('glassApply',{options:o});};
    refresh();
  }
  return {build:build};
}());
