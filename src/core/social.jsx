var socialScan;
function socialRect(c,m) {
    if (!m || m.length!==4 || m[0]+m[2]>=100 || m[1]+m[3]>=100) { throw Error("Invalid margins."); }
    return [c.width*m[3]/100,c.height*m[0]/100,c.width*(1-m[1]/100),c.height*(1-m[2]/100)];
}
function socialToggle(a) {
    var c=getActiveComp(), tag="com.goatfx.safe.v1/", i,l,r=socialRect(c,a.margins),group,rect,stroke;
    for(i=1;i<=c.numLayers;i++){
        l=c.layer(i);
        if(l.guideLayer && l.comment===tag+l.id){l.locked=false;l.remove();return "Guide removed.";}
    }
    l=c.layers.addShape();
    try {
        l.guideLayer=true;
        l.comment=tag+l.id;
        l.name="GOAT FX · "+a.name;
        l.property("ADBE Transform Group").property("ADBE Position").setValue([(r[0]+r[2])/2,(r[1]+r[3])/2]);
        group=l.property("ADBE Root Vectors Group");
        rect=group.addProperty("ADBE Vector Shape - Rect");
        rect.property("ADBE Vector Rect Size").setValue([r[2]-r[0],r[3]-r[1]]);
        stroke=group.addProperty("ADBE Vector Graphic - Stroke");
        stroke.property("ADBE Vector Stroke Color").setValue([0.1,1,0.65]);
        stroke.property("ADBE Vector Stroke Width").setValue(4);
        l.inPoint=0;l.outPoint=c.duration;l.locked=true;
    } catch(e){l.remove();throw e;}
    return "Guide on · "+a.name;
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
