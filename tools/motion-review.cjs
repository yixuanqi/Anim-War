'use strict';
// node tools/motion-review.cjs dynamic-<batch id>
// Local, silent and self-contained. Images are chronological game captures.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {fileSha,batch,root}=require('../GameChecker/campaign/input.cjs');
const {workRoot}=require('./qa-run.cjs');
const id=process.argv[2];
assert.match(id,/^(dynamic|angles)-[a-f0-9-]{36}$/);
const modern=id.startsWith('angles-');
const folder=path.join(workRoot(root,process.env),'runs',id);
assert(!path.relative(folder,fs.realpathSync.native(folder)));
function read(name,hash){
  const file=path.join(folder,name);
  assert(fs.lstatSync(file).isFile());
  if(hash)assert.equal(fileSha(file),hash);
  return fs.readFileSync(file);
}
const data=JSON.parse(read('record.json'));
assert(data.ok&&!data.errors.length);
const order=modern?['X','Y']:['A','B'];
const reference=modern?require('../GameChecker/v24/scan.cjs').original:require('../GameChecker/v23/gait-scan.cjs').frozen;
if(data.codes[order[0]].sha!==reference)order.reverse();
assert.equal(data.codes[order[0]].sha,reference);
assert.notEqual(data.codes[order[1]].sha,reference);
const clips=[
  ['lateral','横移',2],['boots','支撑脚',2],['rear','斜退',3],['turn','换向',2],
  ['halt','急停',2],['grip','握杆',3],['planks','越过板缝',3],['regrip','重新握紧',5],['lift','起身',6],
  ['walk','步行',3],['run','奔跑',3],['low','蹲行',3],['injured','受伤',3],
  ['walkFront','步行正面',3],['injuredFront','受伤正面',3],['pivot','转身',2],
  ...(modern?[['walkFoot','步行脚部',3],['injuredFoot','伤步脚部',3]]:[]),
  ['orbit','卧姿环视',4.2],['rise','起身蹲行',2.4],['fire','蹲姿开火',1.8],
  ...(modern?[['descent','伏低',1.2],['uphill','仰坡',1.8],['rim','绕坡',1.8],['bank','坡背压镜',1.8],
              ['return','折返',1.8],['scope','坡上举枪',1.2]]:[])
].map(([key,name,step])=>[name,step*1000/30,...order.map(k=>read(k+'-'+key+'.jpg',data.codes[k].sheets[key]).toString('base64'))]);
let template=fs.readFileSync(path.join(__dirname,'motion-review.html'),'utf8');
if(modern)template=template.replace('R8.2　动作重构','R8.3　动作与镜头').replace('R8　原版','R8.2　原版')
  .replace('19 组','27 组').replace('i>=16','i>=18').replace('select(0);','select(24);');
const html=template.replace('/*FRAMES*/',JSON.stringify(clips));
const out=path.join(batch('screening'),'MotionReview.html');
fs.writeFileSync(out,html,{flag:'wx'});console.log(out,fileSha(out));
