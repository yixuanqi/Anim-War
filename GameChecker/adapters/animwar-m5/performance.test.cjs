'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fileSha}=require('../../core/model.cjs');
const {builds}=require('../animwar-m3/probe.cjs');
const {scenesSha}=require('./soak.cjs');
const {scenes,analyzeSoak,memoryTrend,analyze}=require('./performance.cjs');
const {describeRun}=require('./bench.cjs');
const {waveform,overlaps}=require('./display.cjs');

// These are unit inputs only. No generated series is saved to reports.
function sequence(){
  const ticks=[11935,12424,14800,18850,31800,12424];
  const rows=[];
  let elapsed=0;
  while(elapsed<1200000){
    const i=rows.length%6,first=[ticks[i],'','idle',0,3,750,31,[]],last=[...first];
    last[0]+=300;
    const frames=Array(275).fill(20);
    elapsed+=5500;
    rows.push({name:scenes[i],first,last,elapsed,hidden:false,frames});
  }
  return {version:'W',sha256:builds.W[1],scenesSha,driver:fileSha(require.resolve('./soak.cjs')),
    errors:[],environment:{canvas:[1920,1080],viewport:[1920,1080],renderer:'unit',dpr:1},
    rows,seconds:1200,elapsedMs:elapsed,started:new Date(0).toISOString(),finished:new Date(elapsed).toISOString()};
}
test('长测核对快照、时长、分段末帧、缺帧和采集环境',()=>{
  const raw=sequence();
  assert.ok(analyzeSoak(raw).checks.every(c=>c.ok));
  for(const mutate of [
    r=>r.rows[2].first[0]++,r=>r.rows[5].frames.pop(),r=>r.rows[0].frames.push(10),
    r=>r.rows[10].name='bed2',r=>r.environment.canvas[1]=720,r=>r.seconds=30,r=>r.rows.pop()
  ]){
    const changed=structuredClone(raw);
    mutate(changed);
    assert.throws(()=>analyzeSoak(changed));
  }
  assert.throws(()=>analyze({smoke:true}),/短调试/);
});
test('长测区分正常遭遇死亡、暂停以及整段未推进',()=>{
  const raw=sequence(),r=raw.rows[5];
  r.last[4]=0;r.last[1]='dead';
  assert.ok(analyzeSoak(raw).checks[0].ok);
  r.last[1]='pause';
  assert.equal(analyzeSoak(raw).checks[0].ok,false);
  r.last[1]='';r.last[0]=r.first[0];
  assert.equal(analyzeSoak(raw).checks[0].ok,false);
});
test('同位置暖机后资源增长与预检重合时间分开判定',()=>{
  const raw=sequence();
  raw.rows.forEach((r,i)=>{r.first[5]+=i});
  const m=memoryTrend(raw.rows);
  assert.ok(m.geometry.growing&&!m.texture.growing);
  assert.ok(overlaps('2026-12-28T22:28:30.768Z',{start:190000,end:192000}));
  assert.equal(overlaps('2026-12-30T22:28:30.768Z',{start:190000,end:192000}),'');
});
test('主线程采样并列显示长帧前后，提交时间不重复累加',()=>{
  const data={frames:[20,120,10],elapsed:150,costs:[[3,12,10],[1,5,4],[2,2,1]],monitored:true,
    ticks:[1,2,3],longTasks:[],end:{g:5,t:4},hidden:false};
  const d=describeRun(data);
  assert.deepEqual([d.tick,d.previousCost,d.peakCost,d.maxCost],[2,[3,12,10],[1,5,4],15]);
  assert.throws(()=>describeRun({...data,elapsed:200}));
  assert.throws(()=>describeRun({...data,ticks:[]}));
  assert.throws(()=>describeRun({...data,hidden:true}));
});
test('波形保留正负峰值，不放大静音样本',()=>{
  assert.deepEqual(waveform(Int16Array.from([0,-32768,0,0,4096,-16384]),3),[1,0,.5]);
});
