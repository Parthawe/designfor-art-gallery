import {t,localizeDOM} from './i18n';
import type {Artwork} from './types';
import {readSaved} from './discovery';

interface Theme {name:string; ids:string[]}
interface Options {
  asset:(path:string)=>string;
  open:(id:string, image?:HTMLImageElement)=>void;
  shareURL:(id:string)=>string;
  reduced:()=>boolean;
  initialTheme:number;
  initialID?:string;
  initialSaved?:boolean;
  onSaved?:(saved:boolean)=>void;
  onTheme:(theme:number)=>void;
  onChange:(work:Artwork, list:Artwork[])=>void;
}
const displayTitle=(work:Artwork)=>work.title.toLowerCase().replace(/(^|[\s·&])([a-z])/g,(_,a,b)=>a+b.toUpperCase());

/** One complete work leads; its neighbors explain where horizontal navigation goes. */
export class FocusGallery {
  private list:Artwork[]=[];
  private index=0;
  private theme=-1;
  private savedOnly=false;
  private saved:Set<string>;
  private animations:Animation[]=[];
  private pointer:{id:number;x:number;y:number;time:number}|null=null;
  private suppressClick=false;
  private disposed=false;
  private cards:HTMLElement;
  private strip:HTMLElement;
  private stage:HTMLElement;

