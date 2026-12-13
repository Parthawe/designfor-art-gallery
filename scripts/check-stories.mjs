import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const stories=JSON.parse(await fs.readFile('stories.json','utf8'));
const ids=new Set(),assets=new Set();
let images=0;
assert.ok(stories.length,'The chapter library is empty.');
for(const story of stories){
 assert.match(story.id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
 assert.ok(!ids.has(story.id),`Duplicate chapter ${story.id}`);ids.add(story.id);
 for(const field of ['title','description','caption','provenance'])assert.ok(typeof story[field]==='string'&&story[field].trim(),`${story.id}: missing ${field}`);
 assert.ok(!JSON.stringify(story).match(/\/Users\/|download_url|googleusercontent|drive\.google\.com|access_token/),'Private source information in public chapter');
 assert.ok(Number.isFinite(Date.parse(story.archiveDate)),`${story.id}: invalid archive timestamp`);
 assert.ok(story.frames.length>=2,`${story.id}: incomplete sequence`);
 for(const [index,frame] of story.frames.entries()){
  assert.equal(frame.id,`${story.id}-${String(index+1).padStart(2,'0')}`,`${story.id}: frame order changed`);
  assert.ok(!ids.has(frame.id),`Duplicate frame ${frame.id}`);ids.add(frame.id);images++;
  assert.match(frame.sha256,/^[a-f0-9]{64}$/);assert.ok(frame.title&&frame.alt,`${frame.id}: missing accessible label`);
  assert.ok(['scene','print'].includes(frame.kind),`${frame.id}: unrecognized image kind`);
  if(frame.kind==='print')assert.equal(index,story.frames.length-1,`${frame.id}: print study must follow the story`);
  assert.ok(frame.width>0&&frame.height>0,`${frame.id}: invalid dimensions`);
  for(const field of ['image','thumbnail']){
   assert.match(frame[field],/^\/(?:art\/[a-z0-9-]+|stories\/[a-z0-9-]+\/[a-z0-9-]+)\.webp$/);
   if(assets.has(frame[field]))continue;assets.add(frame[field]);
   const m=await sharp(`public${frame[field]}`).metadata();
   assert.ok(Math.abs(m.width/m.height-frame.width/frame.height)<1/frame.height,`${frame.id}: cropped image`);
   assert.ok(m.width<=frame.width&&m.height<=frame.height,`${frame.id}: upscaled image`);
  }
 }
 // Local import receipts are optional and never published. When present, enforce exact source text and order.
 try{
  const source=JSON.parse(await fs.readFile(`.cache/drive-chapters/${story.id}/chapter.json`,'utf8'));
  assert.equal(story.caption,source.caption,`${story.id}: source caption changed`);
  const names=[...source.order.matchAll(/^(\d{2}-[^\r\n]+?\.png)/gm)].map(m=>m[1]);
  assert.equal(names.length,story.frames.length,`${story.id}: source order length changed`);
  names.forEach((name,index)=>assert.equal(story.frames[index].sha256,source.frames.find(f=>f.filename===name)?.sha256,`${story.id}: source image order changed`));
 }catch(error){if(error.code!=='ENOENT')throw error;}
}
console.log(`Chapters checked: ${stories.length} chapters, ${images} ordered images, ${assets.size} uncropped assets.`);
