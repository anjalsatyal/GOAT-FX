/* Independent point-text layers keep each font editable when replacing wording. */
function bcPairFont(name) {
    if (!app.fonts || !app.fonts.getFontsByPostScriptName) { return null; }
    var faces = app.fonts.getFontsByPostScriptName(name), i;
    for(i=0;faces && i<faces.length;i++) { if(faces[i].postScriptName===name && !faces[i].isSubstitute)return faces[i]; }
    return null;
}
function bcPairContext() {
    var result=[], catalog=BokaFontPairingData.catalog, i,j,missing;
    for(i=0;i<catalog.length;i++) { missing=[];for(j=0;j<catalog[i].lines.length;j++){if(!bcPairFont(catalog[i].lines[j].font))missing.push(catalog[i].lines[j].label);}result.push({id:catalog[i].id,missing:missing}); }
    return result;
}
// Match native 2D/3D property dimensions instead of assuming three components.
function bcPairVector(property, x, y, z) {
    var value=property.value, result=[x,y];
    if(value.length>2)result.push(z);
    property.setValue(result);
}
function bcPairCreate(id) {
    return runAction("Create Font Pairing", function () {
        var comp=getActiveComp();if(!comp)return null;
        var recipe=BokaFontPairingData.find(id),fonts=[],missing=[],i,line,layer=null;
        if(!recipe)throw new Error("Unknown font pairing.");
        for(i=0;i<recipe.lines.length;i++){fonts[i]=bcPairFont(recipe.lines[i].font);if(!fonts[i])missing.push(recipe.lines[i].label);}
        if(missing.length)throw new Error("Install these exact fonts, then restart After Effects: "+missing.join(", ")+". No substitute fonts were applied.");
        var layers=[],rects=[],factor=Math.min(comp.width/1920,comp.height/1080);
        var top=0,bottom=0,width=0,baseline,rect,source,doc,transform,scale,centerY;
        try {
            for(i=0;i<recipe.lines.length;i++){
                line=recipe.lines[i];
                layer=comp.layers.addText(line.text);layers.push(layer);
                layer.name="Font Pairing / "+recipe.name+" / "+line.label;
                source=layer.property("ADBE Text Properties").property("ADBE Text Document");
                doc=source.value;
                doc.justification=ParagraphJustification.CENTER_JUSTIFY;
                doc.fontObject=fonts[i];doc.fontSize=line.size*factor;doc.tracking=line.tracking;
                doc.applyFill=true;doc.fillColor=line.color;doc.applyStroke=false;
                doc.fauxBold=false;doc.fauxItalic=false;
                doc.autoLeading=false;doc.leading=recipe.leading*factor;
                source.setValue(doc);
                if(source.value.font!==fonts[i].postScriptName)throw new Error("After Effects substituted "+line.label+". Check that the exact font is enabled.");
                layer.inPoint=comp.time;layer.outPoint=comp.duration;layer.label=9;
                rect=layer.sourceRectAtTime(comp.time,false);rects.push(rect);
                baseline=i*recipe.leading*factor;
                if(i===0 || baseline+rect.top<top)top=baseline+rect.top;
                if(i===0 || baseline+rect.top+rect.height>bottom)bottom=baseline+rect.top+rect.height;
                width=Math.max(width,rect.width);
            }
            // Fit and center the pair as a unit, retaining the recipe's baseline spacing.
            scale=Math.min(1,comp.width*.84/Math.max(1,width),comp.height*.7/Math.max(1,bottom-top));
            centerY=(top+bottom)/2;
            for(i=0;i<layers.length;i++){
                layer=layers[i];rect=rects[i];transform=layer.property("ADBE Transform Group");
                bcPairVector(transform.property("ADBE Anchor Point"),rect.left+rect.width/2,0,0);
                bcPairVector(transform.property("ADBE Position"),comp.width/2,comp.height/2+(i*recipe.leading*factor-centerY)*scale,0);
                bcPairVector(transform.property("ADBE Scale"),scale*100,scale*100,100);
            }
            // Select only the first line so changing its Character settings cannot affect both.
            for(i=1;i<=comp.numLayers;i++)comp.layer(i).selected=false;
            layers[0].selected=true;
            return {message:"Created "+recipe.name+" — two editable text layers. Double-click either line to edit its text and font independently."};
        } catch(error){for(i=layers.length-1;i>=0;i--){try{layers[i].remove();}catch(cleanup){}}throw error;}
    });
}
