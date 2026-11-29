import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {FocusGallery} from '../src/focus-gallery';
import type {Artwork} from '../src/types';
const works=Array.from({length:10},(_,i)=>({id:`work-${i}`,title:`WORK ${i}`,collection:'Daily studies',image:`art/${i}.webp`,thumbnail:`art/${i}-thumb.webp`,width:1080,height:1350,alt:`Scene ${i}`,description:`The source description ${i}.`,sourceCaption:null,titleSource:'caption',provenance:'',sha256:'',processNotes:''} satisfies Artwork));
function setup(initialID?:string){
 const root=document.createElement('div');document.body.append(root);
 const open=vi.fn(),onChange=vi.fn(),onTheme=vi.fn();
 const gallery=new FocusGallery(root,works,[{name:'The vast',ids:['work-8','work-3']}],{asset:path=>`/${path}`,open,shareURL:id=>`/work/${id}`,reduced:()=>true,initialTheme:-1,initialID,onChange,onTheme});
 const click=(selector:string)=>root.querySelector<HTMLButtonElement>(selector)!.click();
 return {root,gallery,open,onChange,onTheme,click};
}
beforeEach(()=>{document.body.replaceChildren();localStorage.clear();});
afterEach(()=>vi.unstubAllGlobals());
describe('Focused artwork browsing',()=>{
 it('pairs the selected image with its source description and mounts only adjacent full images',()=>{
  const s=setup('work-4');expect(s.root.querySelector('.focus-title')!.textContent).toBe('Work 4');expect(s.root.querySelector('.focus-description')!.textContent).toBe('The source description 4.');expect(s.root.querySelectorAll('.focus-card')).toHaveLength(3);expect(s.root.querySelectorAll('.focus-strip button')).toHaveLength(7);expect(s.root.querySelector('[data-position="0"] img')!.getAttribute('src')).toBe('/art/4.webp');
 });
 it('keeps captions, thumbnail selection and opening behavior aligned during quick navigation',()=>{
  const s=setup();s.click('.focus-next');s.click('.focus-next');s.click('.focus-next');s.click('.focus-open');expect(s.open.mock.calls[0][0]).toBe('work-3');expect(s.root.querySelector('.focus-description')!.textContent).toBe('The source description 3.');expect(s.root.querySelector('[data-select="work-3"]')!.getAttribute('aria-current')).toBe('true');expect(s.onChange.mock.calls.at(-1)![0].id).toBe('work-3');
 });
 it('keeps navigation bounded at the first and last artworks',()=>{
  const s=setup();expect(s.root.querySelector<HTMLButtonElement>('.focus-prev')!.disabled).toBe(true);s.gallery.move(-1);expect(s.root.querySelector('.focus-count')!.textContent).toBe('1 of 10 artworks');s.gallery.select('work-9');expect(s.root.querySelector<HTMLButtonElement>('.focus-next')!.disabled).toBe(true);s.gallery.move(1);expect(s.root.querySelector('.focus-count')!.textContent).toBe('10 of 10 artworks');
 });
 it('uses the complete thematic sequence for navigation and viewer context',()=>{
  const s=setup();s.click('[data-theme="0"]');expect(s.root.querySelector('.focus-count')!.textContent).toBe('1 of 2 artworks');expect(s.onChange.mock.calls.at(-1)![1].map((w:Artwork)=>w.id)).toEqual(['work-8','work-3']);s.gallery.move(1);s.click('.focus-open');expect(s.open.mock.calls[0][0]).toBe('work-3');
 });
 it('supports direct selection from the thumbnail strip and keyboard navigation',()=>{
  const s=setup();s.click('[data-select="work-5"]');const stage=s.root.querySelector('.focus-stage')!;stage.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));stage.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));expect(s.open.mock.calls[0][0]).toBe('work-6');
 });
 it('persists saved works and offers recovery when the last saved work is removed',()=>{
  const s=setup();s.click('.focus-save');expect(JSON.parse(localStorage.getItem('designfor-art:saved')!)).toEqual(['work-0']);s.click('[data-theme="1"]');expect(s.root.querySelector('.focus-count')!.textContent).toBe('1 of 1 artworks');s.click('.focus-save');expect(s.root.querySelector<HTMLElement>('.focus-empty')!.hidden).toBe(false);s.click('.focus-empty button');expect(s.root.querySelector('.focus-count')!.textContent).toBe('1 of 10 artworks');
 });
 it('rolls back the saved indicator when browser storage fails',()=>{
  vi.stubGlobal('localStorage',{getItem:()=>null,setItem:()=>{throw new Error('unavailable');}});const s=setup();s.click('.focus-save');expect(s.root.querySelector('.focus-save')!.getAttribute('aria-pressed')).toBe('false');expect(s.root.querySelector('.focus-message')!.textContent).toContain('Saving is unavailable');
 });
 it('handles failed full images and late image events after leaving the gallery',()=>{
  const s=setup();const image=s.root.querySelector<HTMLImageElement>('[data-position="0"] img')!;image.dispatchEvent(new Event('error'));expect(s.root.querySelector<HTMLElement>('.focus-retry')!.hidden).toBe(false);s.click('.focus-retry');expect(s.root.querySelector<HTMLElement>('.focus-retry')!.hidden).toBe(true);s.gallery.dispose();expect(()=>image.dispatchEvent(new Event('load'))).not.toThrow();expect(()=>image.dispatchEvent(new Event('error'))).not.toThrow();
 });
 it('advances for a horizontal swipe while leaving vertical scrolling alone',()=>{
  const s=setup(),stage=s.root.querySelector<HTMLElement>('.focus-stage')!;stage.setPointerCapture=vi.fn();
  const pointer=(type:string,x:number,y:number)=>stage.dispatchEvent(new PointerEvent(type,{pointerId:1,isPrimary:true,pointerType:'touch',button:0,clientX:x,clientY:y,bubbles:true}));
  pointer('pointerdown',250,100);pointer('pointermove',80,110);pointer('pointerup',80,110);expect(s.root.querySelector('.focus-count')!.textContent).toBe('2 of 10 artworks');pointer('pointerdown',250,100);pointer('pointermove',240,300);pointer('pointerup',240,300);expect(s.root.querySelector('.focus-count')!.textContent).toBe('2 of 10 artworks');expect(s.open).not.toHaveBeenCalled();
 });
});

