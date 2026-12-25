// One 24-unit drawing grid for the launcher and its toolbar.
(function(){
  'use strict';
  const art={
    'Add Text Layer':['Create','Text','M4 8V4h16v4M12 4v16m-4 0h8','M10 5h4v14h-4z'],
    'Add Solid':['Create','Solid','M6 4h12q2 0 2 2v12q0 2-2 2H6q-2 0-2-2V6q0-2 2-2Z','M5 5h14v14H5z'],
    'Add Null':['Create','Null','M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5m5-3h6m-3-3v6'],
    'Add Adjustment Layer':['Create','Adjustment','M3 7h3m6 0h9M3 17h9m6 0h3M6 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0','M6 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],
    'Color Corrector':['Create','Color','M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18Zm0 0v18','M12 3a9 9 0 0 1 0 18Z'],
    'Pre-compose Selected Layers':['Create','Pre-compose','M2.5 8 12 3l9.5 5-9.5 5ZM3 12.5l9 4.7 9-4.7M3 17l9 4.5 9-4.5','M2.5 8 12 3l9.5 5-9.5 5Z'],
    'Fade In':['Animate','Fade In','M3 19h18V5L3 19Z','M11 19l10-8v8Z'],
    'Fade Out':['Animate','Fade Out','M21 19H3V5l18 14Z','M13 19 3 11v8Z'],
    'Slide In':['Animate','Slide In','M10 8V5q0-1 1-1h9v16h-9q-1 0-1-1v-3M2 12h13m-4-4 4 4-4 4','M16 5h3v14h-3z'],
    'Pop Scale':['Animate','Pop Scale','M4 11v9h9v-9ZM12 4h8v8m0-8-7 7','M4 11v9h9v-9Z'],
    'Zoom Loop':['Animate','Zoom Loop','M12 12C8 5 2 6 2 12s6 7 10 0 10-6 10 0-6 7-10 0Z'],
    'Safe Zones':['Tools','Safe Zones','M3 9V5h5m8 0h5v4m0 6v4h-5m-8 0H3v-4M7 9h10v6H7Z','M7 9h10v6H7Z'],
    'Spell Check':['Tools','Spell Check','M3 16 8 4l5 12m-8-5h6m1 6 3 3 7-8'],
    'Organize Project':['Tools','Organize','M3 8V6q0-2 2-2h5l3 3h6q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V8ZM3 10h18','M3 10h18v9H3Z'],
    'Set Work Area to Selection':['Tools','Work Area','M7 4H4v16h3M17 4h3v16h-3M8 12h8','M5 9h14v6H5Z'],
    'Social Export':['Tools','Social Export','M8 9H6q-2 0-2 2v8q0 2 2 2h12q2 0 2-2v-8q0-2-2-2h-2M12 14V2m-4 4 4-4 4 4'],
    'Master Export':['Tools','Master Export','M3 6q0-1 1-1h16q1 0 1 1v12q0 1-1 1H4q-1 0-1-1Zm7 3 5 3-5 3z','M10 9l5 3-5 3Z'],
    'Phone Preview':['Tools','Phone Preview','M8 2.5h8q2 0 2 2v15q0 2-2 2H8q-2 0-2-2v-15q0-2 2-2ZM10.5 18.5h3','M7 4h10v2H7Z'],
    'Undo Organization':['Tools','Undo Organize','M9 4 3 10l6 6m-6-6h12a5 5 0 0 1 0 10h-3'],
    'Auto Save':['Tools','Auto Save','M3 10a9 9 0 1 1 1 7M3 5v5h5m4-3v5l3 2','M12 6a6 6 0 0 1 5 9l-5-3Z'],
    'New Composition':['Create','New Comp','M3 5h18v14H3ZM8 12h8m-4-4v8']
  };
  function glyph(d){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',d);svg.appendChild(path);
    return svg;
  }
  function draw(tile,[family,label,stroke,fill]){
    const svg=glyph(stroke);
    if(fill){
      const shade=glyph(fill).firstChild;
      shade.setAttribute('fill','currentColor');shade.setAttribute('stroke','none');
      shade.setAttribute('opacity','.34');svg.prepend(shade);
    }
    tile.querySelector('.shortcut-icon').replaceChildren(svg);
    tile.dataset.family=family;
    if(tile.tagName==='BUTTON'){
      tile.querySelector('.shortcut-name').textContent=label;
      if(!tile.title&&label!==tile.dataset.tileId)tile.title=tile.dataset.tileId;
    }
  }
  // Use the actual dock dimensions after navigation and the status bar.
  const scrollArea=document.getElementById('scroll-area');
  new ResizeObserver(()=>{
    // Ignore padding from the previous workspace so returning tiles enter in their final rows.
    const width=scrollArea.clientWidth,height=scrollArea.clientHeight;
    scrollArea.style.setProperty('--quick-available',Math.floor(height)+'px');
    scrollArea.dataset.quickLayout=width>=556?'wide':width>=350?'medium':'small';
    const columns=Math.min(7,Math.max(2,Math.floor((width-32)/87)));
    scrollArea.style.setProperty('--quick-columns',columns);
    scrollArea.dataset.quickColumns=columns;
  }).observe(scrollArea);
  function attach(shell,grid,actions,defaults){
    const tiles=Array.from(grid.querySelectorAll(':scope > [data-tile-id]'));
    tiles.forEach(tile=>draw(tile,art[tile.dataset.tileId]));
    // Group related commands on first launch. Saved user arrangements take precedence.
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
    const header=element(shell,'div','quick-heading');
    element(header,'h1','quick-title','Quick Actions');
    const top=element(header,'div','quick-status');
    GoatFXAutoSave.bindStatus(control(top,'Auto save'));
    const restore=grid.querySelector('[data-tile-id="Undo Organization"]');
    const undo=control(top,'Undo');
    undo.title='Undo last organization';undo.setAttribute('aria-label',undo.title);
    undo.onclick=()=>restore.click();
    const syncUndo=()=>{undo.hidden=restore.disabled;};
    new MutationObserver(syncUndo).observe(restore,{attributes:true,attributeFilter:['disabled']});
    syncUndo();

    const create=control(header,'New Comp');
    create.className='quick-new';create.title='Create a composition with the current Comps settings';
    create.prepend(glyph('M5 12h14M12 5v14'));
    create.onclick=actions;
    const rail=element(shell,'div','quick-rail');
    const group=element(rail,'div','quick-filters');
    group.setAttribute('role','group');group.setAttribute('aria-label','Filter shortcuts');
    const body=element(shell,'div','quick-body');
    const field=element(rail,'label','quick-find');
    field.appendChild(glyph('M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15 15l5 5'));
    const search=element(field,'input','quick-search');
    search.type='search';search.placeholder='Find an action';search.setAttribute('aria-label','Search actions');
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
        // The header already provides New Comp in the default layout.
        tile.hidden=defaults&&id==='New Composition'&&!query ? true : query?!(id+' '+art[id][1]).toLowerCase().includes(query):name!=='All'&&tile.dataset.family!==name;
        if(!tile.hidden)count++;
      });
      empty.hidden=count!==0;

    }
    ['All','Create','Animate','Tools'].forEach(name=>{
      const b=control(group,name);
      b.setAttribute('aria-label','Show '+name.toLowerCase()+' shortcuts');
      b.onclick=()=>{search.value='';filter(name);GoatFXMotion.enterCollection(grid);};
    });
    search.oninput=()=>filter(current);
    filter('All');
    const modes=element(rail,'div','quick-modes');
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
    function toolbarIcon(button,d){
      button.title=button.textContent;
      button.setAttribute('aria-label',button.title);
      button.replaceChildren(glyph(d));
    }
    toolbarIcon(density,'M4 6h2m4 0h10M4 12h2m4 0h10M4 18h2m4 0h10');
    toolbarIcon(arrange,'M4 8h16m-4-4 4 4-4 4m4 4H4m4-4-4 4 4 4');
    search.onkeydown=event=>{
      if(event.key==='Escape'&&search.value){
        event.preventDefault();search.value='';filter(current);
      }
    };
  }
  // Fill the last slot in a seven-column layout without adding a draggable AE command.
  function bindEditor(grid,editor){
    editor.classList.add('quick-editor');
    if(grid.querySelectorAll(':scope > [data-tile-id]:not([hidden])').length!==20)return;
    const open=document.createElement('button');
    open.type='button';open.className='quick-customize';
    const icon=document.createElement('span'),name=document.createElement('span');
    icon.className='shortcut-icon';name.className='shortcut-name';name.textContent='Customize';
    icon.appendChild(glyph('M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM17 14v6m-3-3h6'));
    open.append(icon,name);
    open.onclick=()=>{
      editor.open=true;
      editor.querySelector('summary').focus({preventScroll:true});
      editor.scrollIntoView({block:'start'});
    };
    grid.appendChild(open);
  }
  window.GoatFXQuick={attach,bindEditor};
})();
