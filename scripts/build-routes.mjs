import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

export const defaultSiteURL = 'https://parthawe.github.io/designfor-art-gallery/';
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function publicationURL(value = defaultSiteURL) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error('SITE_URL must be an HTTPS site URL without credentials, query or fragment.');
  }
  url.pathname = url.pathname.replace(/\/*$/, '/');
  return url.href;
}

export function pageHTML(html, {title, description, url, image, alt, width, height}) {
  // Replace existing publication metadata so a derived page has one canonical identity.
  const clean = html
    .replace(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi, '')
    .replace(/<meta\b(?=[^>]*(?:property|name)=["'](?:og:|twitter:)[^"']*["'])[^>]*>/gi, '');
  const properties = {
    'og:type':'website', 'og:site_name':'Design.for.art', 'og:locale':'en_US',
    'og:title':title, 'og:description':description, 'og:url':url,
    'og:image':image, 'og:image:type':'image/jpeg',
    'og:image:width':width, 'og:image:height':height, 'og:image:alt':alt,
  };
  const twitter = {
    'twitter:card':'summary_large_image', 'twitter:title':title,
    'twitter:description':description, 'twitter:image':image, 'twitter:image:alt':alt,
  };
  const tags = [
    `<link rel="canonical" href="${escape(url)}">`,
    ...Object.entries(properties).map(([key,value]) => `<meta property="${key}" content="${escape(value)}">`),
    ...Object.entries(twitter).map(([key,value]) => `<meta name="${key}" content="${escape(value)}">`),
  ].join('\n');
  return clean
    .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escape(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/i, () => `<meta name="description" content="${escape(description)}">`)
    .replace(/<\/head>/i, () => `${tags}\n</head>`);
}

export async function buildRoutes({directory = 'dist', works, stories = [], siteURL = defaultSiteURL}) {
  const site = publicationURL(siteURL);
  if (!works.length) throw new Error('The gallery needs at least one artwork.');
  const html = await fs.readFile(path.join(directory, 'index.html'), 'utf8');
  const shareDirectory = path.join(directory, 'share');
  await fs.mkdir(shareDirectory, {recursive:true});
  const previews = new Map();
  // Bound image processing memory; each JPEG keeps the full portrait composition.
  const sharingImages = [...works, ...stories.map(story=>({...story.frames[0],id:`story-${story.id}`}))];
  for (let start = 0; start < sharingImages.length; start += 8) {
    await Promise.all(sharingImages.slice(start, start + 8).map(async work => {
      const filename = `${work.id}.jpg`;
      const info = await sharp(path.join(directory, work.image))
        .resize({width:864, withoutEnlargement:true})
        .flatten({background:'#f5f5f7'})
        .jpeg({quality:85, mozjpeg:true})
        .toFile(path.join(shareDirectory, filename));
      previews.set(work.id, {image:new URL(`share/${filename}`, site).href, width:info.width, height:info.height});
    }));
  }
  const entries = [site];
  for (const work of works) {
    const dir = path.join(directory, 'work', work.id);
    await fs.mkdir(dir, {recursive:true});
    const url = new URL(`work/${work.id}/`, site).href;
    await fs.writeFile(path.join(dir, 'index.html'), pageHTML(html, {
      title:`${work.title} · Design.for.art`, description:work.description || work.alt,
      url, alt:work.alt, ...previews.get(work.id),
    }));
    entries.push(url);
  }
  for (const story of stories) {
    const dir=path.join(directory,'story',story.id),url=new URL(`story/${story.id}/`,site).href;
    await fs.mkdir(dir,{recursive:true});
    await fs.writeFile(path.join(dir,'index.html'),pageHTML(html,{
      title:`${story.title} · Design.for.art`,description:story.description,url,alt:story.frames[0].alt,...previews.get(`story-${story.id}`),
    }));
    entries.push(url);
  }
  const cover = stories.length?{...stories[0].frames[0],id:`story-${stories[0].id}`} : works.find(work => work.id === 'krishna-under-govardhan') || works[0];
  await fs.writeFile(path.join(directory, 'index.html'), pageHTML(html, {
    title:'Design.for.art · Artwork Library',
    description:`Browse ${works.length} mythological artworks${stories.length?` and ${stories.length} illustrated story chapters`:''} by Design.for.art. Explore collections and open each artwork in full.`,
    url:site, alt:cover.alt, ...previews.get(cover.id),
  }));
  await fs.writeFile(path.join(directory, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.map(url => `  <url><loc>${escape(url)}</loc></url>`).join('\n')}\n</urlset>\n`);
  await fs.writeFile(path.join(directory, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap.xml', site).href}\n`);
  await fs.writeFile(path.join(directory, 'artworks.json'), JSON.stringify(works));
  await fs.writeFile(path.join(directory, 'stories.json'), JSON.stringify(stories));
  await fs.writeFile(path.join(directory, '.nojekyll'), '');
  console.log(`Generated ${works.length} artwork pages and ${stories.length} chapter pages with JPEG sharing previews and a sitemap.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const works = JSON.parse(await fs.readFile('artworks.json', 'utf8'));
  const stories = JSON.parse(await fs.readFile('stories.json', 'utf8'));
  await buildRoutes({works, stories, siteURL:process.env.SITE_URL || defaultSiteURL});
}
