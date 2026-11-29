import type {Artwork} from './types';
export function discoveryOrder(works:Artwork[]):Artwork[]{
 const groups=new Map<string,Artwork[]>();for(const work of works){const group=groups.get(work.collection)||[];group.push(work);groups.set(work.collection,group);}
 const result:Artwork[]=[];const arrays=[...groups.values()];for(let i=0;result.length<works.length;i++)for(const group of arrays)if(group[i])result.push(group[i]);return result;
}
export function discoveryStep(distance:number,velocity:number,height:number):number{
 if(Math.abs(distance)>Math.min(110,height*.19)||Math.abs(distance)>24&&Math.abs(velocity)>.45&&Math.sign(distance)===Math.sign(velocity))return distance<0?1:-1;
 return 0;
}
export function discoveryPose(offset:number,height:number){
 const progress=Math.min(1,Math.abs(offset)/Math.max(1,height)),direction=offset<0?1:-1;
 return {direction,active:`translate3d(0,${offset}px,${-progress*220}px) rotateX(${-offset/Math.max(1,height)*20}deg)`,incoming:`translate3d(0,${direction*64*(1-progress)}px,${-260*(1-progress)}px) rotateX(${-direction*10*(1-progress)}deg)`};
}
export function discoveryDuration(offset:number,velocity:number,height:number){return Math.round(Math.max(220,Math.min(380,360*(1-Math.min(.8,Math.abs(offset)/Math.max(1,height)))-Math.min(70,Math.abs(velocity)*45))));}
export function readSaved(storage:Pick<Storage,'getItem'>|null,valid:Set<string>):Set<string>{
 try{const value=JSON.parse(storage?.getItem('designfor-art:saved')||'[]');return new Set(Array.isArray(value)?value.filter((id:unknown):id is string=>typeof id==='string'&&valid.has(id)):[]);}catch{return new Set();}
}
interface Theme {name:string;ids:string[]}
interface Options {asset:(path:string)=>string;open:(id:string,source?:HTMLImageElement)=>void;library:()=>void;shareURL:(id:string)=>string;reduced:()=>boolean;initialTheme:number;onTheme:(theme:number)=>void}
export class Discovery {
 private all:Artwork[];
 private list:Artwork[]=[];
 private index=0;
 private theme=-1;
 private saved:Set<string>;
 private savedOnly=false;
 private serial=0;
 private animation:Animation|null=null;
 private cards:HTMLElement;
 private title:HTMLElement;
 private collection:HTMLElement;
 private progress:HTMLElement;
 private message:HTMLElement;
 private save:HTMLButtonElement;
 private previous:HTMLButtonElement;
 private next:HTMLButtonElement;
 private tabs:HTMLButtonElement[]=[];
 private touch:{id:number;x:number;y:number;lastY:number;time:number;offset:number;velocity:number;dragging:boolean}|null=null;
 private busy=false;
 private dragFrame=0;
 private dragOffset=0;
 private queued=0;
 private animations:Animation[]=[];
 constructor(private root:HTMLElement,works:Artwork[],private themes:Theme[],private options:Options){
  this.all=discoveryOrder(works);let storage:Storage|null=null;try{storage=localStorage;}catch{}this.saved=readSaved(storage,new Set(works.map(w=>w.id)));
  root.innerHTML=`<nav class="discovery-themes" aria-label="Discover by theme"></nav><div class="discovery-deck" tabindex="0" role="region" aria-label="Artwork discovery. Swipe up or down, or use arrow keys, to change artwork."><div class="discovery-cards"></div><div class="discovery-empty" hidden><h2>No saved works yet</h2><p>Save an artwork to return to it here.</p><button type="button">Explore artworks</button></div></div><div class="discovery-meta" aria-live="polite" aria-atomic="true"><div><p class="discovery-collection"></p><h1 class="discovery-title"></h1></div><span class="discovery-count"></span></div><div class="discovery-actions"><button class="discovery-save" aria-pressed="false">Save</button><button class="discovery-share">Share</button><button class="discovery-open">View artwork</button><div class="discovery-directions"><button class="discovery-prev" aria-label="Previous artwork"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m6 15 6-6 6 6"/></svg></button><button class="discovery-next" aria-label="Next artwork"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m6 9 6 6 6-6"/></svg></button></div></div><p class="discovery-message" role="status" aria-live="polite"></p><nav class="discovery-bottom" aria-label="Discovery views"><button data-mode="discover" aria-current="page">Discover</button><button data-mode="saved">Saved</button><button data-mode="library">All works</button></nav>`;
  const find=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
  this.cards=find('.discovery-cards');this.title=find('.discovery-title');this.collection=find('.discovery-collection');this.progress=find('.discovery-count');this.message=find('.discovery-message');this.save=find('.discovery-save');this.previous=find('.discovery-prev');this.next=find('.discovery-next');
  const nav=find('.discovery-themes');
  ['All artwork',...themes.map(t=>t.name)].forEach((name,i)=>{const button=document.createElement('button');button.textContent=name;button.onclick=()=>this.setTheme(i-1);this.tabs.push(button);nav.append(button);});
  find('.discovery-open').onclick=()=>this.open();this.save.onclick=()=>this.toggleSaved();find('.discovery-share').onclick=()=>void this.share();this.previous.onclick=()=>void this.move(-1);this.next.onclick=()=>void this.move(1);
  find('[data-mode="discover"]').onclick=()=>{this.savedOnly=false;this.setTheme(this.theme);};find('[data-mode="saved"]').onclick=()=>{this.savedOnly=true;this.setList();};find('[data-mode="library"]').onclick=options.library;find('.discovery-empty button').onclick=()=>{this.savedOnly=false;this.setTheme(-1);};
  const deck=find('.discovery-deck');deck.addEventListener('pointerdown',e=>this.down(e));deck.addEventListener('pointermove',e=>this.drag(e));deck.addEventListener('pointerup',e=>this.up(e,false));deck.addEventListener('pointercancel',e=>this.up(e,true));deck.addEventListener('lostpointercapture',e=>this.up(e,true));
  deck.addEventListener('keydown',e=>{if(e.target!==deck)return;if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft','Home','Enter'].includes(e.key)){e.preventDefault();if(e.key==='Enter')this.open();else if(e.key==='Home'){this.cancel();this.index=0;this.paint();}else void this.move(['ArrowDown','ArrowRight'].includes(e.key)?1:-1);}});
  this.setTheme(options.initialTheme,false);
 }
 private current(){return this.list[this.index];}
 private cancel(){this.serial++;this.animations.forEach(a=>a.cancel());this.animations=[];this.animation=null;cancelAnimationFrame(this.dragFrame);this.dragFrame=0;this.queued=0;this.busy=false;this.touch=null;}
 private setTheme(theme:number,notify=true){this.cancel();this.theme=theme;this.savedOnly=false;this.index=0;this.setList();if(notify)this.options.onTheme(theme);}
 private setList(){
  this.cancel();const theme=this.themes[this.theme];this.list=this.savedOnly?this.all.filter(w=>this.saved.has(w.id)):theme?theme.ids.map(id=>this.all.find(w=>w.id===id)!).filter(Boolean):this.all;
  this.index=Math.min(this.index,Math.max(0,this.list.length-1));this.paint();
 }
 private paint(){
  const w=this.current(),empty=!w;const existing=new Map(Array.from(this.cards.children).map(card=>[(card as HTMLElement).dataset.workId,card as HTMLElement]));const nextCards:HTMLElement[]=[];if(empty)this.cards.replaceChildren();
  this.root.querySelector<HTMLElement>('.discovery-empty')!.hidden=!empty;
  this.tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(!this.savedOnly&&i-1===this.theme)));
  this.root.querySelectorAll<HTMLElement>('[data-mode]').forEach(b=>b.setAttribute('aria-current',b.dataset.mode===(this.savedOnly?'saved':'discover')?'page':'false'));
  this.root.querySelectorAll<HTMLButtonElement>('.discovery-actions button').forEach(b=>b.disabled=empty);
  if(!w){this.title.textContent='Your collection';this.collection.textContent='Saved on this device';this.progress.textContent='0 works';this.message.textContent='';return;}
  for(const delta of [1,-1,0]){
   const index=this.index+delta;if(index<0||index>=this.list.length)continue;const work=this.list[index];
   let card=existing.get(work.id);let image:HTMLImageElement;
   if(!card){
    card=document.createElement('div');card.className='discovery-card';card.dataset.workId=work.id;
    image=new Image();image.src=this.options.asset(work.image);image.width=work.width;image.height=work.height;image.decoding='async';image.draggable=false;
    const target=card;image.onload=()=>target.classList.add('loaded');image.onerror=()=>{target.classList.add('failed');const error=document.createElement('span');error.textContent='Image unavailable. Open artwork to retry.';target.append(error);};card.append(image);
   }else image=card.querySelector('img')!;
   card.getAnimations?.().forEach(a=>a.cancel());card.style.transform='';card.style.zIndex='';card.dataset.position=String(delta);image.alt=delta===0?work.alt:'';
   if(delta){card.setAttribute('aria-hidden','true');card.removeAttribute('role');card.removeAttribute('aria-label');card.removeAttribute('tabindex');card.onclick=null;image.fetchPriority='low';}
   else{card.removeAttribute('aria-hidden');card.setAttribute('role','button');card.tabIndex=-1;card.setAttribute('aria-label',`Open ${work.title}`);card.onclick=()=>this.open();image.fetchPriority='high';}
   nextCards.push(card);
  }
  this.cards.replaceChildren(...nextCards);
  this.title.textContent=w.title.toLowerCase().replace(/(^|[\s·&])([a-z])/g,(_,a,b)=>a+b.toUpperCase());this.collection.textContent=w.collection;this.progress.textContent=`${this.index+1} / ${this.list.length}`;
  this.save.textContent=this.saved.has(w.id)?'Saved':'Save';this.save.setAttribute('aria-pressed',String(this.saved.has(w.id)));this.previous.disabled=this.index===0;this.next.disabled=this.index===this.list.length-1;
  this.message.textContent=this.savedOnly?'Saved on this device':this.index===this.list.length-1?'End of collection · Swipe down to revisit':'Swipe up to discover · Tap to look closer';
 }
 private down(e:PointerEvent){
  if(!e.isPrimary||e.button!==0||this.busy||!this.current())return;
  this.touch={id:e.pointerId,x:e.clientX,y:e.clientY,lastY:e.clientY,time:e.timeStamp,offset:0,velocity:0,dragging:false};
 }
 private drag(e:PointerEvent){
  const p=this.touch;if(!p||p.id!==e.pointerId)return;
  const dy=e.clientY-p.y;if(!p.dragging&&Math.abs(dy)>8){p.dragging=true;this.root.querySelector('.discovery-deck')!.setPointerCapture(e.pointerId);}
  if(!p.dragging)return;e.preventDefault();const dt=e.timeStamp-p.time;if(dt>0)p.velocity=(e.clientY-p.lastY)/dt;p.lastY=e.clientY;p.time=e.timeStamp;
  p.offset=dy;if(this.index===0&&dy>0||this.index===this.list.length-1&&dy<0)p.offset*=.2;
  this.dragOffset=p.offset;if(!this.dragFrame)this.dragFrame=requestAnimationFrame(()=>{this.dragFrame=0;this.position(this.dragOffset);});
 }
 private position(offset:number){
  const height=this.cards.clientHeight||500,pose=discoveryPose(offset,height);
  for(const card of this.cards.querySelectorAll<HTMLElement>('.discovery-card')){
   const position=Number(card.dataset.position);
   if(!position)card.style.transform=this.options.reduced()?`translateY(${offset}px)`:pose.active;
   else if(position===pose.direction)card.style.transform=this.options.reduced()?`translateY(${offset+position*height}px)`:pose.incoming;
   else card.style.transform='';
  }
 }

