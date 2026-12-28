const probe=require('./probe.cjs');
function verify(){
 const rows=[],failures=[],counts=[],points=[];
 const check=(name,ok,detail)=>{rows.push({name,ok,detail});if(!ok)failures.push(name)};
 sxMute=true;
 const step=(n)=>{for(let i=0;i<n&&!sxPage;i++)stepSX()};
 const reset=()=>{beginSX(freshSX());return sx.player};
 const click=act=>sxPanel.querySelector('button[data-page='+act+']')?.click();
 const mem=()=>[sx.tick,renderer.info.memory.geometries,renderer.info.memory.textures,dutyActorsSX.size,scene.children.length,solidsSX.length,transientSX.length];
 for(let i=0;i<10;i++){reset();step(60);sxRender(.02);counts.push(mem())}
 check('ten restarts',counts.every(r=>r.slice(1).join()===counts[0].slice(1).join()),counts);
 const p=reset();
 const landmarks=[[-41.4,-60.7,5.45], [73.95,-26,6.1],[2,-81.9,18.3]];
 for(const [x,z] of [[-55,-11],[-52,-11],[-58,-8],[-56,-13],[-50,-14]]){
  const from=V(x,heightSX(x,z)+1.66,z);
  const occlusion=landmarks.map(([x,z,h])=>traceSX(from,V(x,heightSX(x,z)+h,z),.04).id);
  points.push({x,z,occlusion})
 }
 check('crest optical lines to both standards and spire',points.some(r=>r.occlusion.every(id=>['','post'].includes(id))),points);
 const r=reset(),t=sx.units[5];
 Object.assign(r,{x:t.x-1.45,z:t.z+.24,prone:0,stance:0});
 check('no offer without identity',!canSpareSX());useSX();panelSX('pause');
 check('real offer',!!sxPanel.querySelector('[data-page=share]'));click('share');
 check('give once',sx.bag.spared&&sx.bag.roll===0&&!canSpareSX()&&r.ammo===4);
 let q=reset();
 inputSX('KeyW');step(155);inputSX('KeyW',false);
 sxFocus=true;q.view=q.yaw=Math.atan2(-1-q.x,1-q.z);q.pitch=.09;
 step(1000);
 check('saw cup',!!sx.seenWork?.drink);
 // Post-encounter contextual text, not a walking claim.
 Object.assign(q,{x:-48,z:-67});sx.river.side='north';sx.river.arrived=sx.tick-155;sxTipTime=0;
 trail24(q,sx.river);check('memory belongs to witness',!!sx.river.tracks.cup,sxTip);
 q=reset();Object.assign(q,{x:-48,z:-67});sx.river.arrived=-155;trail24(q,sx.river);
 check('no memory for bypass',!sx.river.tracks.cup);
 // Uninterrupted clock including midnight, sampled renders. No overnight events claimed.
 q=reset();const snapshots=[];let prev=null;
 for(let i=1;i<=10;i++){step(3600);sxRender(.03);snapshots.push([...mem(),q.hp,sx.time]);if(i===9){saveSX();prev=readSX()?.d}}
 check('1200 simulation seconds',sx.tick===36000&&q.hp>0&&sx.units.length===12,snapshots);
 const ok=saveSX()&&readSX()?.d?.tick===36000;
 check('late save',!!ok);
 if(ok){
  const prevID=sx.run24,k=SX_KEY,slot=window.localStorage.getItem(k);
  window.localStorage.setItem(k+'.'+slot,'{');
  const recovered=readSX(prevID)?.d;check('corrupt newest recovers same run',!!recovered&&recovered.run24===prevID&&recovered.tick>30000&&recovered.tick<36000&&readSX(prevID).n!==Number(slot),recovered?.tick);
  window.localStorage.setItem(k+'.'+(1-Number(slot)),'broken');
  check('both corrupt never wipe originals',!readSX()&&!saveSX()&&window.localStorage.getItem(k+'.'+slot)==='{');
  for(let n of [k,k+'.0',k+'.1',k+'.history'])window.localStorage.removeItem(n)
 }
 q=reset();Object.assign(q,{x:0,z:-71});step(46100);const at=timeSX(),late=saveSX()&&readSX()?.d;
 check('after midnight record',late&&late.time>1440,{at,tick:sx.tick});
 if(late){beginSX(late);step(90);check('resume after midnight',sx.tick===46190&&sx.units.length===12)}
 return {summary:rows.map(a=>[a.name,a.ok]),rows,failures}
}
probe('dist/river.html',verify,'evidence/banks/continuity.json')
