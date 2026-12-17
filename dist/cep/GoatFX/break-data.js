// Shared source-space partitions for the sample and the native fragment masks.
var GoatFXBreakData=(function () {
    var styles=["Crumble","Glass","Tiles","Strips"];
    function random(seed) {
        return function () { seed=seed*16807%2147483647;return seed/2147483647; };
    }
    // Clip the convex cell to the side containing its seed.
    function clip(poly,x,y,dx,dy) {
        var result=[],i,a=poly[poly.length-1],b,d=(a[0]-x)*dx+(a[1]-y)*dy,e,t;
        for (i=0;i<poly.length;i++) {
            b=poly[i];e=(b[0]-x)*dx+(b[1]-y)*dy;
            if ((d<0)!==(e<0)) {
                t=d/(d-e);
                result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
            }
            if (e<=0) { result.push(b); }
            a=b;d=e;
        }
        return result;
    }
    function layout(box,count,o,seed) {
        var left=box[0],top=box[1],w=box[2]-left,h=box[3]-top;
        var rand=random(seed+7949),cells=[],points=[],i,j,x,y,poly,a,b,p,q;
        var cols=Math.max(1,Math.min(count,Math.round(Math.sqrt(count*w/h))));
        var rows=Math.max(1,Math.floor(count/cols));
        function rect(x0,y0,x1,y1) { return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]; }
        function piece(vertices) {
            var cx=0,cy=0,k;
            for (k=0;k<vertices.length;k++) { cx+=vertices[k][0];cy+=vertices[k][1]; }
            cx/=vertices.length;cy/=vertices.length;
            var angle=Math.atan2((cy-top)/h-.5,(cx-left)/w-.5)+(rand()-.5)*1.35;
            if (o.direction!=="Outward") {
                angle=({Right:0,Down:1,Left:2,Up:3})[o.direction]*Math.PI/2+(rand()-.5)*1.75;
            }
            var speed=(.06+Math.pow(rand(),1.4)*.94)*o.force/100;
            cells.push({vertices:vertices,x:cx,y:cy,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,
                delay:rand()*.38,spin:(rand()-.5)*(o.style==="Strips"?95:560),shrink:o.style==="Crumble" ? .22+rand()*.7 : .08+rand()*.4});
        }
        if (o.style==="Crumble") {
            // Cluster small chips among the larger chunks.
            for (i=0;i<count;i++) {
                if (i%4===3) {
                    a=points[i-1];
                    x=a[0]+(rand()-.5)*w/cols*.55;y=a[1]+(rand()-.5)*h/rows*.55;
                    if (x<=left || x>=left+w || y<=top || y>=top+h) { x=left+rand()*w;y=top+rand()*h; }
                } else { x=left+rand()*w;y=top+rand()*h; }
                points.push([x,y]);
            }
            for (i=0;i<count;i++) {
                a=points[i];poly=rect(left,top,left+w,top+h);
                for (j=0;j<count;j++) {
                    if (i===j) { continue; }
                    b=points[j];
                    poly=clip(poly,(a[0]+b[0])/2,(a[1]+b[1])/2,b[0]-a[0],b[1]-a[1]);
                }
                piece(poly);
            }
        } else if (o.style==="Glass") {
            // Split alternating edges to form long angular shards with no gaps.
            poly=rect(left,top,left+w,top+h);
            var triangles=[[poly[0],poly[1],poly[2]],[poly[0],poly[2],poly[3]]];
            while (triangles.length<count) {
                p=triangles.shift();
                var longest=-1,index=0;
                for (i=0;i<3;i++) {
                    a=p[i];b=p[(i+1)%3];
                    var length=Math.pow(a[0]-b[0],2)+Math.pow(a[1]-b[1],2);
                    if (length>longest) { longest=length;index=i; }
                }
                a=p[index];b=p[(index+1)%3];q=p[(index+2)%3];
                var f=.16+.68*rand(),mid=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
                triangles.push([a,mid,q],[mid,b,q]);
            }
            for (i=0;i<triangles.length;i++) { piece(triangles[i]); }
        } else {
            if (o.style==="Strips") { cols=1;rows=count; }
            for (i=0;i<rows;i++) {
                var across=Math.floor(count/rows)+(i<count%rows ? 1 : 0);
                for (j=0;j<across;j++) {
                    piece(rect(left+w*j/across,top+h*i/rows,left+w*(j+1)/across,top+h*(i+1)/rows));
                }
            }
        }
        return cells;
    }
    return {layout:layout,styles:styles};
}());
