function bcStudioSelection(expected,c){if(!expected)return;var s=c.selectedLayers,ids=[],i;for(i=0;i<s.length;i++)ids.push(s[i].id);ids.sort();var want=expected.ids.slice(0);want.sort();if(expected.compId!==c.id||ids.join(',')!==want.join(','))throw new Error('The composition or selection changed. Refresh the studio and review the source layers.');}
// Universal native-keyframe engine. No expressions or changes to anchor points.
function bcMotionArray(v){return v!==null&&typeof v==='object'&&typeof v.length==='number';}
function bcMotionContext(){var c=tasActiveComp(),layers=[],i,l;if(c){for(i=0;i<c.selectedLayers.length;i++){l=c.selectedLayers[i];layers.push({id:l.id,index:l.index,name:l.name,locked:!!l.locked,threeD:!!l.threeDLayer,inPoint:l.inPoint,outPoint:l.outPoint});}}return {comp:c?c.name:null,compId:c?c.id:null,time:c?c.time:0,fps:c?c.frameRate:30,width:c?c.width:1920,height:c?c.height:1080,layers:layers};}
function bcMotionBounds(l,t){var r;try{r=l.sourceRectAtTime(t,true);}catch(e){}if(!r||!isFinite(r.width)||r.width<=0||r.height<=0)r={left:0,top:0,width:l.width||(l.source?l.source.width:0),height:l.height||(l.source?l.source.height:0)};if(!r.width||!r.height)throw new Error(l.name+': no visible source bounds.');return r;}
function bcMotionProperty(l,name,dim){var g=l.property('ADBE Transform Group'),p=g?g.property(name):null;if(p&&dim!==undefined&&p.dimensionsSeparated){if(dim===2&&!l.threeDLayer)return null;return p.getSeparationFollower(dim);}return p;}
function bcMotionClean(p,windows,label){if(!p||!p.canVaryOverTime)throw new Error(label+': property cannot be animated.');if(p.expressionEnabled)throw new Error(label+': disable or bake the existing expression first.');for(var k=1;k<=p.numKeys;k++){for(var j=0;j<windows.length;j++){if(p.keyTime(k)>=windows[j][0]-.000001&&p.keyTime(k)<=windows[j][1]+.000001)throw new Error(label+': existing keys overlap this time range. Undo the previous application or choose a clear time range.');}}}
function bcMotionVisual(l){var g=l.property('ADBE Transform Group');if(!g||!g.property('ADBE Opacity')||l.hasVideo===false||l.nullLayer)throw new Error(l.name+': choose a visible image, video, text, shape, solid, adjustment or precomp layer.');}
function bcMotionPlan(l,name,windows,values,dim,virtual){var p=bcMotionProperty(l,name,dim);if(p)bcMotionClean(p,windows,l.name+' / '+name);else if(!virtual)throw new Error(l.name+': missing '+name);return {layer:l,name:name,dim:dim,prop:p,windows:windows,times:[],values:values||[],oldValue:p?p.value:null};}
function bcMotionFxPlan(l,id,params,windows){var g=l.property('ADBE Effect Parade'),name='GOAT FX / '+id,fx=null,i;
    if(!g)throw new Error(l.name+': effects are unavailable.');for(i=1;i<=g.numProperties;i++){if(g.property(i).name===name){fx=g.property(i);break;}}
    if(fx&&fx.matchName!==id)throw new Error('Rename the conflicting effect '+name+'.');
    if(!fx&&!g.canAddProperty(id))throw new Error('Required native effect is unavailable: '+id+'.');
    if(fx){for(i=0;i<params.length;i++){var existing=fx.property(params[i].key);bcMotionClean(existing,windows,l.name+' / '+id);if(!params[i].times&&(existing.numKeys||JSON.stringify(existing.value)!==JSON.stringify(params[i].value)))throw new Error(l.name+': the existing '+id+' uses different fixed settings. Undo/remove that effect or keep its settings.');}}
    return {layer:l,id:id,name:name,params:params,windows:windows,index:fx?fx.propertyIndex:0};
}
function bcMotionWrite(p,times,values,changes){var old=p.value,record={prop:p,times:[],value:old,hadKeys:p.numKeys>0};changes.push(record);var i,j,dt,n,spatial=p.propertyValueType===PropertyValueType.TwoD_SPATIAL||p.propertyValueType===PropertyValueType.ThreeD_SPATIAL;
    for(i=0;i<times.length;i++){p.setValueAtTime(times[i],values[i]);record.times.push(times[i]);}
    for(i=0;i<times.length;i++){var key=p.nearestKeyIndex(times[i]),v=values[i],a=[],b=[],count=bcMotionArray(v)&&!spatial?v.length:1;
        // Match the sampled curve's tangent, rather than easing to a stop at every sample.
        for(j=0;j<count;j++){var speed=0;if(i>0&&i<times.length-1&&(typeof v==='number'||bcMotionArray(v))){dt=times[i+1]-times[i-1];if(Math.max(times[i]-times[i-1],times[i+1]-times[i])>1.5*Math.min(times[i]-times[i-1],times[i+1]-times[i])){dt=Infinity;}if(spatial){for(n=0;n<v.length;n++){speed+=Math.pow(values[i+1][n]-values[i-1][n],2);}speed=Math.sqrt(speed)/dt;}else speed=((bcMotionArray(v)?values[i+1][j]:values[i+1])-(bcMotionArray(v)?values[i-1][j]:values[i-1]))/dt;}a.push(new KeyframeEase(speed,33.333));b.push(new KeyframeEase(speed,33.333));}
        p.setInterpolationTypeAtKey(key,KeyframeInterpolationType.BEZIER,KeyframeInterpolationType.BEZIER);p.setTemporalEaseAtKey(key,a,b);
        if(spatial){try{p.setSpatialAutoBezierAtKey(key,false);var zero=v.length===3?[0,0,0]:[0,0];p.setSpatialTangentsAtKey(key,zero,zero);}catch(e){}}
    }
}
function bcMotionRollback(changes,created,flags,c,oldBlur){var i,j,r;for(i=changes.length-1;i>=0;i--){r=changes[i];try{for(j=r.prop.numKeys;j>=1;j--){for(var k=0;k<r.times.length;k++){if(Math.abs(r.prop.keyTime(j)-r.times[k])<.000001){r.prop.removeKey(j);break;}}}if(!r.hadKeys)r.prop.setValue(r.value);}catch(e){}}
    for(i=created.length-1;i>=0;i--){r=created[i];try{r.layer.property(r.group).property(r.index).remove();}catch(e2){}}
    for(i=flags.length-1;i>=0;i--){r=flags[i];try{r.layer.threeDLayer=r.threeD;r.layer.motionBlur=r.blur;if(r.inPoint!==undefined){r.layer.inPoint=r.inPoint;r.layer.outPoint=r.outPoint;}}catch(e3){}}c.motionBlur=oldBlur;
}
function bcMotionCommit(plans,fxPlans,flags,c,blur,extra){var changes=[],created=[],oldBlur=c.motionBlur,i,j,f,p;
    try{
        for(i=0;i<flags.length;i++){f=flags[i];if(f.enable3D)f.layer.threeDLayer=true;f.layer.motionBlur=blur;}
        if(blur)c.motionBlur=true;
        // Add all effects before retaining child references (AE invalidates indexed groups).
        for(i=0;i<fxPlans.length;i++){f=fxPlans[i];if(!f.index){var fx=f.layer.property('ADBE Effect Parade').addProperty(f.id);fx.name=f.name;f.index=fx.propertyIndex;created.push({layer:f.layer,group:'ADBE Effect Parade',index:f.index});}}
        for(i=0;i<plans.length;i++){p=plans[i];p.prop=bcMotionProperty(p.layer,p.name,p.dim);bcMotionWrite(p.prop,p.times,p.values,changes);}
        for(i=0;i<fxPlans.length;i++){f=fxPlans[i];for(j=0;j<f.params.length;j++){p=f.params[j];var nativeProp=f.layer.property('ADBE Effect Parade').property(f.index).property(p.key);if(!nativeProp)throw new Error('Missing native effect parameter: '+f.id+' / '+p.key);if(p.times)bcMotionWrite(nativeProp,p.times,p.values,changes);else{changes.push({prop:nativeProp,times:[],value:nativeProp.value,hadKeys:false});nativeProp.setValue(p.value);}}}
        if(extra)extra(changes,created);
    }catch(error){bcMotionRollback(changes,created,flags,c,oldBlur);throw error;}
}
function bcMotionWindows(l,c,o,index){var start=(o.startAt==='current'?c.time:l.inPoint)+o.delay+o.startOffset+index*o.stagger,d=o.duration,w=[],i;
    if(o.loop){for(i=0;i<o.cycles;i++)w.push([start+i*d,start+(i+1)*d,false]);}
    else if(o.mode==='exit'){var exit=o.startAt==='inPoint'?l.outPoint-d-o.delay-o.startOffset-index*o.stagger:start;w.push([exit,exit+d,true]);}
    else{w.push([start,start+d,false]);if(o.mode==='both'){var end=l.outPoint-o.delay-index*o.stagger;w.push([end-d,end,true]);if(w[1][0]<=w[0][1])throw new Error(l.name+': entrance and exit overlap.');}}
    for(i=0;i<w.length;i++){if(w[i][0]<Math.max(0,l.inPoint)-.000001||w[i][1]>Math.min(c.duration,l.outPoint)+.000001)throw new Error(l.name+': animation does not fit the visible layer range. Shorten duration, delay or stagger.');}return w;
}
function bcMotionApply(raw,expected){return runAction('Universal Motion',function(){var o=GoatFXMotionData.validate(raw),preset=GoatFXMotionData.find(o.id),c=getActiveComp(),layers=getSelectedLayers(c),plans=[],fxPlans=[],flags=[],i,j,k,n,warning=[];
    bcStudioSelection(expected,c);layers.sort(function(a,b){return a.index-b.index;});if(layers.length>100)throw new Error('Select at most 100 layers per application.');
    for(i=0;i<layers.length;i++){var l=layers[i];bcMotionVisual(l);var windows=bcMotionWindows(l,c,o,i),r=bcMotionBounds(l,windows[0][0]),tr=l.property('ADBE Transform Group'),pos=tr.property('ADBE Position'),sc=tr.property('ADBE Scale'),needs3D=!!(preset.rx||preset.ry||preset.effect==='depth'),local=[],steps=Math.max(4,Math.min(32,Math.round(o.duration*c.frameRate))),channels=[],fx=[];
        flags.push({layer:l,threeD:l.threeDLayer,blur:l.motionBlur,enable3D:needs3D});
        if(needs3D&&!l.threeDLayer)warning.push(l.name+' enabled 3D; check placement if the comp has a camera.');
        if(l.parent)warning.push(l.name+' moves in its parent coordinate space.');
        if(preset.x||preset.y||preset.effect==='depth'){if(pos.dimensionsSeparated){channels.push(['ADBE Position',0],['ADBE Position',1]);if(l.threeDLayer||needs3D)channels.push(['ADBE Position',2]);}else channels.push(['ADBE Position']);}
        if(preset.scale!==1||preset.effect==='squash')channels.push(['ADBE Scale']);if(preset.rotation)channels.push(['ADBE Rotate Z']);if(preset.rx)channels.push(['ADBE Rotate X']);if(preset.ry)channels.push(['ADBE Rotate Y']);if(!o.loop)channels.push(['ADBE Opacity']);
        for(j=0;j<channels.length;j++){local.push(bcMotionPlan(l,channels[j][0],windows,[],channels[j][1],needs3D));}
        var times=[],samples=[],baseTime=windows[0][0],scaleValue=sc.valueAtTime(baseTime,false),travelX=Math.max(c.width*.22,r.width*Math.abs(scaleValue[0])/100),travelY=Math.max(c.height*.22,r.height*Math.abs(scaleValue[1])/100);
        for(j=0;j<windows.length;j++){var win=windows[j];for(k=0;k<=steps;k++){if(o.loop&&j>0&&k===0)continue;var t=win[0]+(win[1]-win[0])*k/steps,m=GoatFXMotionData.sample(preset,win[2]?1-k/steps:k/steps,o);times.push(t);samples.push(m);
            for(n=0;n<local.length;n++){var plan=local[n],p=plan.prop,base=p?p.valueAtTime(win[0],false):0,v=bcMotionArray(base)?base.slice(0):base;if(plan.name==='ADBE Position'){var offsets=[m.x*travelX,m.y*travelY,m.z];if(plan.dim!==undefined)v=base+offsets[plan.dim];else{if(needs3D&&v.length<3)v.push(0);for(var d=0;d<v.length;d++)v[d]+=offsets[d];}}
                else if(plan.name==='ADBE Scale'){v[0]*=m.sx;v[1]*=m.sy;if(needs3D&&v.length<3)v.push(100);}
                else if(plan.name==='ADBE Opacity')v*=m.opacity;
                else v+=plan.name==='ADBE Rotate X'?m.rx:(plan.name==='ADBE Rotate Y'?m.ry:m.rotation);
                plan.times.push(t);plan.values.push(v);
            }
        }}
        var param=function(key,field,mult,offset){var values=[];for(var z=0;z<samples.length;z++)values.push((offset||0)+samples[z][field]*(mult===undefined?1:mult));return {key:key,times:times,values:values};};
        if(/^(blur|focus)$/.test(preset.effect))fx.push(bcMotionFxPlan(l,'ADBE Gaussian Blur 2',[param('ADBE Gaussian Blur 2-0001','blur')],windows));
        if(preset.effect==='directional')fx.push(bcMotionFxPlan(l,'ADBE Motion Blur',[{key:'ADBE Motion Blur-0001',value:o.direction==='up'||o.direction==='down'?0:90},param('ADBE Motion Blur-0002','blur')],windows));
        if(preset.effect==='warp')fx.push(bcMotionFxPlan(l,'ADBE Spherize',[param('ADBE Spherize-0001','warp'),{key:'ADBE Spherize-0002',value:[r.left+r.width/2,r.top+r.height/2]}],windows));
        if(preset.effect==='pixel'){var hvals=[],vvals=[];for(k=0;k<samples.length;k++){hvals.push(Math.max(1,Math.round(r.width/(1+samples[k].pixel))));vvals.push(Math.max(1,Math.round(r.height/(1+samples[k].pixel))));}fx.push(bcMotionFxPlan(l,'ADBE Mosaic',[{key:'ADBE Mosaic-0001',times:times,values:hvals},{key:'ADBE Mosaic-0002',times:times,values:vvals}],windows));}
        if(preset.effect==='rgb')fx.push(bcMotionFxPlan(l,'ADBE Channel Blur',[param('ADBE Channel Blur-0001','rgb',18),param('ADBE Channel Blur-0003','rgb',5)],windows));
        if(preset.effect==='light')fx.push(bcMotionFxPlan(l,'ADBE Brightness & Contrast 2',[param('ADBE Brightness & Contrast 2-0001','light',35)],windows));
        plans=plans.concat(local);fxPlans=fxPlans.concat(fx);
    }
    var count=0;for(i=0;i<plans.length;i++)count+=plans[i].times.length;if(count>30000)throw new Error('Reduce layers or loop cycles; this application exceeds 30,000 transform keys.');
    bcMotionCommit(plans,fxPlans,flags,c,o.motionBlur);
    return {message:'Applied '+preset.name+' to '+layers.length+' layer(s). Native keys are editable; Undo once to restore.'+(warning.length?' '+warning.join(' '):''),count:layers.length,keys:count};
});}
