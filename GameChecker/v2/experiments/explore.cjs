'use strict';
// C2.6. Every key goes through the isolated browser. Batch stepping skips paint;
// evidence replays use a fresh world, browser clock, rendering and the same keys.
const path=require('node:path'),fs=require('node:fs');
function probe(){
 function close(){
   const live=sx.units.filter(e=>e.hp>0&&!e.riding&&!e.gone&&e.role!=='patient'&&!['bear','lift','tie'].includes(e.pose));
   let best=1,pair=null;
   for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
    const a=live[i],b=live[j],d=Math.hypot(a.x-b.x,a.z-b.z,floorAtSX(a)-floorAtSX(b));
    if(d>=best||a.mode==='duty'&&b.mode==='duty')continue;
    best=d;pair={ids:[a.id,b.id],d:+d.toFixed(3),at:[point(a),point(b)],mode:[a.mode,b.mode],jobs:[a.job,b.job]};
   }
   return pair
  }
 const point=(p)=>[+p.x.toFixed(3),+p.z.toFixed(3)];
 const intersect=(p)=>bodyBlockedSX(p,p.x,p.z);
 const safe=(p)=>!!p&&riverLane24(p.x,p.z,'land',sx.river)==='land'&&!intersect(p)&&sx.units.every(e=>gapSX(p,e)>2.4);
 const y0=(b,x,z)=>heightSX(x,z);
 window.adv={
  inspect(ids){
   const [a,b]=ids.map(id=>dutyActorsSX.get(id));if(!a||!b||!a.root.visible||!b.root.visible)return null;
   const pa=a.head.getWorldPosition(V()),pb=b.head.getWorldPosition(V()),target=pa.clone().lerp(pb,.5);
   const c=document.createElement('canvas');c.width=1120;c.height=355;const g=c.getContext('2d');
   const cam=new T.PerspectiveCamera(44,560/315,.05,100),bg=scene.background;
   try{
    if(!bg)scene.background=new T.Color(0xc1dded);
    const poses=[V(0,5.1,.1),V(2.3,1.5,-3.7),V(-3,1.6,2.9),V(3,2.5,2.9)];
    const side=poses.slice(1).find(pos=>!traceSX(target,target.clone().add(pos)).id)||poses[1];
    for(const [i,p] of [poses[0],side].entries()){
     cam.position.copy(target).add(p);cam.lookAt(target);renderer.render(scene,cam);g.drawImage(canvas,560*i,0,560,315)
    }
    g.fillStyle='#142d2d';g.fillRect(0,315,1120,40);g.fillStyle='#f1dfb9';g.font='17px "Microsoft YaHei"';
    g.fillText('同一时刻    第 '+sx.tick+' 步     俯视 / 侧视     '+ids.join('  +  ')+'      两个头部骨骼中心相距 '+(pa.distanceTo(pb)*100).toFixed(1)+' cm',20,341);
    return {distance:pa.distanceTo(pb),points:[pa.toArray(),pb.toArray()],t:sx.tick,image:c.toDataURL('image/jpeg',.92).split(',')[1]}
   }finally{scene.background=bg}
  },
  seed(seed){
   let r=seed>>>0;const rand=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296);
   const pool=new Map();
   for(const b of [...solidsSX,...transientSX]){
    if(b.local||b.axes24||b.t-b.b<.23)continue;
    for(let i=0;i<4;i++){
     const y=i*Math.PI/2,dx=Math.round(sin(y)),dz=Math.round(cos(y)),offset=.52+rand()*1.55;
     const x=b.x-dx*((b.r-b.l)/2+offset)+dz*(rand()-.5)*(b.r-b.l),z=b.z-dz*((b.k-b.f)/2+offset)+dx*(rand()-.5)*(b.k-b.f);
     const p={...sx.player,x,z,yaw:y,view:y,prone:0,stance:0,crouch:0,layer:'land'};
     if(!safe(p)||b.t-y0(b,x,z)<.25||b.b-y0(b,x,z)>2.5)continue;
     const risk=Number(b.b-y0(b,x,z)>.32)+Number((b.r-b.l)*(b.k-b.f)<1.5);
     if(!pool.has(b.id))pool.set(b.id,[]);
     pool.get(b.id).push({x,z,yaw:y,obstacle:b.id,risk,order:rand()})
    }
   }
   const groups=[...pool.values()].map(v=>v.sort((a,b)=>a.order-b.order));
   return groups.flatMap(v=>v.slice(0,10).map((p,i)=>({...p,rank:i+p.order-.2*p.risk}))).sort((a,b)=>a.rank-b.rank);
  },
  setup(start){
   const s=freshSX();if(start)Object.assign(s.player,{x:start.x,z:start.z,yaw:start.yaw,view:start.yaw,pitch:.12,prone:0,stance:0,crouch:0,layer:'land'});
   beginSX(s);return {valid:validSX(s)&&!intersect(s.player),at:point(s.player)}
  },
  step(n){
   const a=[];
   for(let i=0;i<n&&!sxPage&&!sxHold;i++){
    stepSX();const p=sx.player,b=intersect(p);
    const near=nearActionSX();
    a.push({pair:close(),t:sx.tick,p:point(p),pose:p.stance,low:+p.prone.toFixed(2),hit:b?.id||!!b,layer:p.layer,turn:+p.yaw.toFixed(2),transition:typeof m6Job!=='undefined'&&!!m6Job,valid:p.hp<=0||validSX(sx),vault:!!p.vault,hp:+p.hp.toFixed(2),ammo:p.ammo,near:near?.[0],events:sxLog.slice(-2).map(e=>e.type),agro:sx.units.filter(e=>e.mode==='contact').length});
   }
   return a
  },
  snapshot(){const p=sx.player,b=intersect(p);return {pair:close(),at:point(p),tick:sx.tick,valid:validSX(sx),transition:typeof m6Job!=='undefined'&&!!m6Job,hit:b?.id||!!b,low:p.prone,layer:p.layer,alive:p.hp>0,page:sxPage}},
  trace(){
   const out=[];const original=window.adv;
   // Passive audit of regular rendering, including mid-action interpolation.
   window.auditFrame=()=>{out.push(original.snapshot());return out};
   return out
  },
  watch(n){
   const spans=[],open=new Map(),totals={},skip={};
   for(let i=0;i<n&&!sxPage&&!sxHold;i++){
    stepSX();
    const active=new Set();
    for(const u of sx.units){
     if(u.hp<=0||u.gone||u.riding||u.role==='patient'||u.layer&&u.layer!=='land')continue;
     const y=floorAtSX(u);
     totals[u.role]=(totals[u.role]||0)+1;
     for(const b of [...solidsSX,...transientSX]){
      if(b.local||b.axes24||b.b>y+1.48||b.t<y+.42)continue;
      const inset=Math.min(u.x-b.l,b.r-u.x,u.z-b.f,b.k-u.z);
      if(inset<=.02)continue;
      const k=[u.id,b.id,b.x,b.z].join('|');active.add(k);
      if(!open.has(k)){
       const row={unit:u.id,role:u.role,box:b.id,start:sx.tick,deepest:0,bounds:[b.l,b.r,b.f,b.k,b.b,b.t],pose:u.pose,mode:u.mode,job:u.job};
       spans.push(row);open.set(k,row)
      }
      const row=open.get(k);row.end=sx.tick;
      if(row.deepest<inset)Object.assign(row,{deepest:inset,at:sx.tick,pos:point(u),floor:y});
     }
    }
    for(const k of open.keys())if(!active.has(k))open.delete(k);
   }
   return {totals,spans,steps:sx.tick,done:sxPage}
  }
 }
}
function analyse(data){
 const rows=[];
 for(const s of data.duty.spans)if(s.end-s.start>=3&&s.deepest>=.055)rows.push({rule:'actor-in-solid',location:s.pos,detail:s});
 for(const r of data.runs){
  if(!r.ready.valid)continue;
  let same=0,streak=0,prior='';
  for(let i=0;i<r.frames.length;i++){
   const a=r.frames[i];same=a.hit&&!a.vault?(a.hit===r.frames[i-1]?.hit?same+1:1):0;
   const ids=a.pair?.ids.join('|');
   streak=a.pair&&a.pair.d<.45?(prior===ids?streak+1:1):0;prior=ids;
   const rule=streak===6?'agents-coincide':same===4?'pose-in-solid':!a.valid&&!a.transition?'invalid-world':a.ammo<0?'negative-ammo':null;
   if(rule){rows.push({rule,location:a.p,run:r.id,detail:a});break}
  }
 }
 return rows;
}
const plan=[
 [['w',32],['d',23],['e',3],['w',33],['z',24],['ArrowRight+w',21],['w',28]],
 [['w',11],['z',23],['ArrowLeft+w',15],['z+w',20],['s',30]],
 [['w',6],['q',18],['d',9],['c+a',13],['s',27]],
 [['Shift+w',17],['q+w',12],['ArrowRight+w',12],['s+z',28]],
 [['w',24],['z',25],['ArrowLeft+x',20],['w',19],['c+s',24]],
 [['w',20],['a+q',10],['z',12],['w+c',24],['s',23]],
 [['w',19],['f',8],['c+d',10],['z+ArrowRight',20],['s',29]],
 [['w',17],['x',4],['Space',5],['a',12],['Space',8],['s',18],['z',280]]
];
async function held(p,keys,fn){
 const list=keys.split('+').filter(Boolean);
 for(const k of list)await p.keyboard.down(k);
 try{return await fn()}finally{for(const k of list.reverse())await p.keyboard.up(k)}
}
async function collect(page,outDir,{budget=180,seed=301226}={}){
 const data={seed,budget,runs:[],modes:plan};
 const pool=await page.evaluate(s=>adv.seed(s),seed);
 data.pool=pool.length;
 await page.evaluate(()=>adv.setup(null));
 data.duty=await page.evaluate(()=>adv.watch(5400));
 const cover=new Set(),seen=new Set(),frontier=[];
 let index=0;
 for(let i=0;i<budget;i++){
  const feedback=i>0&&i%3===0&&frontier.length;
  const start=!i?null:feedback?frontier.shift():pool[index++];if(start===undefined)break;
  const ready=await page.evaluate(s=>adv.setup(s),start);
  const r={id:i,start,ready,feedback:!!feedback,mode:i===0?0:((i*19+seed)%7)+1,frames:[]};
  data.runs.push(r);
  if(!ready.valid)continue;
  for(const [k,n] of plan[r.mode]){
   const s=await held(page,k,()=>page.evaluate(m=>adv.step(m),n));r.frames.push(...s);if(s.length<n)break
  }
  let novelty=0;
  for(const a of r.frames){
   const key=[a.layer,a.pose,a.hit,!!a.pair,!!a.agro,a.near||'',...a.events].join('|');
   if(!cover.has(key)){cover.add(key);novelty++}
   seen.add([a.layer,...a.p.map(Math.floor)].join('|'))
  }
  r.novel=novelty;
  if(!feedback&&start&&(novelty||r.frames.some(a=>a.hit||a.pair))){
   frontier.push({...start,yaw:start.yaw+(i%2?.18:-.18),from:i,priority:novelty+10*Number(r.frames.some(a=>a.hit||a.pair))});
   frontier.sort((a,b)=>b.priority-a.priority)
  }
 }
 data.coverage={states:cover.size,cells:seen.size,steps:data.runs.reduce((m,r)=>m+r.frames.length,0),feedback:data.runs.filter(r=>r.feedback).length,nonSaveableTransitions:data.runs.reduce((n,r)=>n+r.frames.filter(a=>a.transition&&!a.valid).length,0)};
 return data;
}
async function replay(page,data,outDir){
 const incidents=analyse(data),evidence=[];
 const chosen=new Set();
 for(const row of incidents){
  if(row.run==null||chosen.has(row.run)||chosen.size>=4)continue;
  chosen.add(row.run);
  const run=data.runs[row.run],s={run:row.run,start:run.start,keys:plan[run.mode],samples:[],images:[]};
  await page.evaluate(o=>adv.setup(o),run.start);
  for(const [k,n] of s.keys){
   await held(page,k,async()=>{
    for(let i=0;i<n;i+=3){
     await page.clock.runFor(Math.round(Math.min(n-i,3)*1000/30));
     const a=await page.evaluate(()=>adv.snapshot());s.samples.push(a);
     if(row.rule==='agents-coincide'&&a.pair?.d<.47&&a.pair.ids.join()===row.detail.pair.ids.join()){
      const q=await page.evaluate(ids=>adv.inspect(ids),a.pair.ids);
      if(q&&(!s.close||s.close.distance>q.distance)){
       const {image,...m}=q;s.close={...m,name:'pair-'+row.run+'.jpg'};
       fs.writeFileSync(path.join(outDir,s.close.name),Buffer.from(image,'base64'))
      }
     }
     if((row.rule==='agents-coincide'?a.pair?.d<.45:a.hit)&&!s.images.length){
      const f='run-'+row.run+'.jpg';await page.screenshot({path:path.join(outDir,f),type:'jpeg',quality:90});s.images.push(f)
     }
    }
   })
  }
  s.reproduced=row.rule==='agents-coincide'?s.samples.filter(a=>a.pair?.d<.45&&a.pair.ids.join()===row.detail.pair.ids.join()).length>=2:row.rule==='invalid-world'?s.samples.some(a=>a.alive&&!a.valid&&!a.transition):s.samples.filter(a=>a.hit&&a.hit===row.detail.hit).length>=2;
  if(row.rule==='agents-coincide'){
   await page.evaluate(o=>adv.setup(o),run.start);
   s.withoutShots={samePair:0,ticks:0};
   for(const [k,n] of s.keys){
    const samples=await held(page,k==='Space'?'':k,()=>page.evaluate(m=>adv.step(m),n));
    s.withoutShots.samePair+=samples.filter(f=>f.pair?.d<.45&&f.pair.ids.join()===row.detail.pair.ids.join()).length;
    s.withoutShots.ticks+=samples.length
   }
  }
  evidence.push(s)
 }
 return evidence
}
module.exports={probe,analyse,collect,replay,held};

