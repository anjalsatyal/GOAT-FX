// The original buttons own all host actions. Filtering keeps their state and saved order.
(function(){
  'use strict';
  // Back plate, foreground and inset detail in a common 40-unit view box.
  const art={
    'Add Text Layer':['Layers','M7 6h26v11H7z','M5 5h30v10h-4l-2-5h-6v20l5 1v4H12v-4l5-1V10h-6l-2 5H5z'],
    'Add Solid':['Layers','M6 11l24-5 5 24-24 5z','M10 7h19q4 0 4 4v18q0 4-4 4H10q-4 0-4-4V11q0-4 4-4','M10 11h19L10 29z'],
    'Add Null':['Layers','M7 7h26v26H7z','M3 3h8v8H3zM29 3h8v8h-8zM3 29h8v8H3zM29 29h8v8h-8zM18 13h4v5h5v4h-5v5h-4v-5h-5v-4h5z','M10 7h20M33 10v20M30 33H10M7 30V10'],
    'Add Adjustment Layer':['Layers','M4 20a16 16 0 1 0 32 0 16 16 0 1 0-32 0','M20 4a16 16 0 0 0 0 32zM20 11a9 9 0 0 1 0 18z'],
    'Color Corrector':['Layers','M7 16a10 10 0 1 0 20 0 10 10 0 1 0-20 0','M4 25a10 10 0 1 0 20 0 10 10 0 1 0-20 0','M16 25a10 10 0 1 0 20 0 10 10 0 1 0-20 0'],
    'Fade In':['Motion','M4 17h5v15H4zM13 13h5v19h-5z','M22 8h5v24h-5zM31 4h5v28h-5z'],
    'Fade Out':['Motion','M31 17h5v15h-5zM22 13h5v19h-5z','M13 8h5v24h-5zM4 4h5v28H4z'],
    'Slide In':['Motion','M2 10h14v4H2zM7 18h12v4H7zM2 26h14v4H2z','M14 17h12l-7-7 4-4 14 14-14 14-4-4 7-7H14z'],
    'Pop Scale':['Motion','M20 2l5 11 12-1-7 10 5 11-12-3-9 8-1-12-11-5 10-6z','M21 6q0 13 14 14-14 1-14 14-1-13-14-14 13-1 14-14'],
    'Zoom Loop':['Motion','M3 20a17 17 0 1 0 34 0 17 17 0 1 0-34 0','M6 16A15 15 0 0 1 30 9l4-4v12H22l4-4A10 10 0 0 0 11 17zM34 24a15 15 0 0 1-24 7l-4 4V23h12l-4 4a10 10 0 0 0 15-4z'],
    'New Composition':['Comps','M3 8h34v25H3z','M3 5h34v8H3zM18 16h4v5h5v4h-5v5h-4v-5h-5v-4h5z','M12 6l-4 6m14-6-4 6m14-6-4 6'],
    'Pre-compose Selected Layers':['Comps','M2 25l18-9 18 9-18 10z','M2 15l18-9 18 9-18 10z','M11 20l9 5 9-5'],
    'Set Work Area to Selection':['Comps','M6 12h28v16H6z','M4 6h9v4H9v20h4v4H4zM36 6h-9v4h4v20h-4v4h9zM13 18h14v4H13z'],
    'Safe Zones':['Tools','M10 6h20v28H10z','M4 4h10v4H8v6H4zM36 4H26v4h6v6h4zM4 36h10v-4H8v-6H4zM36 36H26v-4h6v-6h4z','M15 13h10v14H15z'],
    'Phone Preview':['Tools','M12 2h16q4 0 4 4v28q0 4-4 4H12q-4 0-4-4V6q0-4 4-4','M11 6h18v26H11z','M17 7h6M18 35h4M17 14l8 5-8 5z'],
    'Master Export':['Tools','M3 12h34v22H3z','M3 5h34v8H3zM16 17l11 6-11 6z','M12 6l-4 6m14-6-4 6m14-6-4 6'],
    'Social Export':['Tools','M8 10h24v26H8z','M17 26V13l-6 6-4-4L20 2l13 13-4 4-6-6v13z','M17 32h6'],
    'Spell Check':['Tools','M3 30 13 5h6l10 25h-6l-2-6H11l-2 6zM13 19h6l-3-8z','M15 28l4-4 5 5 10-12 4 4-14 16z'],
    'Organize Project':['Tools','M3 8q0-3 3-3h10l4 5h14q3 0 3 3v17H3z','M2 15h36l-3 16q0 3-4 3H9q-4 0-4-3z','M10 21h11'],
    'Undo Organization':['Tools','M9 14h15q13 0 13 12t-13 11h-8v-5h8q7 0 7-6t-7-6H9z','M3 17 17 3v11h7v6h-7v11z'],
    'Auto Save':['Tools','M5 5h23l7 7v23H5z','M11 5h15v10H11zM11 22h18v13H11z','M21 8v4M15 27h10M15 31h6']
  };
  function draw(tile,group,paths){
    const svg=tile.querySelector('.shortcut-icon svg');
    svg.setAttribute('viewBox','0 0 40 40');
    svg.textContent='';
    paths.forEach((d,i)=>{
      const p=document.createElementNS(svg.namespaceURI,'path');
      p.setAttribute('d',d);p.setAttribute('fill-rule','evenodd');
      p.setAttribute('stroke','none');
      p.setAttribute('fill',i===0?'var(--qa-shade)':'var(--qa-light)');
      if(i===2){
        p.setAttribute('stroke','var(--qa-dark)');p.setAttribute('stroke-width','2');
        p.setAttribute('fill','none');
      }
      if(tile.dataset.tileId==='Color Corrector'){
        p.setAttribute('fill',['#ff859d','#6bb6ff','#ffda7e'][i]);
        p.style.mixBlendMode='screen';
      }
      svg.appendChild(p);
    });
    tile.dataset.family=group;
  }
  function attach(header,grid){
    const tiles=Array.from(grid.querySelectorAll(':scope > [data-tile-id]'));
    tiles.forEach(tile=>{
      const spec=art[tile.dataset.tileId];
      if(spec)draw(tile,spec[0],spec.slice(1));
    });
    const group=document.createElement('div');
    group.className='quick-filters';group.setAttribute('role','group');group.setAttribute('aria-label','Filter shortcuts');
    header.appendChild(group);
    function control(parent,label){
      const b=document.createElement('button');b.type='button';b.textContent=label;
      parent.appendChild(b);return b;
    }
    function filter(name){
      Array.from(group.children).forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===name)));
      tiles.forEach(tile=>{
        tile.hidden=name!=='All'&&tile.dataset.family!==name;
      });
    }
    ['All','Layers','Motion','Comps','Tools'].forEach(name=>{
      if(name!=='All'&&!tiles.some(tile=>tile.dataset.family===name))return;
      const b=control(group,name);
      b.setAttribute('aria-label','Show '+name.toLowerCase()+' shortcuts');
      b.onclick=()=>{
        if(b.getAttribute('aria-pressed')==='true')return;
        filter(name);
        GoatFXMotion.enterCollection(grid);
      };
    });
    filter('All');
    const modes=document.createElement('div');modes.className='quick-modes';header.appendChild(modes);
    function tool(name,path){
      const b=control(modes,'');b.title=name;b.setAttribute('aria-label',name);
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
      const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',path);
      svg.appendChild(p);b.appendChild(svg);return b;
    }
    const density=tool('Compact view','M4 5h3m4 0h9M4 12h3m4 0h9M4 19h3m4 0h9');
    const key='goat-fx.quick.compact';
    function compact(on){grid.classList.toggle('quick-compact',on);density.setAttribute('aria-pressed',String(on));}
    try{compact(localStorage.getItem(key)==='1');}catch(e){compact(false);}
    density.onclick=()=>{
      const on=!grid.classList.contains('quick-compact');compact(on);
      try{localStorage.setItem(key,on?'1':'0');}catch(e){/* Session only. */}
    };
    const arrange=tool('Rearrange shortcuts','M8 3v17m-4-4 4 4 4-4M16 21V4m-4 4 4-4 4 4');
    arrange.onclick=()=>{filter('All');grid.dispatchEvent(new Event('quick-reorder'));};
  }
  window.GoatFXQuick={attach};
})();
