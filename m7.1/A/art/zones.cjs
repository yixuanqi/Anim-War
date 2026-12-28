// Run from B/art. Browser-only QA against a fresh HTML, no game hooks shipped.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core'),fs=require('fs'),assert=require('node:assert/strict'),crypto=require('crypto'),path=require('path'),{order,subset}=require('./profiles.cjs');
const dest=process.argv[3]||'dist/visits';fs.mkdirSync(dest,{recursive:true});
const raw=fs.readFileSync(process.argv[2]||'../dist/shuangxi.html','utf8');
const bank=fs.readFileSync('dist/art.json','utf8'),art=JSON.parse(bank);
const driver=fs.readFileSync('../qa/sx/routes.cjs','utf8').split('(async()=>')[0].split('function drive(){')[1];
function renderCheck(v,overlay){
 beginSX(freshSX());sxMute=true;const pp=sx.player;
 const selection=[
  [[18.1,3.66,15.7],[18.57,2.61,3.02],48],
  [[-4.12,5.33,4.62],[-12.85,2.24,.12],56],
  [[-2.6,3.2,3.41],[3.1,1.88,13],55],
  [[-9.89,5.07,6.95],[7,2.6,-2.5],49],
  [[16.29,2.79,2.11],[19.2,1.15,-.99],67],
  [[3.84,2.64,23.5],[1.92,1.03,10.9],43],
  [[-20.33,2.1,3.32],[-17,.98,-1.7],74],
  [[13.61,6.15,22.55],[-4,1.22,1],54]
 ][v];
 const p=selection[0],t=selection[1];
 camera.position.set(...p);camera.lookAt(...t);camera.fov=selection[2];camera.updateProjectionMatrix();
 const lights=new T.Group();scene.add(lights);
 if(overlay)for(const b of [...solidsSX,...transientSX]){
  const {x,y,z,l,r,t,b:bottom,f,k,id}=b;
  const paint=id==='trunk'||id==='rail'||id==='fence'?0xb6d0de:['lid','chest','sliding','pole','drum','freight'].includes(id)?0xffc045:0x1df9ff;
  const e=new T.EdgesGeometry(new T.BoxGeometry(r-l,t-bottom,k-f));
  const lines=new T.LineSegments(e,new T.LineBasicMaterial({color:paint,transparent:true,opacity:.88,depthTest:true}));lines.position.set(x,y,z);lights.add(lines);
 }
 renderer.render(scene,camera);
 const image=renderer.domElement.toDataURL('image/jpeg',.9);
 scene.remove(lights);lights.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 const clear=(a,b)=>!traceSX(V(...a),V(...b)).id;
 return {image,cam:selection,transient:transientSX.map(a=>a.id),solids:solidsSX.map(b=>[b.id,b.x,b.y,b.z,b.l,b.r,b.b,b.t,b.k,b.f]),
  rows:[[-20.44,5],[22,4],[4,15.91]].map(([x,z])=>[clear([x,1.6,z+.33],[x,1.6,z-.33]),clear([x,.513,z+.43],[x,.513,z-.43])]),
  doors:[clear([18,1.2,6],[18,1.2,3]),clear([-11,1.2,0],[-13,1.2,0])],
  gate:!!blockSX(17.22,4.61,1.6,.02),chests:[blockSX(18,-1.74,1.6,.01)?.id,blockSX(2.62,14.689,1.6,.01)?.id]}
}
function story(){
 beginSX(freshSX());sxMute=true;const frames=[];
 for(let i=0;i<11430;i++){
  stepSX();
  if([360,1560,5800,6100,6660,10802,11429].includes(i))frames.push([sx.tick,sx.units[4].job,sx.truck.loaded,sx.door.phase,sx.truck.phase]);
 }
 return {frames,events:sxLog.filter(e=>['hammer','doorOff','patientLift','patientSafe','depart','yardExit'].includes(e.type)).map(e=>[e.tick,e.type])}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const rows=[];
 try{
  for(let i=0;i<=4;i++){
   const enabled=order.slice(0,i),groups=subset(art,enabled);
   const html=raw.replace(bank,()=>JSON.stringify(groups)).replace('/* SX QA SEAM */',()=> 'window.snapZone='+renderCheck.toString()+';window.dayZone='+story.toString()+';window.routeZone=function drive(){'+driver+';');
   assert.equal(html.includes(bank),i===4);
   const p=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}));
   await p.goto('https://m6.test/');
   const routes=await p.evaluate(()=>window.routeZone());
   const day=await p.evaluate(()=>window.dayZone());
   const views=[];let details;
   for(let n of (i===4?[0,1,2,3,4,5,6,7]:[Math.max(0,i-1)]))for(let overlay of (i===4?[false,true]:[false])){
    const {image,cam,solids,...trace}=await p.evaluate(([n,o])=>window.snapZone(n,o),[n,overlay]);
    const file='step'+i+'-view'+n+(overlay?'-collision':'')+'.jpg';
    fs.writeFileSync(path.join(dest,file),Buffer.from(image.split(',')[1],'base64'));
    views.push({file,cam});
    details={...trace,solidCount:solids.length,collisionHash:crypto.createHash('sha256').update(JSON.stringify(solids)).digest('hex')};
   }
   let r={name:i?order[i-1]:'interactions only',enabled,sha:crypto.createHash('sha256').update(raw).digest('hex'),errors,views,day,details,routes};
   rows.push(r);console.log(r.name,r.day.events,r.routes.map(q=>q.page||q.at),r.details.rows,r.errors);
   await p.close();
  }
  for(let r of rows){
   assert.deepEqual(r.errors,[]);
   assert.equal(r.details.collisionHash,rows[0].details.collisionHash);
   assert.deepEqual(r.details.rows,[[true,false],[true,false],[true,false]]);
   assert.deepEqual(r.details.doors,[true,false]);
   assert.deepEqual(r.details.chests,['chest','chest']);
   for(const [id,n,zone] of [['sliding',2],['lid',10],['chest',2],['freight',3,'house'],['pole',4,'square'],['drum',1,'garage']]){
    assert.equal(r.details.transient.filter(tag=>tag===id).length,!zone||r.enabled.includes(zone)?n:0,r.name+' '+id)
   }
   assert.deepEqual(r.day.frames.at(-1).slice(-3),[12,'bed','gone']);
   assert.deepEqual(r.day.events,rows[0].day.events);
   for(let q of r.routes.slice(0,4))assert(q.page==='end'&&q.ammo===4&&q.hp===52&&!q.trouble.length,q.name);
   assert(r.routes[2].bag.coat&&r.routes[3].bag.road&&r.routes[3].bag.gauze);
   assert(r.routes[4].history.some(x=>x[1]==='yardExit'))
  }
  console.log('PASS',rows.length,'incremental builds');
 }finally{await browser.close();fs.writeFileSync(path.join(dest,'zones.json'),JSON.stringify(rows,null,1))}
})().catch(e=>{console.error(e);process.exitCode=1});
