// Run in D24D. node qa/d-baseline.cjs C|D <fresh label> [C label for comparison]
// Replays the exact archived browser-clock inputs. This is a diagnostic, not a new playtest.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [build,label,base]=process.argv.slice(2),dir='evidence/d0/';
const allowed=s=>s&&/^[a-zA-Z0-9_-]+$/.test(s);
if(!['C','D','--verify'].includes(build)||!allowed(label)||build!=='C'&&!allowed(base))throw Error('C|D <fresh label> [C label], or --verify <D label> <C label>');
const out=dir+label+'/',from='../D24C/',file=(build==='C'?from:'')+'dist/river.html',data=fs.readFileSync(file,'utf8');
const hash=d=>crypto.createHash('sha256').update(d).digest('hex'),sha256=hash(data);
const C='410576fd34a5d905e500fb0d0745c167547b35ee81c178ac0b61580141d8bcc4';
if((build==='C')!==(sha256===C))throw Error('Wrong build');
if(build==='--verify'){
 const load=(folder,name)=>JSON.parse(fs.readFileSync(dir+folder+'/'+name+'.json','utf8'));
 assert.equal(hash(fs.readFileSync(from+'dist/river.html')),C);
 let images=0;
 for(const [folder,expected] of [[base,C],[label,sha256]]){
  const s=load(folder,'summary');assert.equal(s.sha256,expected);assert.deepEqual(s.errors,[]);assert.deepEqual(s.failures,[]);
  for(const tag of ['F04','F06','F08','F08-16',...(folder===label?['F04-retreat']:[])]){
   const run=load(folder,tag),source=from+'evidence/blind/'+tag.slice(0,3)+'/';
   assert.equal(run.sha256,expected);assert.equal(run.keys,hash(fs.readFileSync(source+'keys.txt')));
   const commands=fs.readFileSync(source+'keys.txt','utf8').trim().split(/\r?\n/);
   assert.equal(run.rows.length,tag==='F04-retreat'?38:commands.length);
   run.rows.forEach((r,i)=>{
    const original=commands[i].slice(4);
    const line=tag==='F04-retreat'&&i===37?'s:14500':tag==='F08-16'&&i===20?original.replace('375 a:1150','391 a:1134'):original;
    assert.equal(r.line,line);assert.equal(r.n,commands[i].slice(0,3));
    assert.equal(r.original,hash(fs.readFileSync(source+r.n+'.jpg')));
    assert.equal(r.rendered,hash(fs.readFileSync(dir+folder+'/'+tag+'/'+r.n+'.jpg')));images++;
   });
  }
  for(const name of ['mill','shore','coat'])assert.equal(load(folder,name).sha256,expected);
  assert.equal(load(folder,'shore').outcomes.length,48);
 }
 const d=load(label,'summary'),c=load(base,'summary');
 assert.equal(d.runs.F04.phaseDiff,'025');assert.equal(d.runs.F04.moveDiff,'036');
 assert.ok(!d.runs.F04.finish&&c.runs.F04.finish&&d.runs['F04-retreat'].backAt[2]==='land');
 for(const tag of ['F06','F08','F08-16'])assert.equal(d.runs[tag].moveDiff,null);
 assert.deepEqual(c.coat,d.coat);assert.deepEqual(load(base,'shore').outcomes,load(label,'shore').outcomes);
 console.log('D0 replay images',images,'shore 48/48 equivalent, coat 6/6 equivalent, builds',C,sha256);
 process.exit(0);
}
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(out);
const result={build,file,sha256,errors:[],failures:[],runs:{}};
const write=(name,obj)=>fs.writeFileSync(out+name+'.json',JSON.stringify(obj,null,1));
const seam='/* SX QA SEAM */';
if(data.split(seam).length!==2)throw Error('missing QA seam');
async function open(browser,hook,mode='chapter'){
 const p=await browser.newPage({viewport:{width:760,height:480}});
 p.on('pageerror',e=>result.errors.push(e.message));
 const date=new Date('2026-12-28T08:00:00Z');
 await p.clock.install({time:date});await p.clock.pauseAt(new Date(+date+60000));
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:data.replace(seam,()=>hook)}));
 await p.goto('http://only-test.local/#'+mode);return p
}
function read(){
 const p=sx.player,r=sx.river;
 return {tick:sx.tick,time:timeSX(),page:sxPage,x:+p.x.toFixed(3),z:+p.z.toFixed(3),hp:+p.hp.toFixed(2),ammo:p.ammo,layer:p.layer,stance:p.stance,energy:Math.floor(p.energy),phase:r.phase,route:r.journey.map(a=>a.by).join(),finish:!!r.finish,tip:sxTipTime>0?sxTip:'',events:sxLog.filter(a=>['notice','shot','hurt','confirm','bridgeWarn','bridgeClosed'].includes(a.type)).slice(-3)}
}
async function replay(browser,id,offset=0,retreat=false){
 const source=from+'evidence/blind/'+id+'/',keys=fs.readFileSync(source+'keys.txt','utf8');
 if(fs.readFileSync(source+'build.txt','utf8').trim()!==C+' chapter')throw Error(id+' original build');
 const p=await open(browser,'window.observation='+read.toString()+';');
 const rows=[],wait=async t=>{while(t>0){let h=Math.min(180,t);await p.clock.fastForward(h);t-=h}};
 const tag=retreat?'F04-retreat':offset?id+'-'+offset:id;
 fs.mkdirSync(out+tag);
 for(const command of keys.trim().split(/\r?\n/)){
  const n=command.slice(0,3);
  // Neighboring timing variant, a separate result. Never modify archived keys.
  let line=command.slice(4);
  if(n==='020'&&offset>0)line=line.replace('ArrowLeft:375 a:1150','ArrowLeft:'+(375+offset)+' a:'+(1150-offset));
  if(n==='020'&&offset<0)line=line.replace('ArrowLeft:375','ArrowLeft:'+(375+offset)+' '+(-offset));
  if(retreat&&n==='037')line='s:14500';
  if(n!=='000'){
   for(const op of line.trim().split(/ +/)){
    const [k,t,y]=op.split(':');
    if(k==='start'){await p.keyboard.press('Enter');await wait(60)}
    else if(k==='drag'){await p.mouse.move(380,240);await p.mouse.down();await p.mouse.move(380+Number(t),240+Number(y),{steps:3});await p.mouse.up()}
    else if(k==='click')await p.mouse.click(+t,+y);
    else if(/^\d+$/.test(k))await wait(Number(k));
    else if(k){const ks=k.split('+');for(const key of ks)await p.keyboard.down(key);if(t)await wait(Number(t));for(const key of ks.reverse())await p.keyboard.up(key)}
   }
   await wait(38)
  }
  const state=await p.evaluate(()=>window.observation()),img=await p.screenshot({type:'jpeg',quality:84,path:out+tag+'/'+n+'.jpg'});
  const original=hash(fs.readFileSync(source+n+'.jpg'));rows.push({n,line,...state,original,rendered:hash(img)});
  if(retreat&&n==='037')break;
 }
 await p.close();write(tag,{source,sha256,keys:hash(keys),offset,rows});
 const last=rows.at(-1),summary={time:last.time,route:last.route,finish:last.finish,hp:last.hp};
 if(retreat){
  const entry=rows.at(-2);
  summary.blockedAt=[entry.x,entry.z,entry.layer];summary.backAt=[last.x,last.z,last.layer];
  if(entry.layer!=='timber'||last.layer!=='land'||last.z<=-32||last.hp<=0||last.route)result.failures.push(tag);
  result.runs[tag]=summary;console.log(tag,summary);write('summary',result);return
 }
 if(build==='D'){
  const ref=JSON.parse(fs.readFileSync(dir+base+'/'+tag+'.json'));
  if(ref.sha256!==C||ref.keys!==hash(keys)||ref.offset!==offset||ref.rows.length!==rows.length||rows.some((r,i)=>r.line!==ref.rows[i].line))throw Error(id+' bad ref');
  const first=props=>rows.find((r,i)=>props.some(k=>r[k]!==ref.rows[i][k]))?.n??null;
  summary.phaseDiff=first(['phase']);summary.moveDiff=first(['x','z','hp','tick','layer','finish']);
 }
 if(id==='F08'&&!offset){
  const archived=JSON.parse(fs.readFileSync(source+'replay.json')).rows;
  summary.matchPriorReplayFrom044=rows.slice(44).filter((r,i)=>r.rendered===archived[i+44].rendered).length;
  // C's previously archived replay of the original keys also ended on a death screen.
  summary.originalKeysFailure=last.page==='dead'&&last.time==='16:01'&&!last.route;
  if(!summary.originalKeysFailure||build==='D'&&summary.moveDiff)result.failures.push(tag);
 }else if(build==='D'&&id==='F04'){
  if(last.route==='timber'||last.phase!=='broken'||!summary.phaseDiff||!summary.moveDiff)result.failures.push(tag);
 }else if(!last.finish||last.route!==(id==='F08'?'stone':'timber')||build==='D'&&summary.moveDiff)result.failures.push(tag);
 result.runs[tag]=summary;console.log(tag,summary);write('summary',result)
}
function ridge(){
 sxMute=true;beginSX(freshSX());const p=sx.player,marks=[];
 function step(n){for(let i=0;i<n&&!sxPage&&!sxHold;i++)stepSX()}
 function key(k){inputSX(k);inputSX(k,false)}
 function face(x,z,pitch=.1){lookSX(vAngle(p.view-Math.atan2(x-p.x,z-p.z))/.0045,(pitch-p.pitch)/.0045)}
 key('KeyZ');step(25);
 for(const [x,z] of [[6.4,36.4],[-57,36.4],[-57,-5.4]]){
  face(x,z);inputSX('KeyW');
  for(let n=0;n<1600&&gapSX(p,{x,z})>.17&&!sxPage;n++){if(n%6===0)face(x,z);step(1)}
  inputSX('KeyW',false);marks.push([p.x,p.z,sx.tick]);
 }
 key('KeyF');
 window.ridgeFrame=(x,z,pitch)=>{
  face(x,z,pitch);step(24);sxRender(.033);
  return {marks,x:p.x,z:p.z,at:timeSX(),tip:sxTip,task:nearActionSX()?.[0],view:p.view,pitch:p.pitch,stance:p.stance}
 };
}
async function choices(browser){
 const p=await open(browser,'window.ridge='+ridge.toString()+';');await p.evaluate(()=>window.ridge());
 const frames=[];
 for(const [name,x,z,pitch] of [['west',-44,-40,.23],['east',67,-46,.12]]){
  const frame=await p.evaluate(([x,z,pitch])=>window.ridgeFrame(x,z,pitch),[x,z,pitch]);
  await p.screenshot({path:out+'mill-'+name+'.jpg',quality:90});
  frames.push({name,...frame});if(frame.task!=='mill24')result.failures.push('mill '+name)
 }
 await p.close();write('mill',{sha256,frames});
 if(process.env.MILL)return;
 const src=fs.readFileSync('qa/compare.cjs','utf8');
 const q=await open(browser,'const fullRoute=false,wetEntry=false,dryEntry=false;\n'+src.slice(src.indexOf('function compare(){'),src.lastIndexOf('\nprobe('))+'\nwindow.choices=compare;','shore');
 const checks=await q.evaluate(()=>window.choices());await q.close();
 if(checks.failures.length||checks.outcomes.length!==48)result.failures.push('shore');
 result.shore=checks.summary;write('shore',{sha256,...checks})
}
async function fixed(browser){
 const text=fs.readFileSync('qa/walk.cjs','utf8'),marker="if(name==='coat')act('KeyY');";
 if(text.split(marker).length!==2)throw Error('walk schema');
 const run=text.slice(text.indexOf('async function run(){'),text.lastIndexOf('\nprobe('))
 .replace('async function run(){','async function run(delay){')
 .replace(/for\(const name of \[.*?\]\)/,"for(const name of ['coat'])")
 .replace(marker,"if(name==='coat'){act('KeyY');step(delay*30)}");
 const p=await open(browser,run+'\nwindow.fixed=run;');
 const rows=[];for(const delay of [0,3,6,9,12,15]){
  const r=await p.evaluate(d=>window.fixed(d),delay);
  rows.push({delay,...r});
  if(r.summary.length!==1||r.summary[0].trouble.length||(delay?r.failures.length:r.summary[0].hp>0))result.failures.push('coat '+delay)
 }
 await p.close();write('coat',{sha256,rows});
 result.coat=rows.map(a=>[a.delay,a.summary[0].hp,a.summary[0].finish]);
 console.log(result.coat)
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  result.browser=b.version();
  if(process.env.RETREAT)await replay(b,'F04',0,true);
  else if(process.env.MILL)await choices(b);
  else if(process.env.NEIGHBOR)await replay(b,'F08',Number(process.env.NEIGHBOR));
  else{
   for(const id of ['F04','F06','F08'])await replay(b,id);
   await replay(b,'F08',16);
   if(build==='D')await replay(b,'F04',0,true);
   await fixed(b);
   await choices(b);
  }
 }finally{await b.close();write('summary',result)}
 if(result.errors.length||result.failures.length){console.error(result);process.exitCode=1}
})().catch(e=>{console.error(e);process.exitCode=1})
