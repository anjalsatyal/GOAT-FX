const {host}=require('./motion-mock.cjs');
module.exports=function fixture(){
 const e=host(),c=e.project.activeItem;
 e.context.MaskMode.NONE=0;
 const src=c.layers.add(e.footage('cookie.png',{width:1080,height:1080,pixelAspect:1}));
 c.time=2;
 c.layers.precompose=([index],name,move)=>{
   if(!move)throw Error('Expected a full precomp');
   const inner=e.project.items.addComp(name,c.width,c.height,1,c.duration,c.frameRate);
   const shifted=c._layers.splice(index-1,1)[0];
   shifted.containingComp=inner;inner._layers.push(shifted);c.layers.add(inner);
   return inner;
 };
 const apply=(opts={})=>e.call('breakApply',{options:{style:'Crumble',amount:74,pieces:36,direction:'Outward',duration:1.2,force:82,gravity:18,seed:73,fade:false,...opts}});
 return {e,c,src,apply};
};
