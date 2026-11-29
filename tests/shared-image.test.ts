import {describe,it,expect,vi} from 'vitest';
import {containedImageRect,imageTransform,SharedImageMotion} from '../src/shared-image';
describe('Shared artwork geometry',()=>{
 it('fits the complete portrait image without cropping on desktop',()=>{expect(containedImageRect({left:100,top:80,width:900,height:700},1080,1350)).toEqual({left:270,top:80,width:560,height:700});});
 it('preserves aspect ratio on a narrow phone',()=>{const r=containedImageRect({left:18,top:80,width:354,height:500},1080,1350);expect(r.width).toBe(354);expect(r.height).toBe(442.5);expect(r.top).toBe(108.75);});
 it('maps the full-size image back to the original thumbnail bounds',()=>{expect(imageTransform({left:260,top:220,width:200,height:250},{left:100,top:50,width:600,height:750})).toBe('translate3d(160px,170px,0) scale(0.3333333333333333,0.3333333333333333)');});
});

describe('Reduced-motion artwork navigation',()=>{
 it('returns immediately without creating a flying image',()=>{
  const dialog=document.createElement('dialog'),container=document.createElement('div'),image=new Image(),thumb=new Image();
  dialog.append(container);container.append(image);document.body.append(dialog,thumb);
  const motion=new SharedImageMotion(dialog,container,()=>true);
  const reveal=vi.fn();motion.close(image,thumb,reveal);
  expect(reveal).toHaveBeenCalledOnce();expect(document.querySelector('.shared-image-flight')).toBeNull();
  dialog.remove();thumb.remove();
 });
});
