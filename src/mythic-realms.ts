import type {Story} from './stories';
export const realms=[
 {id:'shelter',name:'Shelter & devotion',note:'Stories of protection, welcome and return.',color:0x151915,ids:['01-govardhan-the-shelter','02-hanuman-the-night-crossing','sita-the-ring','rama-jatayu-the-fallen-wing','vithoba-the-brick-in-the-mist','annapurna-the-bowl-at-the-threshold','shabari-rama-a-handful-of-fruit','garuda-above-the-sleeping-river']},
 {id:'water',name:'Rivers & crossings',note:'Follow rivers, tides and journeys across water.',color:0x111b23,ids:['garuda-above-the-sleeping-river','mainaka-hanuman-the-mountain-that-rose','samudra-the-silent-tide','matsya-manu-beneath-the-flood','ganga-bhagiratha-the-river-in-the-sky','varuna-the-tide-without-a-shore','urvashi-the-river-of-mist','hanuman-surasa-the-narrow-gap']},
 {id:'light',name:'Light & sky',note:'Lamps, dawn, the sun and the stars.',color:0x181724,ids:['nataraja-the-ring-before-dawn','usha-the-gate-of-dawn','surya-the-wheel-of-dawn','chandra-the-waning-edge','arundhati-the-companion-star','dhruva-the-one-fixed-light','saraswati-before-the-first-note','03-vishvakarma-the-unfinished-wheel']},
 {id:'forest',name:'Forest & stillness',note:'Meet the stories beneath the trees.',color:0x111c16,ids:['daily-2026-12-12-04-dilipa-after-the-lion','daily-2026-12-12-03-antelope-the-last-strap','daily-2026-12-12-01-ratri-when-the-birds-rest','daily-2026-12-12-02-kesi-gautama-under-the-tree','daily-2026-12-11-02-mahajanaka-the-two-mango-trees','daily-2026-12-11-04-jabala-the-name-she-gave-him','daily-2026-12-11-03-tittira-the-eldest-under-the-banyan','daily-2026-12-08-01-mucalinda-the-shelter-of-the-hood']},
 {id:'all',name:'All chapters',note:'Explore the complete story archive, eight chapters at a time.',color:0x181b21,ids:[]}
] as const;
export type RealmID=typeof realms[number]['id'];
export const realmID=(value:unknown):RealmID=>realms.some(r=>r.id===value)?value as RealmID:'shelter';
export function realmPage(stories:Story[],id:RealmID,page=0){
 const realm=realms.find(r=>r.id===id)!;
 const list=id==='all'?stories:realm.ids.map(id=>stories.find(s=>s.id===id)).filter((s):s is Story=>!!s);
 const pages=Math.max(1,Math.ceil(list.length/8));
 const current=Math.max(0,Math.min(pages-1,Number.isFinite(page)?Math.floor(page):0));
 return {realm,total:list.length,pages,page:current,stories:list.slice(current*8,current*8+8)};
}
export const portalAngle=(index:number,count:number)=>index*Math.PI*2/count;
export const nearestPortal=(angle:number,count:number)=>((Math.round(angle*count/(Math.PI*2))%count)+count)%count;
