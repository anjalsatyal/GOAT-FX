const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {makeEnvironment, Group, Prop} = require('./ae-mock.cjs');

function setup(mode) {
  const e = makeEnvironment(), comp = e.project.activeItem;
  e.context.$.global = {};
  e.solids = [];
  comp.layers.addSolid = (color, name, width, height, aspect, duration) => {
    const layer = comp.layers.addText('');
    layer.name = name;
    layer.source = {usedIn:[], remove(){this.removed = true;}};
    layer.moveToBeginning = () => {comp._layers.splice(comp._layers.indexOf(layer),1);comp._layers.unshift(layer);};
    e.solids.push({color, width, height, aspect, duration, layer});
    const fx = layer.property('ADBE Effect Parade');
    fx.canAddProperty = name => name === 'ADBE Lumetri' && mode !== 'unavailable';
    fx.addProperty = name => {
      const effect = fx.append(new Group(name, e));
      for (const [id, value] of [['0020',100],['0012',0],['0014',0],['0011',0],['0031',100]]) {
        if (mode === 'missing' && id === '0014') continue;
        const p = effect.append(new Prop('ADBE Lumetri-' + id, value));
        p.name = 'Localized ' + id;
        if (mode === 'failure' && id === '0014') p.setValue = () => {throw Error('Injected write failure');};
      }
      return effect;
    };
    return layer;
  };
  vm.runInContext(fs.readFileSync('dist/cep/EditSuite/host.jsx','utf8'),e.context);
  e.call = (command,args = {}) => JSON.parse(e.context.$.global.EditSuiteCEP.dispatch(encodeURIComponent(JSON.stringify({command,args}))));
  return e;
}

test('Color Corrector creates a full-comp adjustment above locked 3D footage with only the requested grade', () => {
  const e = setup(), comp = e.project.activeItem;
  const existing = comp.layers.addText('Existing'); existing.locked = true; existing.threeDLayer = true; existing.selected = false;
  assert(e.call('init').value.shortcuts.includes('Color Corrector'));
  const result = e.call('action', {id:'Color Corrector'});
  assert(result.ok, JSON.stringify(result));
  assert.deepEqual(result.value, {name:'Color Corrector'});
  assert.equal(comp.numLayers,2);
  const layer = comp.layer(1), effect = layer.property('ADBE Effect Parade').property('ADBE Lumetri');
  assert.equal(layer.adjustmentLayer,true); assert.equal(layer.label,5);
  assert.deepEqual([layer.startTime,layer.inPoint,layer.outPoint],[0,0,comp.duration]);
  assert.deepEqual([e.solids[0].width,e.solids[0].height,e.solids[0].aspect,e.solids[0].duration],[comp.width,comp.height,comp.pixelAspect,comp.duration]);
  for (const [id,value] of [['0020',104],['0012',5],['0014',-5],['0011',0],['0031',100]]) {
    assert.equal(effect.property('ADBE Lumetri-'+id).value,value);
    assert.equal(effect.property('ADBE Lumetri-'+id).numKeys,0);
  }
  assert.equal(comp.layer(2),existing); assert.equal(existing.locked,true);
  assert.equal(e.begins,1); assert.equal(e.ends,1);
});

test('Color Corrector reports no active composition without creating anything', () => {
  const e = setup(); e.project.activeItem = null;
  const result = e.call('action',{id:'Color Corrector'});
  assert.equal(result.ok,false); assert.match(result.notices.join(' '),/composition first/);
  assert.equal(e.solids.length,0); assert.equal(e.begins,e.ends);
});

test('unavailable or incompatible Lumetri and failed writes remove only the new layer and source', () => {
  for (const mode of ['unavailable','missing','failure']) {
    const e = setup(mode), comp = e.project.activeItem, existing = comp.layers.addText('Keep me');
    const result = e.call('action',{id:'Color Corrector'});
    assert.equal(result.ok,false,mode); assert(result.notices.length);
    assert.equal(comp.numLayers,1); assert.equal(comp.layer(1),existing);
    assert.equal(e.solids[0].layer.source.removed,true);
    assert.equal(e.begins,1); assert.equal(e.ends,1);
  }
});

test('saved dashboards receive Color Corrector once and can then remove or reorder it', () => {
  const e = setup(); e.settings['EDIT SUITE.workspace.shortcuts'] = '["Fade In","Add Null"]';
  assert.deepEqual(e.call('init').value.shortcuts,['Fade In','Add Null','Color Corrector']);
  assert.deepEqual(e.call('init').value.shortcuts,['Fade In','Add Null','Color Corrector']);
  assert(e.call('shortcuts',{ids:['Color Corrector','Add Null']}).ok);
  assert.deepEqual(e.call('init').value.shortcuts,['Color Corrector','Add Null']);
  assert(e.call('shortcuts',{ids:['Add Null']}).ok);
  assert.deepEqual(e.call('init').value.shortcuts,['Add Null']);
});
