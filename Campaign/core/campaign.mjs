import {c1} from '../chapters/c1.mjs';
import {c2} from '../chapters/c2.mjs';
import {c3} from '../chapters/c3.mjs';
import {c4} from '../chapters/c4.mjs';
import {c5} from '../chapters/c5.mjs';
import {advanceWorld,aidAt,TICKS_PER_MINUTE} from './simulation.mjs';
import {requireState,natural,checkOrigin,fixture} from './entry.mjs';
import {follow} from './march.mjs';

const chapters=new Map();
const actions=new Map();
for(const chapter of [c1,c2,c3,c4,c5]){
  requireState(!chapters.has(chapter.id),'duplicate chapter');
  chapters.set(chapter.id,chapter);
  for(const a of chapter.actions){
    requireState(!actions.has(a.id)&&natural(a.minutes)&&a.minutes>0,'bad action '+a.id);
    actions.set(a.id,Object.freeze(a));
  }
  Object.freeze(chapter.actions);Object.freeze(chapter);
}
for(const a of actions.values())if(a.next)requireState(chapters.has(a.next)&&a.entry,'missing entry');
export const getChapter=id=>chapters.get(id);
export const getAction=id=>actions.get(id);

export function newCampaign({runId,mode='fixture',origin}={}){
  if(!origin&&mode==='fixture')origin=fixture(runId);
  requireState(origin&&origin.mode===mode&&origin.runId===runId,'source required');
  checkOrigin(origin);
  const {hero,bag,tick,bridge,wet}=origin;
  return {schema:1,runId,mode,origin:structuredClone(origin),chapter:'c1',entry:'fork',
    hero:{...hero},bag:{...bag},world:{tick,bridge,wet,dryAt:origin.dryAt,aid:aidAt(tick),westFight:tick>=15300,contact:false,escort:false},
    people:{xiaohuai:'unknown',laobai:'unknown'},known:[],proof:[],history:[],costs:[],ending:null};
}

export function available(s){
  if(s.ending!==null)return [];
  return getChapter(s.chapter).actions.filter(a=>!s.history.includes(a.id)&&(!a.when||a.when(s))).map(a=>a.id);
}

// Field modules submit a bounded delta, never a replacement wallet, ending or future flags.
function spend(s,cost) {
  const fields=['ticks','ammo','water','roll','damage','effort'];
  requireState(cost&&Object.getPrototypeOf(cost)===Object.prototype&&
    Reflect.ownKeys(cost).every(k=>fields.includes(k)&&natural(cost[k],1e8)),'invalid field cost');
  const {ticks=0,ammo=0,water=0,roll=0,damage=0,effort=0}=cost;
  requireState(s.hero.ammo>=ammo&&s.bag.water>=water&&s.bag.roll>=roll&&
    s.hero.hp>damage&&s.hero.energy>=effort,'unfunded field cost');
  s.hero.ammo-=ammo;s.bag.water-=water;s.bag.roll-=roll;
  s.hero.hp-=damage;s.hero.energy-=effort;
  if(roll)s.bag.clean=false;
  return ticks;
}
function apply(s,id,cost){
  requireState(available(s).includes(id),'unavailable action '+String(id));
  const a=getAction(id);
  if(cost&&Object.hasOwn(cost,'walk')){
    requireState(['c1','c2'].includes(s.chapter)&&Reflect.ownKeys(cost).length===1,'field cost');
    advanceWorld(s.world,follow(s.hero,s.bag,cost.walk));
  }else advanceWorld(s.world,spend(s,cost)+a.minutes*TICKS_PER_MINUTE);
  s.history.push(id);s.costs.push(structuredClone(cost));
  if(a.known)s.known.push(a.known);
  if(a.proof)s.proof.push(a.proof);
  if(a.effect)a.effect(s);
  if(a.next){s.chapter=a.next;s.entry=a.entry}
  if(a.end)s.ending=a.end(s);
  return s;
}
function identical(a,b) {
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&identical(a[k],b[k]));
}
// Derive the entire ledger again; a known flag or a chapter number alone grants nothing.
export function validate(s){
  requireState(s?.schema===1&&Array.isArray(s.history)&&Array.isArray(s.costs)&&
    s.costs.length===s.history.length&&s.history.length<=actions.size,'schema');
  const expected=newCampaign(s);
  for(let i=0;i<s.history.length;i++)apply(expected,s.history[i],s.costs[i]);
  requireState(identical(s,expected),'replay mismatch');
  return true;
}
export function act(s,id,cost={}){
  validate(s);
  return apply(structuredClone(s),id,cost);
}
