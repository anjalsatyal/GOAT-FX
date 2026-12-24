// Screenshot coordinates use only the video viewport. Android starts at screen
// y=77. The comment composer below each viewport does not cover the source.
function safeReelProfile(id,w,h){
    if(!id)return null;
    var samples=[
        {id:"pro",width:1179,height:2307,header:282,account:2052,rail:1087,
            actions:[1354,1564,1707,1854,1995,2202],nav:252,back:112,avatar:48,size:108,caption:2216},
        {id:"max",width:1290,height:2547,header:282,account:2292,rail:1198,
            actions:[1595,1804,1948,2094,2237,2442],nav:252,back:112,avatar:48,size:108,caption:2456},
        {id:"android",width:720,height:1347,header:64,account:1198,rail:669,
            actions:[791,902,1003,1080,1173,1281],nav:47,back:42,avatar:28,size:60,caption:1293}
    ];
    var result=null,i,j,d,k,edge,p,actions;
    for(i=0;i<samples.length;i++){
        d=samples[i];
        if(id!=="all"&&id!==d.id)continue;
        k=h/d.height;edge=Math.max(0,(w-d.width*k)/2);
        actions=[];
        for(j=0;j<d.actions.length;j++)actions.push(d.actions[j]*k);
        // Pad the observed crop and controls by 16–24 source pixels.
        p={crop:edge,left:edge+20*w/1080,top:d.header*k+16*h/1920,bottom:d.account*k-24*h/1920,
            rail:edge+d.rail*k,actions:actions,size:d.size*k,nav:d.nav*k,back:edge+d.back*k,
            avatar:edge+d.avatar*k,account:d.account*k,caption:d.caption*k,android:d.id==="android"};
        p.right=w-p.left;
        p.stepX=p.rail-p.size*0.4-20*w/1080;
        p.stepY=actions[0]-p.size*0.4-18*h/1920;
        if(!result)result=p;
        else{
            // Intersect all safe bounds. Use the earliest control stack as a visual reference.
            result.crop=Math.max(result.crop,p.crop);
            result.left=Math.max(result.left,p.left);
            result.right=Math.min(result.right,p.right);
            result.top=Math.max(result.top,p.top);
            result.bottom=Math.min(result.bottom,p.bottom);
            result.stepX=Math.min(result.stepX,p.stepX);
            result.stepY=Math.min(result.stepY,p.stepY);
        }
    }
    if(!result)throw Error("Choose a supported phone layout.");
    return result;
}
// Shared drawing coordinates for the CEP thumbnails and the AE shape layer.
function safeGuideParts(w,h,r,style,profile) {
    var parts=[],s=Math.min(w/1080,h/1920),x=r[0],y=r[1],right=r[2],bottom=r[3];
    var phone=safeReelProfile(profile,w,h),outline;
    if(phone){x=phone.left;y=phone.top;right=phone.right;bottom=phone.bottom;}
    var width=right-x,height=bottom-y,cx=x+width/2,cy=y+height/2;
    var ink=[0.04,0.05,0.08],white=[1,1,1],pink=[1,0.19,0.46],mint=[0.43,1,0.85];
    var color=style==="Reel"?pink:style==="Phone"?mint:[1,0.94,0.76],i;
    function box(name,a,b,d,e,radius,c,opacity,line,dash){
        if(d>0&&e>0)parts.push({name:name,x:a,y:b,w:d,h:e,radius:radius*s,color:c,
            opacity:opacity,line:(line||0)*s,dash:(dash||0)*s});
    }
    function bar(a,b,d,e){
        box("Interface",a,b,d*s,e*s,e/2,white,86);
    }
    function dot(a,b){
        box("Endpoint",a-10*s,b-10*s,20*s,20*s,10,color,100);
    }
    function ruler(a,b,d,e){
        box("Measure",a-2*s,b-2*s,d+4*s,e+4*s,2,color,95);
        dot(a,b);dot(a+d,b+e);
    }
    // Vector numerals keep the pixel badges independent of fonts and text layers.
    function badge(a,b,value){
        var str=String(Math.round(value)),d=(str.length*20+24)*s,j,k,segments;
        var digits=["abcdef","bc","abdeg","abcdg","bcfg","acdfg","acdefg","abc","abcdefg","abcdfg"];
        var lines=[[0,0,14,3],[11,0,3,13],[11,11,3,13],[0,21,14,3],[0,11,3,13],[0,0,3,13],[0,10.5,14,3]];
        box("Pixel badge",a-d/2,b-23*s,d,46*s,16,ink,96);
        for(j=0;j<str.length;j++){
            segments=digits[Number(str.charAt(j))];
            for(k=0;k<7;k++){
                if(segments.indexOf("abcdefg".charAt(k))<0)continue;
                var v=lines[k];
                box("Pixels",a-d/2+(15+j*20+v[0])*s,b+(v[1]-12)*s,v[2]*s,v[3]*s,1,color,100);
            }
        }
    }
    function path(name,points,c,line,closed,dash){
        parts.push({name:name,points:points,closed:closed,color:c,opacity:96,line:line*s,dash:(dash||0)*s});
    }
    function reelOverlay(p){
        var a=p.rail,u=p.size/108,b=p.back,t=p.nav,v=p.avatar,z=p.account,j;
        function icon(name,px,py,points,closed){
            var vertices=[],n;
            for(n=0;n<points.length;n+=2)vertices.push([px+points[n]*u,py+points[n+1]*u]);
            path(name,vertices,white,5,closed);
        }
        icon("Back",b,t,[13,-26,-13,0,13,26],false);
        icon("Add",a,t,[-28,0,28,0],false);
        icon("Add",a,t,[0,-28,0,28],false);
        if(p.android)bar(b+82*u,t-10*u,94*u/s,20*u/s);
        else{
            bar(b+44*u,t*0.35,102*u/s,20*u/s);
            box("Battery",a-88*u,t*0.35-15*u,68*u,30*u,8,white,88,5);
            for(j=0;j<4;j++)bar(a-(164-14*j)*u,t*0.35-j*5*u,9*u/s,(12+j*5)*u/s);
        }
        icon("Like",a,p.actions[0],[0,31,-30,4,-35,-9,-32,-21,-24,-28,-13,-29,-5,-25,0,-19,5,-25,13,-29,24,-28,32,-21,35,-9,30,4],true);
        icon("Comment",a,p.actions[1],[0,-31,16,-27,27,-16,31,0,26,15,30,31,13,26,0,30,-15,26,-26,15,-30,0,-26,-15,-15,-26],true);
        icon("Repost",a,p.actions[2],[-30,6,-30,-16,-24,-22,14,-22,2,-34,14,-22,2,-10],false);
        icon("Repost",a,p.actions[2],[30,-6,30,16,24,22,-14,22,-2,34,-14,22,-2,10],false);
        icon("Share",a,p.actions[3],[-32,-25,32,-25,2,30,-7,0],true);
        icon("Share",a,p.actions[3],[-7,0,32,-25],false);
        icon("Save",a,p.actions[4],[-25,-30,25,-30,25,30,0,7,-25,30],true);
        for(j=0;j<2;j++)bar(a-29*u,p.actions[5]+j*21*u,(58-j*18)*u/s,6*u/s);
        bar(a-20*u,p.actions[0]+77*u,40*u/s,12*u/s);
        bar(v,z,108*u/s,108*u/s);
        bar(v+135*u,z+43*u,202*u/s,23*u/s);
        box("Follow",v+370*u,z+22*u,165*u,64*u,18,white,80,4);
        bar(v,p.caption-10*u,(a-v-115*u)/s,20*u/s);
    }
    box("Top",0,0,w,y,0,ink,48);
    box("Bottom",0,bottom,w,h-bottom,0,ink,48);
    box("Left",0,y,x,height,0,ink,48);
    box("Right",right,y,w-right,height,0,ink,48);
    if(phone){
        box("Controls",phone.stepX,phone.stepY,right-phone.stepX,bottom-phone.stepY,0,ink,48);
        box("Cropped",0,0,phone.crop,h,0,ink,89);
        box("Cropped",w-phone.crop,0,phone.crop,h,0,ink,89);
        outline=[[x,y],[right,y],[right,phone.stepY],[phone.stepX,phone.stepY],[phone.stepX,bottom],[x,bottom]];
        path("Contrast",outline,ink,9,true,style==="Reel"?22:0);
        path("Safe area",outline,color,4,true,style==="Reel"?22:0);
    }else{
        box("Contrast",x,y,width,height,0,ink,65,8,style==="Reel"?22:0);
        box("Safe area",x,y,width,height,0,color,100,4,style==="Reel"?22:0);
    }
    if(style==="Measure"&&width>340*s&&height>340*s){
        ruler(cx,10*s,0,Math.max(0,y-10*s));
        ruler(cx,bottom,0,Math.max(0,h-bottom-10*s));
        ruler(10*s,cy,Math.max(0,x-10*s),0);
        ruler(right,cy,Math.max(0,w-right-10*s),0);
        ruler(x,phone?y+65*s:bottom-65*s,width,0);
        if(phone){
            ruler(x,bottom-65*s,phone.stepX-x,0);
            badge((x+phone.stepX)/2,bottom-65*s,phone.stepX-x);
        }
        ruler(x+65*s,y,0,height);
        badge(cx,phone?y+65*s:bottom-65*s,width);badge(x+65*s,y+height*0.3,height);
        badge(cx,Math.max(26*s,y/2),y);badge(cx,Math.min(h-26*s,(bottom+h)/2),h-bottom);
        badge(x+62*s,cy,x);badge(right-62*s,cy,w-right);
    }else if(phone){
        reelOverlay(phone);
        if(style==="Phone"&&!phone.android){
            box("Sensor",w/2-108*s,36*s,216*s,64*s,32,ink,100);
        }
    }else if(style==="Reel"){
        bar(52*s,65*s,134,25);
        box("Camera",w-108*s,50*s,58*s,50*s,13,white,92,6);
        box("Lens",w-91*s,63*s,24*s,24*s,12,white,92,5);
        for(i=0;i<4;i++){
            box("Action",w-89*s,h-(855-i*143)*s,54*s,54*s,27,white,90,6);
            bar(w-84*s,h-(780-i*143)*s,44,10);
        }
        bar(47*s,h-292*s,76,76);bar(146*s,h-268*s,233,23);
        bar(47*s,h-173*s,662,18);bar(47*s,h-131*s,442,18);
        bar(47*s,h-64*s,295,15);
    }else if(style==="Phone"){
        box("Bezel",14*s,14*s,w-28*s,h-28*s,122,ink,100,28);
        box("Rim",28*s,28*s,w-56*s,h-56*s,108,white,80,3);
        box("Sensor",w/2-157*s,49*s,314*s,77*s,39,ink,100);
        for(i=0;i<4;i++)bar(w-(252-i*18)*s,(92-i*6)*s,12,12+i*6);
        box("Battery",w-158*s,72*s,65*s,32*s,7,white,90,5);
        bar(w-151*s,79*s,45,18);bar(w-87*s,82*s,6,12);
        bar(w/2-170*s,h-67*s,340,13);
    }
    return parts;
}
