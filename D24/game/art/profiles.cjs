// Full profile or progressive replacement. Functional doors, cases and page stay active.
'use strict';
const fs=require('node:fs');
const order=['house','barn','garage','square'];
function subset(data,enabled){
 const on=k=>enabled.includes(k);
 const groups={...data.groups},extra=data.extra.filter(q=>q[6]==='chest'||on(({drum:'garage',freight:'house',pole:'square'})[q[6]]));
 for(let k of Object.keys(groups)){
  const zone=k.startsWith('yard')?'square':k;
  if(order.includes(zone)&&!on(zone))delete groups[k]
 }
 return {extra,groups}
}
if(require.main===module){
 const [src,dst,...enabled]=process.argv.slice(2);
 if(!src||!dst||src===dst||enabled.some(x=>!order.includes(x)))throw Error('node profiles.cjs dist/art.json spare.json [house] [barn] [garage] [square]');
 fs.writeFileSync(dst,JSON.stringify(subset(JSON.parse(fs.readFileSync(src)),enabled)))
}
module.exports={order,subset};