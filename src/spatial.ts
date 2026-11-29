import * as THREE from 'three';
import {damp,wheelPixels} from './motion';
import type {Artwork,SpatialGallery} from './types';
interface Options {onSelect:(id:string)=>void;onReady:(failed:number)=>void;onFailure:()=>void;reducedMotion:boolean;seed:number;}
export async function createSpatialGallery(mount:HTMLElement,works:Artwork[],options:Options):Promise<SpatialGallery>{
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.setClearColor(0xeceef0,0);
 mount.replaceChildren(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(39,1,.1,70),ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
 const images:THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>[]=[],textures:THREE.Texture[]=[],positions:THREE.Vector3[]=[];
 let disposed=false,frame=0,failed=0,settled=0,lastTime=0,initialized=false;
 const view={x:0,y:.25,z:13.2},target={...view};
 const geo=new THREE.PlaneGeometry(4.16,5.2);
 const bases=[new THREE.Vector3(0,.35,1),new THREE.Vector3(-4.7,.55,-1.8),new THREE.Vector3(4.8,.1,-2.6),new THREE.Vector3(-8.5,-.05,-6),new THREE.Vector3(8.4,.75,-6.5)];
 let drag:{x:number;y:number;startX:number;startY:number;moved:boolean;mesh?:typeof images[number]}|null=null;
 function request(){if(!disposed&&!frame&&!document.hidden){lastTime=performance.now();frame=requestAnimationFrame(draw);}}
 function draw(now:number){
  frame=0;if(disposed)return;
  const dt=Math.min((now-lastTime)/1000,.05);lastTime=now;
  const response=drag?30:14;
  for(const key of ['x','y','z'] as const)view[key]=options.reducedMotion?target[key]:damp(view[key],target[key],response,dt);
  let moving=Math.abs(view.x-target.x)+Math.abs(view.y-target.y)+Math.abs(view.z-target.z)>.0005;
  images.forEach((mesh,i)=>{const goal=positions[i];for(const key of ['x','y','z'] as const)mesh.position[key]=options.reducedMotion?goal[key]:damp(mesh.position[key],goal[key],drag?.mesh===mesh?32:11,dt);if(mesh.position.distanceToSquared(goal)>.000001)moving=true;});
  camera.position.set(view.x,view.y,view.z);camera.lookAt(view.x*.24,view.y*.2,-1.2);renderer.render(scene,camera);
  if(moving&&!document.hidden)frame=requestAnimationFrame(draw);
 }
 function resize(){if(disposed)return;const box=mount.getBoundingClientRect();if(!box.width||!box.height)return;renderer.setSize(box.width,box.height,false);camera.aspect=box.width/box.height;camera.updateProjectionMatrix();request();}
 const observer=new ResizeObserver(resize);observer.observe(mount);
 works.slice(0,5).forEach((w,i)=>{
  const mat=new THREE.MeshBasicMaterial({color:0x292e2b,side:THREE.DoubleSide,toneMapped:false});
  const mesh=new THREE.Mesh(geo,mat);mesh.position.copy(bases[i]);mesh.rotation.y=i%2?.06:-.06;mesh.userData.id=w.id;
  images.push(mesh);positions.push(bases[i].clone());scene.add(mesh);
  new THREE.TextureLoader().load(w.image,texture=>{
   if(disposed){texture.dispose();return;}texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);
   textures.push(texture);renderer.initTexture(texture);mat.color.set(0xffffff);mat.map=texture;mat.needsUpdate=true;
   settled++;if(settled===images.length)options.onReady(failed);request();
  },undefined,()=>{if(disposed)return;failed++;settled++;if(settled===images.length)options.onReady(failed);});
 });
 function rearrange(seed:number){positions.forEach((goal,i)=>{goal.copy(bases[seed===0?i:(i+seed)%images.length]);if(seed)goal.y+=Math.sin(seed*2.1+i)*.35;if(!initialized||options.reducedMotion)images[i].position.copy(goal);});initialized=true;request();}
 function zoom(delta:number){target.z=THREE.MathUtils.clamp(target.z+delta,9.4,19);request();}
 function pan(x:number,y:number){target.x=THREE.MathUtils.clamp(target.x+x,-6,6);target.y=THREE.MathUtils.clamp(target.y+y,-2,2.3);request();}
 function at(e:PointerEvent){const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);ray.setFromCamera(pointer,camera);return ray.intersectObjects(images)[0]?.object as typeof images[number]|undefined;}
 const down=(e:PointerEvent)=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,mesh:e.shiftKey?at(e):undefined};renderer.domElement.setPointerCapture(e.pointerId);};
 const move=(e:PointerEvent)=>{
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.moved ||= Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5;
  if(drag.mesh){const goal=positions[images.indexOf(drag.mesh)];goal.x=THREE.MathUtils.clamp(goal.x+dx*.014,-10,10);goal.y=THREE.MathUtils.clamp(goal.y-dy*.014,-2.4,2.8);request();}
  else pan(-dx*.014,dy*.014);
  drag.x=e.clientX;drag.y=e.clientY;
 };
 const up=(e:PointerEvent)=>{if(!drag)return;const selected=!drag.moved?at(e):undefined;drag=null;if(renderer.domElement.hasPointerCapture(e.pointerId))renderer.domElement.releasePointerCapture(e.pointerId);if(selected)options.onSelect(selected.userData.id);};
 const cancel=()=>{drag=null;};
 const wheel=(e:WheelEvent)=>{e.preventDefault();const pixels=wheelPixels(e.deltaY,e.deltaMode,mount.clientHeight);zoom(THREE.MathUtils.clamp(pixels*(e.ctrlKey?.012:.004),-1.2,1.2));};
 const lost=(e:Event)=>{e.preventDefault();if(!disposed)options.onFailure();};
 const visibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;drag=null;}else request();};
 const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('webglcontextlost',lost);document.addEventListener('visibilitychange',visibility);
 rearrange(options.seed);resize();
 return {zoom,pan,rearrange,reset(){drag=null;Object.assign(target,{x:0,y:.25,z:13.2});request();},dispose(){
  if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer.disconnect();
  canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('webglcontextlost',lost);document.removeEventListener('visibilitychange',visibility);
  images.forEach(m=>m.material.dispose());textures.forEach(t=>t.dispose());geo.dispose();renderer.dispose();renderer.forceContextLoss();mount.replaceChildren();
 }};
}
