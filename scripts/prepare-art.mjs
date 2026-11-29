import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const root=process.env.ART_ARCHIVE;
if(!root)throw Error('Set ART_ARCHIVE to the private Mythology Series directory. Originals must stay outside the repository.');
const works=JSON.parse(await fs.readFile('artworks.json','utf8'));
await fs.mkdir('public/art',{recursive:true});
for(const w of works){const original=path.join(root,w.provenance);for(const [file,width,quality] of [[w.image,1080,85],[w.thumbnail,360,78]]){await sharp(original).rotate().resize({width,withoutEnlargement:true}).webp({quality}).toFile(`public${file}`);}}
console.log('Prepared uncropped viewing images and thumbnails.');
