// The first mask is the only editable outline. Both children use its local coordinates.
function glassOutline(c,o) {
    var w=c.width*o.width/100,h=c.height*o.height/100,x=(c.width-w)/2,y=(c.height-h)/2;
    var r=Math.min(w,h)*o.roundness/200,k=r*0.55228475,z=[0,0],s=new Shape();
    if (o.shape==="Ellipse") {
        var a=w*.276142375,b=h*.276142375;
        s.vertices=[[x+w/2,y],[x+w,y+h/2],[x+w/2,y+h],[x,y+h/2]];
        s.inTangents=[[-a,0],[0,-b],[a,0],[0,b]];
        s.outTangents=[[a,0],[0,b],[-a,0],[0,-b]];
    } else if (!r) {
        s.vertices=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
        s.inTangents=s.outTangents=[z,z,z,z];
    } else {
        s.vertices=[[x+r,y],[x+w-r,y],[x+w,y+r],[x+w,y+h-r],[x+w-r,y+h],[x+r,y+h],[x,y+h-r],[x,y+r]];
        s.inTangents=[[-k,0],z,[0,-k],z,[k,0],z,[0,k],z];
        s.outTangents=[z,[k,0],z,[0,k],z,[-k,0],z,[0,-k]];
    }
    s.closed=true;
    return s;
}

function glassLink(prop,expression) {
    if (!prop || !prop.canSetExpression) { throw new Error("Could not link a Liquid Glass control."); }
    prop.expression=expression;
    prop.expressionEnabled=true;
    if (prop.expressionError) { throw new Error("Liquid Glass link failed. "+prop.expressionError); }
}

function glassEffect(layer,id,name) {
    var group=layer.property("ADBE Effect Parade");
    if (!group.canAddProperty(id)) { throw new Error("This installation is missing "+id+"."); }
    var fx=group.addProperty(id);
    fx.name=name;
    return fx;
}

// Expand the sampled image about the mask's own center, with stronger bending at the lip.
function glassLens(layer,edge) {
    var fx=glassEffect(layer,"ADBE Corner Pin",edge ? "Edge refraction" : "Glass magnification"),i;
    var code="var g="+(edge ? "thisLayer.parent" : "thisLayer")+";\n"+
        "var p=g.mask(1).maskPath.points(), x=p[0][0], y=p[0][1], u=x, v=y;\n"+
        "for(var i=1;i<p.length;i++){x=Math.min(x,p[i][0]);y=Math.min(y,p[i][1]);u=Math.max(u,p[i][0]);v=Math.max(v,p[i][1]);}\n"+
        "var t=clamp(g.effect('Refraction')(1),0,100)*"+(edge ? "0.0024" : "0.001")+";\n"+
        "[value[0]+(value[0]-(x+u)/2)*t,value[1]+(value[1]-(y+v)/2)*t];";
    for (i=1;i<=4;i++) { glassLink(fx.property(i),code); }
}

function glassFinish(layer,unit) {
    var root=layer.property("ADBE Root Vectors Group");
    var path=root.addProperty("ADBE Vector Shape - Group");
    glassLink(path.property("ADBE Vector Shape"),"thisLayer.parent.mask(1).maskPath;");
    function stroke(name,width,color,alpha) {
        var pen=root.addProperty("ADBE Vector Graphic - Stroke");
        pen.name=name;
        pen.property("ADBE Vector Stroke Color").setValue(color);
        pen.property("ADBE Vector Stroke Width").setValue(width*unit);
        glassLink(pen.property("ADBE Vector Stroke Opacity"),"clamp(thisLayer.parent.effect('Rim')(1),0,100)*"+alpha+";");
    }
    stroke("Highlight",1.8,[1,1,1,1],1);
    stroke("Inner shade",5,[.03,.09,.2,1],.29);
    stroke("Soft rim",10,[.88,.96,1,1],.16);
    var fill=root.addProperty("ADBE Vector Graphic - Fill");
    glassLink(fill.property("ADBE Vector Fill Color"),"thisLayer.parent.effect('Glass color')(1);");
    glassLink(fill.property("ADBE Vector Fill Opacity"),"clamp(thisLayer.parent.effect('Tint')(1),0,100);");
}

