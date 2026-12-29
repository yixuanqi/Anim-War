'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha,sha,slug,read,put,evidencePath}=require('../../core/model.cjs');
const {builds}=require('../animwar-m3/probe.cjs');
const v=require('./verify.cjs');
const {driver}=require('./proof.cjs');
const home=path.resolve(__dirname,'../..');
const suite={guest:'无提示试玩记录',forecasts:'独立预判与操作',controls:'世界规则与原版读档',box:'过秤房提示复核'};
const ids=['guest-A','guest-B','guest-C','forecasts','controls','box'];
const drivers=['./verify.cjs','./display.cjs','./scenes.cjs','./session.cjs','./proof.cjs','./meter.cjs','./box.cjs',
  './play.cjs','./replay.cjs','./phase.cjs','./box.test.cjs','../../core/play.cjs','../../pad.cjs','../../choice.cjs','../../core/playtest.js','../../core/playtest.css'].map(n=>require.resolve(n));
function collect(id){
  const pathFor=(label,name)=>evidencePath(path.join(home,'reports',slug(label)),name);
  const get=(label,name)=>read(pathFor(label,name));
  const media=(label,name,video=false)=>'data:'+(video?'video/mp4':'image/jpeg')+';base64,'+fs.readFileSync(pathFor(label,name)).toString('base64');
  if(id.startsWith('guest-')){
    const code=id.at(-1),load=n=>pathFor('M7-blind',code+'/'+n);
    const raw=read(load('result.json')),frames=raw.rows.map(r=>media('M7-blind',code+'/'+r.file));
    // M7-blind is archived v1.0.0 evidence. Do not attribute a new input policy to it.
    assert.equal(raw.driver,require('../../portable/baseline.json').files['core/play.cjs']);
    const replay=get('M7-replay',code+'.json');
    const drift=code==='B'?{plan:get('M7-phase-B3','plan.json'),result:get('M7-phase-B3','B.json'),
      image:media('M7-phase-B3','0042.jpg')}:undefined;
    return {raw,frames,logHash:fileSha(load('actions.jsonl')),receiptHash:fileSha(load('result.json')),replay,drift};
  }
  if(id==='forecasts'){
    const base='M7-cards',plan=get(base,'plan.json');
    assert.equal(plan.driver,fileSha(require.resolve('./scenes.cjs')));
    return {plan,pictures:plan.items.map(p=>media(base,p.image)),people:v.ids.map(code=>{
      const name=base+'-'+code,results=get(name,'trials.json');
      return {id:code,results,after:get(name,'after.json'),images:results.trials.map(r=>media(name,r.image)),
        locked:plan.items.map((p,i)=>get(base,code+'-'+(i+1)+'.json'))};
    })};
  }
  if(id==='controls'){
    const src='M7-evidence',proof=get(src,'proof.json'),meter=get('M7-meter','meter.json');
    assert.equal(proof.driver,driver());assert.equal(meter.driver,fileSha(require.resolve('./meter.cjs')));
    const images=Object.fromEntries(Object.keys(proof.shots).map(k=>[k,media(src,k)]));
    for(const trial of meter.tests)for(const r of [trial.before,trial.after])if(r.image)images[r.image]=media('M7-meter',r.image);
    return {proof,meter,images,videos:Object.fromEntries(proof.media.map(m=>[m.name,media(src,m.video,true)]))};
  }
  const box=get('M7-box','box.json'),images={};
  assert.equal(box.driver,fileSha(require.resolve('./box.cjs')));
  for(const t of box.trials)for(const m of t.images)images[m.file]=media('M7-box',m.file);
  const release=get('M7-box-release','release.json');
  for(const t of release.trials)for(const m of t.shots)images[m.file]=media('M7-box-release',m.file);
  return {box,images,release};
}
function analyze(id,row){
  if(id.startsWith('guest-')){
    const {raw,replay}=row;
    assert.equal(id,'guest-'+raw.id);assert.equal(replay.reference,row.receiptHash);assert.equal(replay.sha256,raw.sha256);
    assert.equal(replay.samples.length,raw.rows.length);assert.deepEqual(replay.errors,[]);
    for(const [i,s] of replay.samples.entries()){
      assert.equal(s.seq,i);assert.equal(s.same,s.frame===raw.rows[i].digest);
    }
    if(id==='guest-B'){
      const {result:r,plan:p,image}=row.drift;
      assert.equal(r.reference,row.receiptHash);assert.equal(r.sha256,raw.sha256);
      assert.equal(p.choice,p.ranking[0].offset);assert.equal(p.choice,r.offset);
      assert.deepEqual(r.training,[0,9]);assert.equal(r.holdoutFrom,10);
      assert.equal(r.samples.length,raw.rows.length);assert.deepEqual(r.errors,[]);
      assert.equal(r.holdout.exact,r.samples.slice(10).filter(s=>s.frame===raw.rows[s.seq].digest).length);
      v.asset(image,r.samples.at(-1).frame);
    }
    return v.guest(row);
  }
  return v[id](row);
}
function link(data){
  assert.equal(data.box.box.reference,data['guest-A'].receiptHash);
  for(const p of data.forecasts.people){
    assert.ok(p.locked.every(c=>Date.parse(c.when)>Date.parse(data['guest-'+p.id].raw.ended)));
  }
  for(const item of data.forecasts.plan.items){
    const ref=data.controls.proof.trials.find(t=>t.name===item.name);
    assert.equal(item.tapeSha,ref.tapeSha);
    assert.equal(item.stateSha,sha(JSON.stringify(ref.start)));
  }
}
function load(out,results){
  assert.deepEqual(results.map(r=>r.id),ids);
  const data={};
  for(const r of results){
    const row=read(evidencePath(out,r.evidence));
    assert.deepEqual(analyze(r.id,row),r.checks);
    data[r.id]=row;
  }
  link(data);return data;
}
async function runSuites({out,log}){
  fs.mkdirSync(path.join(out,'raw'));
  const data={},results=[];
  for(const id of ids){
    const begin=Date.now(),kind=id.split('-')[0];
    const row=collect(id),evidence='raw/'+id+'.json',checks=analyze(id,row);
    put(path.join(out,evidence),row);
    data[id]=row;
    results.push({id,suite:kind,title:suite[kind],version:'W',kind:'current',sha256:builds.W[1],
      checks,evidence,errors:[],durationMs:Date.now()-begin,command:'复算已封存记录 '+id});
    log(id+' · '+checks.filter(c=>c.ok).length+'/'+checks.length);
  }
  link(data);return results;
}
module.exports={name:'M7 · 独立试玩与设计评估',drivers,workParent:root=>path.join(root,'.m9-work'),
  caption:'数字只统计取证完整性和有明确判据的检查。三名 Agent 的选择、自动化对照与待真人验证的体验分开呈现。',
  limitations:['本命令只复算已完成的 M7 实验。重做独立试玩需要新参与者和新目录。',
    '第一轮使用正常新档和键鼠，画面之间暂停。无音频可供判断，不能推断真人手感、审美或回访意愿。',
    '第二轮由同一批观察者先作预判，配合定向正常章输入。长序列按键复放出现路径偏差，首轮依据为现场截图与操作记录。'],
  runSuites,scenes:()=>[],load,collect,analyze,link,
  audit:(out,results)=>require('./display.cjs').display(load(out,results))};
