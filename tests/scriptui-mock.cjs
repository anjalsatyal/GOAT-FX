class Control {
  constructor(type,text){if(type==='panel')this.notify=undefined;if(['group','panel','tab','tabbedpanel','palette','dialog'].includes(type))this.removeAll=undefined;this.type=type;this.text=typeof text==='string'?text:'';if(['group','panel','tab','tabbedpanel','palette','dialog'].includes(type))this.children=[];this.items=[];this.value=false;this.visible=true;this.size={width:44,height:38};this.preferredSize={};this.maximumSize={};this.minimumSize={};this.graphics={font:{name:'Host'},BrushType:{SOLID_COLOR:0},PenType:{SOLID_COLOR:0},newPen(type,color){return {color};},measureString(text,font){return [text.length*(font.size||20)*0.6,20];},drawString(text,pen,x,y){if(!Number.isFinite(x)||!Number.isFinite(y))throw Error("Nonfinite drawing");},newBrush(){return {};},newPath(){},rectPath(){},fillPath(){},drawOSControl(){}};this.layout={layout(){},resize(){}};}
  add(type,bounds,text){if(type==='item'){const item={text:bounds,index:this.items.length};this.items.push(item);return item;}const child=new Control(type,text);child.parent=this;this.children.push(child);if(Array.isArray(text))for(const item of text)child.add('item',item);return child;}
  set selection(value){this._selection=typeof value==='number'?this.items[value]:value;}get selection(){return this._selection;}
  remove(child){this.children.splice(this.children.indexOf(child),1);}
  removeAll(){this.items=[];this.children=[];}
  notify(event){if(this[event])this[event]();}center(){}show(){return 0;}close(){}
}
class Panel extends Control {constructor(){super('panel');}}
class Window extends Control {constructor(type,title){super(type,title);}}
function descendants(c){return (c.children||[]).flatMap(child=>[child,...descendants(child)]);}
module.exports={Control,Panel,Window,descendants};
