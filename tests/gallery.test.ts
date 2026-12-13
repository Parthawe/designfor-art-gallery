import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import fs from 'node:fs';
const html=fs.readFileSync('index.html','utf8').replace(/<script[\s\S]*?<\/script>/g,'');
function media(reduced=false){vi.stubGlobal('matchMedia',(query:string)=>({matches:reduced&&query.includes('prefers-reduced-motion'),media:query,addEventListener:vi.fn(),removeEventListener:vi.fn()}));}
async function load(){await import('../src/main');}
beforeEach(()=>{vi.resetModules();document.documentElement.innerHTML=html;history.replaceState(null,'','/?view=archive');media();Object.defineProperty(HTMLImageElement.prototype,'decode',{configurable:true,value:()=>Promise.resolve()});});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
describe('Gallery acceptance states',()=>{
 it('renders each inventoried work exactly once in the archive',async()=>{await load();const links=[...document.querySelectorAll<HTMLAnchorElement>('#grid a')];expect(links).toHaveLength(160);expect(new Set(links.map(a=>a.pathname)).size).toBe(160);expect(links.every(a=>a.querySelector('img')?.alt)).toBe(true);});
 it('makes the four approved additions discoverable with their supplied captions',async()=>{await load();const ids=[...document.querySelectorAll<HTMLAnchorElement>('#grid a')].slice(0,4).map(a=>a.pathname.split('/').pop());expect(ids).toEqual(['vithoba-the-brick-in-the-mist','nataraja-the-ring-before-dawn','arjuna-the-fish-in-the-water','bhairava-the-last-lamp-at-the-gate']);const input=document.querySelector<HTMLInputElement>('#search')!;input.value='Nataraja';input.dispatchEvent(new Event('input'));const links=document.querySelectorAll<HTMLAnchorElement>('#grid a');expect(links).toHaveLength(1);links[0].click();expect(document.querySelector('#source-caption')!.textContent).toContain("This imagined flooded hall draws on Shiva Nataraja's traditional drum");expect(document.querySelector('#source-caption')!.textContent).toContain('OWNERSHIP NOTICE: © 2026 @design.for.art.');});
 it('handles empty search and restores the full archive',async()=>{await load();const input=document.querySelector<HTMLInputElement>('#search')!;input.value='unmatched-xyz';input.dispatchEvent(new Event('input'));expect(document.querySelector('#empty')?.hasAttribute('hidden')).toBe(false);document.querySelector<HTMLButtonElement>('#clear-filters')!.click();expect(document.querySelectorAll('#grid a')).toHaveLength(160);});
 it('opens a direct work URL with its exact source caption',async()=>{history.replaceState(null,'','/work/kannappa-the-water-offering?view=archive');await load();expect(document.querySelector<HTMLDialogElement>('#artwork')!.open).toBe(true);expect(document.querySelector('#source-caption')!.textContent).toContain('OWNERSHIP NOTICE: © 2026 @design.for.art.');expect(document.querySelector('#work-title')!.textContent).toBe('Kannappa · The Water Offering');});
 it('keeps artwork and image links inside the GitHub Pages project path',async()=>{vi.stubEnv('BASE_URL','/designfor-art-gallery/');history.replaceState(null,'','/designfor-art-gallery/?view=archive');await load();const link=document.querySelector<HTMLAnchorElement>('#grid a')!;expect(link.pathname).toMatch(/^\/designfor-art-gallery\/work\//);link.click();await vi.waitFor(()=>expect(new URL(document.querySelector<HTMLImageElement>('#work-image')!.src).pathname).toMatch(/^\/designfor-art-gallery\/art\//));expect(location.pathname).toMatch(/^\/designfor-art-gallery\/work\//);});
 it('starts in the static chapter library for reduced-motion visitors',async()=>{history.replaceState(null,'','/');media(true);await load();expect(document.querySelector<HTMLElement>('#stories')!.hidden).toBe(false);expect(document.querySelectorAll('canvas')).toHaveLength(0);});
 it('opens the focused gallery without requiring a GPU',async()=>{history.replaceState(null,'','/?view=space');vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(null);await load();expect(document.querySelector<HTMLElement>('#exhibition')!.hidden).toBe(false);expect(document.querySelector('.focus-count')!.textContent).toBe('1 of 160 artworks');expect(document.querySelectorAll('canvas')).toHaveLength(0);document.querySelector<HTMLButtonElement>('.focus-next')!.click();expect(document.querySelector('.focus-count')!.textContent).toBe('2 of 160 artworks');});
 it('opens with one full artwork and defers the complete thumbnail grid',async()=>{history.replaceState(null,'','/?view=space');await load();expect(document.querySelector('.focus-title')!.textContent).toBe('Krishna Under Govardhan');expect(document.querySelectorAll('#grid a')).toHaveLength(0);expect(document.querySelectorAll('.focus-card')).toHaveLength(2);document.querySelector<HTMLButtonElement>('#show-archive')!.click();expect(document.querySelectorAll('#grid a')).toHaveLength(160);});
 it('restores a focused artwork from a shared browsing URL',async()=>{history.replaceState(null,'','/?view=space&theme=all&focus=nataraja-the-ring-before-dawn');await load();expect(document.querySelector('.focus-title')!.textContent).toBe('Nataraja · The Ring Before Dawn');expect(document.querySelector<HTMLButtonElement>('[data-select="nataraja-the-ring-before-dawn"]')!.getAttribute('aria-current')).toBe('true');});
 it('recovers from a malformed artwork URL instead of blanking the gallery',async()=>{history.replaceState(null,'','/work/%E0%A4%A');await load();expect(document.querySelector<HTMLElement>('#archive')!.hidden).toBe(false);expect(document.querySelector('#notice')!.textContent).toContain('artwork link was not found');});
 it('keeps collection navigation inert until it is explicitly opened',async()=>{await load();const sidebar=document.querySelector<HTMLElement>('#sidebar')!;expect(sidebar.inert).toBe(true);document.querySelector<HTMLButtonElement>('#sidebar-toggle')!.click();expect(sidebar.inert).toBe(false);document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));expect(sidebar.inert).toBe(true);expect(document.activeElement?.id).toBe('sidebar-toggle');});
});

describe('Browsing state and public sharing',()=>{
 it('restores saved mode from a permanent browsing URL',async()=>{localStorage.setItem('designfor-art:saved',JSON.stringify(['nataraja-the-ring-before-dawn','vithoba-the-brick-in-the-mist']));history.replaceState(null,'','/?view=space&theme=all&saved=1&focus=nataraja-the-ring-before-dawn');await load();expect(document.querySelector('.focus-title')!.textContent).toBe('Nataraja · The Ring Before Dawn');expect(document.querySelector('.focus-count')!.textContent).toContain('of 2 artworks');expect(document.querySelector('[data-theme="4"]')!.getAttribute('aria-pressed')).toBe('true');localStorage.clear();});
 it('records saved mode when selected and clears it on a theme change',async()=>{history.replaceState(null,'','/?view=space&theme=all');localStorage.setItem('designfor-art:saved','["vithoba-the-brick-in-the-mist"]');await load();document.querySelector<HTMLButtonElement>('[data-theme="4"]')!.click();expect(new URLSearchParams(location.search).get('saved')).toBe('1');document.querySelector<HTMLButtonElement>('[data-theme="0"]')!.click();expect(new URLSearchParams(location.search).has('saved')).toBe(false);localStorage.clear();});
 it('copies a canonical artwork link without personal browsing state',async()=>{const writeText=vi.fn().mockResolvedValue(undefined);vi.stubGlobal('navigator',{clipboard:{writeText}});history.replaceState(null,'','/work/nataraja-the-ring-before-dawn?view=archive&q=my-search');await load();document.querySelector<HTMLButtonElement>('#copy-link')!.click();await vi.waitFor(()=>expect(writeText).toHaveBeenCalledWith('http://localhost:4173/work/nataraja-the-ring-before-dawn/'));});
});

describe('Empty saved-state recovery',()=>{
 it('keeps an empty Saved view in its URL and restores it on reload',async()=>{localStorage.clear();history.replaceState(null,'','/?view=space&theme=all');await load();document.querySelector<HTMLButtonElement>('[data-theme="4"]')!.click();expect(new URLSearchParams(location.search).get('saved')).toBe('1');expect(document.querySelector<HTMLElement>('.focus-empty')!.hidden).toBe(false);});
});

describe('Archive thematic discovery',()=>{
 it('restores a theme and intersects it with collection and search',async()=>{
  history.replaceState(null,'','/?view=archive&exhibition=2');await load();
  expect(document.querySelector('#archive-title')!.textContent).toBe('The offering');
  expect(document.querySelectorAll('#grid a')).toHaveLength(5);
  expect(document.querySelector('[data-archive-theme="2"]')!.getAttribute('aria-pressed')).toBe('true');
  const input=document.querySelector<HTMLInputElement>('#search')!;input.value='Sudama';input.dispatchEvent(new Event('input'));
  expect(document.querySelectorAll('#grid a')).toHaveLength(1);
  expect(location.search).toContain('exhibition=2');
  document.querySelector<HTMLButtonElement>('#archive-surprise')!.click();
  expect(location.pathname).toContain('sudama-a-handful-of-rice');
 });
 it('keeps sidebar themes inside the archive and clears every filter on reset',async()=>{
  await load();document.querySelector<HTMLButtonElement>('[data-route="3"]')!.click();
  expect(document.querySelector<HTMLElement>('#archive')!.hidden).toBe(false);
  expect(document.querySelector('#archive-title')!.textContent).toBe('The elements');
  expect(document.querySelectorAll('#grid a')).toHaveLength(5);
  const input=document.querySelector<HTMLInputElement>('#search')!;input.value='unmatched-xyz';input.dispatchEvent(new Event('input'));
  expect(document.querySelector<HTMLButtonElement>('#archive-surprise')!.disabled).toBe(true);
  document.querySelector<HTMLButtonElement>('#reset-archive')!.click();
  expect(document.querySelectorAll('#grid a')).toHaveLength(160);
  expect(new URLSearchParams(location.search).has('exhibition')).toBe(false);
  expect(document.querySelector<HTMLButtonElement>('#archive-surprise')!.disabled).toBe(false);
 });
});
