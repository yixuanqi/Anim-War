// Run the original game assertions. Only the GL driver's error flag needs a separate browser.
const fs=require('node:fs'),{run,read}=require('./rig.cjs');
process.chdir(__dirname+'/..');
const html=read('dist/Anim-War-Motion-AB.html');
const baseline=read('A/dist/shuangxi.html');
const suites=['m6-core','details','pose','duty','gaps','goods','start','lines','perch','routes','routes-careful'];
const pack={};
function execute(name,input){
 const src=read('game/qa/sx/'+name+'.cjs'),fn=src.match(/^function (\w+)\(/m)[1];
 let body=src.slice(src.indexOf('function '+fn+'('),src.indexOf('(async'));
 body=body.replace("check('gpu',renderer.getContext().getError()===0);","");
 let data;
 run(input,'renderer.render=(s,c)=>{s.updateMatrixWorld(true);c.updateMatrixWorld(true)};\n'+body+'\nreport('+fn+'())',{report:v=>data=v});
 return data
}
for(const name of process.argv[2]?[process.argv[2]]:suites)try{
 let r=execute(name,html),bad=r.errors||r.failures||[],n=0;
 if(name.startsWith('routes')){
  const a=execute(name,baseline);
  if(!r.slice(0,2).every(t=>t.page==='end'&&t.ammo===4&&t.hp===52&&!t.bag.road&&!t.bag.coat&&!t.bag.food&&!t.bag.flask&&!t.bag.gauze))bad.push('ending');
  const signature=v=>v.map(({name,page,at,hp,ammo,bag,trouble,history})=>({name,page,at,hp,ammo,bag,trouble,history}));
  if(JSON.stringify(signature(a))!==JSON.stringify(signature(r)))bad.push('route trace changed');
  n=r.length
 }else if(r.tests){
  n=Object.keys(r.tests).length;bad=Object.keys(r.tests).filter(k=>!r.tests[k])
 }else if(Array.isArray(r)||r.checks){
  const c=r.checks||r;n=c.length;bad=c.filter(t=>!(t.ok??t.pass));
  if(name==='m6-core'&&n<39)bad.push('missing')
 }else n=['cases','scenarios','senses','counterexamples','motions','care','controlled','natural','shots'].reduce((s,k)=>s+(r[k]?.length||0),0);
 pack[name]={n,bad,data:r};
 if(bad.length||!n)process.exitCode=1;
 console.log(name,n,'failed',bad.length,JSON.stringify(bad).slice(0,230))
}catch(e){console.error(name,e.stack?.slice(0,320));process.exitCode=1}
if(!process.argv[2])fs.writeFileSync('reports/world.json',JSON.stringify(pack,null,1))
