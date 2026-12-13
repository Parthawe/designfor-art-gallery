// @vitest-environment node
import {afterEach, describe, expect, it} from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {Window} from 'happy-dom';
import {buildRoutes, pageHTML, publicationURL} from '../scripts/build-routes.mjs';

const directories:string[] = [];
afterEach(async () => {await Promise.all(directories.splice(0).map(directory => fs.rm(directory, {recursive:true, force:true})));});
const html = '<!doctype html><html><head><title>Gallery</title><meta name="description" content="Gallery"></head><body><main>Existing gallery interface</main><script src="/assets/app.js"></script></body></html>';
function documentFor(source:string) {const window = new Window(); window.document.write(source); return window.document;}

describe('Public artwork sharing', () => {
  it('publishes refreshable chapter links with a chapter-specific cover and caption description', async()=>{
    const directory=await fs.mkdtemp(path.join(os.tmpdir(),'chapter-publication-'));directories.push(directory);
    await fs.mkdir(path.join(directory,'art'));await fs.writeFile(path.join(directory,'index.html'),html);
    await sharp({create:{width:128,height:160,channels:3,background:'#887766'}}).webp().toFile(path.join(directory,'art','cover.webp'));
    const work={id:'original',title:'Original',image:'art/cover.webp',alt:'Original artwork',description:'An original work.'};
    const story={id:'shelter',title:'Kṛṣṇa · The Shelter',description:'The valley finds shelter.',frames:[{image:'art/cover.webp',alt:'The rain reaches the valley.'}]};
    await buildRoutes({directory,works:[work],stories:[story],siteURL:'https://example.com/gallery/'});
    const page=documentFor(await fs.readFile(path.join(directory,'story','shelter','index.html'),'utf8'));
    expect(page.title).toBe('Kṛṣṇa · The Shelter · Design.for.art');
    expect(page.querySelector('link[rel="canonical"]')!.getAttribute('href')).toBe('https://example.com/gallery/story/shelter/');
    expect(page.querySelector('meta[property="og:image"]')!.getAttribute('content')).toBe('https://example.com/gallery/share/story-shelter.jpg');
    expect(page.querySelector('meta[name="description"]')!.getAttribute('content')).toBe(story.description);
    expect(await fs.readFile(path.join(directory,'sitemap.xml'),'utf8')).toContain('/story/shelter/');
    expect(JSON.parse(await fs.readFile(path.join(directory,'stories.json'),'utf8'))).toEqual([story]);
  });
  it('escapes source text, replaces inherited preview tags and preserves the interface', () => {
    const metadata = {title:'Rama & Sita <study> $&', description:'A "lamp" & a river <script>bad()</script> $&', url:'https://example.com/gallery/work/rama/', image:'https://example.com/gallery/share/rama.jpg', alt:'A figure & a "lamp"', width:864, height:1080};
    const result = pageHTML(pageHTML(html, metadata), metadata);
    const doc = documentFor(result);
    expect(doc.title).toBe(metadata.title);
    expect(doc.querySelector('meta[name="description"]')!.getAttribute('content')).toBe(metadata.description);
    expect(doc.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(doc.querySelectorAll('meta[property="og:image"]')).toHaveLength(1);
    expect(doc.querySelector('meta[property="og:image:alt"]')!.getAttribute('content')).toBe(metadata.alt);
    expect(doc.querySelectorAll('script')).toHaveLength(1);
    expect(doc.querySelector('main')!.textContent).toBe('Existing gallery interface');
  });

  it('normalizes a deployment subdirectory and rejects unusable public URLs', () => {
    expect(publicationURL('https://example.com/gallery')).toBe('https://example.com/gallery/');
    for (const url of ['http://example.com/', 'https://user:secret@example.com/', 'https://example.com/?draft=1', 'https://example.com/#art']) {
      expect(() => publicationURL(url)).toThrow(/HTTPS site URL/);
    }
  });

  it('publishes distinct, uncropped previews and crawler-visible metadata for every work', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'gallery-publication-'));
    directories.push(directory);
    await fs.mkdir(path.join(directory, 'art'));
    await fs.writeFile(path.join(directory, 'index.html'), html);
    const works = [
      {id:'first-work', title:'FIRST & FOREMOST', image:'art/first.webp', alt:'A red painting', description:null},
      {id:'second-work', title:'THE SECOND WORK', image:'art/second.webp', alt:'A blue painting', description:'A quiet blue scene.'},
    ];
    await sharp({create:{width:1080, height:1350, channels:3, background:'#cc0000'}}).webp().toFile(path.join(directory, works[0].image));
    await sharp({create:{width:400, height:500, channels:3, background:'#0000cc'}}).webp().toFile(path.join(directory, works[1].image));
    const site = 'https://example.com/gallery/';
    await buildRoutes({directory, works, siteURL:site});
    for (const work of works) {
      const doc = documentFor(await fs.readFile(path.join(directory, 'work', work.id, 'index.html'), 'utf8'));
      expect(doc.querySelector('link[rel="canonical"]')!.getAttribute('href')).toBe(`${site}work/${work.id}/`);
      expect(doc.querySelector('meta[property="og:url"]')!.getAttribute('content')).toBe(`${site}work/${work.id}/`);
      expect(doc.querySelector('meta[property="og:image"]')!.getAttribute('content')).toBe(`${site}share/${work.id}.jpg`);
      expect(doc.querySelector('meta[property="og:description"]')!.getAttribute('content')).toBe(work.description || work.alt);
      expect(doc.querySelector('meta[name="twitter:card"]')!.getAttribute('content')).toBe('summary_large_image');
      const preview = await sharp(path.join(directory, 'share', `${work.id}.jpg`)).metadata();
      expect([preview.format, preview.width, preview.height]).toEqual(work.id === 'first-work' ? ['jpeg', 864, 1080] : ['jpeg', 400, 500]);
      expect(doc.querySelector('meta[property="og:image:width"]')!.getAttribute('content')).toBe(String(preview.width));
      const stats = await sharp(path.join(directory, 'share', `${work.id}.jpg`)).stats();
      expect(work.id === 'first-work' ? stats.channels[0].mean > stats.channels[2].mean : stats.channels[2].mean > stats.channels[0].mean).toBe(true);
    }
    const root = documentFor(await fs.readFile(path.join(directory, 'index.html'), 'utf8'));
    expect(root.querySelector('link[rel="canonical"]')!.getAttribute('href')).toBe(site);
    expect(root.querySelector('meta[property="og:description"]')!.getAttribute('content')).toContain('2 mythological artworks');
    const sitemap = await fs.readFile(path.join(directory, 'sitemap.xml'), 'utf8');
    expect(sitemap.match(/<loc>/g)).toHaveLength(3);
    expect(sitemap).toContain(`${site}work/second-work/`);
    expect(sitemap).not.toMatch(/lastmod|localhost|\?view=/);
    expect(await fs.readFile(path.join(directory, 'robots.txt'), 'utf8')).toContain(`Sitemap: ${site}sitemap.xml`);
  });
});