function applyLiquidGlass(o) {
    return runAction("Create Liquid Glass",function () {
        var c=getActiveComp(),selected=c.selectedLayers,unit=Math.min(c.width,c.height)/1080;
        var names=["width","height","roundness","intensity","refraction","blur","rim","tint"];
        var labels=["Intensity","Refraction","Blur","Rim","Tint"],i,n;
        if (!o || (o.shape!=="Rectangle" && o.shape!=="Ellipse") || typeof o.color!=="string" || !/^#[0-9a-f]{6}$/i.test(o.color)) {
            throw new Error("Choose a glass shape and a six-digit tint color.");
        }
        for (i=0;i<names.length;i++) {
            n=o[names[i]];
            if (typeof n!=="number" || !isFinite(n) || n<(i<2 ? 1 : 0) || n>100) { throw new Error("Check the glass "+names[i]+" setting."); }
        }
        var base,edge,finish,source,mask,fx,child,j;
        var title="Liquid Glass",suffix=1;
        while (c.layers.byName(title)) { title="Liquid Glass "+(++suffix); }
        try {
            base=c.layers.addSolid([1,1,1],title,c.width,c.height,c.pixelAspect,c.duration);
            source=base.source;
            base.name=title;
            base.startTime=0;
            base.adjustmentLayer=true;
            applyLabel(base,"adjustment");
            mask=base.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            mask.name="Glass outline";
            mask.maskMode=MaskMode.ADD;
            mask.property("ADBE Mask Shape").setValue(glassOutline(c,o));
            for (i=0;i<labels.length;i++) {
                glassEffect(base,"ADBE Slider Control",labels[i]).property(1).setValue(o[names[i+3]]);
            }
            glassEffect(base,"ADBE Color Control","Glass color").property(1).setValue(colorToRGB(parseInt(o.color.substring(1),16)).concat([1]));
            glassLink(bcMotionProperty(base,"ADBE Opacity"),"clamp(effect('Intensity')(1),0,100);");
            glassLens(base,false);
            fx=glassEffect(base,"ADBE Gaussian Blur 2","Frost");
            fx.property("ADBE Gaussian Blur 2-0003").setValue(true);
            glassLink(fx.property(1),"clamp(effect('Blur')(1),0,100)*"+unit+";");
            edge=c.layers.add(source);
            edge.adjustmentLayer=true;
            finish=gridSurface(c,title+" / Finish");
            for (i=0;i<2;i++) {
                child=i ? finish : edge;
                child.name=title+(i ? " / Finish" : " / Edge");
                child.startTime=0;
                child.inPoint=0;
                child.outPoint=c.duration;
                child.parent=base;
                applyLabel(child,"adjustment");
                glassLink(bcMotionProperty(child,"ADBE Opacity"),"var g=thisLayer.parent; g.active ? g.transform.opacity : 0;");
                child.selected=false;
            }
            for (j=0;j<2;j++) {
                mask=edge.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
                mask.maskMode=j ? MaskMode.SUBTRACT : MaskMode.ADD;
                glassLink(mask.property("ADBE Mask Shape"),"thisLayer.parent.mask(1).maskPath;");
                if (j) {
                    mask.property("ADBE Mask Offset").setValue(-12*unit);
                    mask.property("ADBE Mask Feather").setValue([8*unit,8*unit]);
                }
            }
            glassLens(edge,true);
            glassFinish(finish,unit);
            for (i=0;i<selected.length;i++) { if (!selected[i].locked) { selected[i].selected=false; } }
            base.selected=true;
            return {message:title+" created. Press M to reshape the mask or F3 to adjust the glass."};
        } catch (err) {
            try { if (finish) { finish.remove(); } } catch (ignoreFinish) {}
            try { if (edge) { edge.remove(); } } catch (ignoreEdge) {}
            try { if (base) { base.remove(); } } catch (ignoreBase) {}
            try { if (source) { source.remove(); } } catch (ignoreSource) {}
            for (i=0;i<selected.length;i++) { if (!selected[i].locked) { selected[i].selected=true; } }
            throw err;
        }
    });
}
