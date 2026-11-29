import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';
const works=JSON.parse(await fs.readFile('artworks.json','utf8'));
assert.equal(works.length,160,'The catalog must include 156 original works and four reviewed additions');
assert.equal(new Set(works.map(w=>w.id)).size,works.length,'Duplicate artwork IDs');
assert.equal(new Set(works.map(w=>w.sha256)).size,works.length,'Duplicate original image bytes');
assert.equal(works.filter(w=>w.sourceCaption).length,92,'Recovered source-caption count changed');
const collections=new Set(works.map(w=>w.collection));assert.equal(collections.size,4);
for(const w of works){
 for(const field of ['id','title','collection','alt','provenance','processNotes'])assert.ok(typeof w[field]==='string'&&w[field].trim(),`${w.id}: missing ${field}`);
 assert.match(w.id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);assert.ok(!JSON.stringify(w).includes('/Users/'),'Private filesystem path in public manifest');
 assert.equal(w.width,1080);assert.equal(w.height,1350);
 for(const field of ['image','thumbnail']){assert.match(w[field],/^\/art\/[a-z0-9-]+\.webp$/);const m=await sharp(`public${w[field]}`).metadata();assert.equal(m.width/m.height,w.width/w.height,`${w.id}: cropped aspect ratio`);assert.ok(m.width<=w.width&&m.height<=w.height,`${w.id}: upscaled asset`);}
}
try{const privateInventory=JSON.parse(await fs.readFile('inventory.json','utf8'));for(const w of works){const original=privateInventory.items.find(x=>x.id===w.id);assert.ok(original,`Unknown artwork ${w.id}`);assert.equal(w.sha256,original.sha256);assert.equal(w.sourceCaption,original.caption||null,`${w.id}: caption changed`);}}catch(e){if(e.code!=='ENOENT')throw e;}
console.log('Manifest checked: 160 unique works, four collections, 92 verbatim source captions, 320 uncropped assets.');
