/** Refresh-rate independent, non-overshooting response. Rate is per second. */
export function damp(value:number,target:number,rate:number,seconds:number):number {
  return target+(value-target)*Math.exp(-rate*Math.max(0,seconds));
}
export function wheelPixels(delta:number,mode:number,pageHeight:number):number {
  return delta*(mode===1?16:mode===2?pageHeight:1);
}
