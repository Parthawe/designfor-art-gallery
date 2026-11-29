import './style.css';
import manifest from '../artworks.json';
import {routes} from './routes';
import {SharedImageMotion} from './shared-image';
import {ImagePager} from './image-pager';
import {ImageZoom} from './image-zoom';
import {Discovery} from './discovery';
import type {Artwork,ViewState,SpatialGallery} from './types';
const works=manifest as Artwork[];
const BASE=import.meta.env.BASE_URL;
const assetURL=(path:string)=>BASE+path.replace(/^\/+/, '');
const relativePath=()=>location.pathname.startsWith(BASE)?location.pathname.slice(BASE.length):location.pathname.replace(/^\/+/,'');
const byId=new Map(works.map(w=>[w.id,w]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const artwork=$<HTMLDialogElement>('artwork');
let spatial:SpatialGallery|null=null, spatialToken=0, shownRoute=-1, current:Artwork|null=null, opener:HTMLElement|null=null, mountedView='';
let discovery:Discovery|null=null;
let discoveryMobile=false;
let discoveryTheme:number|null=null;
let visible=works;
let gridKey='',imageRequest=0;
let viewTransition:ReturnType<Document['startViewTransition']>|null=null;
function transitionView(update:()=>void){viewTransition?.skipTransition();if(!reduced.matches&&typeof document.startViewTransition==='function'){viewTransition=document.startViewTransition(update);void viewTransition.finished.catch(()=>{});}else update();}

const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const sharedImage=new SharedImageMotion(artwork,$('full-image'),()=>reduced.matches);
let originImage:HTMLImageElement|null=null,originId:string|null=null;
const adjacent=(delta:number)=>{const list=visible.some(w=>w.id===current?.id)?visible:works;const n=list.findIndex(w=>w.id===current?.id);return list[(n+delta+list.length)%list.length];};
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
const zoom=new ImageZoom($('full-image'),()=>reduced.matches,()=>pager.cancel(),zoomed=>{const button=$('zoom-image');button.textContent=zoomed?'Fit image':'Zoom in';button.setAttribute('aria-pressed',String(zoomed));});
$('zoom-image').onclick=()=>zoom.toggle();
const defaultView=()=>'archive' as const;
function readState():ViewState{const p=new URLSearchParams(location.search);return {view:p.get('view')==='archive'?'archive':p.get('view')==='space'?'space':defaultView(),route:Math.max(0,Math.min(3,Number(p.get('route'))||0)),query:p.get('q')||'',collection:p.get('collection')||'',layout:Math.max(0,Math.floor(Number(p.get('layout'))||0))};}
let state=readState();
function browseURL(){const p=new URLSearchParams({view:state.view});if(state.route)p.set('route',String(state.route));if(state.query)p.set('q',state.query);if(state.collection)p.set('collection',state.collection);if(state.layout)p.set('layout',String(state.layout));if(state.view==='space'&&discoveryMobile&&discoveryTheme===-1)p.set('theme','all');return `${BASE}?${p}`;}
function workURL(id:string){return `${BASE}work/${id}${browseURL().slice(browseURL().indexOf('?'))}`;}
function rememberScroll(){history.replaceState({...history.state,scroll:scrollY},'',location.href);}
function goBrowse(view:ViewState['view'],push=true){rememberScroll();state.view=view;const url=browseURL();if(push)history.pushState({scroll:0},'',url);else history.replaceState({scroll:0},'',url);transitionView(()=>{render();window.scrollTo(0,0);});}
function label(w:Artwork){return w.title.toLowerCase().replace(/(^|[\s·&])([a-z])/g,(_,a,b)=>a+b.toUpperCase());}
function makeThumb(w:Artwork,routeWork=false){const link=document.createElement('a');link.href=workURL(w.id);link.className=routeWork?'route-work':'work';link.setAttribute('aria-label',`View ${label(w)}`);const wrap=document.createElement('span');wrap.className='thumb-wrap';const img=new Image();img.dataset.artworkId=w.id;img.src=assetURL(w.thumbnail);img.alt=w.alt;img.width=w.width;img.height=w.height;img.loading='lazy';img.decoding='async';img.onerror=()=>{img.hidden=true;const error=document.createElement('span');error.className='thumb-error';error.textContent='Preview unavailable. Open artwork';wrap.append(error);};wrap.append(img);link.append(wrap);const info=document.createElement('span');info.className='work-info';if(!routeWork){const n=document.createElement('span');n.className='work-no';n.textContent=String(works.indexOf(w)+1).padStart(3,'0');info.append(n);}const text=document.createElement('span'),name=document.createElement(routeWork?'span':'h2'),collection=document.createElement('small');name.textContent=label(w);collection.textContent=w.collection;text.append(name,collection);info.append(text);link.append(info);link.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();openWork(w.id,img);};return link;}
function renderArchive(){const input=$<HTMLInputElement>('search'),select=$<HTMLSelectElement>('collection');input.value=state.query;select.value=state.collection;const q=state.query.toLocaleLowerCase().trim();visible=works.filter(w=>(!state.collection||w.collection===state.collection)&&(!q||`${w.title} ${w.description}`.toLocaleLowerCase().includes(q)));const nextKey=visible.map(w=>w.id).join('|');if(nextKey!==gridKey){$('grid').replaceChildren(...visible.map(w=>makeThumb(w)));gridKey=nextKey;}$('result-count').textContent=`${visible.length} ${visible.length===1?'artwork':'artworks'}`;$('archive-title').textContent=state.collection||'All Artwork';$('empty').hidden=!!visible.length;syncSidebar();}
function announce(message:string){$('notice').textContent=message;$('notice').hidden=false;}
async function renderSpace(){const token=++spatialToken;spatial?.dispose();spatial=null;discovery?.dispose();discovery=null;discoveryMobile=matchMedia('(max-width:700px)').matches;
 if(discoveryMobile){const requested=new URLSearchParams(location.search).get('theme');const initial=requested==='all'?-1:location.search.includes('route=')?state.route:-1;discoveryTheme=initial;discovery=new Discovery($('mobile-discovery'),works,routes,{asset:assetURL,open:openWork,library:()=>goBrowse('archive'),shareURL:workURL,reduced:()=>reduced.matches,initialTheme:initial,onTheme:theme=>{discoveryTheme=theme;const p=new URL(location.href);if(theme<0)p.searchParams.set('theme','all');else{state.route=theme;p.searchParams.set('route',String(theme));p.searchParams.delete('theme');}shownRoute=state.route;history.replaceState(history.state,'',p);syncSidebar();}});$('route-title').textContent='Discover';return;}
 const route=routes[state.route];$('route-title').textContent=route.name;$('route-note').textContent='5 artworks';$('route-number').textContent='Exhibition';document.querySelectorAll<HTMLButtonElement>('#routes button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.route)));const selected=route.ids.map(id=>byId.get(id)!).filter(Boolean);$('route-works').replaceChildren(...selected.map(w=>makeThumb(w,true)));$('scene-loading').hidden=false;$('scene-status').textContent='Loading five works…';try{const {createSpatialGallery}=await import('./spatial');if(token!==spatialToken)return;spatial=await createSpatialGallery($('canvas-mount'),selected.map(w=>({...w,image:assetURL(w.image)})),{onSelect:openWork,onReady:(failed)=>{if(token!==spatialToken)return;$('scene-loading').hidden=true;$('scene-status').textContent=failed?'Some previews unavailable. Use the works below.':'Drag to explore';},onFailure:()=>fallback(`The spatial view is unavailable on this device. All ${works.length} works are available in the archive.`),reducedMotion:reduced.matches,seed:state.layout});if(token!==spatialToken){spatial.dispose();spatial=null;}}catch{if(token===spatialToken)fallback('The spatial view could not load. You can explore all works in the archive.');}}
function fallback(message:string){announce(message);state.view='archive';history.replaceState(history.state,'',browseURL());render();}
function render(){document.body.classList.toggle('discovering',state.view==='space');syncSidebar();const isWork=relativePath().startsWith('work/');const id=isWork?decodeURIComponent(relativePath().split('/')[1]||''):null;$('exhibition').hidden=state.view!=='space';$('archive').hidden=state.view!=='archive';$('show-space').setAttribute('aria-current',state.view==='space'?'page':'false');$('show-archive').setAttribute('aria-current',state.view==='archive'?'page':'false');renderArchive();if(state.view==='space'){if(mountedView!=='space'||shownRoute!==state.route){shownRoute=state.route;void renderSpace();}}else if(mountedView==='space'){spatialToken++;spatial?.dispose();spatial=null;discovery?.dispose();discovery=null;shownRoute=-1;}mountedView=state.view;if(id){const w=byId.get(id);if(w)showWork(w);else{closeDialog();announce('This artwork link was not found. Browse the complete archive.');state.view='archive';history.replaceState(history.state,'',browseURL());render();}}else closeDialog();}
function openWork(id:string,source?:HTMLImageElement){viewTransition?.skipTransition();const w=byId.get(id);if(!w)return;if(!artwork.open){opener=source?.closest('a')||document.activeElement as HTMLElement;originImage=source||null;originId=id;}rememberScroll();const galleryDepth=artwork.open?(history.state?.galleryDepth?history.state.galleryDepth+1:0):1;history.pushState({scroll:0,galleryDepth},'',workURL(id));showWork(w,source);}
function showWork(w:Artwork,source?:HTMLImageElement){const opening=!artwork.open;const sourceRect=opening&&source?source.getBoundingClientRect():null;const sourceSrc=source?.naturalWidth?(source.currentSrc||source.src):undefined;const sourceRadius=source?getComputedStyle(source.parentElement||source).borderRadius:'0px';const changing=current?.id!==w.id;if(changing)zoom.reset();current=w;document.title=`${label(w)} · Design.for.art`;$('work-title').textContent=label(w);$('work-collection').textContent=w.collection;$('work-description').textContent=w.description||'An image study from the mythology archive.';$('catalog-label').hidden=w.titleSource!=='filename';$('source-caption').textContent=w.sourceCaption||'';$('source-caption').hidden=!w.sourceCaption;$('no-caption').hidden=!!w.sourceCaption;$('work-process').textContent=w.processNotes;$('work-source').textContent=`Archive: ${w.provenance}`;$('work-number').textContent=`${String(works.indexOf(w)+1).padStart(3,'0')} / ${works.length}`;$<HTMLAnchorElement>('back-gallery').href=browseURL();$('copy-status').textContent='';if(opening){if(sourceSrc){const preview=new Image();preview.id='work-image';preview.src=sourceSrc;preview.alt=w.alt;$('work-image').replaceWith(preview);}else $('work-image').hidden=true;artwork.showModal();document.body.style.overflow='hidden';}loadFullImage(w,opening&&!!sourceRect);warmNeighbors();if(changing){const layout=document.querySelector<HTMLElement>('.viewer-layout');if(layout)layout.scrollTop=0;const inspector=document.querySelector<HTMLElement>('.viewer-layout aside');if(inspector)inspector.scrollTop=0;}if(sourceRect&&sourceSrc)sharedImage.open(sourceRect,sourceSrc,w.width,w.height,sourceRadius);$('close-work').focus();}
function loadFullImage(w:Artwork,sharedOpening=false){
 const request=++imageRequest;
 let img=$<HTMLImageElement>('work-image');
 for(const animation of img.getAnimations?.()||[])animation.cancel();
 $('image-loading').hidden=false;$('image-error').hidden=true;
 $<HTMLAnchorElement>('image-direct').href=assetURL(w.image);
 // Paint a correct, cached preview immediately underneath a moving page.
 if(!sharedOpening){const preview=new Image();preview.id='work-image';preview.alt=w.alt;const cached=imageCache.get(w.id);preview.src=cached?.complete&&cached.naturalWidth?cached.src:assetURL(w.thumbnail);img.replaceWith(preview);img=preview;zoom.refresh();}
 const incoming=new Image();incoming.decoding='async';incoming.src=assetURL(w.image);
 void incoming.decode().then(()=>{
  if(request!==imageRequest)return;
  incoming.id='work-image';incoming.alt=w.alt;incoming.hidden=false;
  img.replaceWith(incoming);zoom.refresh();$('image-loading').hidden=true;
 }).catch(()=>{if(request!==imageRequest)return;$('image-loading').hidden=true;$('image-error').hidden=false;img.hidden=true;});
}

function closeDialog(){
 const pagingFrame=pager.currentFrame();pager.cancel();imageRequest++;
 if(artwork.open){
  const id=current?.id;
  const thumbnails=Array.from(document.querySelectorAll<HTMLImageElement>('img[data-artwork-id]'));
  const thumbnail=(id===originId&&originImage?.isConnected?originImage:null)||thumbnails.find(img=>img.dataset.artworkId===id&&img.getBoundingClientRect().width>0)||null;
  const image=$<HTMLImageElement>('work-image');
  const reveal=()=>{
   artwork.close();document.body.style.overflow='';
   const focusTarget=thumbnail?.closest('a')||opener;
   focusTarget?.focus({preventScroll:true});
  };
  sharedImage.close(image,thumbnail,reveal,pagingFrame);zoom.reset();
 }
 current=null;document.title='Design.for.art · Artwork Library';
}
function closeWork(){if(history.state?.galleryDepth)history.go(-history.state.galleryDepth);else{history.replaceState({scroll:0},'',browseURL());render();}}
function nextWork(delta:number){if(!current)return;sharedImage.cancel();zoom.reset();pager.go(delta);}
function surprise(){const candidates=works.filter(w=>w.id!==current?.id);openWork(candidates[Math.floor(Math.random()*candidates.length)].id);}
$('show-space').onclick=()=>goBrowse('space');$('show-archive').onclick=()=>goBrowse('archive');document.querySelector<HTMLAnchorElement>('.brand')!.onclick=e=>{e.preventDefault();goBrowse(defaultView());};document.querySelector<HTMLAnchorElement>('.skip')!.onclick=e=>{e.preventDefault();goBrowse('archive');$('search').focus();};
routes.forEach((r,i)=>{const b=document.createElement('button');const n=document.createElement('span');n.textContent=`0${i+1}`;b.append(n,document.createTextNode(r.name));b.onclick=()=>{state.route=i;state.layout=0;history.replaceState(history.state,'',browseURL());shownRoute=-1;render();};$('routes').append(b);});
$('zoom-in').onclick=()=>spatial?.zoom(-1);$('zoom-out').onclick=()=>spatial?.zoom(1);$('reset-view').onclick=()=>{discovery?.reset();state.layout=0;history.replaceState(history.state,'',browseURL());spatial?.rearrange(0);spatial?.reset();$('scene-status').textContent='View reset / Drag to explore';};$('rearrange').onclick=()=>{state.layout++;history.replaceState(history.state,'',browseURL());spatial?.rearrange(state.layout);$('scene-status').textContent='Works rearranged / Reset view to restore';};
$('stage').onkeydown=e=>{const key=e.key;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(key)){e.preventDefault();if(key==='Home')$('reset-view').click();else if(key==='+'||key==='=')spatial?.zoom(-1);else if(key==='-')spatial?.zoom(1);else spatial?.pan(key==='ArrowLeft'?-1:key==='ArrowRight'?1:0,key==='ArrowUp'?1:key==='ArrowDown'?-1:0);}};
$('surprise').onclick=surprise;$('archive-surprise').onclick=surprise;
function filters(){state.query=$<HTMLInputElement>('search').value;state.collection=$<HTMLSelectElement>('collection').value;if(state.view==='space'){state.view='archive';history.replaceState(history.state,'',browseURL());render();}else{history.replaceState(history.state,'',browseURL());renderArchive();}}
$('search').oninput=filters;$('collection').onchange=filters;$('clear-filters').onclick=()=>{state.query='';state.collection='';history.replaceState(history.state,'',browseURL());renderArchive();$('search').focus();};
$('close-work').onclick=closeWork;$('back-gallery').onclick=e=>{e.preventDefault();closeWork();};artwork.addEventListener('cancel',e=>{e.preventDefault();closeWork();});$('work-prev').onclick=()=>nextWork(-1);$('work-next').onclick=()=>nextWork(1);artwork.addEventListener('keydown',e=>{if(e.target instanceof HTMLElement&&(e.target.matches('input,textarea,select')||e.target.isContentEditable))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();nextWork(e.key==='ArrowRight'?1:-1);}});$('retry-image').onclick=()=>{if(current)loadFullImage(current);};$('copy-link').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('copy-status').textContent='Artwork link copied.';}catch{$('copy-status').textContent='Copy the address from your browser to share this work.';}};
$('about-open').onclick=()=>{closeSidebar();$<HTMLDialogElement>('about').showModal();};$('about-close').onclick=()=>{$<HTMLDialogElement>('about').close();};
window.addEventListener('popstate',()=>{pager.cancel();state=readState();scrollTo(0,history.state?.scroll||0);render();});
reduced.addEventListener('change',()=>{if(reduced.matches){sharedImage.cancel();pager.cancel();zoom.reset();}if(reduced.matches&&state.view==='space'&&!discoveryMobile)fallback('Reduced motion is enabled. The archive is ready to browse.');});

