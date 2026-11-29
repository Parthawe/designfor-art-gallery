import * as THREE from 'three';
import type {Artwork,SpatialGallery} from './types';
interface Options {onSelect:(id:string)=>void;onReady:(failed:number)=>void;onFailure:()=>void;reducedMotion:boolean;seed:number;}
export async function createSpatialGallery(mount:HTMLElement,works:Artwork[],options:Options):Promise<SpatialGallery>{
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.setClearColor(0x171a19,0);
 mount.replaceChildren(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(39,1,.1,70),ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
 const images:THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>[]=[],wires:THREE.Line[]=[],textures:THREE.Texture[]=[];
 let disposed=false,frame=0,failed=0,settled=0;
 const view={x:0,y:.25,z:13.2},target={...view};
 const geo=new THREE.PlaneGeometry(4.16,5.2);const wireMaterial=new THREE.LineBasicMaterial({color:0x56564b,transparent:true,opacity:.35});
 const bases=[new THREE.Vector3(0,.35,1),new THREE.Vector3(-4.7,.55,-1.8),new THREE.Vector3(4.8,.1,-2.6),new THREE.Vector3(-8.5,-.05,-6),new THREE.Vector3(8.4,.75,-6.5)];
 function request(){if(!disposed&&!frame)frame=requestAnimationFrame(draw);}
 function draw(){frame=0;if(disposed)return;const ease=options.reducedMotion?1:.16;view.x+=(target.x-view.x)*ease;view.y+=(target.y-view.y)*ease;view.z+=(target.z-view.z)*ease;camera.position.set(view.x,view.y,view.z);camera.lookAt(view.x*.24,view.y*.2,-1.2);renderer.render(scene,camera);if(Math.abs(view.x-target.x)+Math.abs(view.y-target.y)+Math.abs(view.z-target.z)>.003)request();}
 function resize(){if(disposed)return;const box=mount.getBoundingClientRect();renderer.setSize(box.width,box.height,false);camera.aspect=box.width/Math.max(box.height,1);camera.updateProjectionMatrix();request();}
 const observer=new ResizeObserver(resize);observer.observe(mount);
 works.slice(0,5).forEach((w,i)=>{const mat=new THREE.MeshBasicMaterial({color:0x292e2b,side:THREE.DoubleSide,toneMapped:false});const mesh=new THREE.Mesh(geo,mat);mesh.position.copy(bases[i]);mesh.rotation.y=i%2?.06:-.06;mesh.userData.id=w.id;images.push(mesh);scene.add(mesh);const line=new THREE.Line(new THREE.BufferGeometry(),wireMaterial);wires.push(line);scene.add(line);new THREE.TextureLoader().load(w.image,texture=>{if(disposed){texture.dispose();return;}texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);texture.generateMipmaps=true;textures.push(texture);mat.color.set(0xffffff);mat.map=texture;mat.needsUpdate=true;settled++;if(settled===works.length)options.onReady(failed);request();},undefined,()=>{if(disposed)return;failed++;settled++;if(settled===works.length)options.onReady(failed);});});
 function updateWire(i:number){const p=images[i].position;wires[i].geometry.dispose();wires[i].geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(p.x,p.y+2.6,p.z),new THREE.Vector3(p.x,12,p.z)]);}
 function rearrange(seed:number){images.forEach((mesh,i)=>{if(seed===0)mesh.position.copy(bases[i]);else{const n=(i+seed)%images.length;mesh.position.copy(bases[n]);mesh.position.y+=Math.sin(seed*2.1+i)*.35;}updateWire(i);});request();}
 function zoom(delta:number){target.z=THREE.MathUtils.clamp(target.z+delta,9.4,19);request();}
 function pan(x:number,y:number){target.x=THREE.MathUtils.clamp(target.x+x,-6,6);target.y=THREE.MathUtils.clamp(target.y+y,-2,2.3);request();}
 function at(e:PointerEvent){const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);ray.setFromCamera(pointer,camera);return ray.intersectObjects(images)[0]?.object as typeof images[number]|undefined;}
 let drag:{x:number;y:number;startX:number;startY:number;moved:boolean;mesh?:typeof images[number]}|null=null;
 const down=(e:PointerEvent)=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,mesh:e.shiftKey?at(e):undefined};renderer.domElement.setPointerCapture(e.pointerId);};
 const move=(e:PointerEvent)=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved ||= Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5;if(drag.mesh){const i=images.indexOf(drag.mesh);drag.mesh.position.x=THREE.MathUtils.clamp(drag.mesh.position.x+dx*.014,-10,10);drag.mesh.position.y=THREE.MathUtils.clamp(drag.mesh.position.y-dy*.014,-2.4,2.8);updateWire(i);request();}else pan(-dx*.014,dy*.014);drag.x=e.clientX;drag.y=e.clientY;};
 const up=(e:PointerEvent)=>{if(!drag)return;if(!drag.moved){const hit=at(e);if(hit)options.onSelect(hit.userData.id);}drag=null;};
 const cancel=()=>{drag=null;};
 const wheel=(e:WheelEvent)=>{e.preventDefault();zoom(THREE.MathUtils.clamp(e.deltaY*.006,-.8,.8));};
 const lost=(e:Event)=>{e.preventDefault();if(!disposed)options.onFailure();};
 renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',cancel);renderer.domElement.addEventListener('wheel',wheel,{passive:false});renderer.domElement.addEventListener('webglcontextlost',lost);
 rearrange(options.seed);resize();
 return {zoom,pan,rearrange,reset(){Object.assign(target,{x:0,y:.25,z:13.2});request();},dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer.disconnect();renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('pointerup',up);renderer.domElement.removeEventListener('pointercancel',cancel);renderer.domElement.removeEventListener('wheel',wheel);renderer.domElement.removeEventListener('webglcontextlost',lost);images.forEach(m=>m.material.dispose());textures.forEach(t=>t.dispose());wires.forEach(w=>w.geometry.dispose());geo.dispose();wireMaterial.dispose();renderer.dispose();renderer.forceContextLoss();mount.replaceChildren();}};
}
