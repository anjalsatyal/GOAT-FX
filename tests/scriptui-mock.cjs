class Control {
  constructor(type,text){if(type==='panel')this.notify=undefined;this.type=type;this.text=typeof text==='string'?text:'';this.children=[];this.items=[];this.value=false;this.visible=true;this.size={width:44,height:38};this.preferredSize={};this.maximumSize={};this.minimumSize={};this.graphics={font:{name:'Host'},BrushType:{SOLID_COLOR:0},newBrush(){return {};},rectPath(){},fillPath(){},drawOSControl(){}};this.layout={layout(){},resize(){}};}
  add(type,bounds,text){if(type==='item'){const item={text:bounds,index:this.items.length};this.items.push(item);return item;}const child=new Control(type,text);child.parent=this;this.children.push(child);if(Array.isArray(text))for(const item of text)child.add('item',item);return child;}
  set selection(value){this._selection=typeof value==='number'?this.items[value]:value;}get selection(){return this._selection;}
  removeAll(){this.items=[];this.children=[];}
  notify(event){if(this[event])this[event]();}center(){}show(){return 0;}close(){}
}
class Panel extends Control {constructor(){super('panel');}}
class Window extends Control {constructor(type,title){super(type,title);}}
function descendants(c){return c.children.flatMap(child=>[child,...descendants(child)]);}
module.exports={Control,Panel,Window,descendants};
