window.GoatFXGlass=(function () {
  'use strict';
  var shapes={
    Card:['Rectangle',62,446.4/204,29],
    Pill:['Rectangle',72,518.4/102,100],
    Lens:['Ellipse',55,1,0],
    Background:['Rectangle',100,0,0]
  };
  var looks={
    Clear:{intensity:100,refraction:78,blur:2,rim:74,tint:0,color:'#deefff',thickness:54,reflection:96,angle:72,shadow:0},
    Smoked:{intensity:100,refraction:64,blur:7,rim:90,tint:18,color:'#142629',thickness:43,reflection:100,angle:96,shadow:48},
    Frosted:{intensity:100,refraction:85,blur:32,rim:65,tint:18,color:'#e4f6ff',thickness:68,reflection:84,angle:46,shadow:28}
  };
  var o=Object.assign({},looks.Clear),look='Clear';
  var active='Card',customSize=false,comp={width:1920,height:1080,aspect:1};
  // Fit the original sample proportions in display pixels before converting to AE percentages.
  function shape(name) {
    active=name;
    customSize=false;
    var v=shapes[name],ratio=comp.width*comp.aspect/comp.height;
    var width=v[1],height=v[2] ? width*ratio/v[2] : 100;
    if(v[2] && height>84) {width*=84/height;height=84;}
    Object.assign(o,{shape:v[0],width:width,height:height,roundness:v[3]});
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
  function draw(canvas,art,zoomFactor) {
    var g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
    var x=comp.width*comp.aspect*zoomFactor*o.width/200,y=comp.height*zoomFactor*o.height/200,r=Math.min(x,y)*o.roundness/100;
    var unit=Math.min(comp.width,comp.height)*zoomFactor/1080;
    var a=o.intensity/100,angle=o.angle*Math.PI/180,lx=Math.cos(angle),ly=Math.sin(angle);
    var tint=[1,3,5].map(function (j){return parseInt(o.color.slice(j,j+2),16);});
    var w=(6+o.thickness*.42)*unit,zoom=1+o.refraction*.0007;
    g.drawImage(art,0,0,W,H);
    var image=g.getImageData(0,0,W,H),out=image.data;
    if (!a) return;
    g.save();g.filter='blur('+(o.blur*unit*.65)+'px)';
    g.drawImage(art,W*(1-zoom)/2,H*(1-zoom)/2,W*zoom,H*zoom);
    g.restore();
    var pixels=g.getImageData(0,0,W,H).data;
    for(var j=0;j<H;j++) for(var i=0;i<W;i++){
      var u=i+.5-W/2,v=j+.5-H/2,ax=Math.abs(u),ay=Math.abs(v),nx,ny,d;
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
      if(d < -90*unit) continue;
      var k=4*(W*j+i),beam=-nx*lx-ny*ly,dist=Math.max(0,d);
      var bend=o.refraction*.022*w*Math.exp(-2.7*dist*dist/(w*w));
      var sx=Math.min(W-1,Math.max(0,Math.round(i-nx*bend))),sy=Math.min(H-1,Math.max(0,Math.round(j-ny*bend)));
      var src=4*(sy*W+sx),edge=Math.abs(d)*.278/unit;
      var rim=o.rim/100,shine=o.reflection/100;
      var spec=shine*(beam>0?1:.65)*Math.max(0,Math.min(1,1.3*Math.abs(beam)*(1.5+o.thickness*.032)*.278+.5-edge));
      var glow=d>=0 ? shine*Math.max(0,beam)*.25*Math.exp(-edge/4) : 0;
      var shadow=d<0 ? o.shadow/100/(1+Math.exp((edge+beam*(4+.16*o.thickness)*.278)/2.9)) : 0;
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
    card.innerHTML='<h3>Liquid Glass</h3><canvas width="720" height="300" aria-label="Glass preview on sample artwork"></canvas><p class="glass-size"></p><label class="check"><input type="checkbox" class="glass-detail" checked>Zoom to glass</label>'+
      '<div class="glass-shapes" role="group" aria-label="Starting shape"></div><div class="glass-shapes glass-looks" role="group" aria-label="Glass finish"></div><div class="glass-sliders"></div>'+
      '<label class="glass-color">Glass color<input aria-label="Glass color" type="color"></label>'+
      '<p>Update replaces the selected glass outline and settings. Keep text and icons above the glass. Press M to edit the mask.</p>'+
      '<button type="button" class="glass-update" title="Replace the selected Liquid Glass mask and settings">Update Selected Glass</button><button type="button" class="primary">Create Liquid Glass</button>';
    parent.appendChild(card);
    var canvas=card.querySelector('canvas'),color=card.querySelector('[type=color]'), controls=[];
    var size=card.querySelector('.glass-size'),hasComp=false;
    var detail=card.querySelector('.glass-detail');
    detail.onchange=refresh;
    function frame(info) {
      hasComp=!!info.width;
      if (hasComp) {
        var changed=comp.width!==info.width || comp.height!==info.height || comp.aspect!==info.aspect;
        comp=info;
        if(changed && !customSize) shape(active);
      }
      refresh();
    }
    function refresh() {
      var width=comp.width*comp.aspect,height=comp.height;
      // Crop the view around small masks without stretching either axis.
      var scale=Math.min(720/width,600/height);
      if(detail.checked) scale=Math.max(scale,Math.min(570/(width*o.width/100),360/(height*o.height/100)));
      canvas.width=Math.max(1,Math.round(Math.min(720,width*scale)));
      canvas.height=Math.max(1,Math.round(Math.min(600,height*scale)));
      canvas.style.maxWidth=Math.min(540,260*canvas.width/canvas.height)+'px';
      size.textContent=(hasComp ? 'Sample · '+comp.width+' × '+comp.height+' comp' : 'Sample · open a composition')+
        ' · Mask '+Math.round(comp.width*o.width/100)+' × '+Math.round(comp.height*o.height/100)+' px';
      controls.forEach(function (item) {
        item.input.value=o[item.key];item.value.textContent=Number(o[item.key].toFixed(1))+(item.key==='angle'?'°':item.key==='blur'?'':'%');
        item.row.hidden=item.key==='roundness'&&o.shape==='Ellipse';
      });
      card.querySelectorAll('[data-shape]').forEach(function (b) {b.setAttribute('aria-pressed',String(active===b.dataset.shape));});
      card.querySelectorAll('[data-look]').forEach(function (b) {b.setAttribute('aria-pressed',String(look===b.dataset.look));});
      draw(canvas,art,scale);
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
      row.innerHTML='<span>'+name+'</span><input type="range" aria-label="'+name+'" min="'+(index<2?1:0)+'" max="100" step="'+(index<2 ? .1 : 1)+'"><output></output>';
      var input=row.querySelector('input');
      if (key==='angle') input.max=360;
      input.oninput=function () {if(index>=3) look='';if(index<2) customSize=true;o[key]=input.valueAsNumber;refresh();};
      controls.push({row:row,key:key,input:input,value:row.querySelector('output')});
      card.querySelector('.glass-sliders').appendChild(row);
    });
    color.value=o.color;
    color.oninput=function () {look='';o.color=color.value;refresh();};
    function sync() {
      return GoatFXBridge.call('gridInfo',{}).then(function (reply) {
        if (!card.isConnected || !reply.ok) return false;
        frame(reply.value||{});
        return true;
      });
    }
    function apply(update) {
      sync().then(function (ready) {
        if(ready) run(update?'glassUpdate':'glassApply',{options:Object.assign({},o)});
      }).catch(function () {size.textContent='Unable to read composition. Reopen Liquid Glass.';});
    }
    card.querySelector('.primary').onclick=function () {apply(false);};
    card.querySelector('.glass-update').onclick=function () {apply(true);};
    frame({});
    sync().catch(function () {frame({});});
    function onFocus() {
      if(!card.isConnected) window.removeEventListener('focus',onFocus);
      else sync().catch(function () {frame({});});
    }
    window.addEventListener('focus',onFocus);
  }
  return {build:build};
}());
