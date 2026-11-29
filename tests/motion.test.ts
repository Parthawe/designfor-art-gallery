import {describe,it,expect} from 'vitest';
import {damp,wheelPixels} from '../src/motion';
describe('Spatial motion',()=>{
 it('settles at the same position at 30, 60 and 120 Hz',()=>{
  const sample=(hz:number)=>{let value=0;for(let i=0;i<hz/2;i++)value=damp(value,10,14,1/hz);return value;};
  expect(sample(30)).toBeCloseTo(sample(60),10);expect(sample(120)).toBeCloseTo(sample(60),10);
 });
 it('does not overshoot after a long frame or a reversed target',()=>{
  expect(damp(0,10,14,1)).toBeLessThanOrEqual(10);
  const value=damp(9,-4,14,.016);expect(value).toBeGreaterThan(-4);expect(value).toBeLessThan(9);
 });
 it('normalizes wheel delta units',()=>{expect(wheelPixels(2,1,600)).toBe(32);expect(wheelPixels(1,2,600)).toBe(600);expect(wheelPixels(20,0,600)).toBe(20);});
});