function closeSidebar(){document.body.classList.remove('sidebar-open');$('sidebar-toggle').setAttribute('aria-expanded','false');$('sidebar-dismiss').hidden=true;$('sidebar').inert=matchMedia('(max-width:700px)').matches;}
function syncSidebar(){document.querySelectorAll<HTMLButtonElement>('[data-collection]').forEach(b=>b.setAttribute('aria-current',state.view==='archive'&&b.dataset.collection===state.collection?'page':'false'));document.querySelectorAll<HTMLButtonElement>('[data-route]').forEach(b=>b.setAttribute('aria-current',state.view==='space'&&Number(b.dataset.route)===state.route?'page':'false'));$('toolbar-title').textContent=state.view==='space'?(discoveryMobile?'Discover':routes[state.route].name):state.collection||'All Artwork';}
$('sidebar-toggle').onclick=()=>{const open=!document.body.classList.contains('sidebar-open');document.body.classList.toggle('sidebar-open',open);$('sidebar-toggle').setAttribute('aria-expanded',String(open));$('sidebar-dismiss').hidden=!open;$('sidebar').inert=!open;};
$('sidebar-dismiss').onclick=closeSidebar;
document.querySelectorAll<HTMLButtonElement>('[data-collection]').forEach(b=>b.onclick=()=>{state.collection=b.dataset.collection||'';state.query='';goBrowse('archive');closeSidebar();});
document.querySelectorAll<HTMLButtonElement>('[data-route]').forEach(b=>b.onclick=()=>{state.route=Number(b.dataset.route);discoveryTheme=state.route;state.layout=0;shownRoute=-1;goBrowse('space');closeSidebar();});
window.addEventListener('resize',()=>{if(state.view==='space'&&discoveryMobile!==matchMedia('(max-width:700px)').matches){shownRoute=-1;render();}pager.cancel();sharedImage.cancel();zoom.reset();if(!matchMedia('(max-width:700px)').matches){$('sidebar').inert=false;document.body.classList.remove('sidebar-open');$('sidebar-dismiss').hidden=true;}else if(!document.body.classList.contains('sidebar-open'))$('sidebar').inert=true;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('sidebar-open')){closeSidebar();$('sidebar-toggle').focus();}});
closeSidebar();

if(location.hash.startsWith('#work/')){history.replaceState(history.state,'',workURL(location.hash.slice(6)));}else if(!location.search&&!relativePath().startsWith('work/'))history.replaceState({scroll:0},'',browseURL());
render();