 private up(e:PointerEvent,cancelled:boolean){
  const p=this.touch;if(!p||p.id!==e.pointerId)return;this.touch=null;if(!p.dragging)return;
  cancelAnimationFrame(this.dragFrame);this.dragFrame=0;this.position(p.offset);
  const velocity=e.timeStamp-p.time<100?p.velocity:0,delta=cancelled?0:discoveryStep(p.offset,velocity,this.cards.clientHeight||500);
  const active=this.cards.querySelector<HTMLElement>('[data-position="0"]');if(active){active.onclick=null;setTimeout(()=>{if(active.isConnected)active.onclick=()=>this.open();},0);}
  void this.move(delta,p.offset,velocity);
 }
 async move(delta:number,offset=0,velocity=0){
  if(!this.current())return;if(this.busy){this.queued=delta;return;}this.busy=true;const token=++this.serial;
  delta=this.index+delta<0||this.index+delta>=this.list.length?0:delta;
  const active=this.cards.querySelector<HTMLElement>('[data-position="0"]'),height=this.cards.clientHeight||500;
  if(!this.options.reduced()&&active&&typeof active.animate==='function'){
   const duration=delta?discoveryDuration(offset,velocity,height):240;
   const animate=(element:HTMLElement,from:string,to:string)=>element.animate([{transform:from},{transform:to}],{duration,easing:'cubic-bezier(.2,.78,.2,1)',fill:'forwards'});
   const animations=[animate(active,active.style.transform||'translate3d(0,0,0)',delta?`translate3d(0,${-delta*height}px,-220px) rotateX(${delta*20}deg)`:'translate3d(0,0,0)')];
   for(const card of this.cards.querySelectorAll<HTMLElement>('[aria-hidden="true"]')){
    const position=Number(card.dataset.position),rest=`translate3d(0,${position*64}px,-260px) rotateX(${-position*10}deg)`;
    animations.push(animate(card,card.style.transform||rest,position===delta&&delta?'translate3d(0,0,0) rotateX(0deg)':rest));
   }
   this.animations=animations;this.animation=animations[0];try{await Promise.all(animations.map(a=>a.finished));}catch{return;}
  }
  if(token!==this.serial)return;this.animation=null;this.animations=[];this.busy=false;this.index+=delta;this.paint();const queued=this.queued;this.queued=0;if(queued)void this.move(queued);
 }

