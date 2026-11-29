import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
const batch=path.resolve(process.argv[2]||'');
assert.ok(process.argv[2],'Pass the private, reviewed batch directory as the first argument.');
const review=JSON.parse(await fs.readFile(path.join(batch,'run-status.json'),'utf8'));
assert.equal(review.status,'complete-verified','Only a reviewed, complete batch can enter the public gallery.');
assert.equal(review.review.length,4,'Expected a four-work reviewed batch.');
const sheet=await fs.readFile(path.join(batch,'Instagram captions.txt'),'utf8');
const [captions,notes='']=sheet.split('SOURCES AND ART-DIRECTION NOTES');
const entries=captions.split('────────────────────────────────').map(s=>s.trim());
assert.equal(entries.length,4,'Caption count must match the reviewed artwork count.');
const works=JSON.parse(await fs.readFile('artworks.json','utf8'));
let inventory=null;try{inventory=JSON.parse(await fs.readFile('inventory.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
const additions=[];
for(const [i,entry] of entries.entries()){
 const split=entry.indexOf('\n\n'),filename=entry.slice(0,split),caption=entry.slice(split+2).trim(),paragraphs=caption.split('\n\n');
 assert.match(filename,/^\d{2}-[a-z0-9-]+\.png$/);
 const id=filename.replace(/^\d{2}-/,'').replace(/\.png$/,'');
 const approval=review.review.find(w=>w.file===filename);assert.ok(approval,`No review for ${filename}`);
 for(const field of ['full_size_review','thumbnail_review','caption_review'])assert.equal(approval[field],'pass',`${filename}: ${field} not approved`);
 const original=path.join(batch,filename),bytes=await fs.readFile(original),sha=crypto.createHash('sha256').update(bytes).digest('hex');
 assert.equal(sha,approval.sha256,'Original has changed since review.');
 const metadata=await sharp(bytes).metadata();assert.equal(metadata.width,1080);assert.equal(metadata.height,1350);
 const existing=works.find(w=>w.id===id);
 if(existing){assert.equal(existing.sha256,sha);assert.equal(existing.sourceCaption,caption);continue;}
 assert.ok(!works.some(w=>w.sha256===sha),'Duplicate original bytes.');
 const pixels=await sharp(bytes).removeAlpha().raw().toBuffer();const pixelSha=crypto.createHash('sha256').update(pixels).digest('hex');
 assert.ok(!inventory?.items.some(w=>w.pixel_sha256===pixelSha),'Duplicate original pixels.');
 const description=paragraphs[1],subject=paragraphs[0].split(' · ')[0];
 const note=notes.split('\n\n').find(p=>p.trim().toLowerCase().startsWith(subject.toLowerCase()+':'))||'';
 const provenance=`Daily batches/${path.basename(batch)}/${filename}`;
 const w={id,number:works.length+additions.length+1,title:paragraphs[0],titleSource:'caption sheet',collection:'Daily studies',width:1080,height:1350,alt:description,image:`/art/${id}.webp`,thumbnail:`/art/${id}-thumb.webp`,description,sourceCaption:caption,disclaimer:paragraphs.find(p=>p.startsWith('DISCLAIMER:')),attribution:paragraphs.find(p=>p.startsWith('OWNERSHIP NOTICE:')),provenance,sha256:sha,processNotes:`${note.trim()}\n\nIndividually reviewed at full size and thumbnail size before gallery import. ${approval.notes}`};
 assert.ok(w.disclaimer&&w.attribution,'Missing supplied legal text.');
 for(const [file,width,quality] of [[w.image,1080,85],[w.thumbnail,360,78]])await sharp(bytes).rotate().resize({width,withoutEnlargement:true}).webp({quality}).toFile(`public${file}`);
 additions.push(w);
 if(inventory)inventory.items.push({id,title:w.title,title_source:w.titleSource,collection:w.collection,source_path:original,archive_relative_path:provenance,filename,width:1080,height:1350,aspect_ratio:.8,bytes:bytes.length,sha256:sha,pixel_sha256:pixelSha,caption,description,caption_source:path.join(batch,'Instagram captions.txt')});
}
if(additions.length){
 await fs.writeFile('artworks.json',JSON.stringify([...additions,...works],null,2)+'\n');
 if(inventory){inventory.candidate_count=inventory.items.length;inventory.caption_coverage=inventory.items.filter(w=>w.caption).length;inventory.collection_counts=Object.fromEntries([...new Set(inventory.items.map(w=>w.collection))].map(c=>[c,inventory.items.filter(w=>w.collection===c).length]));await fs.writeFile('inventory.json',JSON.stringify(inventory,null,2)+'\n');}
}
console.log(`Imported ${additions.length} reviewed works. Originals and review records remain outside the public repository.`);