describe('Gallery recovery',()=>{
 it('reveals a failed image once a retry succeeds',()=>{const s=setup();const card=s.root.querySelector<HTMLElement>('[data-position="0"]')!,image=card.querySelector('img')!;image.dispatchEvent(new Event('error'));expect(card.classList.contains('failed')).toBe(true);s.click('.focus-retry');image.dispatchEvent(new Event('load'));expect(card.classList.contains('failed')).toBe(false);expect(card.classList.contains('loaded')).toBe(true);expect(card.getAttribute('aria-busy')).toBe('false');});
 it('restores a saved-only view and its selected artwork',()=>{localStorage.setItem('designfor-art:saved',JSON.stringify(['work-2','work-7']));const root=document.createElement('div');document.body.append(root);const onSaved=vi.fn();const gallery=new FocusGallery(root,works,[{name:'The vast',ids:['work-8','work-3']}],{asset:p=>`/${p}`,open:vi.fn(),shareURL:id=>`/work/${id}`,reduced:()=>true,initialTheme:-1,initialSaved:true,initialID:'work-7',onSaved,onTheme:vi.fn(),onChange:vi.fn()});expect(root.querySelector('.focus-title')!.textContent).toBe('Work 7');expect(root.querySelector('.focus-count')!.textContent).toBe('2 of 2 artworks');expect(root.querySelector('[data-theme="1"]')!.getAttribute('aria-pressed')).toBe('true');root.querySelector<HTMLButtonElement>('[data-theme="-1"]')!.click();expect(onSaved).toHaveBeenCalledWith(false);gallery.dispose();});
});


describe('Keyboard continuity and bounded rendering',()=>{
 it('moves focus from the outgoing artwork button to the selected artwork',()=>{
  const s=setup('work-4');const old=s.root.querySelector<HTMLButtonElement>('[data-position="0"]')!;old.focus();old.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));expect(document.activeElement).toBe(s.root.querySelector('[data-position="0"]'));expect(document.activeElement?.getAttribute('aria-label')).toBe('Open Work 5');expect(document.activeElement?.getAttribute('aria-hidden')).toBe('false');
 });
 it('keeps keyboard focus in the nearby strip when its previous button leaves the window',()=>{
  const s=setup('work-0');s.root.querySelector<HTMLButtonElement>('[data-select="work-0"]')!.focus();s.gallery.select('work-9');expect(document.activeElement?.getAttribute('data-select')).toBe('work-9');
 });
 it('reuses nearby thumbnails while keeping the image count bounded during long browsing',()=>{
  const s=setup('work-4');const kept=s.root.querySelector('[data-select="work-5"] img');s.gallery.move(1);expect(s.root.querySelector('[data-select="work-5"] img')).toBe(kept);for(let i=0;i<100;i++){s.gallery.select(`work-${i%10}`);expect(s.root.querySelectorAll('.focus-card').length).toBeLessThanOrEqual(3);}expect(s.root.querySelectorAll('.focus-card')).toHaveLength(2);expect(s.root.querySelectorAll('.focus-strip img')).toHaveLength(7);
 });
 it('moves focus to recovery when removing the last saved work',()=>{
  const s=setup();s.click('.focus-save');s.click('[data-theme="1"]');s.root.querySelector<HTMLButtonElement>('.focus-save')!.focus();s.click('.focus-save');expect(document.activeElement).toBe(s.root.querySelector('.focus-empty button'));
 });
 it('announces the new loading state while retrying an unavailable image',()=>{
  const s=setup();const card=s.root.querySelector<HTMLElement>('[data-position="0"]')!;card.querySelector('img')!.dispatchEvent(new Event('error'));s.click('.focus-retry');expect(card.getAttribute('aria-busy')).toBe('true');
 });
});
