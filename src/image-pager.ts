export interface PageImage {src:string;alt:string}
/** A deliberate swipe or a quick flick advances; a short drag returns home. */
export function swipeDirection(distance:number,velocity:number,width:number):number {
 if(Math.abs(distance)>=Math.min(100,width*.22))return distance<0?1:-1;
 if(Math.abs(distance)>18&&Math.abs(velocity)>.45&&Math.sign(distance)===Math.sign(velocity))return distance<0?1:-1;
 return 0;
}
export class ImagePager {
 private track:HTMLElement|null=null;
 private offset=0;
 private width=0;
 private animation:Animation|null=null;
 private pointer:{id:number;x:number;y:number;lastX:number;time:number;velocity:number;axis:''|'x'|'y'}|null=null;
 private busy=false;
 private serial=0;
 private queued=0;
 constructor(private host:HTMLElement,private reduced:()=>boolean,private neighbor:(delta:number)=>PageImage,private commit:(delta:number)=>void){
  host.addEventListener('pointerdown',e=>this.down(e));
  host.addEventListener('pointermove',e=>this.move(e));
  host.addEventListener('pointerup',e=>this.up(e,false));
  host.addEventListener('pointercancel',e=>this.up(e,true));
  host.addEventListener('lostpointercapture',e=>this.up(e,true));
 }
 private prepare(){
  this.width=this.host.clientWidth;
  const track=document.createElement('div');track.className='image-page-track';track.setAttribute('aria-hidden','true');
  for(const delta of [-1,0,1]){
   const pane=document.createElement('div');pane.className='image-page';pane.style.left=`${delta*100}%`;
   const image=new Image();const source=delta?this.neighbor(delta):null;
   image.src=source?.src||(this.host.querySelector<HTMLImageElement>('#work-image')?.currentSrc||'');image.alt='';image.draggable=false;
   pane.append(image);track.append(pane);
  }
  this.host.append(track);this.host.classList.add('image-paging');this.track=track;
 }
 currentFrame(){
  const image=this.track?.children[1]?.querySelector('img');
  if(!image)return undefined;
  return {rect:image.getBoundingClientRect(),src:image.currentSrc||image.src};
 }
 private down(e:PointerEvent){
  if(!e.isPrimary){this.cancel();return;}
  if(e.pointerType==='mouse'||this.busy||this.host.classList.contains('shared-image-active'))return;
  if(e.target instanceof Element&&e.target.closest('button,a'))return;
  this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,time:e.timeStamp,velocity:0,axis:''};
 }
 private move(e:PointerEvent){
  const p=this.pointer;if(!p||p.id!==e.pointerId)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(!p.axis&&Math.max(Math.abs(dx),Math.abs(dy))>8){
   p.axis=Math.abs(dx)>Math.abs(dy)*1.15?'x':'y';
   if(p.axis==='x'){this.prepare();this.host.setPointerCapture(e.pointerId);}
  }
  if(p.axis!=='x')return;
  e.preventDefault();const elapsed=e.timeStamp-p.time;
  if(elapsed>0)p.velocity=(e.clientX-p.lastX)/elapsed;
  p.lastX=e.clientX;p.time=e.timeStamp;
  this.offset=Math.max(-this.width,Math.min(this.width,dx));
  this.track!.style.transform=`translate3d(${this.offset}px,0,0)`;
 }
 private up(e:PointerEvent,cancelled:boolean){
  const p=this.pointer;if(!p||p.id!==e.pointerId)return;this.pointer=null;
  if(p.axis!=='x')return;
  const velocity=e.timeStamp-p.time<100?p.velocity:0;
  const delta=cancelled?0:swipeDirection(this.offset,velocity,this.width);
  void this.settle(delta);
 }
 private async settle(delta:number){
  if(!this.track)return;this.busy=true;const token=++this.serial;
  const destination=-delta*this.width;
  if(!this.reduced()&&typeof this.track.animate==='function'){
   this.animation=this.track.animate([{transform:`translate3d(${this.offset}px,0,0)`},{transform:`translate3d(${destination}px,0,0)`}],{duration:delta?300:220,easing:'cubic-bezier(.2,.78,.2,1)',fill:'forwards'});
   try{await this.animation.finished;}catch{return;}
  }
  if(token!==this.serial)return;
  // Commit synchronously underneath the track so the image never flashes empty.
  if(delta)this.commit(delta);
  const queued=this.queued;this.cancel();
  if(queued)this.go(queued);
 }
 go(delta:number){
  if(this.pointer)return;
  if(this.busy){this.queued=delta;return;}
  if(this.reduced()){this.commit(delta);return;}
  this.prepare();void this.settle(delta);
 }
 cancel(){
  this.serial++;this.queued=0;this.pointer=null;this.animation?.cancel();this.animation=null;
  this.track?.remove();this.track=null;this.offset=0;this.busy=false;
  this.host.classList.remove('image-paging');
 }
}
