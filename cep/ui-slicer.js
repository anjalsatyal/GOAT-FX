(function () {
  'use strict';
  function area(b){return (b[2]-b[0])*(b[3]-b[1]);}
  function contains(b,x,y){return b[0]<=x && b[1]<=y && x<b[2] && y<b[3];}
  function encloses(a,b){return a[0]<=b[0] && a[1]<=b[1] && a[2]>=b[2] && a[3]>=b[3];}

  // Connected edges isolate controls even when their colors match elsewhere in the image.
  function detect(data,w,h,threshold,group) {
    var edges=new Uint8Array(w*h), queue=new Int32Array(w*h), components=[];
    function contrast(i,j) {
      return Math.max(Math.abs(data[i]-data[j]),Math.abs(data[i+1]-data[j+1]),
        Math.abs(data[i+2]-data[j+2]),Math.abs(data[i+3]-data[j+3]));
    }
    for(var y=0;y<h;y++)for(var x=0;x<w;x++){
      var k=y*w+x, p=k*4;
      if ((x && contrast(p,p-4)>=threshold)||(y && contrast(p,p-4*w)>=threshold)) edges[k]=1;
    }
    for(var n=0;n<edges.length;n++){
      if(!edges[n])continue;
      var head=0,tail=1,left=w,top=h,right=0,bottom=0;
      edges[n]=0;queue[0]=n;
      while(head<tail){
        var index=queue[head++],cx=index%w,cy=Math.floor(index/w);
        left=Math.min(left,cx);right=Math.max(right,cx);top=Math.min(top,cy);bottom=Math.max(bottom,cy);
        for(var v=Math.max(0,cy-1);v<=Math.min(h-1,cy+1);v++){
          for(var u=Math.max(0,cx-1);u<=Math.min(w-1,cx+1);u++){
            var next=v*w+u;
            if(edges[next]){edges[next]=0;queue[tail++]=next;}
          }
        }
      }
      if(tail<5 || (right-left)*(bottom-top)>.94*w*h)continue;
      components.push([left,top,Math.min(w,right+1),Math.min(h,bottom+1)]);
    }
    // Bound work on photographs and textured backgrounds.
    components.sort(function(a,b){return area(b)-area(a);});
    var rows=[];
    components.slice(0,4000).sort(function(a,b){return a[0]-b[0];}).forEach(function(b){
      var height=b[3]-b[1], best=null, distance=Infinity;
      for(var i=rows.length-1;i>=0;i--){
        var a=rows[i], gap=b[0]-a[2], ah=a[3]-a[1], small=Math.min(ah,height);
        if(gap < -1 || gap>Math.min(22,small*.66) || gap>=distance)continue;
        if(Math.max(ah,height)>small*2.1 || Math.min(a[3],b[3])-Math.max(a[1],b[1])<small*.66)continue;
        if(height>44 || (gap>3 && b[2]-b[0]>height*1.6))continue;
        best=a;distance=gap;
      }
      if(best){best[1]=Math.min(best[1],b[1]);best[2]=b[2];best[3]=Math.max(best[3],b[3]);}
      else rows.push(b);
    });
    // Shallow contrast often breaks a rounded control into two parallel edges.
    // Rejoin aligned pairs before discarding isolated one-pixel separators.
    rows.forEach(function(a){
      if(a[3]===a[1] || a[3]-a[1]>4 || a[2]-a[0]<40)return;
      var match=null;
      rows.forEach(function(b){
        var gap=b[1]-a[3];
        if(b[3]===b[1] || b[3]-b[1]>4 || gap<10 || gap>Math.min(110,h*.12) ||
            Math.abs(a[0]-b[0])>5 || Math.abs(a[2]-b[2])>5)return;
        if(!match||b[1]<match[1])match=b;
      });
      if(match){
        var pad=Math.min(14,Math.round((match[3]-a[1])*.3));
        a[0]=Math.max(0,a[0]-pad);a[2]=Math.min(w,a[2]+pad);a[3]=match[3];
        match[3]=match[1];
      }
    });
    var boxes=[];
    rows.sort(function(a,b){return area(b)-area(a);}).forEach(function(b){
      if(area(b)<64 || b[2]-b[0]<4 || b[3]-b[1]<4 || boxes.length>=200)return;
      if(boxes.some(function(a){
        if(!encloses(a,b))return false;
        return area(b)>.80*area(a) || (group && a[3]-a[1]<=Math.max(52,h*.11) && a[2]-a[0]<w*.86);
      }))return;
      boxes.push(b);
    });
    return boxes;
  }

  function build(parent,run){
    var card=document.createElement('section');
    card.className='surface ui-slicer';
    card.innerHTML='<h3>UI Slicer</h3><p class="muted">Select a PNG, JPEG, WebP or BMP screenshot in the timeline. Detection runs locally.</p>'+
      '<button class="scan-source">Scan screenshot</button><p class="muted slice-count" role="status"></p>'+
      '<div class="slice-review" hidden><canvas aria-label="Detected screenshot regions"></canvas>'+
      '<p class="muted">Click a box to toggle it. Drag to add a box. Rescanning or changing detection resets boxes.</p>'+
      '<div class="slice-actions"><button>All</button><button>None</button><button>Undo box</button></div>'+
      '<label class="field">Sensitivity<input type="range" min="1" max="60" value="51"></label>'+
      '<label class="check"><input type="checkbox" class="slice-group" checked>Group labels with controls</label>'+
      '<label class="check"><input type="checkbox" class="slice-bg" checked>Keep remaining background</label>'+
      '<button class="primary">Create masked layers</button></div>';
    parent.appendChild(card);
    var get=function(s){return card.querySelector(s);}, scan=get('.scan-source'),review=get('.slice-review'), status=get('.slice-count');
    var canvas=get('canvas'),ctx=canvas.getContext('2d'),image=document.createElement('canvas'),source=image.getContext('2d');
    var apply=get('.primary'),range=get('[type=range]'),group=get('.slice-group'),buttons=card.querySelectorAll('.slice-actions button');
    var info,pixels,boxes=[],origin=null,manual=[];
    function paint(draft){
      ctx.drawImage(image,0,0);
      ctx.lineWidth=Math.max(1,canvas.width/Math.max(1,canvas.clientWidth)*1.3);
      boxes.forEach(function(b){
        ctx.strokeStyle=b.off?'#acb4c470':'#61edc6';
        ctx.strokeRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);
      });
      if(draft){ctx.strokeStyle='#fff';ctx.strokeRect(draft[0],draft[1],draft[2]-draft[0],draft[3]-draft[1]);}
      var count=boxes.filter(function(b){return !b.off;}).length;
      status.textContent=count+' of '+boxes.length+' selected'+(boxes.length===200?' · 200 box limit':'');
      apply.disabled=!count;buttons[2].disabled=!manual.length;
    }
    function update(){
      if(!pixels)return;
      boxes=detect(pixels,image.width,image.height,61-Number(range.value),group.checked);
      manual=[];paint();
    }
    range.onchange=group.onchange=update;
    buttons[0].onclick=buttons[1].onclick=function(){var off=this===buttons[1];boxes.forEach(function(b){b.off=off;});paint();};
    buttons[2].onclick=function(){if(manual.length){boxes.pop();var removed=manual.pop();if(removed)boxes.splice(removed.index,0,removed.box);paint();}};
    function point(e){
      var rect=canvas.getBoundingClientRect();
      return [Math.round(Math.min(1,Math.max(0,(e.clientX-rect.left)/rect.width))*canvas.width),
        Math.round(Math.min(1,Math.max(0,(e.clientY-rect.top)/rect.height))*canvas.height)];
    }
    function bounds(end){return [Math.min(origin[0],end[0]),Math.min(origin[1],end[1]),Math.max(origin[0],end[0]),Math.max(origin[1],end[1])];}
    canvas.onpointerdown=function(e){origin=point(e);canvas.setPointerCapture(e.pointerId);};
    canvas.onpointermove=function(e){if(origin)paint(bounds(point(e)));};
    canvas.onpointercancel=function(){origin=null;paint();};
    canvas.onpointerup=function(e){
      if(!origin)return;
      var b=bounds(point(e));
      if(b[2]-b[0]>=3 && b[3]-b[1]>=3){
        if(boxes.length<200){boxes.push(b);manual.push(null);}
        else {var free=boxes.findIndex(function(a){return a.off;});if(free>=0){manual.push({index:free,box:boxes.splice(free,1)[0]});boxes.push(b);}}
      }else{
        var hit=boxes.filter(function(a){return contains(a,origin[0],origin[1]);}).sort(function(a,b){return area(a)-area(b);})[0];
        if(hit)hit.off=!hit.off;
      }
      origin=null;paint();
    };
    scan.onclick=async function(){
      scan.disabled=true;review.hidden=true;status.textContent='';pixels=null;
      try{
        info=await run('uiSliceSource',{},'Screenshot selected.');
        if(!info)return;
        status.textContent='Finding UI elements…';
        var fs=window.cep_node.require('fs'),img=new Image();
        var bytes=await new Promise(function(resolve,reject){
          fs.readFile(info.path,function(err,data){if(err)reject(err);else resolve(data);});
        });
        var type=info.path.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg');
        img.src='data:image/'+type+';base64,'+bytes.toString('base64');
        await img.decode();
        if(img.naturalWidth!==info.width||img.naturalHeight!==info.height)throw Error('Image size changed. Reload the footage and scan again.');
        var scale=Math.min(1,2048/Math.max(info.width,info.height));
        canvas.width=image.width=Math.max(1,Math.round(info.width*scale));
        canvas.height=image.height=Math.max(1,Math.round(info.height*scale));
        source.drawImage(img,0,0,image.width,image.height);
        pixels=source.getImageData(0,0,image.width,image.height).data;
        review.hidden=false;update();
      }catch(err){status.textContent='Cannot read screenshot. '+err.message;}
      finally{scan.disabled=false;}
    };
    apply.onclick=async function(){
      var regions=boxes.filter(function(b){return !b.off;}).map(function(b){
        return b.map(function(v,i){return Math.round(v*(i%2?info.height/image.height:info.width/image.width));});
      });
      var result=await run('uiSliceApply',{token:info.token,boxes:regions,background:get('.slice-bg').checked});
      if(result){review.hidden=true;status.textContent=result.message;}
    };
  }
  window.GoatFXSlicer={build:build,detect:detect};
}());
