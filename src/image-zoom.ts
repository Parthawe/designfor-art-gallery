export interface ZoomState {scale:number;x:number;y:number}
type Point={x:number;y:number};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const midpoint=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
export function clampZoom(state:ZoomState,image:Point,viewport:Point):ZoomState {
 const scale=Math.max(1,Math.min(4,state.scale));
 const maxX=Math.max(0,(image.x*scale-viewport.x)/2),maxY=Math.max(0,(image.y*scale-viewport.y)/2);
 return {scale,x:Math.max(-maxX,Math.min(maxX,state.x)),y:Math.max(-maxY,Math.min(maxY,state.y))};
}
/** Zoom owns multi-touch and magnified panning; the pager owns unzoomed horizontal drags. */
export class ImageZoom {
 private state:ZoomState={scale:1,x:0,y:0};
 private points=new Map<number,Point>();
 private single:{start:Point;last:Point;time:number;axis:''|'x'|'y'}|null=null;
 private pinch:{distance:number;center:Point;state:ZoomState}|null=null;
 private consumed=false;
 private tap:{point:Point;time:number}|null=null;
 private animation:Animation|null=null;
 constructor(private host:HTMLElement,private reduced:()=>boolean,private cancelPaging:()=>void,private onChange:(zoomed:boolean)=>void){
  host.addEventListener('pointerdown',e=>this.down(e),true);
  host.addEventListener('pointermove',e=>this.move(e),true);
  host.addEventListener('pointerup',e=>this.up(e,false),true);
  host.addEventListener('pointercancel',e=>this.up(e,true),true);
  host.addEventListener('lostpointercapture',e=>this.up(e,true),true);
  host.addEventListener('dblclick',e=>{if((e.target as Element).closest('button,a'))return;e.preventDefault();this.toggle({x:e.clientX,y:e.clientY});});
 }
 get zoomed(){return this.state.scale>1.01;}
 private image(){return this.host.querySelector<HTMLImageElement>('#work-image');}
 private bounded(value:ZoomState){const image=this.image();return clampZoom(value,{x:image?.offsetWidth||this.host.clientWidth,y:image?.offsetHeight||this.host.clientHeight},{x:this.host.clientWidth,y:this.host.clientHeight});}
 private relative(point:Point){const box=this.host.getBoundingClientRect();return {x:point.x-box.left-box.width/2,y:point.y-box.top-box.height/2};}
 private transform(){return `translate3d(${this.state.x}px,${this.state.y}px,0) scale(${this.state.scale})`;}
 private paint(){const image=this.image();if(image)image.style.transform=this.transform();this.host.classList.toggle('image-zoomed',this.zoomed);this.onChange(this.zoomed);}
 refresh(){this.state=this.bounded(this.state);this.paint();}
 private stopAnimation(){
  const image=this.image();
  if(this.animation&&image){
   // Read the displayed frame so grabbing an animated zoom does not jump.
   const matrix=new DOMMatrixReadOnly(getComputedStyle(image).transform);
   this.state={scale:matrix.a,x:matrix.m41,y:matrix.m42};
  }
  this.animation?.cancel();this.animation=null;this.paint();
 }
 private animateTo(value:ZoomState){
  this.stopAnimation();const image=this.image(),from=this.transform();this.state=this.bounded(value);this.paint();
  if(!image||this.reduced()||typeof image.animate!=='function')return;
  const animation=image.animate([{transform:from},{transform:this.transform()}],{duration:280,easing:'cubic-bezier(.2,.78,.2,1)'});this.animation=animation;
  void animation.finished.catch(()=>{}).then(()=>{if(this.animation===animation)this.animation=null;});
 }
 toggle(point?:Point){
  this.cancelPaging();this.tap=null;
  if(this.zoomed){this.animateTo({scale:1,x:0,y:0});return;}
  const anchor=point?this.relative(point):{x:0,y:0};
  this.animateTo({scale:2.5,x:-anchor.x*1.5,y:-anchor.y*1.5});
 }
 private block(e:PointerEvent){e.preventDefault();e.stopImmediatePropagation();}
 private down(e:PointerEvent){
  if(e.pointerType==='mouse'||(e.target as Element).closest('button,a')||this.host.classList.contains('shared-image-active')||this.host.classList.contains('image-paging')&&!this.points.size)return;
  this.stopAnimation();const point={x:e.clientX,y:e.clientY};this.points.set(e.pointerId,point);
  this.host.setPointerCapture(e.pointerId);
  if(this.points.size===1){this.single={start:point,last:point,time:e.timeStamp,axis:''};this.consumed=false;if(this.zoomed){this.cancelPaging();this.block(e);}return;}
  this.cancelPaging();this.tap=null;this.consumed=true;
  const [a,b]=[...this.points.values()];this.pinch={distance:Math.max(1,distance(a,b)),center:this.relative(midpoint(a,b)),state:{...this.state}};
  this.block(e);
 }
 private move(e:PointerEvent){
  if(!this.points.has(e.pointerId))return;
  const point={x:e.clientX,y:e.clientY};this.points.set(e.pointerId,point);
  if(this.points.size>=2&&this.pinch){
   const [a,b]=[...this.points.values()],center=this.relative(midpoint(a,b)),start=this.pinch;
   const scale=Math.max(1,Math.min(4,start.state.scale*distance(a,b)/start.distance)),ratio=scale/start.state.scale;
   this.state=this.bounded({scale,x:center.x-(start.center.x-start.state.x)*ratio,y:center.y-(start.center.y-start.state.y)*ratio});this.paint();this.block(e);return;
  }
  const p=this.single;if(!p)return;
  const dx=point.x-p.start.x,dy=point.y-p.start.y;
  if(this.zoomed){this.state=this.bounded({...this.state,x:this.state.x+point.x-p.last.x,y:this.state.y+point.y-p.last.y});this.paint();this.block(e);}
  else if(this.consumed){this.block(e);}
  else{
   if(!p.axis&&Math.max(Math.abs(dx),Math.abs(dy))>8)p.axis=Math.abs(dx)>Math.abs(dy)*1.15?'x':'y';
   if(p.axis==='y'){this.cancelPaging();const layout=this.host.closest<HTMLElement>('.viewer-layout');if(layout)layout.scrollTop-=point.y-p.last.y;this.block(e);}
  }
  p.last=point;
 }
 private up(e:PointerEvent,cancelled:boolean){
  if(!this.points.has(e.pointerId))return;
  const p=this.single,wasConsumed=this.consumed||this.zoomed||!!this.pinch;
  this.points.delete(e.pointerId);
  if(!this.points.size){
   if(!cancelled&&!this.consumed&&p&&distance(p.start,{x:e.clientX,y:e.clientY})<10&&e.timeStamp-p.time<280){
    const point={x:e.clientX,y:e.clientY};
    if(this.tap&&e.timeStamp-this.tap.time<320&&distance(this.tap.point,point)<28){this.toggle(point);this.block(e);}else this.tap={point,time:e.timeStamp};
   }else this.tap=null;
   if(this.state.scale<1.06)this.animateTo({scale:1,x:0,y:0});
   this.single=null;this.pinch=null;this.consumed=false;
  }else{const [a,b]=[...this.points.values()];this.single={start:a,last:a,time:e.timeStamp,axis:''};this.pinch=b?{distance:Math.max(1,distance(a,b)),center:this.relative(midpoint(a,b)),state:{...this.state}}:null;this.consumed=true;}
  if(wasConsumed)this.block(e);
 }
 reset(){this.animation?.cancel();this.animation=null;this.state={scale:1,x:0,y:0};this.points.clear();this.single=null;this.pinch=null;this.tap=null;this.consumed=false;this.paint();}
}
