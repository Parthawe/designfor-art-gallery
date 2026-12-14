import * as THREE from 'three';
import {damp} from './motion';
import {nearestPortal,portalAngle} from './mythic-realms';
export interface PortalImage {image:string;width:number;height:number}
export interface MythicScene {select:(index:number)=>void;reset:()=>void;settle:()=>void;dispose:()=>void}
interface Options {images:PortalImage[];color:number;index:number;focus:(index:number)=>void;open:(index:number)=>void;ready:(failed:number)=>void;failure:()=>void}

/** A circular exhibition. Only camera input, loading and resize request a frame. */
export function createMythicScene(mount:HTMLElement,options:Options):MythicScene {
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
 mount.append(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
 const scene=new THREE.Scene();scene.background=new THREE.Color(options.color);scene.fog=new THREE.FogExp2(options.color,.028);
 const camera=new THREE.PerspectiveCamera(55,1,.1,60),ray=new THREE.Raycaster(),point=new THREE.Vector2();
 const geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],textures:THREE.Texture[]=[],pictures:THREE.Mesh[]=[];
 const geometry=<T extends THREE.BufferGeometry>(value:T)=>{geometries.push(value);return value;};
 const material=<T extends THREE.Material>(value:T)=>{materials.push(value);return value;};
 const stone=material(new THREE.MeshStandardMaterial({color:0x77756c,roughness:1,metalness:0}));
 const darkStone=material(new THREE.MeshStandardMaterial({color:0x373c39,roughness:.95,metalness:0}));
 scene.add(new THREE.HemisphereLight(0xc5cdd7,0x292b24,2));
 const light=new THREE.DirectionalLight(0xffe4bd,2.3);light.position.set(-5,10,4);scene.add(light);
 const floor=new THREE.Mesh(geometry(new THREE.CylinderGeometry(11.4,11.8,.35,64)),darkStone);floor.position.y=-.35;scene.add(floor);
 const ring=new THREE.Mesh(geometry(new THREE.TorusGeometry(4.4,.025,5,100)),stone);ring.rotation.x=-Math.PI/2;ring.position.y=-.16;scene.add(ring);
 const post=geometry(new THREE.BoxGeometry(.22,5.8,.34)),lintel=geometry(new THREE.BoxGeometry(4.48,.28,.46));
 const pedestal=geometry(new THREE.BoxGeometry(4.9,.22,1.15));

 let dead=false,frame=0,last=0,selected=options.index,settled=0,failed=0;
 let target=portalAngle(selected,options.images.length),yaw=target;
 let drag:{id:number;x:number;startX:number;startY:number;moved:boolean}|null=null;
 const canvas=renderer.domElement;
 function request(){if(!dead&&!frame&&!document.hidden){last=performance.now();frame=requestAnimationFrame(draw);}}
 function draw(now:number){frame=0;if(dead)return;const dt=Math.min((now-last)/1000,.05);last=now;yaw=damp(yaw,target,12,dt);camera.position.set(0,2.65,.3);camera.lookAt(Math.sin(yaw)*8,2.7,-Math.cos(yaw)*8);renderer.render(scene,camera);const index=nearestPortal(target,options.images.length);if(index!==selected){selected=index;options.focus(index);}if(Math.abs(target-yaw)>.0001)frame=requestAnimationFrame(draw);}
 function select(index:number){const current=nearestPortal(target,options.images.length);let delta=((index-current)%options.images.length+options.images.length)%options.images.length;if(delta>options.images.length/2)delta-=options.images.length;target+=delta*Math.PI*2/options.images.length;request();}
 options.images.forEach((image,index)=>{
  const theta=portalAngle(index,options.images.length),group=new THREE.Group();group.position.set(Math.sin(theta)*7.4,0,-Math.cos(theta)*7.4);group.lookAt(0,0,0);
  for(const x of [-2.17,2.17]){const column=new THREE.Mesh(post,stone);column.position.set(x,2.75,0);group.add(column);}
  const top=new THREE.Mesh(lintel,stone);top.position.y=5.62;group.add(top);
  const base=new THREE.Mesh(pedestal,stone);base.position.y=-.06;group.add(base);
  const surface=material(new THREE.MeshBasicMaterial({color:0x202422,toneMapped:false,fog:false,side:THREE.DoubleSide}));
  const width=Math.min(3.95,4.94*image.width/image.height);const art=new THREE.Mesh(geometry(new THREE.PlaneGeometry(width,width*image.height/image.width)),surface);art.position.set(0,2.75,.04);art.userData.index=index;group.add(art);pictures.push(art);scene.add(group);
  new THREE.TextureLoader().load(image.image,texture=>{if(dead){texture.dispose();return;}texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);textures.push(texture);surface.color.set(0xffffff);surface.map=texture;surface.needsUpdate=true;settled++;if(settled===options.images.length)options.ready(failed);request();},undefined,()=>{if(dead)return;settled++;failed++;if(settled===options.images.length)options.ready(failed);request();});
 });
 const resize=()=>{if(dead)return;const box=mount.getBoundingClientRect();if(!box.width||!box.height)return;renderer.setSize(box.width,box.height,false);camera.aspect=box.width/box.height;camera.updateProjectionMatrix();request();};
 const observer=new ResizeObserver(resize);observer.observe(mount);
 function at(event:PointerEvent){const rect=canvas.getBoundingClientRect();point.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);ray.setFromCamera(point,camera);return ray.intersectObjects(pictures)[0]?.object.userData.index as number|undefined;}
 const down=(event:PointerEvent)=>{if(event.button!==0||event.isPrimary===false)return;drag={id:event.pointerId,x:event.clientX,startX:event.clientX,startY:event.clientY,moved:false};};
 const move=(event:PointerEvent)=>{if(!drag||drag.id!==event.pointerId)return;const dx=event.clientX-drag.x;if(!drag.moved&&Math.abs(event.clientX-drag.startX)>8&&Math.abs(event.clientX-drag.startX)>Math.abs(event.clientY-drag.startY)){drag.moved=true;canvas.setPointerCapture?.(event.pointerId);}if(drag.moved){target-=dx*.006;event.preventDefault();request();}drag.x=event.clientX;};
 const up=(event:PointerEvent)=>{if(!drag||drag.id!==event.pointerId)return;const hit=!drag.moved?at(event):undefined;drag=null;if(canvas.hasPointerCapture?.(event.pointerId))canvas.releasePointerCapture(event.pointerId);if(hit!==undefined)options.open(hit);};
 const cancel=()=>{drag=null;};
 const lost=(event:Event)=>{event.preventDefault();if(!dead)options.failure();};
 const visibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;drag=null;}else request();};
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('webglcontextlost',lost);document.addEventListener('visibilitychange',visibility);
 resize();
 return {select,reset(){target=0;request();},settle(){yaw=target;request();},dispose(){if(dead)return;dead=true;cancelAnimationFrame(frame);observer.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('webglcontextlost',lost);document.removeEventListener('visibilitychange',visibility);textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());renderer.dispose();renderer.forceContextLoss();canvas.remove();}};
}
