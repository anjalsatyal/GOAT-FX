// The original buttons own all host actions. Filtering keeps their state and saved order.
(function(){
  'use strict';
  // Draw the relief in a 48-unit square. Paint order runs from back to front.
  const art={
    'Add Text Layer':['Layers',
      ['M7 7H41V18H38Q37 11 32 11H28V35Q28 39 34 39V42H14V39Q20 39 20 35V11H16Q11 11 10 18H7Z','ivory']],
    'Add Solid':['Layers',
      ['M8 9H40Q42 9 42 12V38Q42 41 39 41H9Q6 41 6 38V12Q6 9 8 9','steel'],
      ['M9 6H39Q42 6 42 9V35Q42 38 39 38H9Q6 38 6 35V9Q6 6 9 6','pearl']],
    'Add Null':['Layers',
      ['M9 9H39V39H9Z','line',2],['M5 5H13V13H5ZM35 5H43V13H35ZM5 35H13V43H5ZM35 35H43V43H35Z','pearl'],
      ['M24 17V31M17 24H31','line',2.6]],
    'Add Adjustment Layer':['Layers',
      ['M24 4A20 20 0 1 1 23.99 4Z','steel'],['M24 4A20 20 0 0 0 24 44Z','ivory'],
      ['M24 13A11 11 0 0 0 24 35Z','steel'],['M24 13A11 11 0 0 1 24 35Z','pearl']],
    'Color Corrector':['Layers',
      ['M24 4A13 13 0 1 1 23.99 4Z','ivory'],['M16 17A13 13 0 1 1 15.99 17Z','pearl'],
      ['M32 17A13 13 0 1 1 31.99 17Z','steel'],['M24 20Q34 30 24 40Q14 30 24 20','glass']],
    'Fade In':['Motion',
      ['M7 26V38M18 20V38','muted',6],['M29 14V38M40 8V38','line',6]],
    'Fade Out':['Motion',
      ['M41 26V38M30 20V38','muted',6],['M19 14V38M8 8V38','line',6]],
    'Slide In':['Motion',
      ['M5 15H17M9 24H20M5 33H17','muted',4],['M17 21H32L23 12L27 8L43 24L27 40L23 36L32 27H17Z','pearl']],
    'Pop Scale':['Motion',
      ['M22 4Q24 4 24 8Q26 20 39 22Q44 23 39 25Q26 27 24 40Q22 46 20 40Q18 27 5 25Q0 23 5 22Q18 20 20 8Q20 4 22 4','ivory'],
      ['M37 3Q38 10 45 11Q38 12 37 19Q36 12 29 11Q36 10 37 3','pearl']],
    'Zoom Loop':['Motion',
      ['M7 20A18 18 0 0 1 37 12L42 7V21H28L33 16A12 12 0 0 0 13 21Z','pearl'],
      ['M41 28A18 18 0 0 1 11 36L6 41V27H20L15 32A12 12 0 0 0 35 27Z','steel']],
    'New Composition':['Comps',
      ['M5 14H43V37Q43 41 39 41H9Q5 41 5 37Z','steel'],['M5 7H43V16H5Z','pearl'],
      ['M15 7L10 16M27 7L22 16M39 7L34 16','ink',3],['M24 21V35M17 28H31','line',3.4]],
    'Pre-compose Selected Layers':['Comps',
      ['M3 31L24 21L45 31L24 42Z','steel'],['M3 23L24 13L45 23L24 34Z','glass'],['M3 15L24 5L45 15L24 26Z','pearl']],
    'Set Work Area to Selection':['Comps',
      ['M7 14H41V34H7Z','steel'],['M15 8H7V40H15M33 8H41V40H33','line',4],['M16 24H32','line',3]],
    'Safe Zones':['Tools',
      ['M13 5H35V43H13Z','steel'],['M15 5H7V14M33 5H41V14M7 34V43H15M41 34V43H33','line',3],['M18 14H30V34H18Z','line',1.8]],
    'Phone Preview':['Tools',
      ['M15 3H33Q38 3 38 8V40Q38 45 33 45H15Q10 45 10 40V8Q10 3 15 3','pearl'],
      ['M16 6H32Q35 6 35 9V39Q35 42 32 42H16Q13 42 13 39V9Q13 6 16 6','steel'],
      ['M20 17L31 24L20 31Z','ivory'],['M21 9H27','ink',2],['M21 39H27','line',1.4]],
    'Master Export':['Tools',
      ['M5 15H43V37Q43 41 39 41H9Q5 41 5 37Z','steel'],['M4 9L41 4L42 12L5 17Z','pearl'],
      ['M15 8L11 16M26 6L22 14M37 5L33 13','ink',3],['M20 21L32 28L20 35Z','ivory']],
    'Social Export':['Tools',
      ['M7 24V35Q7 41 13 41H35Q41 41 41 35V24','muted',5],
      ['M21 31V15L14 22L10 18L24 4L38 18L34 22L27 15V31Z','pearl']],
    'Spell Check':['Tools',
      ['M4 33L14 6H21L31 33H25L23 27H12L10 33ZM14 22H21L17.5 12Z','pearl'],
      ['M21 35L27 41L43 23','line',5]],
    'Organize Project':['Tools',
      ['M4 12Q4 7 9 7H39Q44 7 44 12V36H4Z','steel'],
      ['M19 8L40 12Q43 13 42 16L38 36L14 32Z','pearl'],
      ['M7 10Q6 7 9 6L27 2Q30 1 31 4L38 31L13 37Z','paper'],
      ['M11 11L27 7M13 15L29 11M14 19L27 16','muted',1.5],
      ['M2 20Q1 15 6 15H19Q22 15 24 18L26 21H42Q47 21 46 26L44 38Q43 42 39 42H9Q4 42 4 38Z','glass']],
    'Undo Organization':['Tools',
      ['M14 16H31Q44 16 44 29Q44 41 30 41H20V35H30Q38 35 38 29Q38 22 31 22H14Z','steel'],
      ['M4 19L21 4V34Z','pearl']],
    'Auto Save':['Tools',
      ['M9 5H33L43 15V40Q43 43 40 43H8Q5 43 5 40V9Q5 5 9 5','steel'],
      ['M12 5H31V17H12ZM12 43V26H36V43Z','pearl'],['M26 8V14M17 31H31M17 36H27','ink',2]]
  };
  const finishes={
    ivory:['#fff5e3','#e7d9c8','#a59b92'],pearl:['#faf9f7','#d6d6db','#8c8d98'],
    steel:['#aaaab3','#656671','#303039'],glass:['#b9b8cf','#797886','#302f3a'],
    paper:['#ffffff','#eceaf7','#c3c0d5']
  };
  let serial=0;
  function draw(tile,group,layers){
    const svg=tile.querySelector('.shortcut-icon svg'),id='qa-metal-'+serial+++'-';
    function add(parent,tag,attrs){
      const node=document.createElementNS(svg.namespaceURI,tag);
      Object.keys(attrs).forEach(key=>node.setAttribute(key,attrs[key]));
      parent.appendChild(node);
      return node;
    }
    svg.setAttribute('viewBox','0 0 48 48');
    svg.textContent='';
    tile.dataset.family=group;
    const defs=add(svg,'defs',{}),paints={line:'#e3e1df',muted:'#888894',ink:'#393941'};
    layers.forEach(([d,finish,width])=>{
      if(!paints[finish]){
        const gradient=add(defs,'linearGradient',{id:id+finish,x1:'82%',y1:'0%',x2:'22%',y2:'100%'});
        finishes[finish].forEach((color,i)=>add(gradient,'stop',{offset:[0,.52,1][i],'stop-color':color}));
        paints[finish]='url(#'+id+finish+')';
      }
      const path=add(svg,'path',{d,fill:width?'none':paints[finish],stroke:width?paints[finish]:'#ffffff',
        'stroke-width':width||.6,'stroke-opacity':width?1:.33,'fill-rule':'evenodd'});
      if(finish==='glass')path.setAttribute('opacity','.91');
    });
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
