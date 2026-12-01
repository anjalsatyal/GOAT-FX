// Two-shot visual transitions. Originals and their audio are never modified.
var BC_TR_TAG = '[EDIT SUITE Transition v1] ';
function bcTrExpressions(group) {
    var i,p;if(group.numProperties){for(i=1;i<=group.numProperties;i++){p=group.property(i);if(!p)continue;if(p.numProperties){bcTrExpressions(p);}else{if(p.expressionEnabled&&p.expression){throw new Error('Bake expressions or precompose the selected shots before applying a transition.');}if(typeof PropertyValueType.LAYER_INDEX!=='undefined'&&p.propertyValueType===PropertyValueType.LAYER_INDEX&&p.value!==0){throw new Error('Precompose shots with layer-control dependencies first.');}}}}
}
function bcTrIsShot(layer) {
    return layer && (layer.source instanceof CompItem || layer.source instanceof FootageItem) &&
        layer.hasVideo !== false && layer.enabled !== false && !layer.guideLayer && !layer.adjustmentLayer && !layer.nullLayer &&
        currentPanelComment(layer.comment).indexOf(BC_TR_TAG) !== 0;
}
function bcTrFindShots(c, selected, options) {
    if (selected.length === 2) { return selected; }
    var frames = Math.max(3, Math.round(options.duration * c.frameRate));
    var start = c.time - Math.floor(frames / 2) * c.frameDuration;
    var end = c.time + Math.ceil(frames / 2) * c.frameDuration;
    var tolerance = c.frameDuration * .01, best = null, distance = Infinity, ambiguous = false, i, x, y, a, b, delta;
    if (!isFinite(c.time)) { throw new Error('Move the playhead to the desired transition peak.'); }
    for (i = 1; i < c.numLayers; i++) {
        x = c.layer(i); y = c.layer(i + 1);
        if (!bcTrIsShot(x) || !bcTrIsShot(y)) { continue; }
        a = x.inPoint < y.inPoint ? x : y; b = a === x ? y : x;
        if (Math.abs(a.outPoint - b.inPoint) > tolerance || b.inPoint < start - tolerance || b.inPoint > end + tolerance) { continue; }
        delta = Math.abs(b.inPoint - c.time);
        if (delta < distance - tolerance) { best = [a, b]; distance = delta; ambiguous = false; }
        else if (Math.abs(delta - distance) <= tolerance) { ambiguous = true; }
    }
    if (ambiguous) { throw new Error('More than one footage edit is near the playhead. Select the two shots you want to transition.'); }
    if (!best) { throw new Error('No adjoining footage edit was found at the playhead. Move the playhead to a cut between two footage/precomp shots, or select both shots explicitly.'); }
    return best;
}
// Default mode captures the whole scene, including text, shapes, parenting,
// expressions and non-adjacent layers. An actual footage cut is not required.
function bcTrCompositionCheck(c,o) {
    var cut=c.time,frames=Math.max(3,Math.round(o.duration*c.frameRate)),i,l,visible=0,solo=false;
    if(!isFinite(cut)){throw new Error('Move the playhead to the desired peak.');}
    var start=cut-Math.floor(frames/2)*c.frameDuration,end=cut+Math.ceil(frames/2)*c.frameDuration;
    if(start<0||end>c.duration){throw new Error('Shorten the duration or move the playhead away from the composition edges.');}
    for(i=1;i<=c.numLayers;i++){
        l=c.layer(i);
        if(currentPanelComment(l.comment).indexOf(BC_TR_TAG)===0){
            if(l.inPoint<end-.00001&&l.outPoint>start+.00001){throw new Error('A EDIT SUITE transition already overlaps this position. Remove it before applying another.');}
        }else{if(l.solo){solo=true;}if(l.enabled!==false&&!l.guideLayer&&!l.nullLayer){visible++;}}
    }
    if(!visible){throw new Error('Add visible text, shapes or footage to this composition first.');}
    return {c:c,o:o,start:start,end:end,cut:cut,frames:frames,held:[],holdLayers:[],scene:true,solo:solo};
}
function bcTrCheck(raw) {
    var o=EditSuiteTransitionData.validate(raw),c=getActiveComp(),layers=c.selectedLayers,a,b,i,l,start,end,cut,frames,held=[],holdLayers=[];
    if(o.sourceMode==='composition'){return bcTrCompositionCheck(c,o);}
    layers=bcTrFindShots(c,layers,o);
    for(i=0;i<2;i++){
        l=layers[i];
        if(l.locked){throw new Error('Unlock both selected shots first.');}
        if(!(l.source instanceof CompItem)&&!(l.source instanceof FootageItem)){throw new Error('Select footage or precomp layers. Precompose text and shapes first.');}
        if(l.hasVideo===false||l.enabled===false||l.solo||l.guideLayer||l.threeDLayer||l.parent||l.adjustmentLayer||l.nullLayer||l.hasTrackMatte||l.isTrackMatte||l.collapseTransformation||l.preserveTransparency){throw new Error('Use ordinary enabled 2D shots with no parenting, mattes, solo or collapse transformations. Precompose complex shots first.');}
        if(l.timeRemapEnabled||l.stretch!==100||l.blendingMode!==BlendingMode.NORMAL){throw new Error('Precompose retimed or blended shots first. Transitions require 100% speed and Normal blending.');}
        if(l.source.footageMissing){throw new Error('Relink missing footage before applying a transition.');}
        bcTrExpressions(l);
    }
    if(Math.abs(layers[0].index-layers[1].index)!==1){throw new Error('The two shots must be adjacent in the layer stack. Keep titles above both shots.');}
    a=layers[0].inPoint<layers[1].inPoint?layers[0]:layers[1];b=a===layers[0]?layers[1]:layers[0];cut=c.time;
    if(Math.abs(a.outPoint-b.inPoint)>c.frameDuration*.01){throw new Error('The outgoing end and incoming start must meet at one cut, with no gap or overlap.');}
    if(!isFinite(cut)){throw new Error('Move the playhead to the desired transition peak.');}
    frames=Math.max(3,Math.round(o.duration*c.frameRate));start=cut-Math.floor(frames/2)*c.frameDuration;end=cut+Math.ceil(frames/2)*c.frameDuration;
    if(start<0||end>c.duration||start<a.inPoint||end>b.outPoint){throw new Error('Move the playhead inside the selected shots or shorten the transition so its full length fits in the composition.');}
    for(i=0;i<2;i++){
        l=i?a:b;
        if(l.source instanceof FootageItem&&(l.source.mainSource.isStill||l.source.mainSource instanceof SolidSource)){continue;}
        var last=Math.max(0,l.source.duration-1/(l.source.frameRate||c.frameRate));
        if(start-l.startTime<-.00001||end-c.frameDuration-l.startTime>last+.00001){if(o.handles==='strict'){throw new Error('Not enough extra footage around the cut. Trim from longer shots, shorten the duration, or choose Hold edge frames.');}if(!l.canSetTimeRemapEnabled){throw new Error('This shot cannot hold edge frames. Precompose it first.');}held.push(l.name);holdLayers.push(l);}
    }
    for(i=1;i<=c.numLayers;i++){l=c.layer(i);if(currentPanelComment(l.comment).indexOf(BC_TR_TAG)===0&&l.inPoint<end-.00001&&l.outPoint>start+.00001){throw new Error('A EDIT SUITE transition already overlaps this cut. Remove it before applying another.');}}
    return {c:c,a:a,b:b,o:o,start:start,end:end,cut:cut,held:held,holdLayers:holdLayers,frames:frames};
}
function bcTrInspect(raw){var x=bcTrCheck(raw);if(x.scene){return {scope:'composition',cut:x.cut,start:x.start,end:x.end,frames:x.frames,held:[],message:'Whole composition, including text and backgrounds. CUT at playhead '+x.cut.toFixed(3)+' s; '+x.frames+' frames. No selection or edit boundary is required.'};}return {outgoing:x.a.name,incoming:x.b.name,cut:x.cut,start:x.start,end:x.end,frames:x.frames,held:x.held,message:'A: '+x.a.name+' → B: '+x.b.name+'. Peak at playhead '+x.cut.toFixed(3)+' s; '+x.frames+' frames'+(x.held.length?'. Edge frames will hold for: '+x.held.join(', '):'. Extra source frames are available.')};}
function bcTrTransform(l,name){return l.property('ADBE Transform Group').property(name);}
function bcTrExpr(prop,code){if(!prop||!prop.canSetExpression){throw new Error('A required native property is unavailable.');}prop.expression=code;prop.expressionEnabled=true;if(prop.expressionError){throw new Error(prop.expressionError);}}
function bcTrHeader(x){return 'var p=('+EditSuiteTransitionData.progressAt.toString()+')(time,'+x.start+','+x.cut+','+(x.end-x.c.frameDuration)+'),s='+x.o.strength/100+',boost=2,u=Math.max(0,Math.min(1,(p*p*(3-2*p)-.5)*boost+.5)),pulse=Math.sin(Math.PI*p);\n';}
function bcTrEditablePeak(layer,x) {
    layer.timeRemapEnabled=true;
    layer.inPoint=x.start;layer.outPoint=x.end;
    var remap=layer.property('ADBE Time Remapping');
    // Keep AE's initial keys so Time Remap stays enabled. The expression below
    // supplies the source time directly and does not depend on their values.
    var marker=new MarkerValue('CUT');
    marker.duration=0;
    layer.property('ADBE Marker').setValueAtTime(x.cut,marker);
    // Only this layer's marker and handles are referenced: renaming or moving
    // the layer/comp cannot break the link to the generated source animation.
    var code='var peak=(inPoint+outPoint)/2;try{peak=thisLayer.marker.key("CUT").time;}catch(e){}\n';
    code+='var progressAt='+EditSuiteTransitionData.progressAt.toString()+';\n';
    code+='('+EditSuiteTransitionData.clipTime.toString()+')(time,inPoint,outPoint,peak,thisComp.frameDuration,'+x.start+','+x.cut+','+(x.end-x.c.frameDuration)+');';
    bcTrExpr(remap,code);
}

