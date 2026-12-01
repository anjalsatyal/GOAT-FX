const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const acorn=require('acorn');
const {makeEnvironment,properties}=require('./ae-mock.cjs');
const modules=['utils','workspace','textCatalog','textStudio','textAnimation','textPresets'];
function environment(){const env=makeEnvironment();for(const name of modules)vm.runInContext(fs.readFileSync('src/core/'+name+'.jsx','utf8'),env.context);return env;}
function options(env,id){const c=env.context;const p=c.tasFindPreset(id);const o=c.tasDefaults();for(const k in p.defaults)o[k]=p.defaults[k];o.preset=id;o.mode=p.modes[0];return o;}
function expressions(env){for(const comp of env.items)for(const layer of comp._layers)for(const p of properties(layer.groups))if(p.expression){acorn.parse(p.expression,{ecmaVersion:3});new vm.Script(p.expression);}}
test('bundle and all runtime modules are ES3',()=>{acorn.parse(fs.readFileSync('dist/EDIT SUITE.jsx','utf8'),{ecmaVersion:3});});
test('catalog has 23 unique renderers, valid defaults and search/favorites',()=>{const e=environment(),c=e.context;const catalog=c.tasCatalog();assert.equal(catalog.length,23);assert.equal(new Set(catalog.map(p=>p.id)).size,23);for(const p of catalog){assert.equal(typeof c.tasRenderers()[p.id],'function');assert(c.tasValidate(options(e,p.id),e.project.activeItem));}assert(c.tasFilterPresets('glyph','All','All').length>0);c.tasFavoriteAction('bounce');assert.equal(c.tasFilterPresets('','All','Favorites')[0].id,'bounce');});
for(const id of ['typewriter','decoder','tracking','mask','split','bounce','cascade','slot','wiggle','ransom','glitch','wave','neon','wipe','scatter','sphere','ink','aurora','evaporate','marquee'])test('build native preset: '+id,()=>{const e=environment(),c=e.context,o=options(e,id);const result=c.tasApply(o,'apply');assert(result,e.alerts.join('\n'));assert.equal(e.begins,e.ends);assert(e.project.activeItem.numLayers>=1);assert(properties(e.project.activeItem.layer(1).groups).some(p=>p.expression||p.numKeys));expressions(e);});
test('frames convert at 24/30/60 fps and invalid timing creates nothing',()=>{for(const fps of [24,30,60]){const e=environment(),c=e.context,comp=e.project.activeItem;comp.frameRate=fps;comp.frameDuration=1/fps;const o=options(e,'bounce');o.units='Frames';o.duration=12;assert.equal(c.tasValidate(o,comp).seconds,12/fps);o.duration='bad';assert.equal(c.tasApply(o,'apply'),null);assert.equal(comp.numLayers,0);}});
test('all segmentation modes build and preserve multiline punctuation',()=>{for(const mode of ['Characters','Words','Lines','Paragraphs','Whole layer']){const e=environment(),o=options(e,'bounce');o.mode=mode;o.text='Hello,  world!\nSecond line.\n\nThird paragraph.';assert(e.context.tasApply(o,'apply'));const layer=e.project.activeItem.layer(1);assert.equal(e.context.tasSource(layer).value.text,'Hello,  world!\rSecond line.\r\rThird paragraph.');expressions(e);}});
test('duplicate workflow preserves original formatting, keys, expressions and labels',()=>{const e=environment(),c=e.context,comp=e.project.activeItem,layer=comp.layers.addText('Keep me');layer.label=12;c.tasSource(layer).value.font='MyFont';layer.property('ADBE Transform Group').property('ADBE Position').setValueAtTime(0,[10,20,0]);const o=options(e,'bounce');o.target='Selected text';assert(c.tasApply(o,'apply'));assert.equal(comp.numLayers,2);assert.equal(c.tasSource(layer).value.font,'MyFont');assert.equal(layer.label,12);assert.equal(c.tasAnimators(layer).numProperties,0);assert.equal(layer.property('ADBE Transform Group').property('ADBE Position').numKeys,1);});
test('failed selected-layer mutation rolls back resources and Source Text expression',()=>{const e=environment(),c=e.context,comp=e.project.activeItem,layer=comp.layers.addText('Original');const source=c.tasSource(layer);source.expression='value';source.expressionEnabled=true;e.failOn='ADBE Text Expressible Selector';const o=options(e,'decoder');o.target='Selected text';o.duplicate=false;o.replace=true;assert.equal(c.tasApply(o,'apply'),null);assert.equal(source.expression,'value');assert.equal(c.tasEffects(layer).numProperties,0);assert.equal(c.tasAnimators(layer).numProperties,0);assert.equal(comp.numLayers,1);assert.equal(layer.comment,'');});
test('new-layer failures remove all generated resources',()=>{const e=environment();e.failOn='ADBE Text Position 3D';assert.equal(e.context.tasApply(options(e,'scatter'),'apply'),null);assert.equal(e.project.activeItem.numLayers,0);assert.equal(e.items.length,1);});
test('preview is isolated, replaceable and removable',()=>{const e=environment(),c=e.context,working=e.project.activeItem,o=options(e,'glitch');assert(c.tasApply(o,'preview'));assert.equal(working.numLayers,0);assert.equal(e.items.length,2);assert(c.tasApply(o,'preview'));assert.equal(e.items.length,2);c.tasClosePreview();assert.equal(e.items.length,1);assert.equal(e.project.activeItem,working);});
test('preview without an active comp leaves only one disposable comp',()=>{const e=environment(),c=e.context;e.project.activeItem=null;const o=options(e,'bounce');o.newComp=true;assert(c.tasApply(o,'preview'));assert.equal(e.items.length,2);c.tasClosePreview();assert.equal(e.items.length,1);});
test('missing effects use disclosed editable fallbacks',()=>{for(const [id,effect] of [['neon','ADBE Glo2'],['sphere','ADBE Spherize'],['aurora','ADBE 4ColorGradient']]){const e=environment();e.unavailable.add(effect);assert(e.context.tasApply(options(e,id),'apply'));assert(e.alerts.some(m=>/fallback|unavailable/i.test(m)));expressions(e);}});
test('repeat clicks, locked selection and existing Source Text expressions are protected',()=>{const e=environment(),c=e.context,comp=e.project.activeItem,o=options(e,'bounce');assert(c.tasApply(o,'apply'));const count=comp.numLayers;assert.equal(c.tasApply(o,'apply'),null);assert.equal(comp.numLayers,count);const original=comp.layers.addText('Selected');for(const l of comp._layers)l.selected=l===original;o.target='Selected text';original.locked=true;assert.equal(c.tasApply(o,'apply'),null);original.locked=false;o.preset='decoder';c.tasSource(original).expression='value';c.tasSource(original).expressionEnabled=true;assert.equal(c.tasApply(o,'apply'),null);assert.equal(comp.numLayers,count+1);});
test('favorites, settings and custom presets persist with bounded settings payloads',()=>{const e=environment(),c=e.context,o=options(e,'tracking');c.tasSaveOptions(o);assert.equal(c.tasLoadOptions().preset,'tracking');assert(c.tasSaveUserPreset('Brand',o));assert.equal(c.tasUserPresets()[0].name,'Brand');assert(c.tasFilterPresets('Brand','All','All').some(p=>!p.builtin));for(const value of Object.values(e.settings))assert(value.length<2000);});
function evaluate(layer,prop,time,textIndex=1,textTotal=8){
  const doc=layer.property('ADBE Text Properties').property('ADBE Text Document').value;
  const effect=name=>index=>{const effect=layer.property('ADBE Effect Parade').property(name);assert(effect,'Missing expression control '+name);const control=effect.property(index);return {numKeys:control.numKeys,key:i=>({time:control.keyTime(i),value:control.keyValue(i)}),valueOf:()=>control.valueAtTime(time),valueAtTime:t=>control.valueAtTime(t)};};
  return vm.runInNewContext(prop.expression,{value:prop.valueAtTime(time),time,textIndex,textTotal,text:{sourceText:doc},createPath:(vertices,inTangents,outTangents,closed)=>({vertices,inTangents,outTangents,closed}),effect,thisLayer:{effect}});
}
test('Split Title Reveal In settles visibly, Out hides, and Both holds between edges',()=>{
  for(const edge of ['in','out','both'])for(const mode of ['Characters','Words','Lines','Paragraphs']) {
    const e=environment(),c=e.context,comp=e.project.activeItem,layer=comp.layers.addText('Hello world');
    layer.inPoint=0;layer.outPoint=10;
    const o=Object.assign(options(e,'split'),{target:'Selected text',duplicate:false,mode,duration:1});
    assert(c.tasApply(o,'apply',edge),e.alerts.join('\n'));
    const animators=c.tasAnimators(layer);
    const amount=name=>animators.property('EDIT SUITE Text / '+name).property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
    const visibility=amount('Visibility'),motion=amount('Opposing sections');
    for(const [time,visible] of [[0,edge==='out'],[1,true],[5,true],[9,true],[10,edge==='in']])for(let glyph=1;glyph<=10;glyph++) {
      // Opacity=0 animator: 100% selected means hidden, 0% selected means visible.
      assert.equal(100-evaluate(layer,visibility,time,glyph,10),visible?100:0,edge+' '+mode+' opacity at '+time);
      if(visible)assert.equal(Math.abs(evaluate(layer,motion,time,glyph,10)),0,edge+' must settle at '+time);
    }
    const early=100-evaluate(layer,visibility,edge==='out'?9.2:.2,1,10);
    const late=100-evaluate(layer,visibility,edge==='out'?9.8:.8,1,10);
    assert(edge==='out'?early>late:early<late,edge+' reversed its fade');
  }
});
test('all generated expressions evaluate to finite values and decoder/slot restore exact wording',()=>{
  for(const p of environment().context.tasCatalog()){
    const e=environment(),o=options(e,p.id);o.text='Hello, world!';assert(e.context.tasApply(o,'apply'),p.id);
    for(const layer of e.project.activeItem._layers)for(const prop of properties(layer.groups))if(prop.expression){
      for(const time of [1,1.2,1.4,1.8,3]){
        const result=evaluate(layer,prop,time);const numeric=Array.isArray(result)?result:[result];
        for(const number of numeric)if(typeof number==='number')assert(Number.isFinite(number),p.id+' '+prop.matchName);
      }
    }
    if(['decoder','slot'].includes(p.id)){const layer=e.project.activeItem.layer(1);assert.equal(evaluate(layer,e.context.tasSource(layer),3),o.text);}
  }
});
test('bounce actually overshoots then reaches its exact resting scale',()=>{
  const e=environment(),o=options(e,'bounce');assert(e.context.tasApply(o,'apply'));const layer=e.project.activeItem.layer(1);
  const animator=e.context.tasAnimators(layer).property('EDIT SUITE Text / Elastic scale');
  const amount=animator.property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
  let overshoots=false;for(let step=0;step<=100;step++){if(evaluate(layer,amount,1+o.duration*step/100,1,1)<0)overshoots=true;}
  assert(overshoots,'Spring never overshoots');assert.equal(evaluate(layer,amount,1+o.duration,1,1),0);
});
test('both-direction timing fits layer and overlapping in/out is rejected',()=>{
  const e=environment(),c=e.context,o=options(e,'mask');o.phase='Entrance + Exit';o.endOffset=.5;assert(c.tasApply(o,'apply'));const keys=c.tasEffects(e.project.activeItem.layer(1)).property('EDIT SUITE Text / Progress').property(1).keys;assert.equal(keys.at(-1).time,9.5);
  const second=environment();o.duration=6;assert.equal(second.context.tasApply(o,'apply'),null);assert.equal(second.project.activeItem.numLayers,0);
});
test('grid, cursor, outline, stepped, continuous and highlight variants generate valid expressions',()=>{
  for(const [id,extra] of [['wipe',{grid:true,highlight:true,density:13}],['typewriter',{cursor:true,softReveal:true}],['neon',{outline:true}],['wiggle',{stepped:true}],['wave',{phase:'Loop',continuous:true}]]){
    const e=environment(),o=Object.assign(options(e,id),extra);assert(e.context.tasApply(o,'apply'),e.alerts.join('\n'));expressions(e);
    for(const layer of e.project.activeItem._layers)for(const prop of properties(layer.groups))if(prop.expression)evaluate(layer,prop,1.2);
  }
});
test('complete ScriptUI panel constructs; original tabs remain and Studio cards/actions are wired',()=>{
  const {Panel,Window,descendants}=require('./scriptui-mock.cjs');const e=environment();Object.assign(e.context,{Panel,Window,ScriptUI:{newFont:()=>({})}});
  for(const file of ['comps','layers','keyframes'])vm.runInContext(fs.readFileSync('src/core/'+file+'.jsx','utf8'),e.context);
  vm.runInContext(fs.readFileSync('src/ui/preview.jsx','utf8')+fs.readFileSync('src/ui/workspace.jsx','utf8')+fs.readFileSync('src/ui/textStudio.jsx','utf8')+fs.readFileSync('src/ui.jsx','utf8'),e.context);
  const panel=e.context.buildPanel(new Panel());const all=descendants(panel);
  for(const tab of ['Quick Actions','Layers','Comps','Animate','Presets'])assert(all.some(c=>c.type==='tab'&&c.text===tab));
  for(const action of ['Apply Animation','Create Text','Apply In','Apply Out','Preview','Close Preview','Reset','Save as Preset'])assert.equal(typeof all.find(c=>c.type==='button'&&c.text===action).onClick,'function');
  for(const c of all)if(['button','edittext','dropdownlist','checkbox'].includes(c.type))assert(c.helpTip,'Missing helpTip '+c.text);
  all.find(c=>c.type==='button'&&c.text==='Apply Animation').onClick();assert(e.project.activeItem.numLayers>0,e.alerts.join('\n'));
});
test('cursor mode reveals actual partial text and preserves final multiline source',()=>{
  for(const mode of ['Characters','Words','Lines','Paragraphs','Whole layer']){const e=environment(),o=options(e,'typewriter');o.cursor=true;o.mode=mode;o.text='Hello world!\nNext line.\n\nLast paragraph.';assert(e.context.tasApply(o,'apply'));const layer=e.project.activeItem.layer(1),prop=e.context.tasSource(layer);const partial=evaluate(layer,prop,1.1);assert(partial.length<o.text.length+2);assert.equal(evaluate(layer,prop,3),o.text.replace(/\n/g,'\r'));}
});
test('numeric UI strings persist and corrupted preferences cannot break panel startup',()=>{
  const e=environment(),c=e.context,o=options(e,'bounce');o.duration='1.25';o.fontSize='96';c.tasSaveOptions(o);assert.equal(c.tasLoadOptions().duration,1.25);assert.equal(c.tasLoadOptions().fontSize,96);
  c.saveSetting('tas.preset','"deleted-preset"');c.saveSetting('tas.favorites','null');assert.equal(c.tasLoadOptions().preset,'typewriter');assert.equal(c.tasFavorites().length,0);
});
test('optional effects that throw during creation fall back, and unavailable 3D axes fall back explicitly',()=>{
  for(const [id,name] of [['neon','ADBE Glo2'],['sphere','ADBE Spherize'],['aurora','ADBE 4ColorGradient']]){const e=environment();e.failOn=name;assert(e.context.tasApply(options(e,id),'apply'));assert(e.alerts.some(m=>/unavailable|fallback/.test(m)));}
  const e=environment();e.unavailable.add('ADBE Text Rotation Y');assert(e.context.tasApply(options(e,'cascade'),'apply'));assert(e.alerts.some(m=>m.includes('2D Z-rotation fallback')));
});
test('mask bounds are captured before animator motion changes the source rectangle',()=>{
  const e=environment(),c=e.context,comp=e.project.activeItem,layer=comp.layers.addText('Resting');
  layer.sourceRectAtTime=function(){return {left:0,top:c.tasAnimators(this).numProperties?1000:0,width:200,height:80};};
  const o=options(e,'mask');o.target='Selected text';o.duplicate=false;o.softness=0;
  assert(c.tasApply(o,'apply'));const shape=layer.property('ADBE Mask Parade').property(1).property('ADBE Mask Shape').value;
  assert.equal(shape.vertices[0][1],-2,'Mask followed the hidden animator position rather than the resting text');
});

