import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import fs from 'node:fs';
const html=fs.readFileSync('index.html','utf8').replace(/<script[\s\S]*?<\/script>/g,'');
function media(reduced=false){vi.stubGlobal('matchMedia',(query:string)=>({matches:reduced&&query.includes('prefers-reduced-motion'),media:query,addEventListener:vi.fn(),removeEventListener:vi.fn()}));}
async function load(){await import('../src/main');}
beforeEach(()=>{vi.resetModules();document.documentElement.innerHTML=html;history.replaceState(null,'','/?view=archive');media();});
afterEach(()=>{vi.unstubAllGlobals();});
describe('Gallery acceptance states',()=>{
 it('renders each inventoried work exactly once in the archive',async()=>{await load();const links=[...document.querySelectorAll<HTMLAnchorElement>('#grid a')];expect(links).toHaveLength(156);expect(new Set(links.map(a=>a.pathname)).size).toBe(156);expect(links.every(a=>a.querySelector('img')?.alt)).toBe(true);});
 it('handles empty search and restores the full archive',async()=>{await load();const input=document.querySelector<HTMLInputElement>('#search')!;input.value='unmatched-xyz';input.dispatchEvent(new Event('input'));expect(document.querySelector('#empty')?.hasAttribute('hidden')).toBe(false);document.querySelector<HTMLButtonElement>('#clear-filters')!.click();expect(document.querySelectorAll('#grid a')).toHaveLength(156);});
 it('opens a direct work URL with its exact source caption',async()=>{history.replaceState(null,'','/work/kannappa-the-water-offering?view=archive');await load();expect(document.querySelector<HTMLDialogElement>('#artwork')!.open).toBe(true);expect(document.querySelector('#source-caption')!.textContent).toContain('OWNERSHIP NOTICE: © 2026 @design.for.art.');expect(document.querySelector('#work-title')!.textContent).toBe('Kannappa · The Water Offering');});
 it('starts in the archive for reduced-motion visitors',async()=>{history.replaceState(null,'','/');media(true);await load();expect(document.querySelector<HTMLElement>('#archive')!.hidden).toBe(false);expect(document.querySelectorAll('canvas')).toHaveLength(0);});
 it('automatically opens the archive when WebGL cannot be created',async()=>{history.replaceState(null,'','/?view=space');vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(null);vi.spyOn(console,'error').mockImplementation(()=>{});await load();await vi.waitFor(()=>expect(document.querySelector<HTMLElement>('#notice')!.hidden).toBe(false));expect(document.querySelector<HTMLElement>('#archive')!.hidden).toBe(false);expect(document.querySelector('#notice')!.textContent).toMatch(/spatial view could not load/);expect(document.querySelectorAll('#grid a')).toHaveLength(156);});
});
