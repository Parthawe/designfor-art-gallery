import {describe,it,expect,vi} from 'vitest';
import {ImagePager,swipeDirection} from '../src/image-pager';
describe('Artwork swipe intent',()=>{
 it('advances on a deliberate left drag and reverses on a right drag',()=>{expect(swipeDirection(-90,0,390)).toBe(1);expect(swipeDirection(90,0,390)).toBe(-1);});
 it('accepts a short quick flick but rejects a tap or a slow short drag',()=>{expect(swipeDirection(-25,-.8,390)).toBe(1);expect(swipeDirection(-12,-1,390)).toBe(0);expect(swipeDirection(30,.1,390)).toBe(0);});
 it('does not advance on velocity opposite to a short drag',()=>{expect(swipeDirection(-30,.8,390)).toBe(0);});
 it('bounds the deliberate drag threshold on desktop',()=>{expect(swipeDirection(-101,0,1200)).toBe(1);});
});
describe('Pager lifecycle',()=>{
 it('changes immediately without sliding when reduced motion is enabled',()=>{const host=document.createElement('div'),commit=vi.fn();const pager=new ImagePager(host,()=>true,()=>({src:'test.webp',alt:''}),commit);pager.go(1);expect(commit).toHaveBeenCalledWith(1);expect(host.childElementCount).toBe(0);});
 it('cancels a drag and cleans up composited layers',()=>{const host=document.createElement('div'),commit=vi.fn();host.innerHTML='<img id="work-image" src="test.webp">';document.body.append(host);const pager=new ImagePager(host,()=>false,()=>({src:'next.webp',alt:''}),commit);host.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,pointerType:'touch',isPrimary:true,clientX:200,clientY:100}));host.setPointerCapture=vi.fn();host.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,pointerType:'touch',isPrimary:true,clientX:130,clientY:102}));expect(host.querySelector('.image-page-track')).not.toBeNull();pager.cancel();expect(host.querySelector('.image-page-track')).toBeNull();expect(commit).not.toHaveBeenCalled();host.remove();});
});

describe('Touch paging integration',()=>{
 const setup=()=>{
  const host=document.createElement('div');host.innerHTML='<img id="work-image" src="current.webp">';document.body.append(host);
  Object.defineProperty(host,'clientWidth',{value:390});host.setPointerCapture=vi.fn();
  const commit=vi.fn();const pager=new ImagePager(host,()=>true,d=>({src:`neighbor-${d}.webp`,alt:''}),commit);
  const touch=(type:string,x:number,y=100,primary=true)=>host.dispatchEvent(new PointerEvent(type,{pointerId:primary?1:2,pointerType:'touch',isPrimary:primary,clientX:x,clientY:y}));
  return {host,pager,commit,touch};
 };
 it('moves with the finger then commits a left swipe exactly once',()=>{const {host,pager,commit,touch}=setup();touch('pointerdown',300);touch('pointermove',160);expect(host.querySelector<HTMLElement>('.image-page-track')!.style.transform).toContain('-140px');touch('pointerup',160);expect(commit).toHaveBeenCalledExactlyOnceWith(1);expect(host.classList.contains('image-paging')).toBe(false);pager.cancel();host.remove();});
 it('moves to the preceding image on a right swipe',()=>{const {host,commit,touch}=setup();touch('pointerdown',80);touch('pointermove',230);touch('pointerup',230);expect(commit).toHaveBeenCalledExactlyOnceWith(-1);host.remove();});
 it('allows vertical scrolling without starting a horizontal track',()=>{const {host,commit,touch}=setup();touch('pointerdown',200);touch('pointermove',204,220);touch('pointerup',204,220);expect(host.querySelector('.image-page-track')).toBeNull();expect(commit).not.toHaveBeenCalled();host.remove();});
 it('returns home when the browser cancels the gesture',()=>{const {host,commit,touch}=setup();touch('pointerdown',300);touch('pointermove',120);touch('pointercancel',120);expect(commit).not.toHaveBeenCalled();expect(host.querySelector('.image-page-track')).toBeNull();host.remove();});
 it('cancels horizontal paging when a second finger begins a pinch',()=>{const {host,commit,touch}=setup();touch('pointerdown',300);touch('pointermove',120);touch('pointerdown',180,100,false);touch('pointerup',120);expect(commit).not.toHaveBeenCalled();expect(host.querySelector('.image-page-track')).toBeNull();host.remove();});
});

describe('Repeated input during animated paging',()=>{
 async function withAnimation(run:(finish:()=>void,commit:ReturnType<typeof vi.fn>,pager:ImagePager,host:HTMLElement)=>Promise<void>){
  const descriptor=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'animate');
  let resolve:()=>void=()=>{};
  Object.defineProperty(HTMLElement.prototype,'animate',{configurable:true,value:()=>({finished:new Promise<void>(r=>{resolve=r;}),cancel:vi.fn()})});
  const host=document.createElement('div');host.innerHTML='<img id="work-image" src="current.webp">';Object.defineProperty(host,'clientWidth',{value:390});document.body.append(host);
  const commit=vi.fn(),pager=new ImagePager(host,()=>false,d=>({src:`next-${d}.webp`,alt:''}),commit);
  try{await run(()=>resolve(),commit,pager,host);}finally{pager.cancel();host.remove();if(descriptor)Object.defineProperty(HTMLElement.prototype,'animate',descriptor);else delete (HTMLElement.prototype as Partial<HTMLElement>).animate;}
 }
 it('retains one pending arrow press without building a long queue',async()=>{await withAnimation(async(finish,commit,pager,host)=>{pager.go(1);pager.go(1);pager.go(1);finish();await Promise.resolve();expect(commit.mock.calls).toEqual([[1]]);expect(host.querySelector('.image-page-track')).not.toBeNull();finish();await Promise.resolve();expect(commit.mock.calls).toEqual([[1],[1]]);expect(host.querySelector('.image-page-track')).toBeNull();});});
 it('uses the latest direction when the visitor reverses their keys',async()=>{await withAnimation(async(finish,commit,pager)=>{pager.go(1);pager.go(1);pager.go(-1);finish();await Promise.resolve();finish();await Promise.resolve();expect(commit.mock.calls).toEqual([[1],[-1]]);});});
 it('does not navigate after the viewer closes during a pending slide',async()=>{await withAnimation(async(finish,commit,pager,host)=>{pager.go(1);pager.go(1);pager.cancel();finish();await Promise.resolve();expect(commit).not.toHaveBeenCalled();expect(host.querySelector('.image-page-track')).toBeNull();});});
});
