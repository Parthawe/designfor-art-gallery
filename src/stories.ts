import {t,currentLanguage,withLanguage,captionTranslation} from './i18n';
import type {Artwork} from './types';

export interface StoryFrame {id:string;title:string;description?:string;kind:'scene'|'print';width:number;height:number;image:string;thumbnail:string;sha256:string;alt:string}
export interface Story {id:string;title:string;description:string;caption:string;archiveDate:string;provenance:string;frames:StoryFrame[]}
export interface StoryState {id?:string;scene:number;query:string;sort:string}
interface Options {asset:(path:string)=>string;url:(id?:string,scene?:number)=>string;navigate:(id?:string,scene?:number)=>void;sort:(value:string)=>void;open:(id:string,image:HTMLImageElement)=>void}
type Progress=Record<string,number>;
const key='designfor-art:reading';
function readProgress(stories:Story[]):Progress {try{const value=JSON.parse(localStorage.getItem(key)||'{}');if(!value||typeof value!=='object'||Array.isArray(value))return {};return Object.fromEntries(stories.filter(s=>Number.isInteger(value[s.id])&&value[s.id]>=0&&value[s.id]<s.frames.length).map(s=>[s.id,value[s.id]]));}catch{return {};}}
export function frameArtwork(story:Story,frame:StoryFrame):Artwork {return {...frame,collection:story.title,description:frame.description||(frame.kind==='print'?'A print presentation study accompanying this chapter.':story.description),sourceCaption:story.caption,titleSource:'source sequence',provenance:story.provenance,processNotes:'AI-generated story sequence. Scene order and caption are preserved from the source archive. Print presentation studies are labeled separately.'};}
function node<K extends keyof HTMLElementTagNameMap>(tag:K,className='',text?:string){const el=document.createElement(tag);el.className=className;if(['source-caption','story-description','story-scene-note','scene-caption'].includes(className))el.lang='en';if(text!==undefined)el.textContent=t(text);return el;}
function originalNode<K extends keyof HTMLElementTagNameMap>(tag:K,className:string,text:string){const el=node(tag,className);el.textContent=text;el.lang='en';return el;}
const searchText=(value:string)=>value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
const pretty=(value:string)=>value===value.toUpperCase()?value.toLowerCase().replace(/(^|[\s·])(\p{L})/gu,(_,a,b)=>a+b.toUpperCase()):value;