  constructor(private root:HTMLElement, private works:Artwork[], private themes:Theme[], private options:Options) {
    let storage:Storage|null=null;try{storage=localStorage;}catch{}
    this.saved=readSaved(storage,new Set(works.map(work=>work.id)));
    root.innerHTML=`
      <nav class="focus-themes" aria-label="Explore artwork themes" data-i18n-aria-label="Explore artwork themes"></nav>
      <div class="focus-layout">
        <div class="focus-stage" tabindex="0" role="region" aria-label="Artwork gallery. Swipe horizontally or use left and right arrow keys. Press Enter to open the artwork." data-i18n-aria-label="Artwork gallery. Swipe horizontally or use left and right arrow keys. Press Enter to open the artwork.">
          <div class="focus-cards"></div>
          <div class="focus-empty" hidden=""><h1 data-i18n="No saved artworks yet">No saved artworks yet</h1><p data-i18n="Save a work and it will be waiting here.">Save a work and it will be waiting here.</p><button type="button" data-i18n="Explore all artworks">Explore all artworks</button></div>
          <button class="focus-prev" type="button" aria-label="Previous artwork" data-i18n-aria-label="Previous artwork"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5-7 7 7 7"></path></svg></button>
          <button class="focus-next" type="button" aria-label="Next artwork" data-i18n-aria-label="Next artwork"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 5 7 7-7 7"></path></svg></button>
          <button class="focus-retry" type="button" hidden="" data-i18n="Image unavailable. Try again">Image unavailable. Try again</button>
        </div>
        <section class="focus-info" aria-label="Selected artwork" data-i18n-aria-label="Selected artwork">
          <div class="focus-heading" aria-live="polite" aria-atomic="true"><p class="focus-collection"></p><h1 class="focus-title" lang="en"></h1><p class="focus-description" lang="en"></p></div>
          <button class="focus-open" type="button"><span data-i18n="View artwork">View artwork</span> <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"></path></svg></button>
          <div class="focus-actions"><button class="focus-save" type="button" aria-pressed="false" data-i18n="Save artwork">Save artwork</button><button class="focus-share" type="button" data-i18n="Share">Share</button></div>
          <p class="focus-message" role="status"></p>
          <p class="focus-context"><span data-i18n="Mythological image studies">Mythological image studies</span><br><span data-i18n="Creative interpretations made with AI.">Creative interpretations made with AI.</span></p>
        </section>
      </div>
      <div class="focus-bottom"><p class="focus-count" aria-live="polite"></p><nav class="focus-strip" aria-label="Nearby artworks" data-i18n-aria-label="Nearby artworks"></nav><p class="focus-hint" data-i18n="Use ← → to explore">Use ← → to explore</p></div>`;
    localizeDOM(root);
    const find=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
    this.cards=find('.focus-cards');this.strip=find('.focus-strip');this.stage=find('.focus-stage');
    const nav=find('.focus-themes');
    ['All works',...themes.map(theme=>theme.name),'Saved'].forEach((name,i)=>{
      const button=document.createElement('button');button.type='button';button.textContent=t(name);
      button.dataset.theme=String(i-1);
      button.onclick=()=>i===themes.length+1?this.setSaved():this.setTheme(i-1);
      nav.append(button);
    });
    find('.focus-open').onclick=()=>this.open();
    find('.focus-prev').onclick=()=>this.move(-1);
    find('.focus-next').onclick=()=>this.move(1);
    find('.focus-save').onclick=()=>this.toggleSaved();
    find('.focus-share').onclick=()=>void this.share();
    find('.focus-empty button').onclick=()=>this.setTheme(-1);
    find('.focus-retry').onclick=()=>{
      const card=this.cards.querySelector<HTMLElement>('[data-position="0"]');
      const image=card?.querySelector('img');if(!image)return;
      card?.classList.remove('failed');card?.setAttribute('aria-busy','true');find('.focus-retry').hidden=true;image.src=this.options.asset(this.current()!.image);
    };
    this.stage.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End','Enter'].includes(e.key))return;
      if(e.key==='Enter'&&e.target!==this.stage)return;
      e.preventDefault();
      if(e.key==='Enter')this.open();
      else this.selectIndex(e.key==='Home'?0:e.key==='End'?this.list.length-1:this.index+(e.key==='ArrowRight'?1:-1));
    };
    this.stage.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||(e.target as HTMLElement).closest('.focus-prev,.focus-next,.focus-retry'))return;
      this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp};this.suppressClick=false;
    };
    this.stage.onpointermove=e=>{
      if(this.pointer?.id===e.pointerId&&Math.abs(e.clientX-this.pointer.x)>10&&Math.abs(e.clientX-this.pointer.x)>Math.abs(e.clientY-this.pointer.y)){
        this.suppressClick=true;this.stage.setPointerCapture?.(e.pointerId);e.preventDefault();
      }
    };
    this.stage.onpointerup=e=>{
      const pointer=this.pointer;this.pointer=null;if(!pointer||pointer.id!==e.pointerId)return;
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
      if(Math.abs(dx)>Math.abs(dy)&&(Math.abs(dx)>55||Math.abs(dx)>24&&e.timeStamp-pointer.time<250))this.move(dx<0?1:-1);
      setTimeout(()=>{this.suppressClick=false;},0);
    };
    this.stage.onpointercancel=()=>{this.pointer=null;this.suppressClick=false;};
    this.theme=options.initialTheme;this.savedOnly=!!options.initialSaved;
    this.setList(options.initialID);
    this.revealTheme();
  }
  private current(){return this.list[this.index];}
  private find<T extends HTMLElement=HTMLElement>(selector:string){return this.root.querySelector<T>(selector)!;}
  private revealTheme(){this.root.querySelector<HTMLElement>('[data-theme][aria-pressed="true"]')?.scrollIntoView?.({block:'nearest',inline:'nearest'});}
  private setTheme(theme:number){this.theme=theme;this.savedOnly=false;this.options.onSaved?.(false);this.options.onTheme(theme);this.setList();this.revealTheme();}
  private setSaved(){this.savedOnly=true;this.options.onSaved?.(true);this.setList();this.revealTheme();}
  private setList(id?:string){
    this.list=this.savedOnly?this.works.filter(work=>this.saved.has(work.id)):this.themes[this.theme]?this.themes[this.theme].ids.map(id=>this.works.find(work=>work.id===id)!).filter(Boolean):this.works;
    this.index=id?Math.max(0,this.list.findIndex(work=>work.id===id)):0;this.paint(false);
  }
  private cancelAnimations(){this.animations.forEach(animation=>animation.cancel());this.animations=[];}
  private paint(animate=true){
    const moving=animate&&!this.options.reduced();
    const focused=document.activeElement as HTMLElement|null;
    const cardHadFocus=!!focused&&this.cards.contains(focused);
    const stripHadFocus=!!focused&&this.strip.contains(focused);
    const old=new Map(Array.from(this.cards.children).map(card=>{const style=moving?getComputedStyle(card):null;return [(card as HTMLElement).dataset.workId,{card:card as HTMLElement,transform:style?.transform||'',opacity:style?.opacity||''}] as const;}));
    this.cancelAnimations();
    const work=this.current(),empty=!work;
    this.find('.focus-empty').hidden=!empty;this.find('.focus-info').hidden=empty;
    this.find('.focus-retry').hidden=true;
    this.root.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach((button,i)=>button.setAttribute('aria-pressed',String(this.savedOnly?i===this.themes.length+1:i-1===this.theme)));
    this.root.querySelectorAll<HTMLButtonElement>('.focus-prev,.focus-next').forEach(button=>button.hidden=empty);
    if(!work){this.cards.replaceChildren();this.strip.replaceChildren();this.stage.dataset.progress='';this.find('.focus-count').textContent=t('0 saved artworks');if(focused&&(cardHadFocus||this.find('.focus-info').contains(focused)||stripHadFocus))this.find('.focus-empty button').focus({preventScroll:true});return;}
    const cards:HTMLElement[]=[];
    for(const delta of [-1,1,0]){
      const item=this.list[this.index+delta];if(!item)continue;
      let card=old.get(item.id)?.card;
      if(!card){
        card=document.createElement('button');card.className='focus-card';card.dataset.workId=item.id;card.setAttribute('type','button');
        const image=new Image();image.lang='en';image.width=item.width;image.height=item.height;image.decoding='async';image.draggable=false;
        const target=card;
        image.onload=()=>{target.classList.remove('failed');target.classList.add('loaded');target.setAttribute('aria-busy','false');if(!this.disposed&&this.root.contains(target)&&target.dataset.position==='0')this.find('.focus-retry').hidden=true;};
        image.onerror=()=>{target.classList.add('failed');target.setAttribute('aria-busy','false');if(!this.disposed&&this.root.contains(target)&&target.dataset.position==='0')this.find('.focus-retry').hidden=false;};
        image.fetchPriority=delta?'low':'high';image.src=this.options.asset(item.image);card.append(image);
      }
      card.setAttribute('aria-busy',String(!card.classList.contains('loaded')&&!card.classList.contains('failed')));
      card.dataset.position=String(delta);card.tabIndex=delta?-1:0;
      card.setAttribute('aria-hidden',String(delta!==0));
      card.setAttribute('aria-label',t('Open {title}',{title:displayTitle(item)}));
      const image=card.querySelector('img')!;image.alt=delta?'':item.alt;image.dataset.artworkId=item.id;image.fetchPriority=delta?'low':'high';
      card.onclick=()=>{if(!this.suppressClick){if(delta)this.move(delta);else this.open();}};
      cards.push(card);
    }
    this.cards.replaceChildren(...cards);
    const active=this.cards.querySelector<HTMLElement>('[data-position="0"]');
    if(cardHadFocus)active?.focus({preventScroll:true});
    this.find('.focus-retry').hidden=!active?.classList.contains('failed');
    if(moving)for(const card of cards){
      const previous=old.get(card.dataset.workId);if(previous&&typeof card.animate==='function'){
        const end=getComputedStyle(card);
        this.animations.push(card.animate([{transform:previous.transform,opacity:previous.opacity},{transform:end.transform,opacity:end.opacity}],{duration:360,easing:'cubic-bezier(.2,.8,.2,1)'}));
      }
    }
    this.find('.focus-title').textContent=displayTitle(work);
    this.find('.focus-collection').textContent=t(work.collection);
    const description=this.find('.focus-description');description.textContent=work.description||work.alt;description.hidden=false;
    this.find('.focus-count').textContent=t('{number} of {total} artworks',{number:this.index+1,total:this.list.length});
    this.stage.dataset.progress=`${this.index+1} / ${this.list.length}`;
    this.find<HTMLButtonElement>('.focus-prev').disabled=this.index===0;
    this.find<HTMLButtonElement>('.focus-next').disabled=this.index===this.list.length-1;
    this.syncSave();this.find('.focus-message').textContent='';this.paintStrip();
    this.options.onChange(work,this.list);
  }
  private paintStrip(){
    const start=Math.max(0,Math.min(this.index-3,this.list.length-7));
    const focused=(document.activeElement as HTMLElement)?.dataset.select;
    const existing=new Map(Array.from(this.strip.querySelectorAll<HTMLButtonElement>('[data-select]')).map(button=>[button.dataset.select,button]));
    const buttons=this.list.slice(start,start+7).map(work=>{
      let button=existing.get(work.id);
      if(!button){button=document.createElement('button');button.type='button';button.dataset.select=work.id;
        const image=new Image();image.src=this.options.asset(work.thumbnail);image.alt='';image.width=40;image.height=50;image.loading='lazy';
        button.append(image);button.onclick=()=>this.select(work.id);
      }
      button.setAttribute('aria-label',t('Select {title}',{title:displayTitle(work)}));button.setAttribute('aria-current',work.id===this.current()?.id?'true':'false');
      return button;
    });
    this.strip.replaceChildren(...buttons);if(focused)(buttons.find(button=>button.dataset.select===focused)||buttons.find(button=>button.dataset.select===this.current()?.id))?.focus({preventScroll:true});
  }
  private selectIndex(index:number,animate=true){if(!this.list.length)return;const next=Math.max(0,Math.min(this.list.length-1,index));if(next===this.index)return;this.index=next;this.paint(animate);}
  move(delta:number){this.selectIndex(this.index+delta);}
  select(id:string,animate=true){const index=this.list.findIndex(work=>work.id===id);if(index>=0)this.selectIndex(index,animate);}
  private open(){const work=this.current();if(work)this.options.open(work.id,this.cards.querySelector<HTMLImageElement>('[data-position="0"] img')||undefined);}
  private syncSave(){const button=this.find<HTMLButtonElement>('.focus-save'),saved=this.saved.has(this.current()?.id||'');button.textContent=t(saved?'Saved':'Save artwork');button.setAttribute('aria-pressed',String(saved));}
  private toggleSaved(){
    const work=this.current();if(!work)return;const wasSaved=this.saved.has(work.id);
    if(wasSaved)this.saved.delete(work.id);else this.saved.add(work.id);
    try{localStorage.setItem('designfor-art:saved',JSON.stringify([...this.saved]));}
    catch{if(wasSaved)this.saved.add(work.id);else this.saved.delete(work.id);this.find('.focus-message').textContent=t('Saving is unavailable in this browser.');return;}
    if(this.savedOnly)this.setList();else this.syncSave();
    this.find('.focus-message').textContent=t(wasSaved?'Removed from saved artworks.':'Saved on this device.');
  }
  private async share(){
    const work=this.current();if(!work)return;const url=new URL(this.options.shareURL(work.id),location.href).href;
    try{if(navigator.share)await navigator.share({title:work.title,url});else{await navigator.clipboard.writeText(url);if(!this.disposed)this.find('.focus-message').textContent=t('Artwork link copied.');}}
    catch(error){if(!this.disposed&&!(error instanceof DOMException&&error.name==='AbortError'))this.find('.focus-message').textContent=t('Open the artwork and use Copy link to share.');}
  }
  reset(){this.cancelAnimations();this.selectIndex(0);}
  settle(){this.cancelAnimations();}
  dispose(){this.disposed=true;this.cancelAnimations();this.root.replaceChildren();}
}