test('every preset resets style state, has valid default grouping and supported direction',()=>{
  const e=environment(),c=e.context;
  let state=c.tasDefaults();
  for(const p of c.tasCatalog().reverse()) {
    Object.assign(state,p.defaults,{preset:p.id});
    const clean=options(e,p.id);
    for(const key of Object.keys(p.defaults))assert.deepEqual(state[key],clean[key],p.id+' inherited '+key);
    assert(p.modes.includes(state.mode));assert(c.tasDirections(p.id).includes(state.direction));
  }
});
test('all presets build across supported grouping, directions and in/out/loop timing',()=>{
  for(const preset of environment().context.tasCatalog()) {
    const phases=preset.id==='marquee'?['Loop']:['Entrance','Exit','Entrance + Exit'].concat(preset.tags.includes('Loop')?['Loop']:[]);
    for(const mode of preset.modes) for(const phase of phases) for(const direction of environment().context.tasDirections(preset.id)) {
      const e=environment(),o=Object.assign(options(e,preset.id),{mode,phase,direction});
      o.text=preset.id==='marquee'?'One, two!':'One, two!\nSecond line.\n\nLast paragraph.';
      const r=e.context.tasApply(o,'apply');assert(r,preset.id+' '+mode+' '+phase+' '+direction+': '+e.alerts.join('\n'));
      assert.equal(e.begins,e.ends);
      const layer=e.project.activeItem._layers.find(l=>l.comment.endsWith(' '+preset.id));assert(layer,preset.id);
      const visibility=e.context.tasAnimators(layer).property('EDIT SUITE Text / Visibility');
      for(const prop of properties(layer.groups))if(prop.expression)for(const time of [1,1.4,1.8,9.6,10]) {
        const result=evaluate(layer,prop,time,1,mode==='Whole layer'?1:8);
        for(const value of Array.isArray(result)?result:[result])if(typeof value==='number')assert(Number.isFinite(value),preset.id+' '+prop.matchName);
      }
      if(visibility&&!['glitch','neon'].includes(preset.id)) {
        const amount=visibility.property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
        assert.equal(evaluate(layer,amount,1,1,1),phase==='Entrance'||phase==='Entrance + Exit'?100:0,preset.id+' start visibility');
        assert.equal(evaluate(layer,amount,phase==='Entrance + Exit'?10:1+o.duration,1,1),phase==='Exit'||phase==='Entrance + Exit'?100:0,preset.id+' end visibility');
      }
    }
  }
});
test('typewriter uses the requested duration, and cursor never splits an emoji',()=>{
  for(const reverse of [false,true]) {
    const e=environment(),o=options(e,'typewriter');o.duration=2;o.text='Hello world!';o.direction=reverse?'Reverse':'Forward';
    assert(e.context.tasApply(o,'apply'));
    const layer=e.project.activeItem.layer(1),range=e.context.tasAnimators(layer).property(1).property('ADBE Text Selectors').property(1);
    const amount=range.property(reverse?'ADBE Text Percent End':'ADBE Text Percent Start');
    assert(Math.abs(evaluate(layer,amount,2)-50)<1e-6,'Typing finished before the requested duration');
  }
  const e=environment(),o=options(e,'typewriter');o.cursor=true;o.text='A🐈B';assert(e.context.tasApply(o,'apply'));
  const layer=e.project.activeItem.layer(1),source=e.context.tasSource(layer);
  for(let i=0;i<=100;i++)assert(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(evaluate(layer,source,1+i*.008)),'Split surrogate pair');
});
test('decoder and slot resolve exact source at high intensity in both directions',()=>{
  for(const id of ['decoder','slot'])for(const direction of ['Forward','Reverse'])for(const intensity of [0,100,300]) {
    const e=environment(),o=Object.assign(options(e,id),{intensity,direction,text:'Hello, 🐈!\nLine 2.'});
    assert(e.context.tasApply(o,'apply'));const layer=e.project.activeItem.layer(1);
    assert.equal(evaluate(layer,e.context.tasSource(layer),2),o.text.replace(/\n/g,'\r'));
  }
});
test('glow intensity animates the brightness property while radius stays fixed',()=>{
  const e=environment(),o=options(e,'neon');o.glow=2.4;assert(e.context.tasApply(o,'apply'));
  const layer=e.project.activeItem.layer(1),glow=e.context.tasEffects(layer).property('EDIT SUITE Text / Neon glow');
  assert.equal(glow.property('ADBE Glo2-0003').value,35);
  assert.equal(evaluate(layer,glow.property('ADBE Glo2-0004'),2),2.4);
});
test('transient RGB echoes vanish at rest and reveal/slot masks intersect existing masks',()=>{
  const e=environment(),o=options(e,'glitch');o.continuous=false;assert(e.context.tasApply(o,'apply'));
  for(const layer of e.project.activeItem._layers.filter(l=>l.name.includes('echo'))) {
    const amount=e.context.tasAnimators(layer).property('EDIT SUITE Text / Echo visibility').property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
    assert.equal(evaluate(layer,amount,2,1,1),100,'Echo remains visible at rest');
  }
  for(const id of ['mask','slot']) {
    const e=environment(),layer=e.project.activeItem.layers.addText('Masked');layer.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');
    const o=options(e,id);o.target='Selected text';o.duplicate=false;
    assert(e.context.tasApply(o,'apply'));assert.equal(layer.property('ADBE Mask Parade').property(2).maskMode,e.context.MaskMode.INTERSECT);
  }
});

