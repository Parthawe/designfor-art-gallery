import {describe,it,expect,vi} from 'vitest';
import {ImageZoom,clampZoom} from '../src/image-zoom';
import {ImagePager} from '../src/image-pager';
function setup(){
 const layout=document.createElement('div');layout.className='viewer-layout';
 const host=document.createElement('div');host.id='full-image';host.innerHTML='<img id="work-image" src="current.webp">';layout.append(host);document.body.append(layout);
 for(const [key,value] of Object.entries({clientWidth:390,clientHeight:500}))Object.defineProperty(host,key,{value});
 const size=(image:HTMLImageElement)=>{Object.defineProperty(image,'offsetWidth',{value:354});Object.defineProperty(image,'offsetHeight',{value:442.5});};size(host.querySelector('img')!);
 host.getBoundingClientRect=()=>({left:0,top:0,width:390,height:500,right:390,bottom:500,x:0,y:0,toJSON(){}});
 host.setPointerCapture=vi.fn();
 const commit=vi.fn(),change=vi.fn();const pager=new ImagePager(host,()=>true,d=>({src:`neighbor-${d}.webp`,alt:''}),commit);
 const zoom=new ImageZoom(host,()=>true,()=>pager.cancel(),change);
 const touch=(type:string,id:number,x:number,y:number)=>host.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:id===1,clientX:x,clientY:y,cancelable:true}));
 const tap=(x=195,y=250)=>{touch('pointerdown',1,x,y);touch('pointerup',1,x,y);};
 const transform=()=>host.querySelector<HTMLImageElement>('#work-image')!.style.transform;
 return {layout,host,zoom,pager,commit,change,touch,tap,transform,size,clean:()=>{zoom.reset();pager.cancel();layout.remove();}};
}
describe('Zoom bounds',()=>{
 it('limits magnification and prevents panning past the image',()=>{expect(clampZoom({scale:8,x:2000,y:-2000},{x:354,y:442.5},{x:390,y:500})).toEqual({scale:4,x:513,y:-635});});
 it('centers the complete image when fitted',()=>{expect(clampZoom({scale:.5,x:400,y:200},{x:354,y:442.5},{x:390,y:500})).toEqual({scale:1,x:0,y:0});});
});
describe('Image zoom with artwork paging',()=>{
 it('double taps in and out without paging',()=>{const s=setup();s.tap(250,250);s.tap(250,250);expect(s.zoom.zoomed).toBe(true);expect(s.transform()).toContain('scale(2.5)');s.tap(250,250);s.tap(250,250);expect(s.zoom.zoomed).toBe(false);expect(s.commit).not.toHaveBeenCalled();s.clean();});
 it('pinches around the midpoint and suppresses artwork swipes',()=>{const s=setup();s.touch('pointerdown',1,145,250);s.touch('pointerdown',2,245,250);s.touch('pointermove',1,95,250);s.touch('pointermove',2,295,250);expect(s.transform()).toContain('scale(2)');s.touch('pointerup',2,295,250);s.touch('pointerup',1,95,250);expect(s.commit).not.toHaveBeenCalled();expect(s.host.querySelector('.image-page-track')).toBeNull();s.clean();});
 it('pans an enlarged artwork instead of changing the work',()=>{const s=setup();s.zoom.toggle();s.touch('pointerdown',1,200,250);s.touch('pointermove',1,100,280);s.touch('pointerup',1,100,280);expect(s.transform()).toContain('translate3d(-100px,30px,0)');expect(s.commit).not.toHaveBeenCalled();s.clean();});
 it('restores ordinary swipe navigation after fitting the image',()=>{const s=setup();s.zoom.toggle();s.zoom.toggle();s.touch('pointerdown',1,300,250);s.touch('pointermove',1,130,252);s.touch('pointerup',1,130,252);expect(s.commit).toHaveBeenCalledExactlyOnceWith(1);s.clean();});
 it('scrolls the captions vertically while the image is fitted',()=>{const s=setup();s.touch('pointerdown',1,195,300);s.touch('pointermove',1,196,200);s.touch('pointerup',1,196,200);expect(s.layout.scrollTop).toBe(100);expect(s.commit).not.toHaveBeenCalled();s.clean();});
 it('keeps zoom when a decoded viewing image replaces its preview',()=>{const s=setup();s.zoom.toggle();const image=new Image();image.id='work-image';s.size(image);s.host.querySelector('img')!.replaceWith(image);s.zoom.refresh();expect(s.transform()).toContain('scale(2.5)');s.clean();});
 it('allows swiping after an interrupted pinch is reset',()=>{const s=setup();s.touch('pointerdown',1,145,250);s.touch('pointerdown',2,245,250);s.touch('pointermove',2,345,250);s.touch('pointercancel',2,345,250);s.touch('pointercancel',1,145,250);s.zoom.reset();s.touch('pointerdown',1,300,250);s.touch('pointermove',1,130,252);s.touch('pointerup',1,130,252);expect(s.commit).toHaveBeenCalledExactlyOnceWith(1);s.clean();});
});
