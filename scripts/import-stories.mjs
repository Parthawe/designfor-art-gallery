import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

export function parseStoryOrder(text){
 const entries=[...text.matchAll(/^(\d{2}-[a-z0-9-]+\.png)(?:[^\S\r\n]*[—–-][^\S\r\n]*(.*))?/gm)].map(match=>({filename:match[1],description:match[2]||''}));
 assert.ok(entries.length>=2,'A chapter needs at least two ordered images.');
 assert.equal(new Set(entries.map(e=>e.filename)).size,entries.length,'Duplicate image in slide order.');
 entries.forEach((entry,index)=>assert.equal(Number(entry.filename.slice(0,2)),index+1,'Slide numbers must be consecutive.'));
 return entries;
}
const slug=value=>value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

// The input is a private, publication-ready folder export. Originals and connector tickets are never published.
export async function importStories(sourceRoot){
 assert.ok(sourceRoot,'Pass a private folder containing chapter folders.');
 const stories=JSON.parse(await fs.readFile('stories.json','utf8'));
 const posters=JSON.parse(await fs.readFile('artworks.json','utf8'));
 const assets=new Map([...stories.flatMap(s=>s.frames),...posters].map(f=>[f.sha256,f]));
 let imported=0;
 for(const entry of await fs.readdir(sourceRoot,{withFileTypes:true})){
  if(!entry.isDirectory())continue;
  const dir=path.join(sourceRoot,entry.name);
  let receipt;try{receipt=JSON.parse(await fs.readFile(path.join(dir,'chapter.json'),'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
  const id=receipt?.id||slug(entry.name),caption=receipt?.caption??await fs.readFile(path.join(dir,'Instagram captions.txt'),'utf8'),order=receipt?.order??await fs.readFile(path.join(dir,'Slide order.txt'),'utf8');
  assert.match(id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  const title=caption.split(/\r?\n/).find(line=>line.trim())?.replace(/^#+\s*|\*\*/g,'').trim();
  assert.ok(title&&title.length<=180,`${id}: missing source title`);
  const description=caption.trim().split(/\r?\n\s*\r?\n/)[1]?.trim();assert.ok(description,`${id}: missing source description`);
  const sequence=parseStoryOrder(order);
  // Decode and validate the complete chapter before preparing its public derivatives.
  const originals=await Promise.all(sequence.map(async item=>{const bytes=await fs.readFile(path.join(dir,item.filename));const metadata=await sharp(bytes).metadata();return {...item,bytes,width:metadata.width,height:metadata.height,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};}));
  await fs.mkdir(`public/stories/${id}`,{recursive:true});
  const frames=[];
  for(const [index,original] of originals.entries()){
   const name=original.filename.replace(/\.png$/,''),stem=`/stories/${id}/${name}`;
   const kind=/print-in-real-life/.test(name)?'print':'scene';
   if(kind==='print')assert.equal(index,originals.length-1,`${id}: put the print study after the story`);
   const prior=assets.get(original.sha256),image=prior?.image||`${stem}.webp`,thumbnail=prior?.thumbnail||`${stem}-thumb.webp`;
   if(!prior){for(const [file,width,quality] of [[image,1080,86],[thumbnail,560,78]])await sharp(original.bytes).resize({width,withoutEnlargement:true}).webp({quality}).toFile(`public${file}`);}
   const frameTitle=name.replace(/^\d+-/,'').replace(/-/g,' ').replace(/^./,c=>c.toUpperCase());
   const frame={id:`${id}-${String(index+1).padStart(2,'0')}`,title:frameTitle,description:original.description,kind,width:original.width,height:original.height,image,thumbnail,sha256:original.sha256,alt:`${title}: ${original.description||frameTitle} ${kind==='print'?'Print presentation study.':'AI-generated illustration.'}`};
   frames.push(frame);assets.set(frame.sha256,frame);
  }
  const existing=stories.findIndex(s=>s.id===id);
  const story={id,title,description,caption,archiveDate:receipt?.folder.created||stories[existing]?.archiveDate||new Date().toISOString(),provenance:`Design.for.art story archive / ${receipt?.folder.title||entry.name}`,frames};
  if(existing>=0)stories[existing]=story;else stories.push(story);imported++;
 }
 stories.sort((a,b)=>b.archiveDate.localeCompare(a.archiveDate));
 await fs.writeFile('stories.json',JSON.stringify(stories,null,2)+'\n');
 console.log(`Imported ${imported} chapters. Library: ${stories.length} chapters.`);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await importStories(process.argv[2]);
