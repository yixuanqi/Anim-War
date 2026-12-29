'use strict';
// Retain the exposed crouch run. Repeat the exact same operations prone and
// add an immediate search, without moving guards or suppressing damage.
const {cases,main}=require('./r6actions.cjs');
const [,where,open,check]=cases.find(c=>c[0]==='C14-chest');
const low=where.slice();low[3]=2;
cases.push(['C14-low-retry',low,open,check],['C14-low-direct',low,async r=>{
 await r.tap('f',800);await r.mark('lid');await r.tap('f',1968);await r.mark('take')
},(fs,e)=>{const {lid,search,take}=check(fs,e);return {lid,search,take}}]);
cases.push(['C14-direct',where,async r=>{
 await r.tap('f',800);await r.mark('lid');await r.tap('f',1952);await r.mark('take')
},(fs,e)=>{const {lid,search,take}=check(fs,e);return {lid,search,take}}]);
for(const [k,x,z] of [['west',16.99,-.36],['east',19,-.6],['south',18,.39],['near',18,-.65]]){
 cases.push(['C14-cover-'+k,[x,z,Math.atan2(18-x,-1.74-z),1],async r=>{
  await r.tap('f',720);await r.mark('lid');await r.tap('f',1872);await r.mark('take')
 },(fs,e)=>{const {lid,search,take}=check(fs,e);return {lid,search,take}}])
}
main().catch(e=>{console.error(e);process.exitCode=2});
