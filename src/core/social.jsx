var socialScan;
function socialRect(c,m) {
    if (!m || m.length!==4 || m[0]+m[2]>=100 || m[1]+m[3]>=100) { throw Error("Invalid margins."); }
    for(var i=0;i<4;i++){
        if(typeof m[i]!=="number"||!isFinite(m[i])||m[i]<0){throw Error("Invalid margins.");}
    }
    return [c.width*m[3]/100,c.height*m[0]/100,c.width*(1-m[1]/100),c.height*(1-m[2]/100)];
}
function socialDraw(root,parts){
    var i=parts.length-1,p,g,items,rect,paint,dashes;
    // AE paints the first group on top. Batch adjacent fills of the same kind.
    while(i>=0){
        p=parts[i];
        g=root.addProperty("ADBE Vector Group");
        g.name=p.name;
        items=g.property("ADBE Vectors Group");
        do{
            p=parts[i--];
            rect=items.addProperty("ADBE Vector Shape - Rect");
            rect.property("ADBE Vector Rect Size").setValue([p.w,p.h]);
            rect.property("ADBE Vector Rect Position").setValue([p.x+p.w/2,p.y+p.h/2]);
            rect.property("ADBE Vector Rect Roundness").setValue(p.radius);
        }while(i>=0&&!p.line&&parts[i].name===p.name);
        if(p.line){
            paint=items.addProperty("ADBE Vector Graphic - Stroke");
            paint.property("ADBE Vector Stroke Color").setValue(p.color);
            paint.property("ADBE Vector Stroke Width").setValue(p.line);
            paint.property("ADBE Vector Stroke Opacity").setValue(p.opacity);
            if(p.dash){
                dashes=paint.property("ADBE Vector Stroke Dashes");
                dashes.addProperty("ADBE Vector Stroke Dash 1").setValue(p.dash);
                dashes.addProperty("ADBE Vector Stroke Gap 1").setValue(p.dash*0.65);
            }
        }else{
            paint=items.addProperty("ADBE Vector Graphic - Fill");
            paint.property("ADBE Vector Fill Color").setValue(p.color);
            paint.property("ADBE Vector Fill Opacity").setValue(p.opacity);
        }
    }
}
function socialToggle(a) {
    var c=getActiveComp(),tag="com.goatfx.safe.v1/",i,l,old,r,transform,style=a.style||"Measure";
    for(i=1;i<=c.numLayers;i++){
        l=c.layer(i);
        if(l.guideLayer && l.comment===tag+l.id){old=l;break;}
    }
    function removeGuide(){
        old.locked=false;
        try{old.remove();}catch(e){old.locked=true;throw e;}
    }
    if(a.remove||(!a.style&&old)){
        if(!old){return "No guide in this comp.";}
        removeGuide();return "Guide removed.";
    }
    if(style!=="Measure"&&style!=="Reel"&&style!=="Phone"){throw Error("Choose a guide style.");}
    r=socialRect(c,a.margins);
    l=c.layers.addShape();
    try {
        l.guideLayer=true;
        l.comment=tag+l.id;
        l.name="GOAT FX · "+style+" · "+a.name;
        transform=l.property("ADBE Transform Group");
        transform.property("ADBE Anchor Point").setValue([0,0]);
        transform.property("ADBE Position").setValue([0,0]);
        socialDraw(l.property("ADBE Root Vectors Group"),safeGuideParts(c.width,c.height,r,style));
        l.startTime=0;l.inPoint=0;l.outPoint=c.duration;l.locked=true;
        if(old){removeGuide();}
    } catch(e){l.locked=false;l.remove();throw e;}
    return style+" · "+Math.round(r[2]-r[0])+" × "+Math.round(r[3]-r[1])+" px safe area";
}
function socialCheck(a) {
    var c=getActiveComp(),old=c.time,start=new Date().getTime(),s,l,t,b,x,y,p,hit,rows=[];
    if(!a.token){socialScan={token:String(Math.random()),comp:c,r:socialRect(c,a.margins),i:1,f:0};}
    s=socialScan;
    if(!s||s.comp.id!==c.id||(a.token&&a.token!==s.token)){throw Error("Comp changed. Check again.");}
    try {
        while(s.i<=c.numLayers && new Date().getTime()-start<70){
            l=c.layer(s.i);
            if(!l.property("ADBE Text Properties")||!l.enabled||l.guideLayer){s.i++;continue;}
            s.f=Math.max(s.f,Math.ceil(Math.min(l.inPoint,l.outPoint)/c.frameDuration-0.00001));
            t=s.f*c.frameDuration;
            if(t>=Math.min(c.duration,Math.max(l.inPoint,l.outPoint))){s.i++;s.f=0;continue;}
            hit=false;
            try {
                c.time=t;
                b=l.sourceRectAtTime(t,false);
                for(x=0;x<2 && b.width;x++){for(y=0;y<2;y++){
                    p=l.sourcePointToComp([b.left+x*b.width,b.top+y*b.height]);
                    if(p[0]<s.r[0]||p[0]>s.r[2]||p[1]<s.r[1]||p[1]>s.r[3]){hit=true;}
                }}
            }catch(e){hit="Unable to measure · ";}
            if(hit){
                rows.push({id:l.id,comp:c.id,name:(hit===true?"":hit)+l.name,time:t});
                s.i++;s.f=0;
            }else{s.f++;}
        }
    }finally{c.time=old;}
    return {rows:rows,token:s.token,done:s.i>c.numLayers,progress:s.i+" / "+c.numLayers+" · frame "+s.f};
}
function socialJump(a){
    var c=getActiveComp(),l=app.project.layerByID(a.id),sel=c.selectedLayers,i;
    if(c.id!==a.comp||!l||l.containingComp.id!==c.id){throw Error("Check again.");}
    c.openInViewer();c.time=a.time;
    for(i=0;i<sel.length;i++){sel[i].selected=false;}
    l.selected=true;return true;
}
function socialExport(){
    var c=getActiveComp(),p=app.project,i,q;
    if(!p.file||p.dirty){throw Error("Save the project before export.");}
    for(i=1;i<=p.numItems;i++){
        q=p.item(i);
        if(q instanceof CompItem&&q.name===c.name&&q.id!==c.id){throw Error("Give the comp a unique name.");}
    }
    return {project:p.file.fsName,name:c.name,ratio:c.width*c.pixelAspect/c.height,fps:c.frameRate,
        duration:c.duration,audio:c.hasAudio,renderer:"/Applications/Adobe After Effects 20"+parseInt(app.version,10)+"/aerender"};
}
