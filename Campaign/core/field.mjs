import {validate} from './campaign.mjs';
import {requireState,natural} from './entry.mjs';
import {walkTime,follow} from './march.mjs';
export {walkTime};
export const inField=s=>['c1','c2'].includes(s.chapter);
export function wrapField(s,local){
  if(!local)return s;
  const {chapter,entry,runId}=s;
  return {...s,field:{schema:1,chapter,entry,runId,seq:s.history.length,local:structuredClone(local)}};
}
export function unpackField(record){
  const {field,...s}=record;
  return {s,local:field?.local??null};
}
export function validateField(record){
  const {s,local:l}=unpackField(record), f=record.field;
  validate(s);
  if(!Object.hasOwn(record,'field'))return true;
  requireState(inField(s)&&f?.schema===1&&f.runId===s.runId&&f.entry===s.entry&&f.chapter===s.chapter&&
    f.seq===s.history.length,'map binding');
  requireState(l&&[l.x,l.z,l.yaw,l.pitch,l.heading].every(n=>Number.isFinite(n)&&Math.abs(n)<10000)&&
    natural(l.step)&&l.step>=walkTime(l.walk)&&l.d&&Object.getPrototypeOf(l.d)===Object.prototype,'map checkpoint');
  requireState(['low','muted'].every(k=>!Object.hasOwn(l,k)||typeof l[k]==='boolean')&&
    !(l.low&&l.d.carry),'pose and preferences');
  follow({...s.hero},{...s.bag},l.walk);
  return true;
}