 private open(){if(this.busy||this.touch?.dragging)return;const w=this.current();if(w)this.options.open(w.id,this.cards.querySelector<HTMLImageElement>('[data-position="0"] img')||undefined);}
 private toggleSaved(){const w=this.current();if(!w)return;const wasSaved=this.saved.has(w.id);if(wasSaved)this.saved.delete(w.id);else this.saved.add(w.id);
  try{localStorage.setItem('designfor-art:saved',JSON.stringify([...this.saved]));}catch{if(wasSaved)this.saved.add(w.id);else this.saved.delete(w.id);this.message.textContent='Saving is unavailable in this browser.';return;}
  if(this.savedOnly)this.setList();else{this.save.textContent=wasSaved?'Save':'Saved';this.save.setAttribute('aria-pressed',String(!wasSaved));this.message.textContent=wasSaved?'Removed from saved artworks.':'Saved on this device.';}
 }
 private async share(){const w=this.current();if(!w)return;const url=new URL(this.options.shareURL(w.id),location.href).href;
  try{if(navigator.share)await navigator.share({title:w.title,url});else{await navigator.clipboard.writeText(url);this.message.textContent='Artwork link copied.';}}catch(error){if(!(error instanceof DOMException&&error.name==='AbortError'))this.message.textContent='Open the artwork and use Copy link to share.';}
 }
 reset(){this.cancel();this.index=0;this.paint();}
 dispose(){this.cancel();this.root.replaceChildren();}
}
