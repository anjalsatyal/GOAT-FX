var socialScan;
function socialRect(c,m) {
    if (!m || m.length!==4 || m[0]+m[2]>=100 || m[1]+m[3]>=100) { throw Error("Invalid margins."); }
    for(var i=0;i<4;i++){
        if(typeof m[i]!=="number"||!isFinite(m[i])||m[i]<0){throw Error("Invalid margins.");}
    }
    return [c.width*m[3]/100,c.height*m[0]/100,c.width*(1-m[1]/100),c.height*(1-m[2]/100)];
}
function socialBounds(c,a){
    if(!a.profile)return socialRect(c,a.margins);
    if(Math.abs(c.width*(c.pixelAspect||1)-c.height*9/16)>1||Math.abs((c.pixelAspect||1)-1)>0.001){
        throw Error("Phone layouts need a 9:16 square-pixel comp. Choose a standard margin preset for other sizes.");
    }
    var p=safeReelProfile(a.profile,c.width,c.height);
    return [p.left,p.top,p.right,p.bottom,p.stepX,p.stepY];
}
// Test a projected edge against the lower-right cutout, including rotated text.
function socialCrosses(a,b,r){
    if(a[0]<r[0]||a[0]>r[2]||a[1]<r[1]||a[1]>r[3])return true;
    if(r.length<6)return false;
    if(a[0]>r[4]&&a[1]>r[5])return true;
    if((a[1]>r[5])===(b[1]>r[5]))return false;
    return a[0]+(b[0]-a[0])*(r[5]-a[1])/(b[1]-a[1])>r[4];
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
            if(p.points){
                var shape=new Shape();
                shape.vertices=p.points;shape.closed=p.closed;
                items.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(shape);
            }else{
                rect=items.addProperty("ADBE Vector Shape - Rect");
                rect.property("ADBE Vector Rect Size").setValue([p.w,p.h]);
                rect.property("ADBE Vector Rect Position").setValue([p.x+p.w/2,p.y+p.h/2]);
                rect.property("ADBE Vector Rect Roundness").setValue(p.radius);
            }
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
    r=socialBounds(c,a);
    l=c.layers.addShape();
    try {
        l.guideLayer=true;
        l.comment=tag+l.id;
        l.name="GOAT FX · "+style+" · "+a.name;
        transform=l.property("ADBE Transform Group");
        transform.property("ADBE Anchor Point").setValue([0,0]);
        transform.property("ADBE Position").setValue([0,0]);
        socialDraw(l.property("ADBE Root Vectors Group"),safeGuideParts(c.width,c.height,r,style,a.profile));
        l.startTime=0;l.inPoint=0;l.outPoint=c.duration;l.locked=true;
        if(old){removeGuide();}
    } catch(e){l.locked=false;l.remove();throw e;}
    if(a.profile)return style+" · "+a.name+" · "+Math.round(r[2]-r[0])+" px upper / "+Math.round(r[4]-r[0])+" px lower width";
    return style+" · "+Math.round(r[2]-r[0])+" × "+Math.round(r[3]-r[1])+" px safe area";
}
function socialCheck(a) {
    var c=getActiveComp(),old=c.time,start=new Date().getTime(),s,l,t,b,x,hit,rows=[];
    if(!a.token){socialScan={token:String(Math.random()),comp:c,r:socialBounds(c,a),i:1,f:0};}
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
                var corners=[];
                for(x=0;x<4&&b.width;x++){
                    corners.push(l.sourcePointToComp([b.left+((x===1||x===2)?b.width:0),b.top+(x>=2?b.height:0)]));
                }
                for(x=0;x<corners.length;x++){
                    if(socialCrosses(corners[x],corners[(x+1)%4],s.r)){hit=true;break;}
                }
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
