export interface ImageRect {left:number;top:number;width:number;height:number}
export function containedImageRect(box:ImageRect,width:number,height:number):ImageRect {
 const scale=Math.min(box.width/width,box.height/height);
 const w=width*scale,h=height*scale;
 return {left:box.left+(box.width-w)/2,top:box.top+(box.height-h)/2,width:w,height:h};
}
export function imageTransform(from:ImageRect,to:ImageRect):string {
 return `translate3d(${from.left-to.left}px,${from.top-to.top}px,0) scale(${from.width/to.width},${from.height/to.height})`;
}
const valid=(r:ImageRect)=>r.width>0&&r.height>0&&Number.isFinite(r.left+r.top+r.width+r.height);
/** One composited image carries the transition; no layout tween or whole-dialog fade. */
export class SharedImageMotion {
 private flight:HTMLImageElement|null=null;
 private animation:Animation|null=null;
 private target:HTMLImageElement|null=null;
 private targetVisibility='';
 private serial=0;
 constructor(private dialog:HTMLDialogElement,private container:HTMLElement,private reduced:()=>boolean){}
 private clear(){
  this.serial++;this.animation?.cancel();this.animation=null;this.flight?.remove();this.flight=null;
  this.container.classList.remove('shared-image-active');
  if(this.target){this.target.style.visibility=this.targetVisibility;this.target=null;}
 }
 private create(src:string,rect:ImageRect,parent:HTMLElement){
  const image=new Image();image.src=src;image.alt='';image.className='shared-image-flight';image.setAttribute('aria-hidden','true');
  Object.assign(image.style,{left:`${rect.left}px`,top:`${rect.top}px`,width:`${rect.width}px`,height:`${rect.height}px`});
  parent.append(image);this.flight=image;return image;
 }
 private play(image:HTMLImageElement,frames:Keyframe[],duration:number,onFinish?:()=>void){
  const serial=this.serial;
  this.animation=image.animate(frames,{duration,easing:'cubic-bezier(.2,.78,.2,1)',fill:'both'});
  void this.animation.finished.catch(()=>{}).then(()=>{if(serial!==this.serial)return;this.clear();onFinish?.();});
 }
 open(source:ImageRect,src:string,width:number,height:number,radius:string){
  this.clear();
  if(this.reduced()||typeof this.container.animate!=='function'||!valid(source))return;
  const box=this.container.getBoundingClientRect(),style=getComputedStyle(this.container);
  const left=parseFloat(style.paddingLeft)||0,right=parseFloat(style.paddingRight)||0,top=parseFloat(style.paddingTop)||0,bottom=parseFloat(style.paddingBottom)||0;
  const destination=containedImageRect({left:box.left+left,top:box.top+top,width:box.width-left-right,height:box.height-top-bottom},width,height);
  if(!valid(destination))return;
  this.container.classList.add('shared-image-active');
  const image=this.create(src,destination,this.dialog);
  this.play(image,[{transform:imageTransform(source,destination),borderRadius:radius},{transform:'translate3d(0,0,0) scale(1)',borderRadius:'0px'}],360);
 }
 close(image:HTMLImageElement,thumbnail:HTMLImageElement|null,reveal:()=>void,frame?:{rect:ImageRect;src:string}){
  // Capture the current transformed frame before cancelling an interrupted opening.
  const from=frame?.rect||this.flight?.getBoundingClientRect()||image.getBoundingClientRect();
  const src=frame?.src||this.flight?.src||image.currentSrc||image.src;
  this.clear();
  if(this.reduced()||!thumbnail||typeof image.animate!=='function'||!valid(from)){reveal();return;}
  // The library may be scrolled or the visitor may have navigated to another work.
  const old=thumbnail.getBoundingClientRect();
  if(old.top<0||old.bottom>innerHeight)thumbnail.scrollIntoView({block:'nearest',behavior:'instant'});
  reveal();
  const to=thumbnail.getBoundingClientRect();
  if(!valid(to))return;
  const flight=this.create(src,to,document.body);
  this.target=thumbnail;this.targetVisibility=thumbnail.style.visibility;thumbnail.style.visibility='hidden';
  this.play(flight,[{transform:imageTransform(from,to),borderRadius:'0px'},{transform:'translate3d(0,0,0) scale(1)',borderRadius:getComputedStyle(thumbnail.parentElement||thumbnail).borderRadius}],280);
 }
 cancel(){this.clear();}
}
