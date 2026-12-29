'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {wave,samples,levels,analyze,timely,quiet}=require('./audio.cjs');

// Test vectors are PCM plateaus in memory, never played or recorded as game evidence.
const rate=8000,at=ms=>Math.round(rate*ms/1000);
const blank=ms=>new Int16Array(at(ms+100));
function pulse(pcm,ms,width=12){
  pcm.fill(4096,at(ms+100),at(ms+100+width));
}
test('M5 录音 · PCM 时间、采样率、长度与容器一致',()=>{
  const input=blank(900);
  input[3]=-1403;input[123]=27186;
  const url=wave(Buffer.from(input.buffer),rate);
  assert.deepEqual(samples(url,rate,input.length),input);
  assert.throws(()=>samples(url,rate*2,input.length),/采样率/);
  assert.throws(()=>samples(url,rate,input.length-1),/样本数/);
});

test('M5 录音 · 迟到与丢音均会报警，静音缓冲后的残留单独检查',()=>{
  const pcm=blank(4800);
  assert.ok(!timely(levels(pcm,rate,4800,null).signal));
  pulse(pcm,150);
  assert.ok(!timely(levels(pcm,rate,4800,null).signal));
  pulse(pcm,6);pulse(pcm,230);
  const first=levels(pcm,rate,4800,220);
  assert.equal(first.signal.onset,6);
  assert.ok(timely(first.signal)&&quiet(first.pre)&&quiet(first.tail));
  pulse(pcm,3650);
  const second=levels(pcm,rate,4800,220);
  assert.equal(second.tail.onset,3350);
  assert.equal(second.pulses[3].onset,0);
  assert.ok(!quiet(second.tail));
});

function fixture(){
  const rows=[],media=[];
  for(const id of ['shot','quiet','resume','far','warning','silent','toggle']){
    const shot=['shot','quiet','resume'].includes(id),muted=['quiet','silent'].includes(id);
    const near=!shot&&id!=='far',ms=near?4800:900;
    const frame=at(100),tick=shot?180:18720;
    const events=shot?[{type:'pistol',detail:{hit:'wall'}},{type:'hear',detail:{what:'gun',who:'guard'}}]:
      [{type:'bridgeWarn'},...(near?[{type:'wakeBridge'}]:[])];
    const row={id,first:0,end:at(ms+100),mark:{frame,muted,state:'running',trusted:shot},tick,imageTick:tick,
      imageFrame:frame+128,renderFrame:frame+32,initial:{tick:shot?tick:tick-1,ammo:4,waiting:near,near,phase:'open'},
      hud:{visible:true,ammo:'手枪　3 / 0',tip:near?'桥板在裂！沿桥走到岸上，或原路退回':''},
      events,ammo:shot?3:4,hearers:shot?[{id:'guard',mode:'search',at:6}]:[],
      routes:[],phase:shot?'open':'warning',waiting:false};
    if(id==='resume')row.lifecycle={suspended:{state:'suspended'},
      returned:{page:'pause',lifecycle:[{type:'visibilitychange',hidden:true}]},ready:{state:'running',hidden:false,page:''}};
    if(id==='toggle')row.change={frame:frame+at(220),muted:true,button:'打开声音'};
    const pcm=blank(ms);
    if(!muted&&id!=='far')pulse(pcm,5);
    if(id==='warning')for(const n of [420,1800,3650,4130])pulse(pcm,n);
    media.push({id,audio:wave(Buffer.from(pcm.buffer),rate),image:'data:image/jpeg;base64,AA=='});
    rows.push(row);
  }
  return {rows,media,env:{rate}};
}
test('M5 音画 · 静音不应阻止敌兵听觉，远处不触发预警，恢复须有后台证据',()=>{
  const data=fixture();
  const failures=raw=>analyze(raw).checks.filter(c=>!c.ok).map(c=>c.id);
  const clean=analyze(data);
  assert.deepEqual(failures(data),[]);
  assert.equal(clean.checks.length,16);
  assert.deepEqual(clean.calibration[0].detected,['audio/shot/signal']);
  const copy=structuredClone(data);
  copy.rows[1].hearers=[];
  copy.rows[2].lifecycle.returned.lifecycle=[];
  copy.rows[3].hud.tip='桥板在裂！';
  assert.deepEqual(failures(copy),['audio/quiet/world','audio/resume/recovery','audio/far/world']);
  const lost=structuredClone(data);
  lost.media[0].audio=lost.media[1].audio;
  lost.media[6].audio=lost.media[4].audio;
  assert.deepEqual(failures(lost),['audio/shot/signal','audio/toggle/residual']);
  lost.rows[0].imageTick++;
  assert.throws(()=>analyze(lost),/同一步/);
});