test('every preset converts frame durations at 24, 30 and 60 fps',()=>{
 for(const preset of environment().context.tasCatalog())for(const fps of [24,30,60]) {
  const e=environment(),comp=e.project.activeItem;comp.frameRate=fps;comp.frameDuration=1/fps;
  const o=options(e,preset.id);o.units='Frames';o.duration=12;
  assert(e.context.tasApply(o,'apply'),preset.id+' '+fps+' fps');
  const layer=comp._layers.find(l=>l.comment.endsWith(' '+preset.id));
  const keys=e.context.tasEffects(layer).property('EDIT SUITE Text / Progress').property(1);
  if(o.phase!=='Loop')assert(Math.abs(keys.keyTime(2)-keys.keyTime(1)-12/fps)<1e-6,preset.id+' wrong frame duration');
 }
});


test('In and Out visibility follow the requested phase even with reversed Progress values',()=>{
 for(const edge of ['in','out','both'])for(const preset of environment().context.tasCatalog()) {
  const e=environment(),c=e.context,layer=e.project.activeItem.layers.addText('Hello world');
  const o=Object.assign(options(e,preset.id),{target:'Selected text',duplicate:false,duration:1});
  assert(c.tasApply(o,'apply',edge),preset.id);
  const progress=c.tasEffects(layer).property('EDIT SUITE Text / Progress').property(1);
  for(const key of progress.keys)key.value=100-key.value;
  const resolved=c.tasLayerEdgeOptions(layer,c.tasValidate(o,e.project.activeItem,false,edge),edge);
  const prop={expression:c.tasProgressExpression({o:resolved}),valueAtTime:()=>0};
  const samples=edge==='in'?[[0,0],[.5,.5],[1,1],[5,1]]:edge==='out'?[[0,1],[9,1],[9.5,.5],[10,0]]:[[0,0],[.5,.5],[1,1],[5,1],[9.5,.5],[10,0]];
  for(const [time,visible] of samples)assert(Math.abs(evaluate(layer,prop,time)-visible)<1e-6,preset.id+' '+edge+' at '+time);
  const visibility=c.tasAnimators(layer).property('EDIT SUITE Text / Visibility');
  if(visibility) {
   const amount=visibility.property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
   assert.equal(evaluate(layer,amount,0,1,1),edge==='out'?0:100,preset.id+' initial opacity');
   assert.equal(evaluate(layer,amount,10,1,1),edge==='in'?0:100,preset.id+' final opacity');
  }
 }
});
test('time-driven visibility supports adding either complementary edge',()=>{
 for(const first of ['in','out']) {
  const e=environment(),c=e.context,layer=e.project.activeItem.layers.addText('Both edges'),o=Object.assign(options(e,'split'),{target:'Selected text',duplicate:false,duration:1});
  assert(c.tasApply(o,'apply',first));assert(c.tasApply(o,'apply',first==='in'?'out':'in'));
  const amount=c.tasAnimators(layer).property('EDIT SUITE Text / Visibility').property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
  for(const [t,hidden] of [[0,100],[1,0],[5,0],[9,0],[10,100]])assert.equal(evaluate(layer,amount,t,1,1),hidden,first+' at '+t);
 }
});

