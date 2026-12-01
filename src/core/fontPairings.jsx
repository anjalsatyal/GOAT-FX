/* One point-text layer, with native character styles for each line. */
function bcPairFont(name) {
    if (!app.fonts || !app.fonts.getFontsByPostScriptName) { return null; }
    var faces = app.fonts.getFontsByPostScriptName(name), i;
    for(i=0;faces && i<faces.length;i++) { if(faces[i].postScriptName===name && !faces[i].isSubstitute)return faces[i]; }
    return null;
}
function bcPairContext() {
    var result=[], catalog=EditSuiteFontPairingData.catalog, i,j,missing;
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
        var recipe=EditSuiteFontPairingData.find(id),fonts=[],missing=[],i,line,layer=null;
        if(!recipe)throw new Error("Unknown font pairing.");
        for(i=0;i<recipe.lines.length;i++){fonts[i]=bcPairFont(recipe.lines[i].font);if(!fonts[i])missing.push(recipe.lines[i].label);}
        if(missing.length)throw new Error("Install these exact fonts, then restart After Effects: "+missing.join(", ")+". No substitute fonts were applied.");
        var text=recipe.lines[0].text+"\r"+recipe.lines[1].text, doc=new TextDocument(text);
        if(!doc.characterRange)throw new Error("Font Pairings requires After Effects 24.3 or newer for mixed fonts on one text layer.");
        try {
            // CharacterRange setters require a TextDocument retrieved from a layer.
            layer=comp.layers.addText(text);layer.name="Font Pairing / "+recipe.name;
            var source=layer.property("ADBE Text Properties").property("ADBE Text Document");
            doc=source.value;
            var factor=Math.min(comp.width/1920,comp.height/1080),start=0,end,range;
            doc.justification=ParagraphJustification.CENTER_JUSTIFY;
            doc.applyFill=true;doc.applyStroke=false;doc.fauxBold=false;doc.fauxItalic=false;
            doc.autoLeading=false;doc.leading=recipe.leading*factor;
            source.setValue(doc);
            for(i=0;i<recipe.lines.length;i++){
                // Commit each run and reacquire the native document before the next edit.
                // Include the paragraph break so typing at the first line end inherits its style.
                doc=source.value;line=recipe.lines[i];
                end=start+line.text.length+(i<recipe.lines.length-1?1:0);
                range=doc.characterRange(start,end);
                range.fontSize=line.size*factor;range.tracking=line.tracking;
                range.fillColor=line.color;range.applyStroke=false;range.fauxBold=false;range.fauxItalic=false;
                // Use the native PostScript-name setter, after all other character changes.
                range.font=fonts[i].postScriptName;
                source.setValue(doc);
                start=end;
            }
            var read=source.value;start=0;
            for(i=0;i<recipe.lines.length;i++){line=recipe.lines[i];if(read.characterRange(start,start+line.text.length).font!==fonts[i].postScriptName)throw new Error("After Effects substituted "+line.label+". Check that the exact font is enabled.");start+=line.text.length+1;}
            layer.inPoint=comp.time;layer.outPoint=comp.duration;layer.label=9;
            // Fit the reference layout to the active frame while preserving type proportions.
            var rect=layer.sourceRectAtTime(comp.time,false),scale=Math.min(1,comp.width*.84/Math.max(1,rect.width),comp.height*.7/Math.max(1,rect.height));
            var transform=layer.property("ADBE Transform Group");
            bcPairVector(transform.property("ADBE Anchor Point"),rect.left+rect.width/2,rect.top+rect.height/2,0);
            bcPairVector(transform.property("ADBE Position"),comp.width/2,comp.height/2,0);
            bcPairVector(transform.property("ADBE Scale"),scale*100,scale*100,100);
            for(i=1;i<=comp.numLayers;i++)comp.layer(i).selected=false;
            layer.selected=true;
            return {message:"Created "+recipe.name+" — both fonts on one editable text layer. Select only the line you want to replace to preserve the other font."};
        } catch(error){if(layer){try{layer.remove();}catch(cleanup){}}throw error;}
    });
}
