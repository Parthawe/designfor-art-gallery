import {t} from './i18n';
import {realms,realmPage,type RealmID} from './mythic-realms';
import type {Artwork} from './types';
import type {Story,StoryFrame} from './stories';
import type {MythicScene} from './mythic-scene';
interface Options {asset:(path:string)=>string;url:(id:string)=>string;open:(id:string)=>void;realm:(id:RealmID)=>void;page:(page:number)=>void;focus:(index:number)=>void;reduced:()=>boolean;index:number}
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,className='',text?:string)=>{const node=document.createElement(tag);node.className=className;if(text!==undefined)node.textContent=t(text);return node;};
const title=(value:string)=>value===value.toUpperCase()?value.toLowerCase().replace(/(^|[\s·])(\p{L})/gu,(_,a,b)=>a+b.toUpperCase()):value;

export class MythicSpace {
 private scene:MythicScene|null=null;
 private dead=false;
 private index=0;
 private list:Story[];
 private covers:StoryFrame[];
 private stage:HTMLElement;
 private mount:HTMLElement;
 private status:HTMLElement;
 private summary:HTMLElement;
 private links:HTMLAnchorElement[]=[];
 private fallbackView=false;
 private reduced:MediaQueryList;
 private motionChange=()=>{if(this.options.reduced())this.fallback('Still view');};
 constructor(private host:HTMLElement,stories:Story[],works:Artwork[],id:RealmID,page:number,private options:Options){
  const section=realmPage(stories,id,page);this.list=section.stories;this.index=Math.max(0,Math.min(this.list.length-1,options.index));
  const originalHashes=new Set(works.map(w=>w.sha256));this.covers=this.list.map(s=>s.frames.find(f=>originalHashes.has(f.sha256))||s.frames[0]);
  const wrap=el('div','mythic-space'),heading=el('div','world-heading'),intro=el('div');intro.append(el('p','story-eyebrow','Design.for.art / Mythic Space'),el('h1','','Mythic Space'),el('p','world-intro','Step into an imagined exhibition. Move around the circle and open a story through its artwork.'));
  const choice=el('label','realm-choice');choice.append(el('span','','Choose a world'));const select=el('select');select.setAttribute('aria-label',t('Choose a world'));for(const realm of realms){const option=el('option','',realm.name);option.value=realm.id;select.append(option);}select.value=id;select.onchange=()=>options.realm(select.value as RealmID);choice.append(select);heading.append(intro,choice);wrap.append(heading,el('p','world-realm-note',section.realm.note));
  this.stage=el('div','world-stage');this.stage.tabIndex=0;this.stage.setAttribute('role','region');this.stage.setAttribute('aria-label',t('Mythic Space. Use left and right arrows to move, and Enter to read the selected chapter.'));this.mount=el('div','world-canvas');this.status=el('p','world-status','Opening the space…');this.status.setAttribute('role','status');this.stage.append(this.mount,this.status);
  this.stage.onkeydown=event=>{if(event.target!==this.stage)return;if(['ArrowLeft','ArrowRight','Home','Enter'].includes(event.key)){event.preventDefault();if(event.key==='Enter'){if(this.list[this.index])options.open(this.list[this.index].id);}else if(event.key==='Home')this.select(0);else this.select(this.index+(event.key==='ArrowRight'?1:-1));}};
  const controls=el('div','world-controls');for(const [step,label] of [[-1,'Previous chapter in space'],[1,'Next chapter in space']] as const){const button=el('button','world-direction',step<0?'←':'→');button.setAttribute('aria-label',t(label));button.onclick=()=>this.select(this.index+step);controls.append(button);}
  const reset=el('button','world-reset','Reset view');reset.onclick=()=>this.select(0);controls.append(reset);this.stage.append(controls);wrap.append(this.stage);
  this.summary=el('div','world-summary');this.summary.setAttribute('aria-live','polite');this.summary.setAttribute('aria-atomic','true');wrap.append(this.summary);
  const links=el('nav','world-links');links.setAttribute('aria-label',t('Chapters in this space'));this.list.forEach((story,index)=>{const link=el('a','world-link');link.href=options.url(story.id);link.setAttribute('aria-label',t('Read {title}',{title:title(story.title)}));const img=new Image();const cover=this.covers[index];img.src=options.asset(cover.thumbnail);img.alt='';img.width=cover.width;img.height=cover.height;img.loading='lazy';img.decoding='async';img.onerror=()=>{img.hidden=true;};const label=el('span','',title(story.title));label.lang='en';link.append(img,label);link.onclick=event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();options.open(story.id);};this.links.push(link);links.append(link);});wrap.append(links);
  const footer=el('div','world-footer');footer.append(el('p','','Drag to look around · Select artwork to read its chapter'));if(section.pages>1){const pages=el('div','world-pages');const previous=el('button','','Previous group'),next=el('button','','Next group');previous.disabled=section.page===0;next.disabled=section.page===section.pages-1;previous.onclick=()=>options.page(section.page-1);next.onclick=()=>options.page(section.page+1);pages.append(previous,el('span','',t('Chapters {first}–{last} of {total}',{first:section.page*8+1,last:section.page*8+this.list.length,total:section.total})),next);footer.append(pages);}wrap.append(footer);host.replaceChildren(wrap);this.paint();
  this.reduced=matchMedia('(prefers-reduced-motion:reduce)');this.reduced.addEventListener('change',this.motionChange);
  if(!this.list.length)this.fallback('No chapters here yet.');else if(options.reduced())this.fallback('Still view');else void this.start(section.realm.color);
 }
 private async start(color:number){
  try{const {createMythicScene}=await import('./mythic-scene');if(this.dead)return;this.scene=createMythicScene(this.mount,{images:this.covers.map(f=>({...f,image:this.options.asset(f.image)})),color,index:this.index,focus:index=>{if(this.dead)return;this.index=index;this.paint();this.options.focus(index);},open:index=>{if(!this.dead)this.options.open(this.list[index].id);},ready:failed=>{if(this.dead)return;this.status.hidden=!failed;this.status.textContent=t(failed?'Some previews could not load. You can open every chapter below.':'');},failure:()=>this.fallback('The 3D view is unavailable. Explore the chapters below.')});}
  catch{if(!this.dead)this.fallback('The 3D view is unavailable. Explore the chapters below.');}
 }
 private fallback(message:string){this.scene?.dispose();this.scene=null;this.fallbackView=true;this.host.classList.add('world-fallback');this.mount.replaceChildren();this.status.hidden=false;this.status.textContent=t(message);this.paint();}
 private paint(){
  const story=this.list[this.index];if(!story)return;this.links.forEach((link,index)=>link.setAttribute('aria-current',index===this.index?'true':'false'));
  const text=el('div'),label=el('p','world-position',t('Chapter {number} of {total}',{number:this.index+1,total:this.list.length})),name=el('h2','',title(story.title));name.lang='en';text.append(label,name);
  const open=el('a','world-open','Read chapter →');open.href=this.options.url(story.id);open.onclick=event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();this.options.open(story.id);};this.summary.replaceChildren(text,open);
 }
 select(index:number){if(!this.list.length)return;this.index=((index%this.list.length)+this.list.length)%this.list.length;this.paint();this.options.focus(this.index);if(!this.fallbackView)this.scene?.select(this.index);}
 dispose(){if(this.dead)return;this.dead=true;this.scene?.dispose();this.scene=null;this.reduced.removeEventListener('change',this.motionChange);this.host.classList.remove('world-fallback');this.host.replaceChildren();}
}
