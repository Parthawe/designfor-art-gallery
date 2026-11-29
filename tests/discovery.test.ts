import {describe,it,expect,vi,beforeEach} from 'vitest';
import {Discovery,discoveryOrder,discoveryStep,readSaved,discoveryPose,discoveryDuration} from '../src/discovery';
import type {Artwork} from '../src/types';
const works=Array.from({length:6},(_,i)=>({id:`work-${i}`,title:`Work ${i}`,collection:i<3?'One':'Two',width:1080,height:1350,image:`${i}.webp`,thumbnail:`${i}-thumb.webp`,alt:`Artwork ${i}`,description:'',sourceCaption:null,titleSource:'filename',provenance:'',sha256:'',processNotes:''} satisfies Artwork));
beforeEach(()=>localStorage.clear());
function setup(){const root=document.createElement('div');document.body.append(root);const open=vi.fn(),library=vi.fn(),onTheme=vi.fn();const discovery=new Discovery(root,works,[{name:'The vast',ids:['work-4','work-1']}],{asset:p=>p,open,library,shareURL:id=>`/work/${id}`,reduced:()=>true,initialTheme:-1,onTheme});const click=(selector:string)=>root.querySelector<HTMLButtonElement>(selector)!.click();return {root,open,library,onTheme,discovery,click,clean:()=>{discovery.dispose();root.remove();}};}
describe('Discovery sequencing',()=>{
 it('interleaves collections without dropping or repeating works',()=>{expect(discoveryOrder(works).map(w=>w.id)).toEqual(['work-0','work-3','work-1','work-4','work-2','work-5']);});
 it('accepts vertical swipes and quick flicks but rejects small drags',()=>{expect(discoveryStep(-120,0,500)).toBe(1);expect(discoveryStep(120,0,500)).toBe(-1);expect(discoveryStep(-30,-.8,500)).toBe(1);expect(discoveryStep(-10,-.8,500)).toBe(0);});
 it('recovers from corrupt saved data and excludes unknown IDs',()=>{expect([...readSaved({getItem:()=>'{bad'},new Set(['work-0']))]).toEqual([]);expect([...readSaved({getItem:()=>'["work-0","private",3,"work-0"]'},new Set(['work-0']))]).toEqual(['work-0']);});
});
describe('Discovery controls',()=>{
 it('shows only the active artwork and two neighbors, with no wrap at endpoints',async()=>{const s=setup();expect(s.root.querySelectorAll('.discovery-card')).toHaveLength(2);await s.discovery.move(-1);expect(s.root.querySelector('.discovery-count')!.textContent).toBe('1 / 6');await s.discovery.move(1);expect(s.root.querySelectorAll('.discovery-card')).toHaveLength(3);expect(s.root.querySelector('.discovery-count')!.textContent).toBe('2 / 6');s.clean();});
 it('switches theme and opens the actual displayed artwork',()=>{const s=setup();s.root.querySelectorAll<HTMLButtonElement>('.discovery-themes button')[1].click();s.click('.discovery-open');expect(s.open.mock.calls[0][0]).toBe('work-4');expect(s.onTheme).toHaveBeenCalledWith(0);expect(s.root.querySelector('.discovery-count')!.textContent).toBe('1 / 2');s.clean();});
 it('persists saved works and recovers from an empty saved collection',()=>{const s=setup();s.click('.discovery-save');expect(JSON.parse(localStorage.getItem('designfor-art:saved')!)).toEqual(['work-0']);s.click('[data-mode="saved"]');expect(s.root.querySelector('.discovery-count')!.textContent).toBe('1 / 1');s.click('.discovery-save');expect(s.root.querySelector<HTMLElement>('.discovery-empty')!.hidden).toBe(false);s.click('.discovery-empty button');expect(s.root.querySelector('.discovery-count')!.textContent).toBe('1 / 6');s.clean();});
 it('returns to the full archive through the library control',()=>{const s=setup();s.click('[data-mode="library"]');expect(s.library).toHaveBeenCalledOnce();s.clean();});
 it('opens the current work with Enter and advances with ArrowDown',()=>{const s=setup();const deck=s.root.querySelector('.discovery-deck')!;deck.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));deck.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));expect(s.open.mock.calls[0][0]).toBe('work-3');s.clean();});
});

describe('Vertical discovery gestures',()=>{
 it('advances on an upward drag without opening the work',()=>{const s=setup();const deck=s.root.querySelector<HTMLElement>('.discovery-deck')!;deck.setPointerCapture=vi.fn();const touch=(type:string,y:number)=>deck.dispatchEvent(new PointerEvent(type,{pointerId:1,isPrimary:true,pointerType:'touch',button:0,clientX:180,clientY:y,cancelable:true}));touch('pointerdown',400);touch('pointermove',180);touch('pointerup',180);expect(s.root.querySelector('.discovery-count')!.textContent).toBe('2 / 6');expect(s.open).not.toHaveBeenCalled();s.clean();});
 it('returns to the current card when the gesture is cancelled',()=>{const s=setup();const deck=s.root.querySelector<HTMLElement>('.discovery-deck')!;deck.setPointerCapture=vi.fn();for(const [type,y] of [['pointerdown',400],['pointermove',180],['pointercancel',180]] as const)deck.dispatchEvent(new PointerEvent(type,{pointerId:1,isPrimary:true,pointerType:'touch',button:0,clientX:180,clientY:y,cancelable:true}));expect(s.root.querySelector('.discovery-count')!.textContent).toBe('1 / 6');s.clean();});
});

describe('Immersive discovery continuity',()=>{
 it('promotes the same loaded neighboring image instead of rebuilding it',async()=>{const s=setup();const image=s.root.querySelector('[data-position="1"] img');await s.discovery.move(1);expect(s.root.querySelector('[data-position="0"] img')).toBe(image);s.clean();});
 it('brings the next image from depth to its exact full-size resting plane',()=>{expect(discoveryPose(0,500).incoming).toContain('-260px');expect(discoveryPose(-500,500)).toEqual({direction:1,active:'translate3d(0,-500px,-220px) rotateX(20deg)',incoming:'translate3d(0,0px,0px) rotateX(0deg)'});});
 it('uses shorter remaining travel for a long or fast swipe without an abrupt snap',()=>{expect(discoveryDuration(0,0,500)).toBe(360);expect(discoveryDuration(-250,-1,500)).toBe(220);expect(discoveryDuration(-20,-.1,500)).toBeGreaterThan(300);});
});