test('clicking an existing edge upgrades old reversed-value expressions without stacking',()=>{
 const e=environment(),c=e.context,layer=e.project.activeItem.layers.addText('Repair'),o=Object.assign(options(e,'split'),{target:'Selected text',duplicate:false,duration:1});
 assert(c.tasApply(o,'apply','in'));
 const visibility=c.tasAnimators(layer).property('EDIT SUITE Text / Visibility').property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
 visibility.expression='(1-Math.max(0,Math.min(1,thisLayer.effect("EDIT SUITE Text / Progress")(1).valueAtTime(time)/100)))*100;';
 const progress=c.tasEffects(layer).property('EDIT SUITE Text / Progress').property(1);
 for(const key of progress.keys)key.value=100-key.value;
 assert.equal(evaluate(layer,visibility,0,1,1),0);
 assert(c.tasApply(o,'apply','in'));
 assert.equal(evaluate(layer,visibility,0,1,1),100);assert.equal(evaluate(layer,visibility,1,1,1),0);
 assert.equal(progress.numKeys,2);assert.equal(c.tasEffects(layer).numProperties,2);
});

test('native diagnostics record property evidence without changing project or playhead',()=>{
 const e=environment(),c=e.context,comp=e.project.activeItem,layer=comp.layers.addText('Private source text'),o=Object.assign(options(e,'split'),{target:'Selected text',duplicate:false});
 assert(c.tasApply(o,'apply','in'));
 const snapshot=()=>JSON.stringify(properties(layer.groups).map(p=>[p.matchName,p.expression,p.numKeys]));const before=snapshot(),time=comp.time,count=comp.numLayers;
 let saved='',filename='';
 c.File=function(path){filename=path;this.open=()=>true;this.write=text=>{saved=text;};this.close=()=>{};};
 assert.equal(c.tasWriteDiagnostic(comp,[layer],{edge:'in'},'diagnostic-build','EditSuite-text-test.json'),true);
 const report=JSON.parse(saved);assert.equal(report.build,'diagnostic-build');assert.equal(report.request.edge,'in');assert.equal(filename,'/tmp/EditSuite-text-test.json');
 assert(report.layers[0].properties.some(p=>p.expression.includes('bcTextSelectorAmount')));
 assert(!saved.includes('Private source text'));assert.equal(comp.time,time);assert.equal(comp.numLayers,count);assert.equal(snapshot(),before);
});