export class StoryLibrary {
 private progress:Progress;
 private state:StoryState={scene:0,query:'',sort:'latest'};
 constructor(private host:HTMLElement,private stories:Story[],private options:Options){this.progress=readProgress(stories);}
 render(state:StoryState){
  const focusStage=this.host.contains(document.activeElement)&&this.state.id===state.id;this.state=state;this.host.replaceChildren();
  const story=this.stories.find(s=>s.id===state.id);
  document.body.classList.toggle('story-reading',!!story);
  if(story){this.reader(story);if(focusStage)this.host.querySelector<HTMLElement>('.story-stage')?.focus({preventScroll:true});}else this.catalog(!!state.id);
 }
 private image(frame:StoryFrame,eager=false){const img=new Image();img.lang='en';img.dataset.artworkId=frame.id;img.src=this.options.asset(frame.thumbnail);img.alt=frame.alt;img.width=frame.width;img.height=frame.height;img.loading=eager?'eager':'lazy';img.decoding='async';img.onerror=()=>{img.classList.add('failed');};return img;}
 private link(story:Story,className='',text?:string){const link=node('a',className,text);const scene=this.progress[story.id]??0;link.href=this.options.url(story.id,scene);link.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();this.options.navigate(story.id,scene);};return link;}
 private cover(story:Story,eager=false){const stack=node('span','chapter-cover');for(const frame of story.frames.slice(0,3).reverse()){const img=this.image(frame,eager);img.alt='';img.setAttribute('aria-hidden','true');stack.append(img);}return stack;}
 private catalog(missing:boolean){
  const wrap=node('div','story-library');this.host.append(wrap);
  if(missing)wrap.append(node('p','story-notice','This chapter could not be found. Choose another from the library.'));
  const heading=node('div','story-heading');const intro=node('div');intro.append(node('p','story-eyebrow','Design.for.art / Illustrated stories'),node('h1','','Illustrated stories'),node('p','story-intro','Explore mythology, one scene at a time. Each chapter keeps its images, caption and print study together.'));heading.append(intro,node('p','story-total',t('{chapters} chapters · {images} images',{chapters:this.stories.length,images:this.stories.reduce((n,s)=>n+s.frames.length,0).toLocaleString(currentLanguage())})));wrap.append(heading);
  if(!this.state.query&&this.state.sort==='latest'&&this.stories[0]){
   const s=this.stories[0],feature=node('section','story-feature');feature.setAttribute('aria-label',t('Latest chapter'));
   const art=this.link(s,'feature-art');art.setAttribute('aria-label',t('Read {title}',{title:pretty(s.title)}));art.append(this.cover(s,true));
   const info=node('div','feature-info');info.append(node('p','story-eyebrow','Latest in the archive'),originalNode('h2','',pretty(s.title)),originalNode('p','',s.description),this.link(s,'story-start',this.progress[s.id]!==undefined?'Continue chapter →':'Read chapter →'),node('small','',t('{count} scenes',{count:s.frames.filter(f=>f.kind==='scene').length})+(s.frames.some(f=>f.kind==='print')?t(' + print study'):'')));feature.append(art,info);wrap.append(feature);
  }
  const tools=node('div','story-tools'),count=node('h2','','All chapters'),sort=node('select');sort.setAttribute('aria-label',t('Sort or filter chapters'));for(const [value,title] of [['latest','Latest in archive'],['title','Title A–Z'],['unread','Not started'],['reading','Continue reading']]){const o=node('option','',title);o.value=value;sort.append(o);}sort.value=this.state.sort;sort.onchange=()=>this.options.sort(sort.value);tools.append(count,sort);wrap.append(tools);
  const q=searchText(this.state.query.trim());let list=this.stories.filter(s=>!q||searchText(`${s.id} ${s.title} ${s.description} ${s.frames.map(f=>f.title).join(' ')}`).includes(q));
  if(this.state.sort==='title')list=[...list].sort((a,b)=>pretty(a.title).localeCompare(pretty(b.title)));
  if(this.state.sort==='unread')list=list.filter(s=>this.progress[s.id]===undefined);
  if(this.state.sort==='reading')list=list.filter(s=>this.progress[s.id]!==undefined&&this.progress[s.id]<s.frames.length-1);
  count.textContent=t(list.length===1?(q?'{count} chapter found':'{count} chapter'):(q?'{count} chapters found':'{count} chapters'),{count:list.length});count.setAttribute('role','status');
  const grid=node('div','chapter-grid');for(const s of list){const a=this.link(s,'chapter');a.append(this.cover(s));const info=node('div','chapter-info');info.append(originalNode('h3','',pretty(s.title)),node('p','',t('{count} scenes',{count:s.frames.filter(f=>f.kind==='scene').length})+(s.frames.some(f=>f.kind==='print')?t(' · print study'):'')));if(this.progress[s.id]!==undefined)info.append(node('span','reading-label',this.progress[s.id]===s.frames.length-1?'Viewed through the end':t('Continue at image {number}',{number:this.progress[s.id]+1})));a.append(info);grid.append(a);}wrap.append(grid);
  if(!list.length){const empty=node('div','story-empty');empty.append(node('h2','','No chapters here yet.'),node('p','',q?'Try a name, place or scene.':this.state.sort==='reading'?'Open a chapter to start reading. Your place stays on this device.':'Choose another view to see more chapters.'));wrap.append(empty);}
  wrap.append(node('p','story-privacy','Reading progress is stored in this browser on this device. Source captions appear inside each chapter.'));
 }
 private reader(story:Story){
  const index=Math.max(0,Math.min(story.frames.length-1,this.state.scene)),frame=story.frames[index];
  this.progress[story.id]=index;try{localStorage.setItem(key,JSON.stringify(this.progress));}catch{/* Reading remains available when storage is blocked. */}
  const reader=node('div','story-reader'),bar=node('div','story-reader-bar'),back=node('a','','← All chapters');back.href=this.options.url();back.onclick=e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();this.options.navigate();};
  const count=node('p','',t('Image {number} of {total}',{number:index+1,total:story.frames.length})+(frame.kind==='print'?t(' · Print study'):''));count.setAttribute('role','status');bar.append(back,count);reader.append(bar);
  const layout=node('div','story-reader-layout'),stage=node('div','story-stage');stage.tabIndex=0;stage.setAttribute('aria-label',t('{title}. Use left and right arrows to change image.',{title:pretty(story.title)}));stage.setAttribute('aria-roledescription','carousel');
  const loading=node('p','story-image-loading','Loading image…');loading.setAttribute('role','status');stage.append(loading);const cards=node('div','story-planes');for(const n of [index-1,index,index+1]){if(!story.frames[n])continue;const item=story.frames[n],active=n===index,plane=node(active?'button':'div','story-plane');plane.dataset.position=String(n-index);plane.style.aspectRatio=`${item.width}/${item.height}`;const img=this.image(item,true);if(active){plane.setAttribute('aria-label',t('Open {title} in full',{title:item.title}));img.src=this.options.asset(item.image);img.onload=()=>{loading.hidden=true;};plane.onclick=()=>this.options.open(item.id,img);const retry=node('button','story-retry','Image unavailable. Try again');retry.hidden=true;retry.onclick=()=>{retry.hidden=true;loading.hidden=false;img.hidden=false;img.src=this.options.asset(item.image);};img.onerror=()=>{loading.hidden=true;img.hidden=true;retry.hidden=false;};stage.append(retry);}else{plane.setAttribute('aria-hidden','true');img.alt='';}plane.append(img);cards.append(plane);}stage.append(cards);
  const move=(delta:number)=>{const next=index+delta;if(next>=0&&next<story.frames.length)this.options.navigate(story.id,next);};
  for(const [delta,text] of [[-1,'Previous image'],[1,'Next image']] as const){const button=node('button',delta===-1?'story-prev':'story-next',delta===-1?'←':'→');button.setAttribute('aria-label',t(text));button.disabled=index+delta<0||index+delta>=story.frames.length;button.onclick=()=>move(delta);stage.append(button);}
  stage.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}};
  let down:{x:number;y:number}|null=null;stage.onpointerdown=e=>{down={x:e.clientX,y:e.clientY};};stage.onpointerup=e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;down=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.4){move(dx<0?1:-1);}};stage.onpointercancel=()=>{down=null;};
  const info=node('aside','story-reader-info');info.append(node('p','story-eyebrow','Illustrated chapter'),originalNode('h1','',pretty(story.title)),originalNode('p','story-description',story.description),originalNode('p','scene-caption',`${String(index+1).padStart(2,'0')} / ${frame.title}`));
  const open=node('button','story-open','Open full image ↗');open.onclick=()=>this.options.open(frame.id,stage.querySelector<HTMLImageElement>('[data-position="0"] img')!);const share=node('button','story-share','Copy scene link'),status=node('p','story-share-status');status.setAttribute('role','status');share.onclick=async()=>{try{await navigator.clipboard.writeText((()=>{const url=new URL(this.options.url(story.id,index),location.origin);url.search='';url.searchParams.set('scene',String(index+1));return withLanguage(url.href);})());status.textContent=t('Scene link copied.');}catch{status.textContent=t('Copy the address from your browser to share this scene.');}};info.append(open,share,status);if(frame.description)info.insertBefore(originalNode('p','story-scene-note',frame.description),open);
  const details=node('details','story-source'),summary=node('summary','','Original caption & source notes');details.append(summary,originalNode('p','source-caption',story.caption));info.append(captionTranslation(story.caption,'Translate chapter text'),details);
  if(story.id==='01-govardhan-the-shelter'){
   const edition=node('a','story-edition-link','Explore the print & booklet ↗');
   edition.href=this.options.asset('/editions/krishna-the-shelter/');
   info.append(edition);
  }
details.querySelector<HTMLElement>('.source-caption')!.lang='en';
  layout.append(stage,info);reader.append(layout);
  const strip=node('nav','story-strip');strip.setAttribute('aria-label',t('Chapter images'));story.frames.forEach((f,n)=>{const button=node('button');button.setAttribute('aria-label',`${f.kind==='print'?t('Print study'):t('Scene {number}',{number:n+1})}: ${f.title}`);button.setAttribute('aria-current',n===index?'true':'false');button.append(this.image(f,true),node('span','',f.kind==='print'?'Print':String(n+1).padStart(2,'0')));button.onclick=()=>this.options.navigate(story.id,n);strip.append(button);});layout.insertBefore(strip,info);
  const footer=node('div','story-reader-footer');footer.append(node('p','','AI-generated artistic interpretations. Please ask before reusing the artwork.'));if(index===story.frames.length-1){const next=this.stories[(this.stories.indexOf(story)+1)%this.stories.length];if(next!==story)footer.append(this.link(next,'',t('Next chapter: {title} →',{title:pretty(next.title)})));}else footer.append(node('span','','Swipe or use the arrows to continue.'));reader.append(footer);this.host.append(reader);
 }
}
