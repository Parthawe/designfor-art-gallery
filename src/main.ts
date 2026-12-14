import {t,currentLanguage,readLanguage,setLanguage,withLanguage,captionTranslation} from './i18n';
import {mountLanguageControls,updateLanguageControls} from './language';
import './style.css';
import './focus.css';
import './stories.css';
import './language.css';
import './mythic.css';
import {MythicSpace} from './mythic-space';
import {realmID,realmPage} from './mythic-realms';
import storyManifest from '../stories.json';
import {StoryLibrary,frameArtwork,type Story} from './stories';
import manifest from '../artworks.json';
import {routes} from './routes';
import {SharedImageMotion} from './shared-image';
import {ImagePager} from './image-pager';
import {ImageZoom} from './image-zoom';
import {FocusGallery} from './focus-gallery';
import type {Artwork,ViewState} from './types';
const works=manifest as Artwork[];
const stories=storyManifest as Story[];
const storyFrames=new Map(stories.flatMap(story=>story.frames.map((frame,index)=>[frame.id,{story,frame,index}] as const)));
const BASE=import.meta.env.BASE_URL;
const assetURL=(path:string)=>BASE+path.replace(/^\/+/, '');
const relativePath=()=>location.pathname.startsWith(BASE)?location.pathname.slice(BASE.length):location.pathname.replace(/^\/+/,'');
const byId=new Map([...works,...stories.flatMap(s=>s.frames.map(f=>frameArtwork(s,f)))].map(w=>[w.id,w]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const artwork=$<HTMLDialogElement>('artwork');
let shownSaved=false;
let shownRoute=-2, current:Artwork|null=null, opener:HTMLElement|null=null, mountedView='';
let discovery:FocusGallery|null=null;
let world:MythicSpace|null=null,worldKey='';
let focusWorks=works;
let discoveryTheme:number|null=null;
let visible=works;
let gridKey='',imageRequest=0;
let viewTransition:ReturnType<Document['startViewTransition']>|null=null;
function transitionView(update:()=>void){viewTransition?.skipTransition();if(!reduced.matches&&typeof document.startViewTransition==='function'){viewTransition=document.startViewTransition(update);void viewTransition.finished.catch(()=>{});}else update();}

const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const sharedImage=new SharedImageMotion(artwork,$('full-image'),()=>reduced.matches);
let originImage:HTMLImageElement|null=null,originId:string|null=null;
const adjacent=(delta:number)=>{const chapter=storyFrames.get(current?.id||'')?.story;const candidates=chapter?chapter.frames.map(f=>byId.get(f.id)!):state.view==='space'?focusWorks:visible;const list=candidates.some(w=>w.id===current?.id)?candidates:works;const n=list.findIndex(w=>w.id===current?.id);return list[(n+delta+list.length)%list.length];};
const imageCache=new Map<string,HTMLImageElement>(),previewCache=new Map<string,HTMLImageElement>();
function warmNeighbors(){
 const neighbors=[-1,0,1].map(adjacent),ids=new Set(neighbors.map(w=>w.id));
 for(const w of neighbors){
  if(!previewCache.has(w.id)){const img=new Image();img.decoding='async';img.src=assetURL(w.thumbnail);previewCache.set(w.id,img);void img.decode().catch(()=>{});}
  if(!imageCache.has(w.id)){const img=new Image();img.decoding='async';img.fetchPriority='low';img.src=assetURL(w.image);imageCache.set(w.id,img);void img.decode().catch(()=>{});}
 }
 for(const cache of [imageCache,previewCache])for(const id of cache.keys())if(!ids.has(id))cache.delete(id);
}
const pager=new ImagePager($('full-image'),()=>reduced.matches,d=>{const w=adjacent(d),cached=imageCache.get(w.id);return {src:cached?.complete&&cached.naturalWidth?cached.src:assetURL(w.thumbnail),alt:w.alt};},d=>{if(current)openWork(adjacent(d).id);});
const zoom=new ImageZoom($('full-image'),()=>reduced.matches,()=>pager.cancel(),zoomed=>{const button=$('zoom-image');button.textContent=t(zoomed?'Fit image':'Zoom in');button.setAttribute('aria-pressed',String(zoomed));});
$('zoom-image').onclick=()=>zoom.toggle();
const defaultView=():ViewState['view']=>'stories';
function readState():ViewState{const p=new URLSearchParams(location.search);const path=relativePath();const chapter=path.startsWith('story/')?decodedWorkID(path.split('/')[1]||''):undefined;return {view:chapter||p.get('view')==='stories'?'stories':p.get('view')==='world'?'world':p.get('view')==='archive'?'archive':p.get('view')==='space'?'space':defaultView(),route:Math.max(0,Math.min(3,Math.floor(Number(p.get('route'))||0))),query:p.get('q')||'',collection:p.get('collection')||'',layout:Math.max(0,Math.floor(Number(p.get('layout'))||0)),focus:p.get('focus')||undefined,saved:p.get('saved')==='1',exhibition:/^[0-3]$/.test(p.get('exhibition')||'')?Number(p.get('exhibition')):undefined,story:chapter,scene:Math.max(0,Math.floor(Number(p.get('scene'))||1)-1),worldRealm:realmID(p.get('realm')),worldPage:Math.max(0,Math.floor(Number(p.get('page'))||0)),worldIndex:Math.max(0,Math.floor(Number(p.get('portal'))||0)),storySort:['title','unread','reading'].includes(p.get('sort')||'')?p.get('sort')!:'latest'};}
let state=readState();
function browseURL(){if(state.view==='world'){const p=new URLSearchParams({view:'world',realm:realmID(state.worldRealm)});if(state.worldPage)p.set('page',String(state.worldPage));if(state.worldIndex)p.set('portal',String(state.worldIndex));return withLanguage(`${BASE}?${p}`);}if(state.view==='stories')return storyURL(state.story,state.scene);const p=new URLSearchParams({view:state.view});if(state.route||state.view==='space'&&discoveryTheme!==null&&discoveryTheme>=0)p.set('route',String(state.route));if(state.exhibition!==undefined)p.set('exhibition',String(state.exhibition));if(state.query)p.set('q',state.query);if(state.collection)p.set('collection',state.collection);if(state.layout)p.set('layout',String(state.layout));if(state.view==='space'&&discoveryTheme===-1)p.set('theme','all');if(state.view==='space'&&state.focus)p.set('focus',state.focus);if(state.view==='space'&&state.saved)p.set('saved','1');return withLanguage(`${BASE}?${p}`);}
function workURL(id:string){const f=storyFrames.get(id);if(f)return `${storyURL(f.story.id,f.index)}&full=1`;return `${BASE}work/${id}${browseURL().slice(browseURL().indexOf('?'))}`;}
function shareWorkURL(id:string){const f=storyFrames.get(id);if(f)return withLanguage(new URL(`${BASE}story/${f.story.id}/?scene=${f.index+1}`,location.origin).href);return withLanguage(new URL(`${BASE}work/${id}/`,location.origin).href);}
function storyURL(id?:string,scene=0){const p=new URLSearchParams();if(!id)p.set('view','stories');else p.set('scene',String(scene+1));if(state.query)p.set('q',state.query);if(state.storySort&&state.storySort!=='latest')p.set('sort',state.storySort);return withLanguage(`${BASE}${id?`story/${id}/`:''}?${p}`);}
let storiesScroll=0;
const storyLibrary=new StoryLibrary($('stories'),stories,{
 asset:assetURL,url:storyURL,
 navigate:(id,scene=0)=>{const same=state.story===id;if(!state.story)storiesScroll=scrollY;state.story=id;state.scene=scene;history.pushState({scroll:same?scrollY:id?0:storiesScroll},'',browseURL());render();if(!same)scrollTo(0,id?0:storiesScroll);},
 sort:value=>{state.storySort=value;history.replaceState(history.state,'',browseURL());render();},
 open:(id,image)=>openWork(id,image)
});
function renderStories(){storyLibrary.render({id:state.story,scene:state.scene||0,query:state.query,sort:state.storySort||'latest'});document.title=state.story?`${stories.find(s=>s.id===state.story)?.title||'Stories'} · Design.for.art`:'Stories · Design.for.art';}
function renderWorld(){
 const id=realmID(state.worldRealm),page=realmPage(stories,id,state.worldPage||0);state.worldPage=page.page;state.worldIndex=Math.max(0,Math.min(page.stories.length-1,state.worldIndex||0));
 const key=`${id}|${page.page}|${currentLanguage()}`;
 if(key!==worldKey||!world){world?.dispose();worldKey=key;world=new MythicSpace($('mythic'),stories,works,id,page.page,{
  asset:assetURL,url:id=>storyURL(id,0),reduced:()=>reduced.matches,index:state.worldIndex,
  open:id=>{rememberScroll();state.view='stories';state.story=id;state.scene=0;history.pushState({scroll:0},'',browseURL());render();scrollTo(0,0);},
  realm:id=>{const y=scrollY;state.worldRealm=id;state.worldPage=0;state.worldIndex=0;history.pushState({scroll:y},'',browseURL());render();scrollTo(0,y);$('mythic').querySelector<HTMLSelectElement>('.realm-choice select')?.focus({preventScroll:true});},
  page:value=>{state.worldPage=value;state.worldIndex=0;history.pushState({scroll:scrollY},'',browseURL());render();},
  focus:index=>{state.worldIndex=index;if(state.view==='world')history.replaceState(history.state,'',browseURL());}
 });}else world.select(state.worldIndex);
 document.title=`${t('Mythic Space')} · Design.for.art`;
 history.replaceState(history.state,'',browseURL());
}
function rememberScroll(){history.replaceState({...history.state,scroll:scrollY},'',location.href);}
function goBrowse(view:ViewState['view'],push=true){rememberScroll();state.view=view;if(view==='stories')state.story=undefined;const url=browseURL();if(push)history.pushState({scroll:0},'',url);else history.replaceState({scroll:0},'',url);transitionView(()=>{render();window.scrollTo(0,0);});}
function label(w:Artwork){return w.title.toLowerCase().replace(/(^|[\s·&])([a-z])/g,(_,a,b)=>a+b.toUpperCase());}
function makeThumb(w:Artwork,routeWork=false){const link=document.createElement('a');link.href=workURL(w.id);link.className=routeWork?'route-work':'work';link.setAttribute('aria-label',t('View {title}',{title:label(w)}));const wrap=document.createElement('span');wrap.className='thumb-wrap';const img=new Image();img.dataset.artworkId=w.id;img.src=assetURL(w.thumbnail);img.alt=w.alt;img.lang='en';img.width=w.width;img.height=w.height;img.loading='lazy';img.decoding='async';img.onerror=()=>{img.hidden=true;const error=document.createElement('span');error.className='thumb-error';error.textContent=t('Preview unavailable. Open artwork');wrap.append(error);};wrap.append(img);link.append(wrap);const info=document.createElement('span');info.className='work-info';if(!routeWork){const n=document.createElement('span');n.className='work-no';n.textContent=String(works.indexOf(w)+1).padStart(3,'0');info.append(n);}const text=document.createElement('span'),name=document.createElement(routeWork?'span':'h2'),collection=document.createElement('small');name.textContent=label(w);collection.textContent=t(w.collection);text.append(name,collection);info.append(text);link.append(info);link.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();openWork(w.id,img);};return link;}
function renderArchive(){const input=$<HTMLInputElement>('search'),select=$<HTMLSelectElement>('collection');input.value=state.query;select.value=state.collection;const q=state.query.toLocaleLowerCase().trim();visible=works.filter(w=>(state.exhibition===undefined||routes[state.exhibition].ids.includes(w.id))&&(!state.collection||w.collection===state.collection)&&(!q||`${w.title} ${w.description}`.toLocaleLowerCase().includes(q)));const nextKey=visible.map(w=>w.id).join('|');if(nextKey!==gridKey){$('grid').replaceChildren(...visible.map(w=>makeThumb(w)));gridKey=nextKey;}$('result-count').textContent=t(visible.length===1?'{count} artwork':'{count} artworks',{count:visible.length});$('archive-title').textContent=t(state.exhibition!==undefined?routes[state.exhibition].name:state.collection||'All artwork');$('archive-note').textContent=t(state.exhibition!==undefined?routes[state.exhibition].note:'Mythology, through landscape, light and scale.');document.querySelectorAll<HTMLButtonElement>('[data-archive-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.archiveTheme===(state.exhibition===undefined?'all':String(state.exhibition)))));$('archive').classList.toggle('filtered-collection',!!state.collection);$('reset-archive').hidden=!state.query&&!state.collection&&state.exhibition===undefined;$('empty').hidden=!!visible.length;$<HTMLButtonElement>('archive-surprise').disabled=!visible.length;syncSidebar();}
function announce(message:string){$('notice').textContent=t(message);$('notice').hidden=false;}
function renderSpace(){
 discovery?.dispose();
 const requested=new URLSearchParams(location.search).get('theme');
 const initial=requested==='all'?-1:new URLSearchParams(location.search).has('route')?state.route:-1;
 discoveryTheme=initial;
 const anchor=byId.get('krishna-under-govardhan');
 const galleryWorks=anchor?[anchor,...works.filter(work=>work.id!==anchor.id)]:works;
 discovery=new FocusGallery($('focus-gallery'),galleryWorks,routes,{
  asset:assetURL,open:openWork,shareURL:shareWorkURL,reduced:()=>reduced.matches,initialTheme:initial,initialID:state.focus,initialSaved:state.saved,
  onSaved:saved=>{state.saved=saved;shownSaved=saved;if(!relativePath().startsWith('work/'))history.replaceState(history.state,'',browseURL());},
  onTheme:theme=>{discoveryTheme=theme;if(theme>=0)state.route=theme;shownRoute=state.route;syncSidebar();},
  onChange:(work,list)=>{focusWorks=list;state.focus=work.id;if(!relativePath().startsWith('work/'))history.replaceState(history.state,'',browseURL());}
 });
 syncSidebar();
}
function decodedWorkID(value:string){try{return decodeURIComponent(value);}catch{return '__invalid__';}}
function render(){
 document.body.classList.toggle('mythic-view',state.view==='world');if(state.view!=='world'&&world){world.dispose();world=null;worldKey='';}document.body.classList.toggle('discovering',state.view==='space');document.body.classList.toggle('story-library-view',state.view==='stories');if(state.view!=='stories')document.body.classList.remove('story-reading');
 syncSidebar();const path=relativePath(),isWork=path.startsWith('work/');let id=isWork?decodedWorkID(path.split('/')[1]||''):null;
 if(state.view==='stories'&&state.story&&new URLSearchParams(location.search).get('full')==='1'){const chapter=stories.find(s=>s.id===state.story);if(chapter)id=chapter.frames[Math.min(chapter.frames.length-1,state.scene||0)]?.id;}
 $('mythic').hidden=state.view!=='world';$('show-world').setAttribute('aria-current',state.view==='world'?'page':'false');$('exhibition').hidden=state.view!=='space';$('archive').hidden=state.view!=='archive';$('stories').hidden=state.view!=='stories';
 $('show-space').setAttribute('aria-current',state.view==='space'?'page':'false');$('show-archive').setAttribute('aria-current',state.view==='archive'?'page':'false');$('show-stories').setAttribute('aria-current',state.view==='stories'?'page':'false');
 const search=$<HTMLInputElement>('search');search.placeholder=t(state.view==='stories'?'Search stories':'Search artwork');search.value=state.query;
 if(state.view==='archive')renderArchive();if(state.view==='stories')renderStories();if(state.view==='world')renderWorld();
 if(state.view==='space'){if(mountedView!=='space'||shownRoute!==state.route||shownSaved!==!!state.saved){shownRoute=state.route;shownSaved=!!state.saved;void renderSpace();}}else if(mountedView==='space'){discovery?.dispose();discovery=null;shownRoute=-1;}
 mountedView=state.view;if(!id&&state.view==='space'&&state.focus)discovery?.select(state.focus,false);
 if(id){const w=byId.get(id);if(w)showWork(w);else{closeDialog();announce('This artwork link was not found. Browse the complete archive.');state.view='archive';history.replaceState(history.state,'',browseURL());render();}}else closeDialog();
}
function openWork(id:string,source?:HTMLImageElement){viewTransition?.skipTransition();const w=byId.get(id);if(!w)return;if(!artwork.open){opener=source?.closest<HTMLElement>('a,button')||document.activeElement as HTMLElement;originImage=source||null;originId=id;}rememberScroll();const galleryDepth=artwork.open?(history.state?.galleryDepth?history.state.galleryDepth+1:0):1;history.pushState({scroll:0,galleryDepth},'',workURL(id));showWork(w,source);}
function showWork(w:Artwork,source?:HTMLImageElement){const opening=!artwork.open;const sourceRect=opening&&source?source.getBoundingClientRect():null;const sourceSrc=source?.naturalWidth?(source.currentSrc||source.src):undefined;const sourceRadius=source?getComputedStyle(source.parentElement||source).borderRadius:'0px';const changing=current?.id!==w.id;if(changing)zoom.reset();current=w;document.title=`${label(w)} · Design.for.art`;$('work-title').textContent=label(w);$('work-collection').textContent=t(w.collection);$('work-description').textContent=w.description||'An image study from the mythology archive.';$('catalog-label').hidden=w.titleSource!=='filename';$('source-caption').textContent=w.sourceCaption||'';$('caption-translate').replaceChildren(captionTranslation(w.sourceCaption||`${w.title}\n\n${w.description||w.alt}`));$('source-caption').hidden=!w.sourceCaption;$('no-caption').hidden=!!w.sourceCaption;$('work-process').textContent=w.processNotes;$('work-source').textContent=t('Archive: {source}',{source:w.provenance});const chapter=storyFrames.get(w.id);$('work-number').textContent=chapter?t('Image {number} of {total}',{number:chapter.index+1,total:chapter.story.frames.length}):`${String(works.indexOf(w)+1).padStart(3,'0')} / ${works.length}`;$<HTMLAnchorElement>('back-gallery').href=browseURL();$('copy-status').textContent='';if(opening){if(sourceSrc){const preview=new Image();preview.id='work-image';preview.src=sourceSrc;preview.alt=w.alt;preview.lang='en';$('work-image').replaceWith(preview);}else $('work-image').hidden=true;artwork.showModal();document.body.style.overflow='hidden';}loadFullImage(w,opening&&!!sourceRect);warmNeighbors();if(changing){const layout=document.querySelector<HTMLElement>('.viewer-layout');if(layout)layout.scrollTop=0;const inspector=document.querySelector<HTMLElement>('.viewer-layout aside');if(inspector)inspector.scrollTop=0;}if(sourceRect&&sourceSrc)sharedImage.open(sourceRect,sourceSrc,w.width,w.height,sourceRadius);$('close-work').focus();}
function loadFullImage(w:Artwork,sharedOpening=false){
 const request=++imageRequest;
 let img=$<HTMLImageElement>('work-image');
 for(const animation of img.getAnimations?.()||[])animation.cancel();
 $('image-loading').hidden=false;$('image-error').hidden=true;
 $<HTMLAnchorElement>('image-direct').href=assetURL(w.image);
 // Paint a correct, cached preview immediately underneath a moving page.
 if(!sharedOpening){const preview=new Image();preview.id='work-image';preview.alt=w.alt;preview.lang='en';const cached=imageCache.get(w.id);preview.src=cached?.complete&&cached.naturalWidth?cached.src:assetURL(w.thumbnail);img.replaceWith(preview);img=preview;zoom.refresh();}
 const incoming=new Image();incoming.decoding='async';incoming.src=assetURL(w.image);
 void incoming.decode().then(()=>{
  if(request!==imageRequest)return;
  incoming.id='work-image';incoming.alt=w.alt;incoming.lang='en';incoming.hidden=false;
  img.replaceWith(incoming);zoom.refresh();$('image-loading').hidden=true;
 }).catch(()=>{if(request!==imageRequest)return;$('image-loading').hidden=true;$('image-error').hidden=false;img.hidden=true;});
}

function closeDialog(){
 const pagingFrame=pager.currentFrame();pager.cancel();imageRequest++;
 if(artwork.open){
  const id=current?.id;
  if(id&&state.view==='space')discovery?.select(id,false);
  if(id&&state.view==='stories'){const selected=storyFrames.get(id);if(selected&&selected.story.id===state.story){state.scene=selected.index;history.replaceState(history.state,'',browseURL());renderStories();}}
  const thumbnails=Array.from(document.querySelectorAll<HTMLImageElement>('img[data-artwork-id]'));
  const thumbnail=(id===originId&&originImage?.isConnected?originImage:null)||thumbnails.find(img=>img.dataset.artworkId===id&&img.getBoundingClientRect().width>0)||null;
  const image=$<HTMLImageElement>('work-image');
  const reveal=()=>{
   artwork.close();document.body.style.overflow='';
   const focusTarget=thumbnail?.closest<HTMLElement>('a,button')||opener;
   focusTarget?.focus({preventScroll:true});
  };
  sharedImage.close(image,thumbnail,reveal,pagingFrame);zoom.reset();
 }
 current=null;if(state.view!=='stories'&&state.view!=='world')document.title='Design.for.art · Artwork Library';
}
function closeWork(){if(history.state?.galleryDepth)history.go(-history.state.galleryDepth);else{history.replaceState({scroll:0},'',browseURL());render();}}
function nextWork(delta:number){if(!current)return;sharedImage.cancel();zoom.reset();pager.go(delta);}
function surprise(){const pool=state.view==='archive'?visible:focusWorks;const candidates=pool.filter(w=>w.id!==current?.id);if(!candidates.length)return;openWork(candidates[Math.floor(Math.random()*candidates.length)].id);}
$('show-world').onclick=()=>goBrowse('world');$('show-stories').onclick=()=>goBrowse('stories');$('show-space').onclick=()=>goBrowse('space');$('show-archive').onclick=()=>goBrowse('archive');document.querySelector<HTMLAnchorElement>('.brand')!.onclick=e=>{e.preventDefault();goBrowse(defaultView());};document.querySelector<HTMLAnchorElement>('.skip')!.onclick=e=>{e.preventDefault();goBrowse('archive');$('search').focus();};
$('archive-surprise').onclick=surprise;
function filters(){state.query=$<HTMLInputElement>('search').value;if(state.view==='stories'){state.story=undefined;history.replaceState(history.state,'',browseURL());renderStories();return;}state.collection=$<HTMLSelectElement>('collection').value;if(state.view==='space'){state.view='archive';history.replaceState(history.state,'',browseURL());render();}else{history.replaceState(history.state,'',browseURL());renderArchive();}}
$('search').oninput=filters;$('collection').onchange=filters;function resetArchive(){state.query='';state.collection='';state.exhibition=undefined;history.replaceState(history.state,'',browseURL());renderArchive();$('search').focus();}
$('clear-filters').onclick=resetArchive;$('reset-archive').onclick=resetArchive;
document.querySelectorAll<HTMLButtonElement>('[data-archive-theme]').forEach(b=>b.onclick=()=>{state.exhibition=b.dataset.archiveTheme==='all'?undefined:Number(b.dataset.archiveTheme);history.pushState({scroll:0},'',browseURL());renderArchive();});
$('close-work').onclick=closeWork;$('back-gallery').onclick=e=>{e.preventDefault();closeWork();};artwork.addEventListener('cancel',e=>{e.preventDefault();closeWork();});$('work-prev').onclick=()=>nextWork(-1);$('work-next').onclick=()=>nextWork(1);artwork.addEventListener('keydown',e=>{if(e.target instanceof HTMLElement&&(e.target.matches('input,textarea,select')||e.target.isContentEditable))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();nextWork(e.key==='ArrowRight'?1:-1);}});$('retry-image').onclick=()=>{if(current)loadFullImage(current);};$('copy-link').onclick=async()=>{try{await navigator.clipboard.writeText(current?shareWorkURL(current.id):location.href);$('copy-status').textContent=t('Artwork link copied.');}catch{$('copy-status').textContent=t('Copy the address from your browser to share this work.');}};
$('about-open').onclick=()=>{closeSidebar();$('sidebar-toggle').focus();$<HTMLDialogElement>('about').showModal();};$('about-close').onclick=()=>{$<HTMLDialogElement>('about').close();};
window.addEventListener('popstate',()=>{pager.cancel();setLanguage(readLanguage());updateLanguageControls();updateAbout();state=readState();scrollTo(0,history.state?.scroll||0);render();});
reduced.addEventListener('change',()=>{if(reduced.matches){sharedImage.cancel();pager.cancel();zoom.reset();discovery?.settle();}});

function closeSidebar(){document.body.classList.remove('sidebar-open');$('sidebar-toggle').setAttribute('aria-expanded','false');$('sidebar-dismiss').hidden=true;$('sidebar').inert=true;$('sidebar').setAttribute('aria-hidden','true');}
function syncSidebar(){document.querySelectorAll<HTMLButtonElement>('[data-collection]').forEach(b=>b.setAttribute('aria-current',state.view==='archive'&&state.exhibition===undefined&&b.dataset.collection===state.collection?'page':'false'));document.querySelectorAll<HTMLButtonElement>('[data-route]').forEach(b=>b.setAttribute('aria-current',(state.view==='space'&&discoveryTheme!==-1&&Number(b.dataset.route)===state.route)||(state.view==='archive'&&Number(b.dataset.route)===state.exhibition)?'page':'false'));$('toolbar-title').textContent=t(state.view==='world'?'Mythic Space':state.view==='stories'?'Stories':state.view==='space'?'Gallery':state.collection||'All Artwork');}
$('sidebar-toggle').onclick=()=>{const open=!document.body.classList.contains('sidebar-open');document.body.classList.toggle('sidebar-open',open);$('sidebar-toggle').setAttribute('aria-expanded',String(open));$('sidebar-dismiss').hidden=!open;$('sidebar').inert=!open;$('sidebar').setAttribute('aria-hidden',String(!open));if(open)$('sidebar').querySelector<HTMLAnchorElement>('a')?.focus();};
$('sidebar-dismiss').onclick=()=>{closeSidebar();$('sidebar-toggle').focus();};
document.querySelectorAll<HTMLButtonElement>('[data-collection]').forEach(b=>b.onclick=()=>{state.collection=b.dataset.collection||'';state.query='';state.exhibition=undefined;goBrowse('archive');closeSidebar();});
document.querySelectorAll<HTMLButtonElement>('[data-route]').forEach(b=>b.onclick=()=>{if(state.view==='archive'){state.exhibition=Number(b.dataset.route);state.collection='';state.query='';goBrowse('archive');}else{state.route=Number(b.dataset.route);state.saved=false;state.focus=undefined;discoveryTheme=state.route;state.layout=0;shownRoute=-1;goBrowse('space');}closeSidebar();});
window.addEventListener('resize',()=>{pager.cancel();sharedImage.cancel();zoom.reset();discovery?.settle();});
document.addEventListener('keydown',e=>{if(e.defaultPrevented||state.view!=='space'||artwork.open||$<HTMLDialogElement>('about').open||document.body.classList.contains('sidebar-open'))return;if(e.target instanceof HTMLElement&&(e.target.matches('input,textarea,select')||e.target.isContentEditable))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();discovery?.move(e.key==='ArrowRight'?1:-1);}});
document.addEventListener('keydown',e=>{if(!document.body.classList.contains('sidebar-open'))return;if(e.key==='Escape'){closeSidebar();$('sidebar-toggle').focus();}else if(e.key==='Tab'){const items=Array.from($('sidebar').querySelectorAll<HTMLElement>('a[href],button:not([disabled])'));const target=e.shiftKey?items.at(-1):items[0];if(e.shiftKey&&document.activeElement===items[0]||!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();target?.focus();}}});
closeSidebar();
mountLanguageControls(()=>{gridKey='';shownRoute=-2;updateAbout();render();});
function updateAbout(){
 $('about-counts').textContent=t('{works} individual artworks and {chapters} illustrated chapters ({images} chapter images). Source captions are reproduced as supplied. Chapter order follows the source archive; print presentation studies are labeled separately.',{works:works.length,chapters:stories.length,images:stories.reduce((n,s)=>n+s.frames.length,0)});
 $('about-captions').textContent=t('{count} individual artworks have source captions. Earlier works use descriptive catalog labels. Archive order does not establish publication or creation dates.',{count:works.filter(w=>w.sourceCaption).length});
}
updateAbout();

if(location.hash.startsWith('#work/')){history.replaceState(history.state,'',workURL(location.hash.slice(6)));}else if(!location.search&&!relativePath().startsWith('work/'))history.replaceState({scroll:0},'',browseURL());
render();