test('captured native In-as-Exit animations repair keys, masks and expressions on either edge click',()=>{
 for(const id of ['split','bounce','ink','neon'])for(const next of ['in','out']){
  const e=environment(),c=e.context,comp=e.project.activeItem,layer=comp.layers.addText('Repair native In');
  const o=Object.assign(options(e,id),{target:'Selected text',duplicate:false,duration:1});
  assert(c.tasApply(o,'apply','in'));
  const expected=new Map();
  const entrance=c.tasProgressExpression({o:{phase:'Entrance'}}),exit=c.tasProgressExpression({o:{phase:'Exit'}});
  for(const l of comp._layers)for(const group of [c.tasEffects(l),c.tasAnimators(l),l.property('ADBE Mask Parade')])for(let i=1;i<=group.numProperties;i++){
   const owned=group.property(i);if(!owned.name.startsWith('EDIT SUITE Text / '))continue;
   for(const prop of properties(owned)){
    if(prop.numKeys){expected.set(prop,JSON.stringify(prop.keys));const values=prop.keys.map(k=>k.value).reverse();prop.keys.forEach((k,j)=>k.value=values[j]);}
    if(prop.expression)prop.expression=prop.expression.split(entrance).join(exit);
   }
  }
  assert.deepEqual(c.tasEffects(layer).property('EDIT SUITE Text / Progress').property(1).keys.map(k=>k.value),[100,0]);
  assert(c.tasApply(o,'apply',next),e.alerts.join('\n'));
  for(const [prop,original] of expected)assert.equal(JSON.stringify(prop.keys.slice(0,JSON.parse(original).length)),original,id+' '+next+' did not restore original In');
  for(const l of comp._layers){
   const amount=c.tasAnimators(l).property('EDIT SUITE Text / Visibility').property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
   assert.equal(evaluate(l,amount,0,1,1),100,id+' must begin hidden');
   assert.equal(evaluate(l,amount,1,1,1),0,id+' must finish In visible');
   if(next==='out')assert.equal(evaluate(l,amount,10,1,1),100,id+' must finish Out hidden');
  }
 }
});

test('failed native direction repair restores the original keys and expressions',()=>{
 const e=environment(),c=e.context,layer=e.project.activeItem.layers.addText('Rollback'),o=Object.assign(options(e,'split'),{target:'Selected text',duplicate:false,duration:1});
 assert(c.tasApply(o,'apply','in'));
 const progress=c.tasEffects(layer).property('EDIT SUITE Text / Progress').property(1);
 progress.keys[0].value=100;progress.keys[1].value=0;
 const amount=c.tasAnimators(layer).property('EDIT SUITE Text / Visibility').property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
 amount.expression=amount.expression.split(c.tasProgressExpression({o:{phase:'Entrance'}})).join(c.tasProgressExpression({o:{phase:'Exit'}}));
 const original=amount.expression;amount.expressionError='Injected native expression failure';
 assert.equal(c.tasApply(o,'apply','in'),null);
 assert.deepEqual(progress.keys.map(k=>k.value),[100,0]);assert.equal(amount.expression,original);assert.equal(e.begins,e.ends);
});

