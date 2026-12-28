const fs=require('node:fs'),crypto=require('node:crypto'),{run,read}=require('./rig.cjs');
process.chdir(__dirname+'/..');
const mode=process.argv[2]||'raw';
if(!['raw','A','B','crawl','hero'].includes(mode))throw Error(mode);
const html=read(mode==='raw'?'A/dist/shuangxi.html':'dist/Anim-War-Motion-AB.html');
const src=read('game/qa/sx/m6-motion.cjs');
const content=[mode==='raw'?'':'useMotionFix='+String(mode!=='A')+';'+(mode==='crawl'?'motionPassSX.hero=motionPassSX.worker=false;':mode==='hero'?'motionPassSX.worker=false;':''),src.slice(src.indexOf('function studio()'),src.indexOf('(async()=>')), ...['face','catalog','check','matrix'].map(f=>read('motion/'+f+'.js'))].join('\n').replace('// EXTRA QA',()=>read('motion/extra.js'));
try{
 run(html,content,{report:r=>{
  r.sha256=crypto.createHash('sha256').update(html).digest('hex');
  const fails=Object.entries(r.checks).filter(([,v])=>Object.values(v).some(b=>!b));
  fs.writeFileSync('reports/'+mode+'.json',JSON.stringify(r,null,1));
  console.log(mode,r.groups,r.lastTick,'bad:',r.failed);
  for(const [k,v] of Object.entries(r.faults))console.log(k,v.count,v.worst.value,v.worst.actor,v.worst.clip,v.worst.frame,v.byActor);
  for(const [k,v] of fails)console.log('FAIL',k,Object.keys(v).filter(q=>!v[q]));
  if(mode==='B'&&(r.failed||fails.length))process.exitCode=1;
 }})
}catch(e){console.error(e.stack?.slice(0,950));process.exitCode=1}
