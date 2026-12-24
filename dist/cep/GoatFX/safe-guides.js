// Shared drawing coordinates for the CEP thumbnails and the AE shape layer.
function safeGuideParts(w,h,r,style) {
    var parts=[],s=Math.min(w/1080,h/1920),x=r[0],y=r[1],right=r[2],bottom=r[3];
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
    box("Top",0,0,w,y,0,ink,48);
    box("Bottom",0,bottom,w,h-bottom,0,ink,48);
    box("Left",0,y,x,height,0,ink,48);
    box("Right",right,y,w-right,height,0,ink,48);
    box("Contrast",x,y,width,height,0,ink,65,8,style==="Reel"?22:0);
    box("Safe area",x,y,width,height,0,color,100,4,style==="Reel"?22:0);
    if(style==="Measure"&&width>340*s&&height>340*s){
        ruler(cx,10*s,0,Math.max(0,y-10*s));
        ruler(cx,bottom,0,Math.max(0,h-bottom-10*s));
        ruler(10*s,cy,Math.max(0,x-10*s),0);
        ruler(right,cy,Math.max(0,w-right-10*s),0);
        ruler(x,bottom-65*s,width,0);
        ruler(x+65*s,y,0,height);
        badge(cx,bottom-65*s,width);badge(x+65*s,y+height*0.3,height);
        badge(cx,Math.max(26*s,y/2),y);badge(cx,Math.min(h-26*s,(bottom+h)/2),h-bottom);
        badge(x+62*s,cy,x);badge(right-62*s,cy,w-right);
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
