'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha,put}=require('../../GameChecker/core/model.cjs');
const [t,R,old,F]=process.argv.slice(2);
const q=path.resolve(__dirname,'..'),j=path.join,build=require('../../D24R68/build.json'),s0='R6-20261229-1d203ee1',s1='R6-20261229-9a9f1d48';
const files={};
function evidence(id,file){
 const p='evidence/'+id+'/'+file;
 files[p]=fileSha(j(q,p));return p
}
const read=(id,f='checks')=>JSON.parse(fs.readFileSync(j(q,evidence(id,f+'.json'))));
const mid='R6-20261229-42dc4336',stage=read(mid+'-archive','build');
const rows=[R,old,F].map((id,i)=>{
 const p=read(id+'-phase'),r=read(id);
 assert.equal(r.sha256,[build.baseline,build.previous,stage.hash][i]);assert.equal(p.sha256,r.sha256);
 assert.equal(p.miss,0);assert.ok(r.elapsedMs>=1200000);
 return {label:['D24R','R6.5','R6.8 · 渐变角标'][i],id,ms:r.elapsedMs,n:r.frameTime.n,avg:r.frameTime.fps,p99:p.actualIntervals.p99,
  count:p.total.count,raf:p.actualIntervals.ge80,max:p.actualIntervals.max,game:p.byStep.gameMs.p99,cam:p.byStep.camMs.p99,
  gaps:p.long.map(x=>[x.segment,x.frame,x.scene,x.gap,x.realGap,x.camBefore,x.mainBefore,x.bridge,x.reset])};
});
const story=read(t+'-normal'),grid=read(t+'-grid').counts;
assert.equal(story.sha256,build.hash);assert.ok(story.duration>=1200000);
const contact=[s0,t].map(s=>read(s+'-contact','C08-turn-metrics').map(v=>[v.i,v.dist,v.residual]));
assert.deepEqual(contact[0].map(r=>r[0]),contact[1].map(r=>r[0]));
const hitch=[read(s0+'-hitch-old'),read(t+'-hitch')].map(r=>r.checks.filter(c=>c.tag.startsWith('raise-')).map(c=>[+c.tag.slice(6),c.advance]));
const pairs=[];
function pair(label,caption,key,name,oldKey=key,src=s0,version='R6.5'){
 pairs.push({label,caption,version,pics:[evidence(src+'-'+oldKey,name+'.jpg'),evidence(t+'-'+(key==='hud-tail'?'hud-edge':key),name+'.jpg')]});
}
pair('柴房烟管','相同路线第 24 组。补入炉管和金属箍的镜头碰撞后，可以看清角色、门窗和墙边的木堆。','closeA','24');
pair('树旁急转','同一组接近 90° 的单次鼠标位移。镜头在靠近树干时提前留出空间，保留原有转身受阻和枪口限制。','contact','C08-turn-impact');
pair('桥下浅滩','同一浅滩起点转镜，取第 79 帧。两版位置、姿态、视角一致。镜臂约 3.26 米，靠近桥桩时仍可看到头盔网点。','space','C11-ford-sweep');
const paired=(a,b,n)=>{const [x,y]=[a,b].map(k=>read(k,'steps')[n-1]);assert.deepEqual([x.k,x.tick,x.p],[y.k,y.tick,y.p])};
paired(s0+'-closeA',t+'-closeA',24);
paired(s0+'-closeC',mid+'-closeC',43);
const state=[s0,t].map(k=>read(k+'-space','C11-ford').frames.find(f=>f.i===79));
for(const prop of ['x','z','view','pitch','stance','tick','dist','pos'])assert.deepEqual(state[0][prop],state[1][prop]);
pairs.push({label:'桥板近景',caption:'两图来自位置及视角相同的第 43 组。右图为更换细看角标前的归档。终版同输入复跑在第 26 组偏离路线，不能用来做这里的对照。',version:'R6.5',other:'R6.8 · 第二轮',pics:[s0,mid].map(k=>evidence(k+'-closeC','43.jpg'))});
pair('果园出口','首轮独立试玩 A 第 9 组操作。两图均为诊断回放。树冠下提前压低观察支点，避免连续收进角色。此处仍然很近。','blindA','9','blindA',s1,'R6.8 初版');
pair('站立观察','首轮试玩 B 第 5 组。相同站位和观察方向，E 细看时仅把框内的角色淡化，棚内卡车进入视线。','blindB','5','B','R6-20261229-leaf1','细看修正前');
pair('开场正面','转到正脸停手后，开场对白保留原句和显示时长，移至画面上方。','hud-tail','AW27-1024x576-face');
pair('起身取物','伏姿权重尚未降到允许操作的阈值。角色仍须起身，交互条件一致。','hud-tail','AW24-1024x576-rising');
pair('取消按压','没有绷带时连续两次按 R，第二次提示对应正在取消的动作。','hud-tail','AW26-1024x576-release');
pair('细看','按 E 进入细看。舒适档保持固定视野，使用静态角标指示状态。','hud-tail','AW28-1024x576-on');
pair('触屏细看','触屏横屏 640 × 320。检查字幕和细看操作能否同时辨认。','hud-tail','AW27-640x320-focus');
pair('长帧举枪','注入 200 ms 的帧间隔，冻结在举枪的第一帧。视角增量已应用，构图仍在向过肩位置移动。','hitch','raise-200-first','hitch-old');
pair('细看框对照','上轮使用渐变和阴影。本轮使用四处实线边角，取景区域及识别条件不变。','hud-edge','AW28-1024x576-on','hud-tail',mid,'渐变角标');
const cool=read(t+'-cool');
const bridge=[s0,t].map((k,i)=>{
 const d=read(k+'-bridge');assert.equal(d.hash,i?build.hash:build.previous);
 assert.deepEqual(d.errors,[]);assert.equal(d.warning.tick,18720);
 return {id:k+'-bridge',version:i?'R6.8':'R6.5',w:d.warning,delta:d.distance}
});
const model={t,rows,grid,story,contact,hitch,pairs,hash:build.hash,cool,bridge};
const html=fs.readFileSync(j(__dirname,'r68focus.html'),'utf8').replace('/*DATA*/',()=>JSON.stringify(model).replaceAll('<','\\u003c'));
const dest=j(q,'R6.8-focus.html');fs.writeFileSync(dest,html);
console.log('focus',fileSha(dest),Object.keys(files).length);
