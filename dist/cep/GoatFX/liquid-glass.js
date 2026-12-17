window.GoatFXGlass=(function () {
  'use strict';
  var shapes={
    Card:['Rectangle',62,68,29],
    Pill:['Rectangle',72,34,100],
    Lens:['Ellipse',35,84,0],
    Background:['Rectangle',100,100,0]
  };
  var looks={
    Clear:{intensity:100,refraction:78,blur:3,rim:74,tint:5,color:'#deefff',thickness:54,reflection:96,angle:72,shadow:38},
    Smoked:{intensity:100,refraction:64,blur:7,rim:90,tint:32,color:'#142629',thickness:43,reflection:100,angle:96,shadow:48},
    Frosted:{intensity:100,refraction:85,blur:32,rim:65,tint:18,color:'#e4f6ff',thickness:68,reflection:84,angle:46,shadow:28}
  };
  var o=Object.assign({},looks.Clear),look='Clear';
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

  // Signed distance gives a continuous surface normal around each rounded corner.
  function draw(canvas,art) {
    var g=canvas.getContext('2d'),x=3.6*o.width,y=1.5*o.height,r=Math.min(x,y)*o.roundness/100;
    var a=o.intensity/100,angle=o.angle*Math.PI/180,lx=Math.cos(angle),ly=Math.sin(angle);
    var tint=[1,3,5].map(function (j){return parseInt(o.color.slice(j,j+2),16);});
    var w=(6+o.thickness*.42)*300/1080,zoom=1+o.refraction*.0007;
    g.drawImage(art,0,0);
    var image=g.getImageData(0,0,720,300),out=image.data;
    if (!a) return;
    g.save();g.filter='blur('+(o.blur*.24)+'px)';
    g.drawImage(art,360-360*zoom,150-150*zoom,720*zoom,300*zoom);
    g.restore();
    var pixels=g.getImageData(0,0,720,300).data;
    for(var j=0;j<300;j++) for(var i=0;i<720;i++){
      var u=i-359.5,v=j-149.5,ax=Math.abs(u),ay=Math.abs(v),nx,ny,d;
      if(o.shape==='Ellipse'){
        var q=Math.sqrt(u*u/(x*x)+v*v/(y*y)),gx=u/(x*x),gy=v/(y*y);
        var mag=Math.sqrt(gx*gx+gy*gy)||1;
        nx=gx/mag;ny=gy/mag;d=(1-q)*q/mag;
      }else{
        var dx=ax-x+r,dy=ay-y+r,bx=Math.max(0,dx),by=Math.max(0,dy);
        var len=Math.sqrt(bx*bx+by*by);
        d=r-len-Math.min(0,Math.max(dx,dy));
        nx=(len?bx/len:Number(dx>dy))*Math.sign(u);
        ny=(len?by/len:Number(dx<=dy))*Math.sign(v);
      }
      if(d < -24) continue;
      var k=4*(720*j+i),beam=-nx*lx-ny*ly,dist=Math.max(0,d);
      var bend=o.refraction*.022*w*Math.exp(-2.7*dist*dist/(w*w));
      var sx=Math.min(719,Math.max(0,Math.round(i-nx*bend))),sy=Math.min(299,Math.max(0,Math.round(j-ny*bend)));
      var src=4*(sy*720+sx),edge=Math.abs(d);
      var rim=o.rim/100,shine=o.reflection/100;
      var spec=shine*(beam>0?1:.65)*Math.max(0,Math.min(1,1.3*Math.abs(beam)*(1.5+o.thickness*.032)*.278+.5-edge));
      var glow=d>=0 ? shine*Math.max(0,beam)*.25*Math.exp(-edge/4) : 0;
      var shadow=d<0 ? o.shadow/100/(1+Math.exp((-d+beam*(4+.16*o.thickness)*.278)/2.9)) : 0;
      var line=rim*.38*Math.max(0,1-edge),shade=shadow+rim*.42*Math.max(0,1-edge/1.6);
      var light=Math.min(1,spec+glow+line);
      for(var channel=0;channel<3;channel++){
        var original=out[k+channel],color=d<0?original:pixels[src+channel]*(1-o.tint/100)+tint[channel]*o.tint/100;
        color=color*(1-shade)*(1-light)+255*light;
        out[k+channel]=original+(color-original)*a;
      }
    }
    g.putImageData(image,0,0);
  }

  function build(parent,run) {
    var card=document.createElement('section'),art=sample();
    card.className='surface pixel-scan liquid-glass';
    card.innerHTML='<h3>Liquid Glass</h3><canvas width="720" height="300" aria-label="Glass preview on sample artwork"></canvas>'+
      '<div class="glass-shapes" role="group" aria-label="Starting shape"></div><div class="glass-shapes glass-looks" role="group" aria-label="Glass finish"></div><div class="glass-sliders"></div>'+
      '<label class="glass-color">Glass color<input aria-label="Glass color" type="color"></label>'+
      '<p>Place text and icons above the glass. Select Liquid Glass and press M to edit the mask or F3 for Effect Controls.</p>'+
      '<button type="button" class="primary">Create Liquid Glass</button>';
    parent.appendChild(card);
    var canvas=card.querySelector('canvas'),color=card.querySelector('input'), controls=[];
    function refresh() {
      controls.forEach(function (item) {
        item.input.value=o[item.key];item.value.textContent=o[item.key]+(item.key==='angle'?'°':item.key==='blur'?'':'%');
        item.row.hidden=item.key==='roundness'&&o.shape==='Ellipse';
      });
      card.querySelectorAll('[data-shape]').forEach(function (b) {b.setAttribute('aria-pressed',String(active===b.dataset.shape));});
      card.querySelectorAll('[data-look]').forEach(function (b) {b.setAttribute('aria-pressed',String(look===b.dataset.look));});
      draw(canvas,art);
    }
    Object.keys(shapes).forEach(function (name) {
      var b=document.createElement('button');
      b.type='button';b.textContent=name;b.dataset.shape=name;
      b.onclick=function () { shape(name);refresh(); };
      card.querySelector('.glass-shapes').appendChild(b);
    });
    Object.keys(looks).forEach(function (name) {
      var b=document.createElement('button');
      b.type='button';b.textContent=name;b.dataset.look=name;
      b.onclick=function () {look=name;Object.assign(o,looks[name]);color.value=o.color;refresh();};
      card.querySelector('.glass-looks').appendChild(b);
    });
    ['width','height','roundness','intensity','refraction','thickness','reflection','angle','shadow','blur','rim','tint'].forEach(function (key,index) {
      var row=document.createElement('label'), name=key==='angle'?'Light angle':key.charAt(0).toUpperCase()+key.slice(1);
      row.innerHTML='<span>'+name+'</span><input type="range" aria-label="'+name+'" min="'+(index<2?1:0)+'" max="100"><output></output>';
      var input=row.querySelector('input');
      if (key==='angle') input.max=360;
      input.oninput=function () {if(index>=3) look='';o[key]=input.valueAsNumber;refresh();};
      controls.push({row:row,key:key,input:input,value:row.querySelector('output')});
      card.querySelector('.glass-sliders').appendChild(row);
    });
    color.value=o.color;
    color.oninput=function () {look='';o.color=color.value;refresh();};
    card.querySelector('.primary').onclick=function () {run('glassApply',{options:o});};
    refresh();
  }
  return {build:build};
}());
