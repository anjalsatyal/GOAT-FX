// Glass reference artwork. The buttons retain their original AE commands and IDs.
(function(){
  'use strict';
  const art={
    'Add Text Layer':["Create", "Text", "M2.5 18.5L8 5.5l5.5 13M4.8 13.5h6.4M14.5 15a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0zM21.1 11.5v7", ""],
    'Add Solid':["Create", "Solid", "M7 4h10a3 3 0 013 3v10a3 3 0 01-3 3H7a3 3 0 01-3-3V7a3 3 0 013-3z", "M7 4h10a3 3 0 013 3v10a3 3 0 01-3 3H7a3 3 0 01-3-3V7a3 3 0 013-3z"],
    'Add Null':["Create", "Null", "M3 3h4v4H3zM17 3h4v4h-4zM3 17h4v4H3zM17 17h4v4h-4zM7 5h10M7 19h10M5 7v10M19 7v10", "M9.5 12a2.5 2.5 0 1 0 5.0 0a2.5 2.5 0 1 0 -5.0 0z"],
    'Add Adjustment Layer':["Create", "Adjustment", "M3 8h9M18 8h3M3 16h3M12 16h9M12 8a3 3 0 1 0 6 0a3 3 0 1 0 -6 0zM6 16a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z", "M12 8a3 3 0 1 0 6 0a3 3 0 1 0 -6 0zM6 16a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z"],
    'Color Corrector':["Create", "Color", "M7 8.5a5 5 0 1 0 10 0a5 5 0 1 0 -10 0zM3.5 14.5a5 5 0 1 0 10 0a5 5 0 1 0 -10 0zM10.5 14.5a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z", "M7 8.5a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z"],
    'Pre-compose Selected Layers':["Create", "Pre-compose", "M12 3l8.5 4.5L12 12 3.5 7.5zM4 12l8 4.2 8-4.2M4 16.5l8 4.2 8-4.2", "M12 3l8.5 4.5L12 12 3.5 7.5z"],
    'Fade In':["Animate", "Fade In", "M3 19h18V5z", "M3 19h18V5z"],
    'Fade Out':["Animate", "Fade Out", "M21 19H3V5z", "M21 19H3V5z"],
    'Slide In':["Animate", "Slide In", "M13 5h7v14h-7zM3 12h7M7 9l3 3-3 3", "M13 5h7v14h-7z"],
    'Pop Scale':["Animate", "Pop Scale", "M8 8h8v8H8zM3 7V3h4M17 3h4v4M21 17v4h-4M7 21H3v-4", "M8 8h8v8H8z"],
    'Zoom Loop':["Animate", "Zoom Loop", "", "", "M1.00 13.35C1.00 9.60 3.50 6.93 7.06 6.93C11.34 6.93 13.48 10.67 15.98 13.52C17.40 13.52 18.83 12.21 20.43 12.28C22.04 12.35 23.00 13.17 23.00 13.88C23.00 15.31 20.25 17.27 17.40 17.27C14.91 17.27 12.77 15.49 11.70 15.13C9.91 15.66 8.13 15.84 5.99 15.66C3.14 15.49 1.00 14.77 1.00 13.35ZM3.67 12.63C3.85 11.39 5.10 9.71 7.24 9.60C9.74 9.60 11.70 12.46 13.30 14.42C10.63 14.67 7.77 14.67 5.99 14.31C4.39 13.99 3.60 13.52 3.67 12.63ZM15.98 14.67C17.22 13.88 19.18 13.10 20.54 13.17C21.50 13.24 21.86 13.70 21.61 14.24C21.15 15.13 19.54 15.95 18.12 15.84C17.22 15.66 16.51 15.13 15.98 14.67Z", "M1.00 13.35C1.00 9.60 3.50 6.93 7.06 6.93C11.34 6.93 13.48 10.67 16.33 13.88C17.76 15.49 19.54 16.09 21.15 15.66C20.25 16.73 18.83 17.27 17.40 17.27C14.91 17.27 13.66 14.95 13.30 14.42C11.70 12.46 9.74 9.60 7.24 9.60C5.10 9.71 3.85 11.39 3.67 12.63C3.60 13.52 4.39 13.99 5.99 14.31C3.14 14.52 1.00 14.42 1.00 13.35Z"],
    'Safe Zones':["Tools", "Safe Zones", "M7 2.5h10a2 2 0 012 2v15a2 2 0 01-2 2H7a2 2 0 01-2-2v-15a2 2 0 012-2zM8 6h8v12H8z", "M8 6h8v12H8z"],
    'Spell Check':["Tools", "Spell Check", "M3 16L8 5l5 11M5 12h6M13 17l3 3 6-7", "M8 5l3 7H5z"],
    'Organize Project':["Tools", "Organize", "M3 7a2 2 0 012-2h4l2 2.5h8a2 2 0 012 2V17a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 11h18", "M3 11h18v6a2 2 0 01-2 2H5a2 2 0 01-2-2z"],
    'Set Work Area to Selection':['Tools','Work Area','M7 4H3V20H7M17 4H21V20H17M7 12H17','M5 9H19V15H5Z'],
    'Social Export':['Tools','Social Export','M3 14V20H21V14M12 15V3M6 9L12 3L18 9'],
    'Master Export':['Tools','Master Export','M3 5H21V19H3ZM10 9L15 12L10 15Z','M10 9L15 12L10 15Z'],
    'Phone Preview':['Tools','Phone Preview','M7 2H17Q19 2 19 4V20Q19 22 17 22H7Q5 22 5 20V4Q5 2 7 2ZM10 18H14','M7 5H17V16H7Z'],
    'Undo Organization':['Tools','Undo Organize','M9 3L3 9L9 15M3 9H15Q21 9 21 15T15 21H10'],
    'Auto Save':['Tools','Auto Save','M3 3H17L21 7V21H3ZM8 3V9H16V3M8 21V15H16V21','M8 3H16V9H8Z'],
    'New Composition':['Create','New Comp','M3 4H21V20H3ZM12 8V16M8 12H16']
  };
  function draw(tile,[family,label,stroke,fill,loop,band]){
    const svg=tile.querySelector('.shortcut-icon svg');
    svg.textContent='';
    svg.setAttribute('stroke-width','1.4');
    function path(d,opacity){
      if(!d)return;
      const p=document.createElementNS(svg.namespaceURI,'path');
      p.setAttribute('d',d);
      if(opacity){
        p.setAttribute('stroke','none');p.setAttribute('fill','currentColor');
        p.setAttribute('fill-opacity',opacity);p.setAttribute('fill-rule','evenodd');
      }
      svg.appendChild(p);
    }
    path(fill,.26);path(stroke);path(loop,.5);path(band,1);
    tile.dataset.family=family;
    if(tile.tagName==='BUTTON'){
      tile.querySelector('.shortcut-name').textContent=label;
      if(!tile.title&&label!==tile.dataset.tileId)tile.title=tile.dataset.tileId;
    }
  }
  // Keep the footer action in reach as the dock or the global toolbar changes size.
  const scrollArea=document.getElementById('scroll-area');
  new ResizeObserver(entries=>{
    const {width,height}=entries[0].contentRect;
    scrollArea.style.setProperty('--quick-available',Math.floor(height)+'px');
    // Measure the usable workspace after navigation and the status bar take their space.
    scrollArea.dataset.quickLayout=width>=525?'wide':height<640?'short':'tall';
  }).observe(scrollArea);
  function attach(shell,grid,actions,defaults){
    const tiles=Array.from(grid.querySelectorAll(':scope > [data-tile-id]'));
    tiles.forEach(tile=>draw(tile,art[tile.dataset.tileId]));
    // Match the reference on first launch. Saved user arrangements take precedence.
    if(defaults){
      const ordered=Object.keys(art);
      tiles.sort((a,b)=>ordered.indexOf(a.dataset.tileId)-ordered.indexOf(b.dataset.tileId));
      tiles.forEach(tile=>grid.appendChild(tile));
    }
    function element(parent,tag,cls,text){
      const n=document.createElement(tag);n.className=cls;
      if(text)n.textContent=text;
      parent.appendChild(n);return n;
    }
    function control(parent,label){
      const b=element(parent,'button','',label);b.type='button';return b;
    }
    const top=element(shell,'div','quick-status');
    GoatFXAutoSave.bindStatus(control(top,'Auto save'));
    const restore=grid.querySelector('[data-tile-id="Undo Organization"]');
    const undo=control(top,'Undo');
    undo.title='Undo last organization';undo.setAttribute('aria-label',undo.title);
    undo.onclick=()=>restore.click();
    const syncUndo=()=>{undo.hidden=restore.disabled;};
    new MutationObserver(syncUndo).observe(restore,{attributes:true,attributeFilter:['disabled']});
    syncUndo();

    const group=element(shell,'div','quick-filters');
    group.setAttribute('role','group');group.setAttribute('aria-label','Filter shortcuts');
    const body=element(shell,'div','quick-body');
    const search=element(body,'input','quick-search');
    search.type='search';search.placeholder='Search';search.setAttribute('aria-label','Search actions');
    body.appendChild(grid);
    const empty=element(body,'p','quick-empty','No action matches that search.');
    empty.hidden=true;
    let current='All';
    function filter(name){
      const query=search.value.trim().toLowerCase();
      current=name;
      Array.from(group.children).forEach(b=>b.setAttribute('aria-pressed',String(!query&&b.textContent===name)));
      grid.classList.toggle('quick-all',name==='All'&&!query);
      let count=0;
      tiles.forEach(tile=>{
        const id=tile.dataset.tileId;
        // The fixed footer already provides New Comp in the default layout.
        tile.hidden=defaults&&id==='New Composition'&&!query ? true : query?!(id+' '+art[id][1]).toLowerCase().includes(query):name!=='All'&&tile.dataset.family!==name;
        if(!tile.hidden)count++;
      });
      empty.hidden=count!==0;
      body.scrollTop=0;
    }
    ['All','Create','Animate'].forEach(name=>{
      const b=control(group,name);
      b.setAttribute('aria-label','Show '+name.toLowerCase()+' shortcuts');
      b.onclick=()=>{search.value='';filter(name);GoatFXMotion.enterCollection(grid);};
    });
    search.oninput=()=>filter(current);
    filter('All');
    const create=control(shell,'New Comp');
    create.className='quick-new';create.title='Create a composition with the current Comps settings';
    create.onclick=actions;
    const modes=element(shell.parentNode,'div','quick-modes');
    const density=control(modes,'Compact view');
    const key='goat-fx.quick.compact';
    function compact(on){
      grid.classList.toggle('quick-compact',on);
      density.setAttribute('aria-pressed',String(on));
    }
    try{compact(localStorage.getItem(key)==='1');}catch(e){compact(false);}
    density.onclick=()=>{
      const on=!grid.classList.contains('quick-compact');compact(on);
      try{localStorage.setItem(key,on?'1':'0');}catch(e){/* Session only. */}
    };
    const arrange=control(modes,'Rearrange shortcuts');
    arrange.onclick=()=>{
      search.value='';filter('All');grid.dispatchEvent(new Event('quick-reorder'));
      body.scrollIntoView({block:'nearest'});
    };
    shell.after(modes);
  }
  window.GoatFXQuick={attach};
})();
