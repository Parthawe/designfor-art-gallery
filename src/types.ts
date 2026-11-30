export interface Artwork { id:string; title:string; collection:string; width:number; height:number; image:string; thumbnail:string; alt:string; description:string; sourceCaption:string|null; titleSource:string; provenance:string; sha256:string; processNotes:string; }
export interface ViewState { view:'space'|'archive'; route:number; query:string; collection:string; layout:number; exhibition?:number; focus?:string; saved?:boolean; }
export interface SpatialGallery { reset():void; zoom(delta:number):void; pan(x:number,y:number):void; rearrange(seed:number):void; dispose():void; }
