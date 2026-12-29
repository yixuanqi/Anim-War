'use strict';
// Offline viewer. Derive all paths from the supplied batch, never glob for
// a "latest" game. No server, autoplay, telemetry or local storage.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{fileSha}=require('../../GameChecker/core/model.cjs');
const root=path.resolve(__dirname,'..'),e=path.join(root,'evidence'),build=process.argv[4]==='round2'?require('../evidence/R6-20261229-42dc4336-archive/build.json'):require('../../D24R68/build.json');
const [prefix,metaFile]=process.argv.slice(2),A='R6-20261229-9a923517',B=prefix||'R6-20261229-'+build.hash.slice(0,8);
const meta=metaFile?JSON.parse(fs.readFileSync(metaFile)):{};
const read=(key,f)=>JSON.parse(fs.readFileSync(path.join(e,key,f+'.json')));
function checks(dir){
 const m=read(dir,'manifest');assert.ok(m.complete);
 const digest=dir.startsWith(A)?build.baseline:build.hash;
 assert.ok(m.hash===digest||(!metaFile&&m.hash.startsWith(B.split('-')[2])));
 return read(dir,'checks')
}
const round=x=>Math.round(x*1e4)/1e4;
function trace(dir,c){
 const shots=fs.readdirSync(path.join(e,dir)).filter(n=>n.startsWith(c.id+'-')&&n.endsWith('.jpg'));
 const frames=read(dir,c.id+'-metrics'),zero=frames[0].i,t0=frames[0].t;
 const images=[];
 for(const f of shots){
  const n=f.slice(c.id.length+1,-4);
  const frame=c.zero!=null?Number(n):c.id.startsWith('C06-orbit-')?Number(n)*44:(c.marks?.[n]??c.screens?.find(x=>x.k===n)?.frame)-zero;
  if(Number.isFinite(frame)&&frame>=0&&frame<frames.length)images.push([frame,'evidence/'+dir+'/'+f])
 }
 const data=frames.map(v=>[v.i,v.tick,round(v.t-t0),round(v.travel),round(v.cumulative),round(v.dist),round(v.fov),round(v.dt),round(v.residual),round(v.rawDelta),v.source||'',round(v.body),round(v.error),+v.visible]);
 return {dir,id:c.id,first:c.fail,images,data,metrics:'evidence/'+dir+'/'+c.id+'-metrics.json'}
}
const series=[],titles=['断渠 · 卧倒观察','断渠 · 站立观察','渡口 · 告示牌','秤房 · 伏地观察','院落 · 树冠下'];
const camera=require('./r6receipt.cjs')(B,'camera');
const a=checks(A+'-camera'),b=checks(camera);
for(let i=0;i<5;i++){
 const x=a[i],y=b[i],first=x.fail[i===0?'G1':i===4?'G2':'G5-arm'];
 series.push({name:x.id.slice(0,3)+'  '+titles[i],index:first.i-x.zero,A:trace(A+'-camera',x),B:trace(camera,y)})
}
for(const group of ['move','orbit2','rates','fire','contact','space','actions','cover','orchard']){
 const key=require('./r6receipt.cjs')(B,group);
 if(!fs.existsSync(path.join(e,key,'checks.json')))continue;
 for(const c of checks(key)){
  if(group==='move'&&!c.id.includes('orbit')||group==='fire'&&!c.id.endsWith('-1')||group==='rates'&&!/flat-(walk|run)$|touch|variable|rate-jitter-1/.test(c.id))continue;
  const v=trace(key,c),first=Object.values(c.fail).sort((x,y)=>x.i-y.i)[0];
  const peak=v.data.reduce((x,y)=>x[8]>y[8]?x:y);
  series.push({name:c.id+(group==='contact'?' · 补测':''),index:(first?.i??peak[0])-v.data[0][0],B:v})
 }
}
const reviews=meta.reviews||[['closeB','C11 · 桥头近镜实录 B',25],['closeC','C10 · 柴房近镜实录 C',26]];
for(const [group,title,n] of [['mill1','C11 · 风车岭实录 D',13],['wolf1','C11 · 麦田近镜实录 C',14],['treeC','C10 · 果园低枝实录 C',18],...reviews]){
 const k=require('./r6receipt.cjs')(B,group);
 if(!fs.existsSync(path.join(e,k,'steps.json')))continue;
 const v=trace(k,checks(k)[0]),shots=read(k,'steps');
 v.images=shots.map(s=>[s.seq-v.data[0][0],'evidence/'+k+'/'+s.file]);
 const reset=v.data.some((f,i)=>i&&f[1]<v.data[i-1][1]);
 assert.equal(shots[n-1]?.k,n,'Missing replay screenshot in '+k);
 series.push({name:title,index:v.images[n-1][0],B:v,note:'定位到原试玩第 '+n+' 组操作结束的画面。'+(reset?'此实录包含重新载入，重建前后的跳转保留在原始轨迹中。':'')})
}
const exists=(k,f)=>fs.existsSync(path.join(e,B+'-'+k,f));
const clips=[['film','C03-quarter','告示牌'],['film','C05-quarter','树冠'],['actfilm','C12-slope','斜坡匍匐'],['actfilm','C13-side','侧看翻窗'],['contact','C08-turn','急转收臂']].filter(([k,f])=>exists(k,f+'.mp4')).map(([k,f,t])=>[t,'evidence/'+B+'-'+k+'/'+f+'.mp4',k==='contact'?'B · ¼ 速':'左 A ／ 右 B · ¼ 速']);
const params=exists('params','parameters.json')?read(B+'-params','parameters'):[];
const alerts=exists('metrics','checks.json')?read(B+'-metrics','checks').warnings:[];
for(const z of alerts){
 let si=series.findIndex(s=>s.B.id===z.case&&s.B.dir===z.id);
 if(si===-1){
  const c=checks(z.id).find(r=>r.id===z.case),v=trace(z.id,c);
  si=series.length;
  series.push({name:z.case+' · '+z.id.slice(B.length+1),index:z.start-v.data[0][0],B:v});
 }
 z.si=si;z.frame=z.start-series[si].B.data[0][0]
}
// Show real wall-time capture separately from diagnostic-clock traces.
const longFrames=[];
if(meta.soak){
 const raw=read(meta.soak,'soak'),marks=read(meta.soak,'checks');
 assert.equal(raw.sha256,build.hash);
 const all=[];
 let t=0;
 for(const seg of raw.rows){
  for(const [i,ms] of seg.frames.entries()){
   const f=seg.camera[i],p=i?seg.camera[i-1]:seg.initial;
   const turn=Math.atan2(Math.sin(f[3]-p[3]),Math.cos(f[3]-p[3]))*180/Math.PI;
   const dist=Math.hypot(...[7,8,9].map(k=>p[k]-f[k]));
   const active=seg.actions.filter(a=>a.frame<=i).at(-1);
   all.push({ms,t:round(t+=ms),scene:seg.name,group:seg.index,num:i+1,tick:f[0],turn:round(turn),
     dist:round(dist),key:active?.pressed?active.key:'',yawError:f[14],hit:f[11]||'',fov:f[6]});
  }
 }
 for(const f of all)if(f.ms>=80){
  const samples=all.filter(x=>Math.abs(x.t-f.t)<=1000);
  longFrames.push({f,samples});
 }
 assert.equal(longFrames.length,marks.frameTime.count);
}
if(meta.normal){
 assert.match(meta.normal,/^R6-[a-zA-Z0-9-]+$/);
 longFrames.push(...require('../qa/r68normaltrace.cjs')(path.join(e,meta.normal),build.hash));
}
const payload={series,clips,params,build,A,B,meta,alerts,longFrames};
const html=fs.readFileSync(path.join(__dirname,'r6report.template.html'),'utf8').replace('/*DATA*/',()=>JSON.stringify(payload).replaceAll('<','\\u003c'));
const dest=path.join(root,process.argv[4]==='round2'?'R6.8-round2.html':'R6.8-report.html');
fs.writeFileSync(dest,html);console.log(series.length,params.length,clips.length,fileSha(dest));
