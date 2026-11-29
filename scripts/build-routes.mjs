import fs from 'node:fs/promises';
const works=JSON.parse(await fs.readFile('artworks.json','utf8'));
const html=await fs.readFile('dist/index.html','utf8');
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const w of works){const dir=`dist/work/${w.id}`;await fs.mkdir(dir,{recursive:true});const title=escape(w.title+' · Design.for.art');const description=escape(w.description||w.alt);await fs.writeFile(`${dir}/index.html`,html.replace(/<title>.*?<\/title>/,`<title>${title}</title>`).replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${description}">`));}
await fs.copyFile('artworks.json','dist/artworks.json');
await fs.writeFile('dist/.nojekyll','');
console.log(`Generated ${works.length} refresh-safe artwork entry points.`);
