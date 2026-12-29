'use strict';
const assert=require('node:assert/strict');
const {sha}=require('../../core/model.cjs');
const {parse}=require('../../core/play.cjs');
const {builds}=require('../animwar-m3/probe.cjs');
const versions=s=>s.match(/D[\d.]+-[A-Za-z\d.]+/g)||[];
const ids=['A','B','C'];
function asset(str,digest,video=false){
  const prefix=video?'data:video/mp4;base64,':'data:image/jpeg;base64,';
  assert.ok(str.startsWith(prefix));
  const buf=Buffer.from(str.slice(prefix.length),'base64');
  assert.equal(sha(buf),digest,'证据文件散列不匹配');
  assert.ok(video?buf.toString('ascii',4,8)==='ftyp':buf[0]===255&&buf[1]===216);
}
function check(id,ok,message,step){
  return {id,ok:!!ok,message,...(step==null?{}:{step})};
}
function guest({raw,frames,logHash,receiptHash}){
  assert.equal(raw.sha256,builds.W[1]);assert.ok(raw.empty&&raw.stop.trim()&&!['error','timeout'].includes(raw.stop));
  assert.deepEqual(raw.errors,[]);assert.ok(ids.includes(raw.id));
  assert.equal(sha(raw.rows.map(r=>JSON.stringify(r)+'\n').join('')),logHash);
  assert.equal(sha(JSON.stringify(raw)+'\n'),receiptHash);
  assert.ok(frames.length===raw.rows.length&&frames.length>1);
  let ms=0,last=Date.parse(raw.started);
  for(const [i,r] of raw.rows.entries()){
    assert.equal(r.seq,i);
    assert.equal(r.file,String(i).padStart(4,'0')+'.jpg');
    assert.ok(!i||r.reason.trim());
    if(i)assert.deepEqual(parse(r.input),r.ops);
    ms+=r.ops.reduce((s,x)=>s+x.ms,0);assert.equal(r.ms,ms);
    assert.ok(Date.parse(r.when)>=last);last=Date.parse(r.when);
    asset(frames[i],r.digest);
  }
  assert.ok(Date.parse(raw.ended)>=last);assert.equal(raw.ms,ms);
  return [check('origin',raw.empty,'W 正常章新上下文，初始浏览器存储为空'),
    check('trail',true,frames.length+' 张原图与逐条操作、理由、停点已配对')];
}
function forecasts({plan,pictures,people}){
  assert.equal(plan.sha256,builds.W[1]);
  assert.deepEqual(plan.items.map(p=>p.name),['late','wet','back']);
  assert.deepEqual(people.map(p=>p.id),ids);
  for(const [i,p] of plan.items.entries())asset(pictures[i],p.imageSha);
  const checks=[];
  for(const {id,results,images,after,locked} of people){
    assert.equal(after.id,id);assert.ok(after.note.trim());assert.equal(results.id,id);
    assert.equal(results.sha256,plan.sha256);assert.equal(results.trials.length,3);
    for(const [i,r] of results.trials.entries()){
      const p=plan.items[i];
      assert.deepEqual(r.answer,locked[i]);
      assert.equal(r.answer.id,id);
      assert.equal(r.answer.n,i+1);assert.ok(r.answer.note.trim());
      assert.equal(r.answer.imageSha,p.imageSha);
      assert.ok(Date.parse(r.answer.when)<Date.parse(after.when));
      if(r.answer.input!=='stop')parse(r.answer.input);
      assert.equal(sha(JSON.stringify(r.start)),p.stateSha);
      assert.ok(r.start.valid&&r.end.valid&&r.end.tick>=r.start.tick);
      asset(images[i],r.imageSha);
    }
    checks.push(check('before-'+id,true,id+' 三次操作前的选择与预判、三张结果图和回看齐全'));
  }
  return checks;
}
function controls({proof,meter,images,videos}){
  assert.equal(proof.sha256,builds.W[1]);assert.equal(meter.sha256,proof.sha256);
  const checks=[],every=(name,fn)=>{
    const rows=proof.trials.filter(r=>r.name===name);
    assert.deepEqual(rows.map(r=>r.round),[1,2,3]);
    return rows.map(r=>fn(r)).every(Boolean);
  };
  assert.equal(proof.trials.length,21);
  for(const t of proof.trials){
    if(t.tape)assert.equal(sha(JSON.stringify(t.tape)),t.tapeSha);
    if(t.start)assert.ok(t.start.valid&&t.steps.every(x=>x.s.valid));
  }
  for(const [file,sum] of Object.entries(proof.shots))asset(images[file],sum);
  assert.deepEqual(proof.media.map(m=>m.name),['early','late','wet','dry']);
  for(const m of proof.media){
    assert.equal(m.frames.length,m.ms/100+1);
    assert.ok(m.frames.every((f,i)=>!i||f[0]>m.frames[i-1][0]));
    asset(videos[m.name],m.digest,true);
  }
  const last=t=>t.steps.at(-1).s;
  checks.push(check('before',every('early',t=>t.start.phase==='open'&&last(t).z< -49&&last(t).layer==='timber'),
    '早到组向前走 210 步，越过桥中段'));
  checks.push(check('after',every('late',t=>{
    const e=proof.trials.find(x=>x.name==='early'&&x.round===t.round);
    return t.start.x===e.start.x&&t.start.z===e.start.z&&t.start.phase==='broken'&&
      t.start.events.some(([n,k])=>n===18900&&k==='bridgeClosed')&&last(t).z> -42.45&&last(t).hint.includes('断');
  }),'晚到组在同一落脚点走 210 步，停在缺口南侧并出现绕路提示'));
  checks.push(check('other',every('alternative',t=>t.steps[0].s.tip.includes('东桥')&&last(t).side==='north'&&
    last(t).journey.at(-1)?.[0]==='ford'&&last(t).wet),'晚到后看布条并经浅滩过河，保留湿冷状态'));
  for(const name of ['wet','dry']){
    const wet=name==='wet',sign=wet?-1:1;
    const stable=every(name,t=>{
      const b=t.start,a=last(t);
      return b.inWater===wet&&a.tick-b.tick===180&&b.hp===a.hp&&b.x===a.x&&b.z===a.z&&sign*(a.energy-b.energy)>0;
    });
    const tests=meter.tests.filter(t=>t.name===name);assert.equal(tests.length,3);
    const visible=tests.every(({before:b,after:a})=>{
      for(const r of [b,a])if(r.image)asset(images[r.image],r.hash);
      return b.value===Math.ceil(b.energy)&&a.value===Math.ceil(a.energy)&&
        sign*(a.value-b.value)>0&&a.tick-b.tick>=178&&a.tick-b.tick<=181;
    });
    checks.push(check(name,stable&&visible,wet?'在水中静止仍耗精力，家书显示数值下降':'在岸边静止可恢复精力，家书显示数值上升'));
  }
  checks.push(check('back',every('back',t=>t.steps[0].s.finish>0&&t.steps[0].s.page==='pause'&&
    last(t).side==='south'&&last(t).journey.map(j=>j[1]).join(',')==='north,south'&&last(t).finish===t.steps[0].s.finish),
    '到达岔路后可继续行动，原局经浅滩回到南岸，保留到达记录'));
  const valid=every('label',({release:r})=>r.sha256===proof.sha256&&r.cmd.includes('岔路')&&r.resumed&&
    versions(r.menu).length===1&&versions(r.outcome).length===1&&r.outcome.includes('白石教堂外'));
  assert.ok(valid,'原版读档的前提未成立');
  const labels=proof.trials.filter(t=>t.name==='label').map(({release:r})=>[versions(r.menu)[0],versions(r.outcome)[0]]);
  const fail=labels.filter(([a,b])=>a!==b);
  checks.push(check('version',!fail.length,'原版标题与教堂外页脚，'+labels[0].join(' → ')+'，不一致 '+fail.length+'/3',proof.trials.find(t=>t.name==='label').release.tick));
  return checks;
}
function box({box:d,images,release}){
  assert.equal(d.sha256,builds.W[1]);assert.equal(d.trials.length,9);
  assert.equal(release.reference,d.reference);
  assert.deepEqual(release.trials.map(t=>t.name),['retry','clean']);
  for(const t of release.trials){
    assert.ok(t.empty);assert.deepEqual(t.errors,[]);assert.equal(t.sha256,d.sha256);
    for(const m of t.shots)asset(images[m.file],m.digest);
    const s=t.shots[1];
    assert.equal(s.ms,41216);assert.ok(s.state.includes('蹲行')&&s.cmd.includes('掀开箱盖')&&s.cmd.includes('9%'));
    assert.equal(s.tip.includes('伏得太低'),t.name==='retry');
  }
  const checks=[];
  for(const name of ['original','retry','clean']){
    const trials=d.trials.filter(t=>t.name===name);
    assert.deepEqual(trials.map(t=>t.round),[1,2,3]);
    const hits=[];
    for(const t of trials){
      assert.ok(t.empty);assert.deepEqual(t.errors,[]);
      for(const m of t.images)asset(images[m.file],m.digest);
      const opening=t.ticks.filter(s=>s.stance===1&&s.prone===0&&s.crouch===1&&s.state.includes('蹲行')&&
        s.job==='meds'&&s.lid>0&&s.lid<1&&s.cmd.includes('掀开箱盖'));
      assert.ok(opening.length,'未到达开箱检验点');
      const conflict=opening.find(s=>s.tip.includes('伏得太低'));
      if(conflict)hits.push(conflict.tick);
    }
    const label={original:'按 A 原输入重放',retry:'蹲稳后立即重按 F',clean:'提前的 F 换为等时等待'}[name];
    checks.push(check('meds-'+name,!hits.length,label+'，蹲行开箱时仍提示伏得太低 '+hits.length+'/3',hits[0]));
  }
  return checks;
}
module.exports={guest,forecasts,controls,box,ids,asset,check};
