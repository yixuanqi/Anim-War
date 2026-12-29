'use strict';
// Discrete factors are requested inputs. Actual state and path coverage is
// computed independently using observations returned by the game.
const assert=require('node:assert/strict');
function random(seed){
  assert.ok(Number.isSafeInteger(seed)&&seed>0&&seed<=0xffffffff);
  return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
}
function pairs(point){
  const fields=Object.keys(point).sort();
  return fields.flatMap((k,i)=>fields.slice(i+1).map(j=>JSON.stringify([k,point[k],j,point[j]])));
}
function covering(factors,seed,legal=()=>true){
  const next=random(seed);
  let points=[{}];
  for(const [field,values] of Object.entries(factors)){
    assert.ok(values.length&&new Set(values).size===values.length);
    points=points.flatMap(p=>values.map(value=>({...p,[field]:value})));
  }
  const pool=points.filter(legal).map(point=>({point,keys:pairs(point),tie:next()}));
  const open=new Set(pool.flatMap(r=>r.keys));
  assert.ok(open.size,'无合法配对');
  const total=open.size,rows=[];
  while(open.size){
    let best=null,max=0;
    for(const r of pool){
      const n=r.keys.filter(k=>open.has(k)).length;
      if(n>max||(n===max&&r.tie>best?.tie)){max=n;best=r}
    }
    assert.ok(best&&max);
    rows.push(best.point);
    for(const key of best.keys)open.delete(key);
  }
  return {total,rows,legal:pool.length};
}
const categories=['states','edges','paths','orders'];
function newGraph(){
  const sets=Object.fromEntries(categories.map(k=>[k,new Set()]));
  return {
    add(row){
      const gain={};
      for(const k of categories){
        const seen=sets[k],before=seen.size;
        assert.ok(Array.isArray(row[k])&&row[k].every(x=>typeof x==='string'&&x.length));
        row[k].forEach(s=>seen.add(s));
        gain[k]=seen.size-before;
      }
      return gain;
    },
    snapshot(){return Object.fromEntries(categories.map(k=>[k,[...sets[k]].sort()]))}
  };
}
function compare(fixed,search){
  return Object.fromEntries(categories.map(k=>{
    const a=new Set(fixed[k]),b=new Set(search[k]);
    const extra=[...b].filter(s=>!a.has(s)),lost=[...a].filter(s=>!b.has(s));
    return [k,{fixed:a.size,search:b.size,common:a.size-lost.length,extra,lost}];
  }));
}
module.exports={random,pairs,covering,newGraph,compare};
