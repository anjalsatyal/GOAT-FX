window.GoatFXBreak=(function () {
  'use strict';
  var o={style:'Crumble',amount:74,pieces:160,direction:'Outward',duration:1.2,force:61,gravity:12,seed:73,fade:false};

  function sample() {
    var art=document.createElement('canvas'),g=art.getContext('2d');
    art.width=720;art.height=360;
    g.translate(325,185);g.rotate(-.32);
    var paint=g.createLinearGradient(-165,-96,170,85);
    paint.addColorStop(0,'#fff3a6');paint.addColorStop(.35,'#ffb14c');paint.addColorStop(.84,'#fa5834');paint.addColorStop(1,'#ad1e68');
    g.fillStyle=paint;
    g.beginPath();g.moveTo(-146,-90);g.lineTo(146,-90);g.quadraticCurveTo(170,-90,170,-66);
    g.lineTo(170,66);g.quadraticCurveTo(170,90,146,90);g.lineTo(-146,90);
    g.quadraticCurveTo(-170,90,-170,66);g.lineTo(-170,-66);g.quadraticCurveTo(-170,-90,-146,-90);g.fill();g.clip();
    g.strokeStyle='#fff8cd85';g.lineWidth=2;
    for(var i=0;i<14;i++){g.beginPath();g.arc(150,60,22+i*10,0,Math.PI*2);g.stroke();}
    g.fillStyle='#361727';g.font='900 88px "Inter Tight",sans-serif';g.textAlign='center';g.fillText('GOAT',-12,28);
    g.fillRect(-136,52,240,4);g.fillRect(-136,-64,94,5);
    return art;
  }
  function draw(canvas,art,cells,p) {
    var g=canvas.getContext('2d');
    var bg=g.createRadialGradient(350,190,0,350,190,410);
    bg.addColorStop(0,'#2c2233');bg.addColorStop(1,'#080b15');
    g.fillStyle=bg;g.fillRect(0,0,720,360);
    function mask(){g.moveTo(524,134);g.ellipse(418,134,106,111,0,0,Math.PI*2);}
    g.save();g.beginPath();g.rect(0,0,720,360);mask();g.clip('evenodd');g.drawImage(art,0,0);g.restore();
    cells.forEach(function (piece) {
      var t=Math.max(0,(p-piece.delay)/(1-piece.delay)),u=t*(2-t),s=1-u*piece.shrink;
      g.save();
      if(o.fade){var f=Math.max(0,(t-.52)/.48);g.globalAlpha=Math.max(0,1-f*f*(3-2*f));}
      g.translate(piece.x+piece.dx*u*173,piece.y+piece.dy*u*173+t*t*o.gravity*1.8);
      g.rotate(piece.spin*t*Math.PI/180);g.scale(s,s);g.translate(-piece.x,-piece.y);
      g.beginPath();mask();g.clip();g.beginPath();
      piece.vertices.forEach(function(v,i){if(i)g.lineTo(v[0],v[1]);else g.moveTo(v[0],v[1]);});
      g.closePath();g.clip();g.drawImage(art,0,0);g.restore();
    });
    if (p===0) {
      g.save();g.strokeStyle='#fff';g.lineWidth=2;g.setLineDash([6,6]);g.beginPath();mask();g.stroke();g.restore();
    }
  }
  function build(parent,run) {
    var card=document.createElement('section'),art=sample(),cells,frame,progress=1;
    card.className='surface pixel-scan text-glow break-effect';
    card.innerHTML='<h3>Break</h3><canvas width="720" height="360" aria-label="Sample masked break"></canvas>'+
      '<div class="glow-play"><button type="button">Replay</button><input type="range" aria-label="Break preview progress" min="0" max="1000"></div>'+
      '<div class="glass-shapes" role="group" aria-label="Break style"></div>'+
      '<label class="field"><span>Direction</span><select aria-label="Break direction"></select></label>'+
      '<div class="glass-sliders"></div><div class="break-actions"><label class="check"><input type="checkbox">Fade pieces</label><button type="button">Shuffle</button></div>'+
      '<p>Select one 2D layer. Draw a closed mask or add one below and press M to reshape it. Select the masks to break. With none selected, Break uses its starter masks or all masks.</p>'+
      '<button type="button" class="break-mask">Add Break Mask</button><button type="button" class="primary">Apply Break</button>'+
      '<p>The break uses the outline at the playhead. Amount controls how far it progresses. Set it to 100% for a complete fade.</p>';
    parent.appendChild(card);
    var canvas=card.querySelector('canvas'),scrub=card.querySelector('.glow-play input'),direction=card.querySelector('select');
    function render(p){progress=p;scrub.value=Math.round(p*1000);draw(canvas,art,cells,p*o.amount/100);}
    function update(){
      cancelAnimationFrame(frame);
      cells=GoatFXBreakData.layout([312,23,524,245],o.pieces,o,o.seed);
      card.querySelectorAll('[data-style]').forEach(function (b){b.setAttribute('aria-pressed',String(o.style===b.dataset.style));});
      render(progress===0 ? 1 : progress);
    }
    function play(){
      cancelAnimationFrame(frame);
      var start=performance.now();
      function tick(now){
        if(!card.isConnected) return;
        render(Math.min(1,Math.max(0,(now-start)/(1000*o.duration))));
        if(progress<1) frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    }
    GoatFXBreakData.styles.forEach(function(style){
      var b=document.createElement('button');b.type='button';b.dataset.style=style;b.textContent=style;
      b.onclick=function(){o.style=style;update();};
      card.querySelector('.glass-shapes').appendChild(b);
    });
    ['Outward','Right','Left','Up','Down'].forEach(function(name){direction.add(new Option(name,name));});
    direction.value=o.direction;
    direction.onchange=function(){o.direction=direction.value;update();};
    [['amount','Amount',1,100,1,'%'],['pieces','Pieces',8,240,1,''],['duration','Duration',.1,10,.1,' s'],['force','Force',0,200,1,'%'],['gravity','Gravity',0,200,1,'%']].forEach(function(spec){
      var row=document.createElement('label'),key=spec[0];
      row.innerHTML='<span>'+spec[1]+'</span><input type="range" aria-label="'+spec[1]+'" min="'+spec[2]+'" max="'+spec[3]+'" step="'+spec[4]+'"><output></output>';
      var input=row.querySelector('input'),out=row.querySelector('output');
      input.value=o[key];out.textContent=o[key]+spec[5];
      input.oninput=function(){o[key]=input.valueAsNumber;out.textContent=o[key]+spec[5];update();};
      card.querySelector('.glass-sliders').appendChild(row);
    });
    scrub.oninput=function(){cancelAnimationFrame(frame);render(scrub.valueAsNumber/1000);};
    card.querySelector('.glow-play button').onclick=play;
    var fade=card.querySelector('[type=checkbox]');
    fade.checked=o.fade;fade.onchange=function(){o.fade=fade.checked;update();};
    card.querySelector('.break-actions button').onclick=function(){o.seed=1+Math.floor(Math.random()*9999);update();};
    card.querySelector('.break-mask').onclick=function(){run('breakMask',{});};
    card.querySelector('.primary').onclick=function(){run('breakApply',{options:o});};
    update();
  }
  return {build:build};
}());
