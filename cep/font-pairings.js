/* Static typography references; creation stays in the native engine. */
(function(){
  'use strict';
  var data=BokaFontPairingData,busy=false;
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
  function status(text,error){var node=document.getElementById('status');node.textContent=text;node.classList.toggle('error',!!error);}
  function build(parent){
    parent.textContent='';parent.appendChild(el('h2','','Font Pairings'));
    parent.appendChild(el('p','muted','Double-click a card to create both font styles on one editable text layer.'));
    var grid=el('div','font-pairing-grid');parent.appendChild(grid);
    data.catalog.forEach(function(recipe){
      var card=el('article','font-pairing-card');card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label','Create '+recipe.name);card.title='Double-click to create; Enter also creates this pairing.';card.dataset.pairing=recipe.id;
      var canvas=el('canvas','font-pairing-preview');canvas.width=1920;canvas.height=1080;canvas.setAttribute('aria-label',recipe.lines.map(function(l){return l.label;}).join(' + '));card.appendChild(canvas);
      var footer=el('div','font-pairing-footer');footer.appendChild(el('h3','',recipe.name));footer.appendChild(el('p','muted',recipe.lines.map(function(l){return l.label;}).join(' + ')));
      var note=el('span','font-pairing-state','Checking exact fonts…');footer.appendChild(note);card.appendChild(footer);grid.appendChild(card);
      function unavailable(message){var ctx=canvas.getContext('2d');ctx.fillStyle='#e9e8e4';ctx.fillRect(0,0,1920,1080);ctx.fillStyle='#233b32';ctx.font='42px sans-serif';ctx.textAlign='center';ctx.fillText(message,960,540);}
      unavailable('Loading font preview…');
      Promise.all(recipe.lines.map(function(l){return document.fonts.load('100px "Pair-'+l.font+'"').catch(function(){return [];});})).then(function(faces){
        var ctx=canvas.getContext('2d');ctx.fillStyle='#e9e8e4';ctx.fillRect(0,0,1920,1080);ctx.textAlign='left';
        var baselines=recipe.baselines || (recipe.id==='headliner'?[280,680]:recipe.id==='editorial'?[580,695]:[550,640]);
        recipe.lines.forEach(function(line,index){
          if(!faces[index].length){ctx.font='36px sans-serif';ctx.fillStyle='#55645d';ctx.textAlign='center';ctx.fillText(line.label+' · exact font required',960,baselines[index]);ctx.textAlign='left';return;}
          ctx.font=line.size+'px "Pair-'+line.font+'"';ctx.fillStyle='rgb('+line.color.map(function(n){return Math.round(n*255);}).join(',')+')';
          var spacing=line.size*line.tracking/1000,width=ctx.measureText(line.text).width+(line.text.length-1)*spacing,x=(1920-width)/2;
          // Manual tracking works in the CEP Chromium version too.
          for(var i=0;i<line.text.length;i++){ctx.fillText(line.text[i],x,baselines[index]);var advance=ctx.measureText(line.text.slice(0,i+1)).width-ctx.measureText(line.text.slice(0,i)).width;x+=advance+spacing;}
        });
      }).catch(function(){unavailable('Exact preview needs '+recipe.lines.map(function(l){return l.label;}).join(' + '));});
      async function create(){if(busy)return;busy=true;card.classList.add('creating');try{var r=await BokaBridge.call('fontPairingCreate',{id:recipe.id});if(!r.ok||!r.value)throw new Error(r.error||(r.notices||[]).join('\n')||'Could not create font pairing.');status(r.value.message);}catch(e){status(e.message,true);}finally{busy=false;card.classList.remove('creating');}}
      card.addEventListener('dblclick',create);card.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();create();}});
      BokaBridge.call('fontPairingContext').then(function(r){if(!r.ok)throw new Error(r.error);var state=r.value.filter(function(v){return v.id===recipe.id;})[0];note.textContent=state&&state.missing.length?'Missing: '+state.missing.join(', '):'Double-click to create';note.classList.toggle('missing',!!(state&&state.missing.length));}).catch(function(){note.textContent='Open in After Effects to create';});
    });
  }
  window.BokaFontPairings={build:build};
}());
