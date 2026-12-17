// The first mask is the only editable outline. Both children use its local coordinates.
function glassOutline(c,o) {
    var w=c.width*o.width/100,h=c.height*o.height/100,x=(c.width-w)/2,y=(c.height-h)/2;
    var aspect=c.pixelAspect || 1;
    var r=Math.min(w*aspect,h)*o.roundness/200,rx=r/aspect,k=r*0.55228475,kx=k/aspect,z=[0,0],s=new Shape();
    if (o.shape==="Ellipse") {
        var a=w*.276142375,b=h*.276142375;
        s.vertices=[[x+w/2,y],[x+w,y+h/2],[x+w/2,y+h],[x,y+h/2]];
        s.inTangents=[[-a,0],[0,-b],[a,0],[0,b]];
        s.outTangents=[[a,0],[0,b],[-a,0],[0,-b]];
    } else if (!r) {
        s.vertices=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
        s.inTangents=s.outTangents=[z,z,z,z];
    } else {
        s.vertices=[[x+rx,y],[x+w-rx,y],[x+w,y+r],[x+w,y+h-r],[x+w-rx,y+h],[x+rx,y+h],[x,y+h-r],[x,y+r]];
        s.inTangents=[[-kx,0],z,[0,-k],z,[kx,0],z,[0,k],z];
        s.outTangents=[z,[kx,0],z,[0,k],z,[-kx,0],z,[0,-k]];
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

// Red and green encode the horizontal and vertical slope of the softened mask.
// Bake both channels into a comp because Displacement Map samples the raw source.
function glassSlopeMap(map,c,base,unit) {
    var neutral=gridSurface(map,"Neutral");
    gridRectangle(neutral,0,0,c.width,c.height,[.5,.5,.5,1]);
    var owner="var g=comp("+JSON.stringify(c.name)+").layer("+JSON.stringify(base.name)+");\n";
    var width=owner+"var w=(6+clamp(g.effect('Thickness')(1),0,100)*.42)*"+unit+";\n";
    var path=owner+"var s=g.mask(1).maskPath,p=s.points(),a=s.inTangents(),b=s.outTangents();\n"+
        "for(var i=0;i<p.length;i++){p[i]=g.toComp(p[i]);a[i]=g.toCompVec(a[i]);b[i]=g.toCompVec(b[i]);}\n"+
        "createPath(p,a,b,true);";
    var i,horiz,positive,layer,root,fill,blur;
    for (i=0;i<4;i++) {
        horiz=i<2;positive=i%2===0;
        layer=gridSurface(map,(horiz ? "Horizontal" : "Vertical")+(positive ? " +" : " -"));
        layer.blendingMode=positive ? BlendingMode.ADD : BlendingMode.SUBTRACT;
        root=layer.property("ADBE Root Vectors Group");
        glassLink(root.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape"),path);
        fill=root.addProperty("ADBE Vector Graphic - Fill");
        fill.property("ADBE Vector Fill Color").setValue(horiz ? [.48,0,0,1] : [0,.48,0,1]);
        glassLink(bcMotionProperty(layer,"ADBE Position"),width+"var d=w*"+(positive ? ".32" : "-.32")+";"+(horiz ? "[d,0];" : "[0,d];"));
        blur=glassEffect(layer,"ADBE Gaussian Blur 2","Curve softness");
        glassLink(blur.property(1),width+"Math.min(500,w*.86);");
    }
}

function glassRefraction(edge,mapLayer,unit) {
    var fx=glassEffect(edge,"ADBE Displacement Map","Curved glass");
    fx.property(1).setValue(mapLayer.index);
    fx.property(2).setValue(1);
    fx.property(4).setValue(2);
    fx.property(7).setValue(false);
    var strength="var g=thisLayer.parent;\n"+
        "var w=6+clamp(g.effect('Thickness')(1),0,100)*.42;\n"+
        "Math.min(1000,clamp(g.effect('Refraction')(1),0,100)*w*"+(.036*unit)+");";
    glassLink(fx.property(3),strength);
    glassLink(fx.property(5),strength);
}

function glassChild(child,base,label) {
    child.name=base.name+" / "+label;
    child.startTime=0;
    child.inPoint=0;
    child.outPoint=base.containingComp.duration;
    child.parent=base;
    applyLabel(child,"adjustment");
    glassLink(bcMotionProperty(child,"ADBE Opacity"),"var g=thisLayer.parent; g.active ? g.transform.opacity : 0;");
    child.selected=false;
}

// Subtract a shifted copy of the silhouette to catch light along facing edges.
// The path follows custom Bezier handles, including animated Pen-tool edits.
function glassReflection(layer,unit,side,soft) {
    var outline=layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    outline.maskMode=MaskMode.ADD;
    glassLink(outline.property("ADBE Mask Shape"),"thisLayer.parent.mask(1).maskPath;");
    var cut=layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    cut.maskMode=MaskMode.SUBTRACT;
    var code="var g=thisLayer.parent,s=g.mask(1).maskPath,p=s.points();\n"+
        "var a=degreesToRadians(g.effect('Light angle')(1)),d="+(side*unit)+"*"+
        (soft ? "(2+clamp(g.effect('Thickness')(1),0,100)*.15)" : "(1.5+clamp(g.effect('Thickness')(1),0,100)*.032)")+";\n"+
        "for(var i=0;i<p.length;i++){p[i]=[p[i][0]+d*Math.cos(a),p[i][1]+d*Math.sin(a)];}\n"+
        "createPath(p,s.inTangents(),s.outTangents(),true);";
    glassLink(cut.property("ADBE Mask Shape"),code);
    var feather=(soft ? 16 : 1.4)*unit;
    cut.property("ADBE Mask Feather").setValue([feather,feather]);
    glassLink(bcMotionProperty(layer,"ADBE Opacity"),"var g=thisLayer.parent;\n"+
        "g.active ? g.transform.opacity*clamp(g.effect('Reflection')(1),0,100)*"+(soft ? .0028 : (side>0 ? .01 : .0065))+" : 0;");
}

// Cast a feathered silhouette away from the light and cut out the entire face.
function glassShadow(layer,c,unit) {
    gridRectangle(layer,0,0,c.width,c.height,[.005,.012,.035,1]);
    var masks=layer.property("ADBE Mask Parade"),m=masks.addProperty("ADBE Mask Atom");
    m.maskMode=MaskMode.ADD;
    glassLink(m.property("ADBE Mask Shape"),"var g=thisLayer.parent,s=g.mask(1).maskPath,p=s.points();\n"+
        "var a=degreesToRadians(g.effect('Light angle')(1)),d=(4+clamp(g.effect('Thickness')(1),0,100)*.16)*"+unit+";\n"+
        "for(var i=0;i<p.length;i++){p[i]=[p[i][0]+d*Math.cos(a),p[i][1]+d*Math.sin(a)];}\n"+
        "createPath(p,s.inTangents(),s.outTangents(),true);");
    m.property("ADBE Mask Feather").setValue([32*unit,32*unit]);
    m=masks.addProperty("ADBE Mask Atom");
    m.maskMode=MaskMode.SUBTRACT;
    glassLink(m.property("ADBE Mask Shape"),"thisLayer.parent.mask(1).maskPath;");
    glassLink(bcMotionProperty(layer,"ADBE Opacity"),"var g=thisLayer.parent; g.active ? g.transform.opacity*clamp(g.effect('Shadow')(1),0,100)/100 : 0;");
}

// Mild central magnification keeps the face legible.
function glassLens(layer) {
    var fx=glassEffect(layer,"ADBE Corner Pin","Glass magnification"),i;
    var code="var g=thisLayer;\n"+
        "var p=g.mask(1).maskPath.points(), x=p[0][0], y=p[0][1], u=x, v=y;\n"+
        "for(var i=1;i<p.length;i++){x=Math.min(x,p[i][0]);y=Math.min(y,p[i][1]);u=Math.max(u,p[i][0]);v=Math.max(v,p[i][1]);}\n"+
        "var t=clamp(g.effect('Refraction')(1),0,100)*.0007;\n"+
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
    stroke("Silhouette",1.6,[1,1,1,1],.38);
    stroke("Inner shade",5,[.01,.025,.06,1],.46);
    stroke("Soft rim",13,[.88,.96,1,1],.12);
    var fill=root.addProperty("ADBE Vector Graphic - Fill");
    glassLink(fill.property("ADBE Vector Fill Color"),"thisLayer.parent.effect('Glass color')(1);");
    glassLink(fill.property("ADBE Vector Fill Opacity"),"clamp(thisLayer.parent.effect('Tint')(1),0,100);");
}

// Only update an identified glass controller. Validate every property before writing.
function glassUpdate(c,o,names,labels) {
    var layers=c.selectedLayers,base=layers[0],i;
    if (layers.length!==1 || !base.adjustmentLayer || base.locked) {
        throw new Error("Select the unlocked Liquid Glass adjustment layer.");
    }
    var mask=base.property("ADBE Mask Parade").property(1),effects=base.property("ADBE Effect Parade");
    if (!mask || mask.name!=="Glass outline" || !effects.property("Glass magnification")) {
        throw new Error("Select the main Liquid Glass layer with the Glass outline mask.");
    }
    var props=[mask.property("ADBE Mask Shape")],values=[glassOutline(c,o)],old=[],fx;
    if (mask.locked) { throw new Error("Unlock Glass outline first."); }
    for (i=0;i<=labels.length;i++) {
        fx=effects.property(i===labels.length ? "Glass color" : labels[i]);
        if (!fx || fx.matchName!==(i===labels.length ? "ADBE Color Control" : "ADBE Slider Control")) {
            throw new Error("This glass has different controls. Create a new Liquid Glass layer.");
        }
        props.push(fx.property(1));
        values.push(i===labels.length ? colorToRGB(parseInt(o.color.substring(1),16)).concat([1]) : o[names[i+3]]);
    }
    for (i=0;i<props.length;i++) {
        if (props[i].numKeys || props[i].expressionEnabled) { throw new Error("This glass has animated controls. Create a new layer to preserve them."); }
        old.push(props[i].value);
    }
    try {
        for (i=0;i<props.length;i++) { props[i].setValue(values[i]); }
    } catch (err) {
        while (i>0) { i--; props[i].setValue(old[i]); }
        throw err;
    }
    return {message:"Updated "+base.name+" mask and finish."};
}

function applyLiquidGlass(o,update) {
    return runAction(update ? "Update Liquid Glass" : "Create Liquid Glass",function () {
        var c=getActiveComp(),selected=c.selectedLayers,unit=Math.min(c.width,c.height)/1080;
        var names=["width","height","roundness","intensity","refraction","blur","rim","tint","thickness","reflection","angle","shadow"];
        var labels=["Intensity","Refraction","Blur","Rim","Tint","Thickness","Reflection","Light angle","Shadow"],i,n;
        if (!o || (o.shape!=="Rectangle" && o.shape!=="Ellipse") || typeof o.color!=="string" || !/^#[0-9a-f]{6}$/i.test(o.color)) {
            throw new Error("Choose a glass shape and a six-digit tint color.");
        }
        if (o.thickness===undefined) { o.thickness=52; }
        if (o.reflection===undefined) { o.reflection=90; }
        if (o.shadow===undefined) { o.shadow=38; }
        if (o.angle===undefined) { o.angle=72; }
        for (i=0;i<names.length;i++) {
            n=o[names[i]];
            if (typeof n!=="number" || !isFinite(n) || n<(i<2 ? 1 : 0) || n>(names[i]==="angle" ? 360 : 100)) { throw new Error("Check the glass "+names[i]+" setting."); }
        }
        if (update) { return glassUpdate(c,o,names,labels); }
        var base,edge,finish,source,mask,fx,child,j,map,mapLayer,lights=[];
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
            glassLens(base);
            fx=glassEffect(base,"ADBE Gaussian Blur 2","Frost");
            fx.property("ADBE Gaussian Blur 2-0003").setValue(true);
            glassLink(fx.property(1),"clamp(effect('Blur')(1),0,100)*"+unit+";");
            edge=c.layers.add(source);
            edge.adjustmentLayer=true;
            finish=gridSurface(c,title+" / Finish");
            glassChild(edge,base,"Edge");
            glassChild(finish,base,"Finish");
            for (j=0;j<2;j++) {
                mask=edge.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
                mask.maskMode=j ? MaskMode.SUBTRACT : MaskMode.ADD;
                glassLink(mask.property("ADBE Mask Shape"),"thisLayer.parent.mask(1).maskPath;");
                if (j) {
                    glassLink(mask.property("ADBE Mask Offset"),"-(6+clamp(thisLayer.parent.effect('Thickness')(1),0,100)*.42)*"+unit+";");
                    mask.property("ADBE Mask Feather").setValue([8*unit,8*unit]);
                }
            }
            map=app.project.items.addComp(title+" / Optics",c.width,c.height,c.pixelAspect,c.duration,c.frameRate);
            glassSlopeMap(map,c,base,unit);
            mapLayer=c.layers.add(map);
            mapLayer.name=title+" / Refraction map";
            mapLayer.startTime=0;
            mapLayer.enabled=false;
            mapLayer.shy=true;
            mapLayer.selected=false;
            child=gridSurface(c,title+" / Shadow");
            lights.push(child);
            glassChild(child,base,"Shadow");
            glassShadow(child,c,unit);
            for (i=0;i<3;i++) {
                child=c.layers.add(source);
                lights.push(child);
                glassChild(child,base,["Soft reflection","Lower glint","Upper glint"][i]);
                glassReflection(child,unit,i===1 ? -1 : 1,i===0);
            }
            glassRefraction(edge,mapLayer,unit);
            glassFinish(finish,unit);
            for (i=0;i<selected.length;i++) { if (!selected[i].locked) { selected[i].selected=false; } }
            base.selected=true;
            return {message:title+" created. Press M to reshape the mask or F3 to adjust the glass."};
        } catch (err) {
            for (i=lights.length-1;i>=0;i--) { try { lights[i].remove(); } catch (ignoreLight) {} }
            try { if (mapLayer) { mapLayer.remove(); } } catch (ignoreLayer) {}
            try { if (map) { map.remove(); } } catch (ignoreMap) {}
            try { if (finish) { finish.remove(); } } catch (ignoreFinish) {}
            try { if (edge) { edge.remove(); } } catch (ignoreEdge) {}
            try { if (base) { base.remove(); } } catch (ignoreBase) {}
            try { if (source) { source.remove(); } } catch (ignoreSource) {}
            for (i=0;i<selected.length;i++) { if (!selected[i].locked) { selected[i].selected=true; } }
            throw err;
        }
    });
}
