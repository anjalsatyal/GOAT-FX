// The original buttons own all host actions. Filtering keeps their state and saved order.
(function(){
  'use strict';
  // Symbols sit inside the lower recess of the same continuous-corner shell.
  const art={
    'Add Text Layer':['Layers','M3 7V3H21V7M12 3V21M8 21H16'],
    'Add Solid':['Layers','M3 3H21V21H3Z'],
    'Add Null':['Layers','M3 8V3H8M16 3H21V8M21 16V21H16M8 21H3V16M8 12H16M12 8V16'],
    'Add Adjustment Layer':['Layers','M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2ZM12 2V22'],
    'Color Corrector':['Layers','M2 6H22M2 18H22M8 2V10M16 14V22'],
    'Fade In':['Motion','M3 21V17M9 21V12M15 21V7M21 21V2'],
    'Fade Out':['Motion','M3 21V2M9 21V7M15 21V12M21 21V17'],
    'Slide In':['Motion','M1 12H21M12 3L21 12L12 21'],
    'Pop Scale':['Motion','M12 0V24M0 12H24M4 4L20 20M4 20L20 4'],
    'Zoom Loop':['Motion','M2 10A10 10 0 0 1 20 6L22 9M22 2V9H15M22 14A10 10 0 0 1 4 18L2 15M2 22V15H9'],
    'New Composition':['Comps','M2 3H22V21H2ZM12 7V17M7 12H17'],
    'Pre-compose Selected Layers':['Comps','M1 8L12 2L23 8L12 14ZM1 15L12 21L23 15'],
    'Set Work Area to Selection':['Comps','M8 2H3V22H8M16 2H21V22H16M7 12H17'],
    'Safe Zones':['Tools','M2 8V2H8M16 2H22V8M22 16V22H16M8 22H2V16M8 8H16V16H8Z'],
    'Phone Preview':['Tools','M7 2H17Q19 2 19 4V20Q19 22 17 22H7Q5 22 5 20V4Q5 2 7 2ZM10 18H14'],
    'Master Export':['Tools','M4 3L18 12L4 21'],
    'Social Export':['Tools','M2 15V21H22V15M12 16V2M5 9L12 2L19 9'],
    'Spell Check':['Tools','M2 12L9 19L22 4'],
    'Organize Project':['Tools','M2 4H9L12 7H22V20H2ZM2 10H22'],
    'Undo Organization':['Tools','M9 2L2 9L9 16M3 9H16Q22 9 22 15T16 21H10'],
    'Auto Save':['Tools','M3 3H17L21 7V21H3ZM8 3V9H16V3M8 21V15H16V21']
  };
  let serial=0;
  function draw(tile,group,path){
    const svg=tile.querySelector('.shortcut-icon svg'),id='qa-key-'+serial+++'-';
    function add(parent,tag,attrs){
      const node=document.createElementNS(svg.namespaceURI,tag);
      Object.keys(attrs).forEach(key=>node.setAttribute(key,attrs[key]));
      parent.appendChild(node);
      return node;
    }
    svg.setAttribute('viewBox','0 0 100 100');
    svg.textContent='';
    tile.dataset.family=group;
    const defs=add(svg,'defs',{});
    function paint(name,coords,stops){
      const g=add(defs,coords.r?'radialGradient':'linearGradient',{id:id+name,...coords});
      stops.forEach(([offset,color])=>add(g,'stop',{offset,'stop-color':color}));
      return 'url(#'+id+name+')';
    }
    const rim=paint('rim',{x1:'0%',y1:'0%',x2:'83%',y2:'100%'},
      [[0,'#96969b'],[.24,'#77777d'],[.54,'#2b2b30'],[.76,'#1d1d21'],[1,'#89898f']]);
    const face=paint('face',{cx:'.82',cy:'.14',r:'1.16'},
      [[0,'#404145'],[.29,'#3c3d41'],[.62,'#2b2c30'],[1,'#16161b']]);
    const edge=paint('edge',{x1:'0%',y1:'0%',x2:'80%',y2:'100%'},
      [[0,'#85858b'],[.25,'#38383e'],[.65,'#17171a'],[1,'#56565e']]);
    const inset=paint('inset',{cx:'.84',cy:'.16',r:'.98'},
      [[0,'#202024'],[.72,'#19191c'],[1,'#111114']]);
    add(svg,'path',{d:'M34 1H66C78 1 83 2 90 9S99 23 99 34V66C99 78 98 83 91 90S77 99 66 99H34C22 99 17 98 10 91S1 77 1 66V34C1 22 2 17 9 10S23 1 34 1Z',
      fill:face,stroke:rim,'stroke-width':1.35});
    add(svg,'rect',{x:10,y:51,width:80,height:39,rx:16,fill:inset,stroke:edge,'stroke-width':.42});
    const mark=add(svg,'g',{class:'quick-mark',fill:'none',stroke:'currentColor','stroke-linecap':'butt','stroke-linejoin':'miter'});
    add(mark,'path',{d:path,transform:'translate(21 59) scale(.94)','stroke-width':3});
    add(mark,'path',{d:'M49 80H71','stroke-width':3.8});
  }
  function attach(header,grid){
    const tiles=Array.from(grid.querySelectorAll(':scope > [data-tile-id]'));
    tiles.forEach(tile=>{
      const spec=art[tile.dataset.tileId];
      if(spec)draw(tile,spec[0],spec[1]);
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
    const shortNames={
      'Add Adjustment Layer':'Adjustment Layer',
      'Pre-compose Selected Layers':'Pre-compose',
      'Set Work Area to Selection':'Set Work Area'
    };
    function compact(on){
      grid.classList.toggle('quick-compact',on);
      density.setAttribute('aria-pressed',String(on));
      tiles.forEach(tile=>{
        const name=tile.dataset.tileId;
        if(!shortNames[name])return;
        tile.title=name;
        tile.querySelector('.shortcut-name').textContent=on?name:shortNames[name];
      });
    }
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