test('Word Focus Reveal rises and sharpens words in reading order without changing source styling',()=>{
 for(const direction of ['Bottom','Top']) {
  const e=environment(),c=e.context,comp=e.project.activeItem;
  const o=Object.assign(options(e,'wordFocus'),{text:'One two three',direction,highlight:true});
  assert(c.tasApply(o,'apply'),e.alerts.join('\n'));
  const layer=comp.layer(1),animators=c.tasAnimators(layer);
  const amount=name=>animators.property('EDIT SUITE Text / '+name).property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
  const rise=amount('Word focus rise'),blur=amount('Word focus blur'),opacity=amount('Visibility'),accent=amount('Final word accent');
  const begin=c.tasEffects(layer).property('EDIT SUITE Text / Progress').property(1).keyTime(1);
  assert.equal(evaluate(layer,opacity,begin,1,3),100);
  assert(evaluate(layer,opacity,begin+.2,1,3)<evaluate(layer,opacity,begin+.2,3,3),'words reversed their reading order');
  assert(evaluate(layer,blur,begin+.2,1,3)<evaluate(layer,blur,begin,1,3),'blur did not resolve');
  for(let word=1;word<=3;word++)for(const p of [rise,blur,opacity])assert.equal(evaluate(layer,p,begin+o.duration,word,3),0);
  assert.equal(evaluate(layer,accent,begin+o.duration,1,3),0);
  assert.equal(evaluate(layer,accent,begin+o.duration,3,3),100);
  assert.equal(c.tasSource(layer).expression,'');
  assert.equal(c.tasSource(layer).value.text,o.text);
  assert.equal(animators.property('EDIT SUITE Text / Word focus rise').property('ADBE Text Animator Properties').property('ADBE Text Position 3D').value[1],direction==='Bottom'?24:-24);
 }
});

test('Word Focus keeps distinct word timing with zero or inherited stagger on every edge',()=>{
 for(const stagger of [0,.025,.14])for(const edge of ['in','out','both']) {
  const e=environment(),c=e.context,comp=e.project.activeItem,layer=comp.layers.addText('First second third fourth');
  layer.inPoint=0;layer.outPoint=10;
  const o=Object.assign(options(e,'wordFocus'),{target:'Selected text',duplicate:false,duration:2,stagger});
  assert(c.tasApply(o,'apply',edge),e.alerts.join('\n'));
  const animators=c.tasAnimators(layer);
  for(const name of ['Word focus rise','Word focus blur','Visibility']) {
   const selector=animators.property('EDIT SUITE Text / '+name).property('ADBE Text Selectors').property(1);
   assert.equal(selector.property('ADBE Text Range Type2').value,3,'selector must be based on words');
   const amount=selector.property('ADBE Text Expressible Amount');
   const t=edge==='out'?9:1;
   assert.equal(evaluate(layer,amount,t,1,4),0,'first word should already be settled');
   assert.equal(evaluate(layer,amount,t,4,4),100,'last word must still be hidden/displaced/blurred');
   const end=edge==='out'?10:2;
   for(let word=1;word<=4;word++)assert.equal(evaluate(layer,amount,end,word,4),edge==='out'?100:0);
  }
 }
});

test('Letter Focus animates letters within one word independently on In Out and Both',()=>{
 for(const stagger of [0,.045])for(const edge of ['in','out','both'])for(const direction of ['Bottom','Top']) {
  const e=environment(),c=e.context,comp=e.project.activeItem,layer=comp.layers.addText('EDIT');
  layer.inPoint=0;layer.outPoint=10;
  const o=Object.assign(options(e,'letterFocus'),{target:'Selected text',duplicate:false,duration:2,stagger,direction,highlight:true});
  assert(c.tasApply(o,'apply',edge),e.alerts.join('\n'));
  const animators=c.tasAnimators(layer);
  for(const name of ['Letter focus rise','Letter focus blur','Visibility']) {
   const selector=animators.property('EDIT SUITE Text / '+name).property('ADBE Text Selectors').property(1);
   assert.equal(selector.property('ADBE Text Range Type2').value,1,'must use character grouping');
   const amount=selector.property('ADBE Text Expressible Amount'),t=edge==='out'?9:1;
   assert.equal(evaluate(layer,amount,t,1,4),0,'B has settled');
   assert.equal(evaluate(layer,amount,t,4,4),100,'A is still hidden/displaced/blurred');
   for(let letter=1;letter<=4;letter++)assert.equal(evaluate(layer,amount,edge==='out'?10:2,letter,4),edge==='out'?100:0);
  }
  const accent=animators.property('EDIT SUITE Text / Final letter accent').property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
  assert.equal(evaluate(layer,accent,1,1,4),0);assert.equal(evaluate(layer,accent,1,4,4),100);
  assert.equal(c.tasSource(layer).value.text,'EDIT');assert.equal(c.tasSource(layer).expression,'');
 }
});

test('Word Current uses the requested native ramp settings and editable offset keys on every edge',()=>{
 for(const edge of ['in','out','both']) {
  const e=environment(),c=e.context,layer=e.project.activeItem.layers.addText('Ride the current');
  layer.inPoint=0;layer.outPoint=10;
  const o=Object.assign(options(e,'wordCurrent'),{target:'Selected text',duplicate:false,duration:1});
  assert(c.tasApply(o,'apply',edge),e.alerts.join('\n'));
  const animator=c.tasAnimators(layer).property('EDIT SUITE Text / Word Current');
  const props=animator.property('ADBE Text Animator Properties');
  assert.equal(props.property('ADBE Text Opacity').value,0);
  assert.deepEqual(Array.from(props.property('ADBE Text Position 3D').value),[0,100,0]);
  const selector=animator.property('ADBE Text Selectors').property(1),advanced=selector.property('ADBE Text Range Advanced');
  for(const [name,value] of [['ADBE Text Range Units',1],['ADBE Text Range Type2',3],['ADBE Text Range Shape',2],['ADBE Text Levels Max Ease',-50],['ADBE Text Levels Min Ease',100]])assert.equal(advanced.property(name).value,value,name);
  const offset=selector.property('ADBE Text Percent Offset');
  const expected=edge==='in'?[[0,-100],[1,100]]:edge==='out'?[[9,100],[10,-100]]:[[0,-100],[1,100],[9,100],[10,-100]];
  assert.deepEqual(offset.keys.map(k=>[k.time,k.value]),expected);assert.equal(offset.expression,'');
  assert.equal(c.tasSource(layer).value.text,'Ride the current');
  if(edge==='in') {
   assert(c.tasApply(o,'apply','out'),e.alerts.join('\n'));
   assert.deepEqual(offset.keys.map(k=>[k.time,k.value]),[[0,-100],[1,100],[9,100],[10,-100]]);
  }
  assert.equal(e.begins,e.ends);
 }
});