function bcTrMotion(l,x,side){
    var code=bcTrHeader(x)+'var m=('+EditSuiteTransitionData.motion.toString()+')('+JSON.stringify(x.o.id)+',p,s,'+JSON.stringify(x.o.direction)+','+(x.c.width/x.c.height)+');\n',w=x.c.width,h=x.c.height;
    bcTrExpr(bcTrTransform(l,'ADBE Position'),code+'['+w+'*(.5+m.'+side+'x),'+h+'*(.5+m.'+side+'y)]');
    bcTrExpr(bcTrTransform(l,'ADBE Scale'),code+'[100*m.'+side+'s,100*m.'+side+'s]');
    bcTrExpr(bcTrTransform(l,'ADBE Rotate Z'),code+'m.'+side+'r');
    bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'100*m.'+side+'o');
}
function bcTrFx(l,name){var effects=l.property('ADBE Effect Parade');if(!effects.canAddProperty(name)){throw new Error('Required built-in effect unavailable: '+name+'. No transition was applied.');}var fx=effects.addProperty(name);fx.name='Transition / '+name;return fx;}
function bcTrBlur(l,x,directional){var fx=bcTrFx(l,directional?'ADBE Motion Blur':'ADBE Gaussian Blur 2'),code=bcTrHeader(x),amp=x.o.id==='whip'?60:x.o.id==='spin'?24:x.o.id==='defocus'?44:x.o.id==='shake'?6:22;
    if(directional){fx.property(1).setValue(x.o.direction==='up'||x.o.direction==='down'?0:90);bcTrExpr(fx.property(2),code+'pulse*'+amp+'*s*boost*'+x.c.width/1920+';');}
    else{bcTrExpr(fx.property(1),code+'pulse*'+amp+'*s*boost*'+x.c.width/1920+';');fx.property(3).setValue(true);}
}
function bcTrMask(l,x,kind,offset,feather){var masks=l.property('ADBE Mask Parade'),m=masks.addProperty('ADBE Mask Atom');m.name='Transition / '+kind;m.maskMode=MaskMode.ADD;var index=m.propertyIndex;bcTrExpr(m.property('ADBE Mask Shape'),bcTrHeader(x)+'var pts=('+EditSuiteTransitionData.geometry.toString()+')('+JSON.stringify(kind)+',p,'+x.c.width+','+x.c.height+',s,'+JSON.stringify(x.o.direction)+','+(offset||0)+');createPath(pts,[],[],true);');bcTrExpr(masks.property(index).property('ADBE Mask Feather'),bcTrHeader(x)+'var f='+(feather||0)+'*pulse*boost;[f,f];');return index;}
function bcTrRectMask(l,pts){var m=l.property('ADBE Mask Parade').addProperty('ADBE Mask Atom'),shape=new Shape();shape.vertices=pts;shape.inTangents=[];shape.outTangents=[];for(var i=0;i<pts.length;i++){shape.inTangents.push([0,0]);shape.outTangents.push([0,0]);}shape.closed=true;m.maskMode=MaskMode.ADD;m.property('ADBE Mask Shape').setValue(shape);}
function bcTrColor(hex){var n=parseInt(hex,16);return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];}
function bcTrShape(c,name,color){var l=c.layers.addShape();l.name=name;var v=l.property('ADBE Root Vectors Group'),g=v.addProperty('ADBE Vector Group'),idx=g.propertyIndex,r=g.property('ADBE Vectors Group').addProperty('ADBE Vector Shape - Rect');r.property('ADBE Vector Rect Size').setValue([c.width,c.height]);tasSetValue(v.property(idx).property('ADBE Vectors Group').addProperty('ADBE Vector Graphic - Fill').property('ADBE Vector Fill Color'),[color[0],color[1],color[2]]);bcTrTransform(l,'ADBE Position').setValue([0,0]);v.property(idx).property('ADBE Vectors Group').property('ADBE Vector Shape - Rect').property('ADBE Vector Rect Position').setValue([c.width/2,c.height/2]);return l;}
// Seven light treatments use generated shapes only; source layers stay untouched.
function bcTrLightFlash(t,x) {
    var parts=EditSuiteTransitionData.lightProfile(x.o.id,.5,x.o.strength/100,x.o.color),i,l,m,code,base=bcTrHeader(x),w=x.c.width,h=x.c.height;
    for(i=0;i<parts.length;i++){
        l=bcTrShape(t,'Light flash / '+EditSuiteTransitionData.find(x.o.id)[1]+' / '+(i+1),bcTrColor(parts[i].color));l.blendingMode=BlendingMode.SCREEN;
        code=base+'var part=('+EditSuiteTransitionData.lightProfile.toString()+')('+JSON.stringify(x.o.id)+',p,s,'+JSON.stringify(x.o.color)+')['+i+'];\n';
        bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'part.alpha*100;');
        if(parts[i].kind!=='full'){
            m=l.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');m.name='Light flash envelope';m.maskMode=MaskMode.ADD;
            bcTrExpr(m.property('ADBE Mask Shape'),code+'var pts=('+EditSuiteTransitionData.lightGeometry.toString()+')(part,'+w+','+h+');createPath(pts,[],[],true);');
            m.property('ADBE Mask Feather').setValue([parts[i].feather*w,parts[i].feather*h]);
        }
    }
}
function bcTrWrapper(c,source,name,x){var l=c.layers.add(source);l.name=name;l.startTime=0;l.inPoint=x.start;l.outPoint=x.end;l.audioEnabled=false;bcTrTransform(l,'ADBE Anchor Point').setValue([c.width/2,c.height/2]);bcTrTransform(l,'ADBE Position').setValue([c.width/2,c.height/2]);return l;}
function bcTrBuild(x,resources,folder){
    var c=x.c,w=c.width,h=c.height,code=bcTrHeader(x),id=x.o.id,i,l,shot,copy,shots=[],t,a,b,fx,overlay,top,mask,shift;
    function comp(name){var result=app.project.items.addComp('Transition / '+name,w,h,c.pixelAspect,c.duration,c.frameRate);resources.push(result);result.parentFolder=folder;result.comment=BC_TR_TAG;result.displayStartTime=0;result.time=x.cut;result.motionBlur=c.motionBlur;result.frameBlending=c.frameBlending;result.shutterAngle=c.shutterAngle;result.shutterPhase=c.shutterPhase;return result;}
    if(x.scene){
        // Duplicate before inserting the new overlay, so the graph cannot contain
        // that overlay. Keep the complete scene hierarchy and local expressions.
        var snapshot=c.duplicate();resources.push(snapshot);snapshot.name='Transition / Scene snapshot';snapshot.comment=BC_TR_TAG;snapshot.parentFolder=folder;
        for(i=snapshot.numLayers;i>=1;i--){if(currentPanelComment(snapshot.layer(i).comment).indexOf(BC_TR_TAG)===0){snapshot.layer(i).locked=false;snapshot.layer(i).remove();}}
        for(i=0;i<2;i++){
            shot=comp(i?'B / after CUT':'A / before CUT');copy=shot.layers.add(snapshot);copy.name=i?'Scene after CUT':'Scene before CUT';copy.startTime=0;copy.audioEnabled=false;copy.timeRemapEnabled=true;
            var sceneTime=i?'Math.max(time,'+x.cut+')':'Math.min(time,'+Math.max(0,x.cut-c.frameDuration)+')';
            bcTrExpr(copy.property('ADBE Time Remapping'),'Math.max(0,Math.min('+Math.max(0,c.duration-c.frameDuration)+','+sceneTime+'));');
            copy.inPoint=x.start;copy.outPoint=x.end;copy.selected=false;shots.push(shot);
        }
    }else{
    for(i=0;i<2;i++){
        l=i?x.b:x.a;shot=comp(i?'B / '+l.name:'A / '+l.name);l.copyToComp(shot);copy=shot.layer(1);copy.locked=false;copy.audioEnabled=false;copy.selected=false;copy.inPoint=x.start;copy.outPoint=x.end;
        if(tasContains(x.holdLayers,l)){
            copy.timeRemapEnabled=true;
            var last=Math.max(0,l.source.duration-1/(l.source.frameRate||c.frameRate));bcTrExpr(copy.property('ADBE Time Remapping'),'Math.max(0,Math.min('+last+',time-'+l.startTime+'));');copy.inPoint=x.start;copy.outPoint=x.end;
        }shots.push(shot);
    }
    }
    t=comp(EditSuiteTransitionData.find(id)[1]);bcTrShape(t,'Opaque transition backing',c.bgColor||[0,0,0]);a=bcTrWrapper(t,shots[0],'A / outgoing',x);b=bcTrWrapper(t,shots[1],'B / incoming',x);bcTrMotion(a,x,'a');bcTrMotion(b,x,'b');
    if(/^(punch|pullback|whip|spin|shake|defocus)$/.test(id)){bcTrBlur(a,x,id==='whip');bcTrBlur(b,x,id==='whip');}
    if(id==='lens'){for(i=0;i<2;i++){l=i?b:a;fx=bcTrFx(l,'ADBE Spherize');bcTrExpr(fx.property(1),code+'pulse*90*s;');fx.property(2).setValue([w/2,h/2]);}}
    if(/^(circle|ripple|ink|paper|burn)$/.test(id)){
        if(id==='paper'||id==='burn'){
            var colors=id==='paper'?[[.12,.1,.08],bcTrColor(x.o.color)]:[[.85,.12,.015],bcTrColor(x.o.color)];
            for(i=0;i<2;i++){l=bcTrShape(t,id==='paper'?'Paper edge '+i:'Burn glow '+i,colors[i]);l.moveAfter(b);bcTrMask(l,x,id,(i?8:16)*w/1920,id==='burn'?(i?25:65)*w/1920:0);if(id==='burn')l.blendingMode=BlendingMode.SCREEN;}
        }
        bcTrMask(b,x,id,0,id==='burn'?18*w/1920:id==='ink'?2*w/1920:0);
    }
    if(id==='glitch'){
        for(i=0;i<8;i++){l=bcTrWrapper(t,i%2?shots[1]:shots[0],'Glitch slice '+(i+1),x);bcTrRectMask(l,[[0,h*i/8],[w,h*i/8],[w,h*(i+1)/8],[0,h*(i+1)/8]]);bcTrExpr(bcTrTransform(l,'ADBE Position'),code+'['+w+'*(.5+Math.sin(Math.floor(p*18)*17+'+i+')*pulse*.13*s),'+h/2+'];');bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'Math.min(100,Math.pow(pulse,2)*160*s);');}
    }
    if(id==='rgb'){
        for(i=0;i<2;i++){l=bcTrWrapper(t,i?shots[1]:shots[0],i?'Cyan luminance echo':'Red luminance echo',x);l.blendingMode=BlendingMode.ADD;fx=bcTrFx(l,'ADBE Tint');tasSetValue(fx.property(1),[0,0,0]);tasSetValue(fx.property(2),i?[0,1,1]:[1,0,0]);bcTrExpr(bcTrTransform(l,'ADBE Position'),code+'['+w+'*(.5+'+(i?-1:1)+'*pulse*.036*s),'+h/2+'];');bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'pulse*90*s;');}
    }
    if(id==='pixel'){for(i=0;i<2;i++){fx=bcTrFx(i?b:a,'ADBE Mosaic');bcTrExpr(fx.property(1),code+'Math.round('+w+'/(1+pulse*60*s));');bcTrExpr(fx.property(2),code+'Math.round('+h+'/(1+pulse*60*s));');fx.property(3).setValue(true);}}
    if(EditSuiteTransitionData.isLightFlash(id)){bcTrLightFlash(t,x);}
    if(id==='flash'){l=bcTrShape(t,'Flash color',bcTrColor(x.o.color));bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'Math.min(100,Math.pow(pulse,4)*(25+65*s)*boost);');}
    if(id==='leak'){
        for(i=0;i<2;i++){l=bcTrShape(t,'Light sweep '+(i+1),i?bcTrColor(x.o.color):[1,.25,.08]);l.blendingMode=BlendingMode.SCREEN;mask=l.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');mask.maskMode=MaskMode.ADD;
            bcTrExpr(mask.property('ADBE Mask Shape'),code+'var cx=(-.4+1.8*u)*'+w+',cy='+h*(i?.35:.7)+',r='+w*(i?.4:.28)+';var pts=[];for(var k=0;k<48;k++){var ang=k/48*Math.PI*2;pts.push([cx+Math.cos(ang)*r,cy+Math.sin(ang)*r]);}createPath(pts,[],[],true);');mask.property('ADBE Mask Feather').setValue([w*.18,w*.18]);bcTrExpr(bcTrTransform(l,'ADBE Opacity'),code+'Math.min(100,pulse*(20+55*s)*boost);');}
    }
    if(id==='split'){
        var vert=x.o.direction==='up'||x.o.direction==='down';
        for(i=0;i<2;i++){l=bcTrWrapper(t,shots[0],'Outgoing panel '+(i+1),x);bcTrRectMask(l,vert?[[0,h*i/2],[w,h*i/2],[w,h*(i+1)/2],[0,h*(i+1)/2]]:[[w*i/2,0],[w*(i+1)/2,0],[w*(i+1)/2,h],[w*i/2,h]]);shift=(i?1:-1);bcTrExpr(bcTrTransform(l,'ADBE Position'),code+'['+w/2+(vert?'':('+'+shift+'*u*'+w/2))+','+h/2+(vert?('+'+shift+'*u*'+h/2):'')+'];');}
    }
    if(id==='luma'){fx=bcTrFx(b,'ADBE Gradient Wipe');bcTrExpr(fx.property(1),code+'100*(1-u);');fx.property(2).setValue(8+x.o.strength*.6);fx.property(3).setValue(a.index);}
    // Put the fully built overlay immediately above the selected pair; titles above it remain visible.
    top=x.scene?c.layer(1):(x.a.index<x.b.index?x.a:x.b);overlay=c.layers.add(t);resources.push(overlay);overlay.name='Transition / '+EditSuiteTransitionData.find(id)[1];overlay.startTime=0;overlay.inPoint=x.start;overlay.outPoint=x.end;overlay.audioEnabled=false;if(x.scene&&x.solo){overlay.solo=true;}overlay.label=8;overlay.comment=BC_TR_TAG+JSON.stringify({folder:folder.id,comp:t.id,peak:x.cut,version:2,sourceMode:x.o.sourceMode});bcTrEditablePeak(overlay,x);overlay.moveBefore(top);return overlay;
}
function bcTrApply(raw){return runAction('Apply Transition',function(){var x=bcTrCheck(raw),resources=[],folder,root,i;
    try{folder=app.project.items.addFolder('EDIT SUITE Transition / '+EditSuiteTransitionData.find(x.o.id)[1]);folder.comment=BC_TR_TAG;root=bcTrBuild(x,resources,folder);for(i=1;i<=x.c.numLayers;i++){x.c.layer(i).selected=false;}root.selected=true;x.c.openInViewer();x.c.time=x.cut;return {message:'Applied '+EditSuiteTransitionData.find(x.o.id)[1]+(x.scene?' to the whole composition':'')+' at the playhead ('+x.frames+' frames). Drag its CUT marker to move the peak; trim either clip edge to change its length.'+(x.held.length?' Held edge frames: '+x.held.join(', ')+'.':'')+' Undo once to remove.',held:x.held};}
    catch(error){for(i=resources.length-1;i>=0;i--){try{resources[i].remove();}catch(e){}}if(folder){try{if(folder.numItems===0)folder.remove();}catch(f){}}throw error;}
});}
function bcTrRemove(){return runAction('Remove Transition',function(){var c=getActiveComp(),s=c.selectedLayers;if(s.length!==1||s[0].locked||currentPanelComment(s[0].comment).indexOf(BC_TR_TAG)!==0){throw new Error('Select one unlocked EDIT SUITE transition layer to remove.');}var root=s[0],meta=JSON.parse(root.comment.substr(root.comment.indexOf('] ') + 2)),source=root.source,folder=source.parentFolder,i,items=[],removed=0;
    if(source.id!==meta.comp||folder.id!==meta.folder||currentPanelComment(folder.comment)!==BC_TR_TAG){throw new Error('The generated resources changed. Remove the overlay manually or use native Undo.');}root.remove();
    for(i=1;i<=folder.numItems;i++){items.push(folder.item(i));}
    var passes=items.length;for(var pass=0;pass<passes;pass++){for(i=items.length-1;i>=0;i--){try{if(items[i] instanceof CompItem&&currentPanelComment(items[i].comment)===BC_TR_TAG&&items[i].usedIn.length===0){items[i].remove();items.splice(i,1);removed++;}}catch(e){}}}
    if(folder.numItems===0)folder.remove();return {message:'Transition removed. Original shots and audio remain unchanged. Shared generated resources were retained.'};
});}
