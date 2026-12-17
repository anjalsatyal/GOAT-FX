// Isolate the luminous letters on a child so settled type never blooms.
var glowProgress="GOAT FX / Glow progress";
function glowSlider(layer,name,value) {
    var fx=tasEffects(layer).addProperty("ADBE Slider Control");
    fx.name=name;
    fx.property(1).setValue(value);
    return fx.property(1);
}
function glowAnimator(layer,name,values,code) {
    var animator=tasAnimators(layer).addProperty("ADBE Text Animator"),i;
    animator.name="GOAT FX / "+name;
    var props=animator.property("ADBE Text Animator Properties");
    for (i=0;i<values.length;i+=2) { tasSetValue(props.addProperty(values[i]),values[i+1]); }
    var selectors=animator.property("ADBE Text Selectors");
    while (selectors.numProperties) { selectors.property(1).remove(); }
    var selector=selectors.addProperty("ADBE Text Expressible Selector");
    selector.property("ADBE Text Range Type2").setValue(1);
    tasExpression(selector.property("ADBE Text Expressible Amount"),code);
}

function glowClock(child,o) {
    // Measured in glyphs. Ease out toward the last letter, then clear the halo.
    return 'var g='+(child ? 'thisLayer.parent' : 'thisLayer')+';\n'+
        'var p=Math.max(0,Math.min(1,g.effect("'+glowProgress+'")(1)/100));\n'+
        'var n=textTotal, i='+(o.reverse ? 'n-textIndex' : 'textIndex-1')+';\n'+
        'var w=Math.min('+o.width+',Math.max(1,n*.65));\n'+
        'var d=((n+w-1)*(1-Math.pow(1-p,2.25))-i)/w;\n'+
        'function ramp(a,b){var v=Math.max(0,Math.min(1,(d-a)/(b-a)));return v*v*(3-2*v);}\n';
}

function glowChild(layer,base) {
    // Replace only the copy's transforms. Parenting keeps later edits in sync.
    if (layer.setParentWithJump) { layer.setParentWithJump(base); }
    else { layer.parent=base; }
    var tr=layer.property("ADBE Transform Group"),i,p,j;
    var names=["ADBE Anchor Point","ADBE Position","ADBE Scale","ADBE Rotate Z","ADBE Rotate X","ADBE Rotate Y","ADBE Orientation"];
    for (i=0;i<names.length;i++) {
        p=tr.property(names[i]);
        if (!p) { continue; }
        if (i===1 && p.dimensionsSeparated) {
            for (j=0;j<(base.threeDLayer ? 3 : 2);j++) { tasExpression(p.getSeparationFollower(j),"0;"); }
        } else if (!p.canSetExpression) { continue; }
        else if (i<3 || i===6) {
            tasExpression(p,p.value.length===3 ? (i===2 ? "[100,100,100];" : "[0,0,0];") : (i===2 ? "[100,100];" : "[0,0];"));
        } else { tasExpression(p,"0;"); }
    }
    tasExpression(tr.property("ADBE Opacity"),"var g=thisLayer.parent; g.active ? g.transform.opacity : 0;");
    tasExpression(tasSource(layer),"thisLayer.parent.text.sourceText;");
}

function buildTextGlow(plan,o) {
    var base=plan.layer, halo=base.duplicate(), size=plan.size, i,fx;
    plan.halo=halo;
    halo.name="GOAT FX / Text Glow · "+base.name;
    applyLabel(halo,"text");
    glowChild(halo,base);
    var progress=glowSlider(base,glowProgress,0);
    tasKeys(progress,[[plan.start,0],[plan.end,100]],"Linear");
    glowSlider(base,"GOAT FX / Glow intensity",o.intensity);
    var clock=glowClock(true,o);
    glowAnimator(base,"Glow reveal",["ADBE Text Opacity",0],glowClock(false,o)+"100*(1-ramp(.66,1));");
    glowAnimator(halo,"Traveling light",["ADBE Text Opacity",0],clock+"100*(1-ramp(0,.22)*(1-ramp(.65,1)));");
    glowAnimator(halo,"Blue edge",["ADBE Text Fill Color",tasColor(o.edge)],"100;");
    glowAnimator(halo,"Hot core",["ADBE Text Fill Color",tasColor(o.core)],clock+"100*ramp(.12,.52)*(1-ramp(.65,.95));");
    glowAnimator(halo,"Soft leading edge",["ADBE Text Blur",[size*.13,size*.13]],clock+"100*(1-ramp(.18,.75));");
    // Tight electric core plus the broad falloff visible on the dark background.
    for (i=0;i<2;i++) {
        fx=tasEffects(halo).addProperty("ADBE Glo2");
        fx.name=i ? "Ambient bloom" : "Electric core";
        fx.property("ADBE Glo2-0002").setValue(i ? 12 : 8);
        fx.property("ADBE Glo2-0003").setValue(Math.min(1000,size*(i ? 1.15 : .17)));
        tasExpression(fx.property("ADBE Glo2-0004"),'Math.min(300,Math.max(0,thisLayer.parent.effect("GOAT FX / Glow intensity")(1)))*'+(i ? ".0045" : ".011")+';');
    }
    halo.selected=false;
    base.selected=true;
}

function applyTextGlow(o) {
    return runAction("Apply Text Glow",function () {
        var c=getActiveComp(),layers=getSelectedLayers(c),plans=[],i,j,base,source,start,plan;
        if (!o || typeof o.duration!=="number" || typeof o.width!=="number" || typeof o.intensity!=="number" ||
                typeof o.reverse!=="boolean" || typeof o.playhead!=="boolean") { throw new Error("Check the Text Glow controls."); }
        tasNumber(o.duration,"Duration",.2,10);
        tasNumber(o.width,"Glow width",1,12);
        tasNumber(o.intensity,"Intensity",0,300);
        tasColor(o.edge);tasColor(o.core);
        for (i=0;i<layers.length;i++) {
            base=layers[i];source=tasSource(base);
            if (!source || !/\S/.test(source.value.text)) { throw new Error("Select nonempty text layers only."); }
            if (tasEffects(base).property(glowProgress) || tasEffects(base).property("GOAT FX / Glow intensity") ||
                    tasAnimators(base).property("GOAT FX / Traveling light")) { throw new Error("Text Glow is already applied. Adjust the original layer's Effect Controls."); }
            start=o.playhead ? c.time : base.inPoint;
            if (start<base.inPoint || start+o.duration>base.outPoint+c.frameDuration/1000) { throw new Error(base.name+" needs more time. Shorten the glow or extend the layer."); }
            if (!tasEffects(base).canAddProperty("ADBE Glo2") || base.effectsActive===false) { throw new Error("Enable effects and check that native Glow is available."); }
            plans.push({layer:base,size:source.value.fontSize || 80,start:start,end:start+o.duration,
                effects:tasEffects(base).numProperties,animators:tasAnimators(base).numProperties});
        }
        try {
            for (i=0;i<plans.length;i++) { buildTextGlow(plans[i],o); }
        } catch (err) {
            for (j=plans.length-1;j>=0;j--) {
                plan=plans[j];
                try { if (plan.halo) { plan.halo.remove(); } } catch (removeError) {}
                var anim=tasAnimators(plan.layer),fx=tasEffects(plan.layer);
                while (anim.numProperties>plan.animators) { anim.property(anim.numProperties).remove(); }
                while (fx.numProperties>plan.effects) { fx.property(fx.numProperties).remove(); }
                plan.layer.selected=true;
            }
            throw err;
        }
        return {message:"Text Glow applied to "+plans.length+" layer(s). Adjust progress and intensity on the original text."};
    });
}