test('different In/Out styles remain on the same layer in either order',()=>{
 const catalog=environment().context.tasCatalog();
 for(let i=0;i<catalog.length;i++)for(const first of ['in','out']) {
  const e=environment(),c=e.context,comp=e.project.activeItem,layer=comp.layers.addText('Mix these styles');
  const initial=Object.assign(options(e,catalog[i].id),{target:'Selected text',duplicate:false,duration:1});
  assert(c.tasApply(initial,'apply',first),e.alerts.join('\n'));
  const count=comp.numLayers,progress=c.tasEffects(layer).property('EDIT SUITE Text / Progress').property(1),before=JSON.stringify(progress.keys);
  const originalSource=c.tasSource(layer).value.text;
  for(const l of comp._layers)l.selected=l===layer;
  const second=first==='in'?'out':'in',next=catalog[(i+1)%catalog.length];
  const o=Object.assign(options(e,next.id),{target:'Selected text',duplicate:false,duration:1});
  assert(c.tasApply(o,'apply',second),catalog[i].id+' → '+next.id+' '+first+': '+e.alerts.join('\n'));
  assert.equal(comp.numLayers,count,'a mixed edge created another layer');
  assert.equal(layer.inPoint,0);assert.equal(layer.outPoint,10);
  assert.equal(JSON.stringify(progress.keys),before,'original timing changed');
  assert.equal(c.tasSource(layer).value.text,originalSource);
  const prefix='EDIT SUITE Text / '+(second==='in'?'In':'Out')+' / ';
  const added=c.tasEffects(layer).property(prefix+'Progress').property(1);
  assert.equal(added.keyTime(1),second==='in'?0:9);assert.equal(added.keyTime(2),second==='in'?1:10);
  assert.equal(comp.selectedLayers.length,1);assert.equal(comp.selectedLayers[0],layer);
  assert(c.tasApply(o,'apply',second));assert.equal(comp.numLayers,count);
  expressions(e);assert.equal(e.begins,e.ends);
 }
});

test('mixed-edge failure restores original expressions, controls and timing across selection',()=>{
 const e=environment(),c=e.context,comp=e.project.activeItem,a=comp.layers.addText('A'),b=comp.layers.addText('B');
 const incoming=Object.assign(options(e,'wordFocus'),{target:'Selected text',duplicate:false,duration:1});
 assert(c.tasApply(incoming,'apply','in'));
 const before=comp._layers.map(l=>[l,l.inPoint,l.outPoint,l.comment,JSON.stringify(properties(l.groups).map(p=>[p.matchName,p.value,p.keys,p.expression]))]);
 const animators=c.tasAnimators(a),add=animators.addProperty.bind(animators);
 animators.addProperty=function(name){e.failOn='ADBE Text Expressible Selector';return add(name);};
 const outgoing=Object.assign(options(e,'bounce'),{target:'Selected text',duplicate:false,duration:1});
 assert.equal(c.tasApply(outgoing,'apply','out'),null);
 assert.equal(comp.numLayers,2);
 for(const [l,start,end,comment,props] of before){assert.equal(l.inPoint,start);assert.equal(l.outPoint,end);assert.equal(l.comment,comment);assert.equal(JSON.stringify(properties(l.groups).map(p=>[p.matchName,p.value,p.keys,p.expression])),props);}
 assert.equal(e.begins,e.ends);
});

// Evaluate the actual generated selectors, including their separate Progress controls.
test('word entrance and letter exit animate independently on one editable layer',()=>{
 for(const first of ['in','out']) {
  const e=environment(),c=e.context,layer=e.project.activeItem.layers.addText('AB CD');
  for(const edge of [first,first==='in'?'out':'in']) {
   const o=Object.assign(options(e,edge==='in'?'wordFocus':'letterFocus'),{target:'Selected text',duplicate:false,duration:1});
   assert(c.tasApply(o,'apply',edge),e.alerts.join('\n'));
  }
  assert.equal(e.project.activeItem.numLayers,1);
  const selector=(prefix,name)=>c.tasAnimators(layer).property(prefix+name).property('ADBE Text Selectors').property(1).property('ADBE Text Expressible Amount');
  const incoming=selector('EDIT SUITE Text / '+(first==='out'?'In / ':''),'Visibility');
  const outgoing=selector('EDIT SUITE Text / '+(first==='in'?'Out / ':''),'Visibility');
  assert.equal(evaluate(layer,incoming,0,1,2),100);assert.equal(evaluate(layer,outgoing,0,1,5),0);
  for(const p of [incoming,outgoing])assert.equal(evaluate(layer,p,5,1,5),0);
  assert.equal(evaluate(layer,incoming,10,1,2),0);assert.equal(evaluate(layer,outgoing,10,1,5),100);
  assert.notEqual(evaluate(layer,outgoing,9.5,1,5),evaluate(layer,outgoing,9.5,5,5));
  assert.equal(c.tasSource(layer).value.text,'AB CD');
 }
});

test('every ordered preset pair can add its missing edge without creating or trimming a layer',()=>{
 const catalog=environment().context.tasCatalog();
 for(const a of catalog)for(const b of catalog)if(a.id!==b.id)for(const first of ['in','out']) {
  const e=environment(),c=e.context,comp=e.project.activeItem,layer=comp.layers.addText('Same layer');
  const initial=Object.assign(options(e,a.id),{target:'Selected text',duplicate:false,duration:1});
  assert(c.tasApply(initial,'apply',first),a.id+': '+e.alerts.join('\n'));
  for(const l of comp._layers)l.selected=l===layer;
  const count=comp.numLayers;
  for(const l of comp._layers)l.duplicate=()=>{throw Error('Mixed edges must never duplicate text');};
  const next=Object.assign(options(e,b.id),{target:'Selected text',duplicate:false,duration:1});
  assert(c.tasApply(next,'apply',first==='in'?'out':'in'),a.id+' / '+b.id+' / '+first+': '+e.alerts.join('\n'));
  assert.equal(comp.numLayers,count,a.id+' / '+b.id+' created a helper');
  assert.equal(layer.inPoint,0);assert.equal(layer.outPoint,10);
 }
});

