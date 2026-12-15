const {host}=require('./motion-mock.cjs');
module.exports=function fixture(){
 const e=host(),c=e.project.activeItem;
 e.context.MaskMode.SUBTRACT=2;
 const src=c.layers.add(e.footage('panel.png',{width:480,height:800,pixelAspect:1,mainSource:{isStill:true},file:{name:'panel.png',exists:true,fsName:'/test/panel.png'}}));
 const copy=src.duplicate.bind(src);
 src.duplicate=()=>Object.assign(copy(),{source:src.source,enabled:true});
 const token=e.call('uiSliceSource').value?.token;
 const apply=(boxes,opts={})=>e.call('uiSliceApply',{token,boxes,background:true,...opts});
 return {src,e,c,apply,token};
};