test('two Source Text presets share editable wording and their own expression windows',()=>{
 const e=environment(),c=e.context,layer=e.project.activeItem.layers.addText('ONE TWO');
 for(const [id,edge] of [['decoder','in'],['slot','out']])assert(c.tasApply(Object.assign(options(e,id),{target:'Selected text',duplicate:false,duration:1}),'apply',edge),e.alerts.join('\n'));
 assert.equal(e.project.activeItem.numLayers,1);
 const source=c.tasSource(layer);assert(source.expression.includes('Out / Progress'));
 assert.equal(evaluate(layer,source,5),'ONE TWO');
 source.value.text='EDIT BOTH EDGES';assert.equal(evaluate(layer,source,5),'EDIT BOTH EDGES');
 for(const time of [0,.5,1,9,9.5,10])assert.equal(typeof evaluate(layer,source,time),'string');
});

test('range selectors and effect opacity are neutral outside their own edge',()=>{
 for(const [a,b] of [['wordCurrent','wordFocus'],['wordFocus','wordCurrent'],['aurora','sphere']]) {
  const e=environment(),c=e.context,layer=e.project.activeItem.layers.addText('ONE TWO');
  for(const [id,edge] of [[a,'in'],[b,'out']])assert(c.tasApply(Object.assign(options(e,id),{target:'Selected text',duplicate:false,duration:1}),'apply',edge),e.alerts.join('\n'));
  if(b==='wordCurrent') {
   const amount=c.tasAnimators(layer).property('EDIT SUITE Text / Out / Word Current').property('ADBE Text Selectors').property(1).property('ADBE Text Range Advanced').property('ADBE Text Selector Max Amount');
   assert.equal(evaluate(layer,amount,.5),0);assert.equal(evaluate(layer,amount,9.5),100);
  } else if(a==='wordCurrent') {
   const amount=c.tasAnimators(layer).property('EDIT SUITE Text / Word Current').property('ADBE Text Selectors').property(1).property('ADBE Text Range Advanced').property('ADBE Text Selector Max Amount');
   assert.equal(evaluate(layer,amount,.5),100);assert.equal(evaluate(layer,amount,9.5),0);
  } else {
   const effect=c.tasEffects(layer).property('EDIT SUITE Text / Aurora gradient').property('ADBE Effect Built In Params').property('ADBE Effect Mask Opacity');
   assert.equal(evaluate(layer,effect,.5),100);assert.equal(evaluate(layer,effect,9.5),0);
  }
 }
});

test('mask-based In and selector-based Out use one layer without clipping the Out',()=>{
 const e=environment(),c=e.context,layer=e.project.activeItem.layers.addText('ONE TWO');
 for(const [id,edge] of [['ink','in'],['wordFocus','out']])assert(c.tasApply(Object.assign(options(e,id),{target:'Selected text',duplicate:false,duration:1}),'apply',edge),e.alerts.join('\n'));
 const masks=layer.property('ADBE Mask Parade'),neutral=masks.property('EDIT SUITE Text / Edge neutral window');
 assert.equal(neutral.propertyIndex,1);
 assert.equal(evaluate(layer,neutral.property('ADBE Mask Opacity'),.5),0);
 assert.equal(evaluate(layer,neutral.property('ADBE Mask Opacity'),9.5),100);
 const ink=masks.property('EDIT SUITE Text / Organic ink edge');
 assert.equal(evaluate(layer,ink.property('ADBE Mask Opacity'),9.5),0);
 assert.equal(e.project.activeItem.numLayers,1);
});

test('failed mixed-mask application removes its inserted mask and restores original mask order',()=>{
 const e=environment(),c=e.context,comp=e.project.activeItem,a=comp.layers.addText('A'),b=comp.layers.addText('B');
 const incoming=Object.assign(options(e,'ink'),{target:'Selected text',duplicate:false,duration:1});
 assert(c.tasApply(incoming,'apply','in'));
 const before=comp._layers.map(l=>[l,l.comment,JSON.stringify(properties(l.groups).map(p=>[p.matchName,p.value,p.keys,p.expression]))]);
 const animators=c.tasAnimators(a),add=animators.addProperty.bind(animators);
 animators.addProperty=function(name){e.failOn='ADBE Text Expressible Selector';return add(name);};
 const outgoing=Object.assign(options(e,'wordFocus'),{target:'Selected text',duplicate:false,duration:1});
 assert.equal(c.tasApply(outgoing,'apply','out'),null);
 for(const [l,comment,props] of before){assert.equal(l.comment,comment);assert.equal(l.property('ADBE Mask Parade').numProperties,1);assert.equal(JSON.stringify(properties(l.groups).map(p=>[p.matchName,p.value,p.keys,p.expression])),props);}
 assert.equal(comp.numLayers,2);
});

test('mixed mask pairs retain each shape and neutralize inactive intersect masks',()=>{
 const e=environment(),c=e.context,layer=e.project.activeItem.layers.addText('One word');
 for(const [id,edge] of [['slot','in'],['ink','out']])assert(c.tasApply(Object.assign(options(e,id),{target:'Selected text',duplicate:false,duration:1}),'apply',edge),e.alerts.join('\n'));
 const slot=layer.property('ADBE Mask Parade').property('EDIT SUITE Text / Slot window');
 const shape=evaluate(layer,slot.property('ADBE Mask Shape'),9.5);
 assert.equal(shape.vertices[0][0],-1000000);assert.equal(shape.vertices[2][0],1000000);
 assert.deepEqual(Array.from(evaluate(layer,slot.property('ADBE Mask Feather'),9.5)),[0,0]);
 assert.equal(e.project.activeItem.numLayers,1);expressions(e);
});
