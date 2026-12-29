'use strict';
const assert=require('node:assert/strict');
const {build}=require('../animwar-m3/probe.cjs');

// Event time is in the audio rendering clock. The stored clips begin 100 ms
// earlier. Freeze only the animation loop. Browser audio runs in real time.
const plans=[
  ['shot','正常实射','shot',false,900],
  ['quiet','静音实射','shot',true,900],
  ['resume','切页与音频中断恢复后实射','shot',false,900],
  ['far','远处的西桥预警','far',false,900],
  ['warning','西桥预警','bridge',false,4800],
  ['silent','静音西桥预警','bridge',true,4800],
  ['toggle','预警响起后切换静音','bridge',false,4800]
].map(([id,title,scene,muted,ms])=>({id,title,scene,muted,ms}));

// Runs inside the isolated normal chapter. Original gain nodes stay connected
// to the destination. A parallel, silent worklet receives their mono sum.
function install(){
  if(location.origin!=='https://checker.invalid'||window.localStorage.length||
     SX_KEY!=='animwar.shuangxi.d24.tps.banks.chapter.D')throw Error('音频探针要求隔离的空白正常章');
  const snapshots={},routes=[],blocks=[],lifecycle=[];
  let a,tap,rate,eventFrame,mark,blockEnd=-1;
  const frame=()=>Math.round(a.currentTime*rate);
  const key=code=>{inputSX(code);inputSX(code,false)};
  const button=action=>sxPanel.querySelector('button[data-page="'+action+'"]').click();
  function setMuted(value){
    if(sxMute===value)return;
    key('KeyM');
    button('mute');
    if(sxMute!==value)throw Error('菜单切换静音失败');
    button('back');
  }
  function walk(){
    const step=goal=>{
      while(sx.tick<goal&&!sxPage&&!sxHold)stepSX();
      if(sx.tick!==goal)throw Error('音频初态回放中断 '+sx.tick+' / '+goal);
    };
    const go=n=>{inputSX('KeyW');step(sx.tick+n);inputSX('KeyW',false)};
    const copy=()=>structuredClone(sx);
    // The bridge approach follows qa/d-steps.cjs. No position, game clock,
    // event, ammo, or AI state is assigned by the observer.
    beginSX(freshSX());
    // Aim high to avoid shooting a worker in the yard. Hitting nearby
    // scenery still spends a cartridge and causes an audible gunshot.
    key('KeyZ');step(25);go(145);step(180);lookSX(0,-120);snapshots.shot=copy();
    beginSX(freshSX());step(18719);snapshots.far=copy();
    beginSX(freshSX());key('KeyZ');step(25);
    for(const [dx,n] of [[-662.946558,24],[346.790416,524],[349.086262,555],[8.603814,83],[-6.968302,66]]){
      lookSX(dx,0);go(n);
    }
    key('KeyZ');step(1302);lookSX(-2.187669,0);
    for(const goal of [15240,18350]){
      while(sx.tick<goal){
        if(!sxWait)key('KeyT');
        step(Math.min(goal,sx.tick+30));
      }
      if(sxWait)key('KeyT');
    }
    go(300);step(18719);snapshots.bridge=copy();
    if(sx.player.layer!=='timber'||sx.river.phase!=='open')throw Error('未能到达预警前的桥面');
  }
  async function start(){
    a=sxAudio;
    if(!a?.audioWorklet||a.state!=='running')throw Error('游戏没有可用的 Web Audio 采集上下文');
    rate=a.sampleRate;
    setMuted(true);walk();
    const source='class Listener extends AudioWorkletProcessor {'+
      'process(inputs,outputs){'+
      'const n=outputs[0][0].length, buffer=new Float32Array(n);'+
      'if(inputs[0][0])buffer.set(inputs[0][0]);'+
      'this.count=(this.count||0)+1;this.port.postMessage([currentFrame,buffer,this.count],[buffer.buffer]);return true}}'+
      'registerProcessor("checker-listen",Listener)';
    const url=URL.createObjectURL(new Blob([source],{type:'application/javascript'}));
    try{await a.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
    tap=new AudioWorkletNode(a,'checker-listen',{channelCountMode:'explicit',channelCount:1,outputChannelCount:[1]});
    tap.port.onmessage=({data})=>{
      blocks.push(data);
      blockEnd=data[0]+data[1].length;
    };
    tap.connect(a.destination);
    const original=AudioNode.prototype.connect,seen=new WeakSet();
    AudioNode.prototype.connect=function(...args){
      const connected=original.apply(this,args);
      if(this.context===a&&args[0]===a.destination&&this!==tap&&!seen.has(this)){
        seen.add(this);
        routes.push({frame:frame(),type:this.constructor.name});
        original.call(this,tap);
      }
      return connected;
    };
    for(const type of ['visibilitychange','freeze','resume']){
      document.addEventListener(type,()=>lifecycle.push({type,hidden:document.hidden,page:sxPage,state:a.state}));
    }
    return {rate,block:128,baseLatencyMs:1000*a.baseLatency,outputLatencyMs:1000*(a.outputLatency||0),
      viewport:[innerWidth,innerHeight],dpr:devicePixelRatio};
  }
  function prepare({scene,muted}){
    setMuted(true);
    beginSX(structuredClone(snapshots[scene]));
    setMuted(muted);
    if(scene==='bridge')key('KeyT');
    sxRender(0);
    mark=null;
    return {tick:sx.tick,x:sx.player.x,z:sx.player.z,layer:sx.player.layer,waiting:!!sxWait,
      phase:sx.river.phase,ammo:sx.player.ammo,near:nearBreach24(sx.player)};
  }
  function stamp(trusted){
    if(mark)throw Error('事件重复触发');
    eventFrame=frame();
    mark={frame:eventFrame,muted:sxMute,state:a.state,trusted,n:routes.length};
  }
  function observe(shot){
    if(!shot){stamp(false);stepSX()}
    if(!mark)throw Error('缺少事件时间戳');
    sxRender(.016);
    const hud=id=>document.getElementById(id).textContent;
    return {tick:sx.tick,mark,renderFrame:frame(),events:sxLog.filter(e=>e.tick===sx.tick),
      routes:routes.slice(mark.n),ammo:sx.player.ammo,waiting:!!sxWait,phase:sx.river.phase,
      hearers:sx.units.filter(u=>u.fact?.why==='hear').map(u=>({id:u.id,name:u.name,mode:u.mode,at:u.fact.at})),
      hud:{visible:!sxHud.hidden,tip:hud('sxTip'),time:hud('sxTime'),ammo:hud('sxAmmo'),sense:hud('sxSense')}};
  }
  function mute(){
    key('KeyM');
    button('mute');
    const change={frame:frame(),muted:sxMute,button:sxPanel.querySelector('button[data-page=mute]').textContent};
    button('back');
    return change;
  }
  function read(ms){
    const first=eventFrame-Math.round(rate/10),end=eventFrame+Math.round(ms*rate/1000);
    const out=new Int16Array(end-first);
    // currentFrame may repeat or skip a quantum when Chrome changes clock
    // domains. Preserve every block in callback order without filling gaps,
    // anchor to the event, and retain any timestamp corrections as evidence.
    const ref=blocks.findIndex(b=>b[0]>=eventFrame);
    if(ref<0)throw Error('没有事件时间附近的音频块');
    let cursor=first,clipped=0,clockError=0;
    const adjustments=[];
    const [anchor,data0,serial]=blocks[ref],size=data0.length;
    for(let i=0;i<blocks.length;i++){
      const [native,data,seq]=blocks[i],at=anchor+(i-ref)*size;
      if(at>=end)break;
      if(at+data.length<=first)continue;
      if(data.length!==size||seq!==serial+i-ref||Math.max(at,first)!==cursor)
        throw Error('音频采集序列不连续 '+at+' / '+cursor);
      if(native-at!==clockError){
        clockError=native-at;adjustments.push({at,native,clockError});
      }
      for(;cursor<Math.min(end,at+data.length);cursor++){
        const v=data[cursor-at];
        if(!Number.isFinite(v))throw Error('音频样本值无效');
        if(Math.abs(v)>1)clipped++;
        out[cursor-first]=Math.round(Math.min(1,Math.max(-1,v))*32767);
      }
    }
    if(cursor!==end)throw Error('音频采样不完整');
    const bytes=new Uint8Array(out.buffer);
    let str='';
    for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
    blocks.splice(0,Math.max(0,blocks.length-100));
    return {first,end,clipped,anchor,size,adjustments,pcm:btoa(str)};
  }
  const status=()=>({page:sxPage,state:a.state,hidden:document.hidden,lifecycle});
  window.listenM5={start,prepare,stamp,observe,mute,read,status,captured:()=>({imageTick:sx.tick,imageFrame:frame()}),
    focus:(type,trusted)=>lifecycle.push({type,trusted,hidden:document.hidden,page:sxPage,state:a.state}),
    async interrupt(){await a.suspend();return status()},
    ready:ms=>blockEnd>=eventFrame+Math.round(ms*rate/1000)};
}

const prefix='data:audio/wav;base64,';
function wave(pcm,rate){
  const header=Buffer.alloc(44);
  header.write('RIFF',0);header.writeUInt32LE(36+pcm.length,4);header.write('WAVEfmt ',8);
  header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);
  header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*2,28);
  header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);
  header.writeUInt32LE(pcm.length,40);
  return prefix+Buffer.concat([header,pcm]).toString('base64');
}
function samples(url,rate,count){
  assert.ok(url.startsWith(prefix));
  const body=Buffer.from(url.slice(prefix.length),'base64'),pcm=body.subarray(44);
  assert.equal(pcm.length,2*count,'WAV 样本数不符');
  assert.ok(wave(pcm,rate)===url,'WAV 编码或采样率不符');
  return new Int16Array(pcm.buffer,pcm.byteOffset,count);
}

// A -60 dBFS gate avoids counting envelope floors or a single PCM unit.
// The delay is from game input to the parallel Web Audio rendering branch,
// not to a loudspeaker. Never infer a physical output level from this value.
const round=v=>Math.round(v*100)/100;
function stats(buffer,rate,start,end){
  const lo=Math.round(rate*start/1000),hi=Math.round(rate*end/1000);
  assert.ok(lo>=0&&lo<hi&&hi<=buffer.length);
  let sum=0,peak=0,onset=null;
  for(let i=lo;i<hi;i++){
    const v=Math.abs(buffer[i]/32767);
    peak=Math.max(peak,v);sum+=v*v;
    if(onset===null&&v>=.001)onset=round((i-lo)*1000/rate);
  }
  const db=v=>v>0?round(20*Math.log10(v)):null;
  return {onset,peakDb:db(peak),rmsDb:db(Math.sqrt(sum/(hi-lo)))};
}
function levels(pcm,rate,ms,mutedAt){
  const pre=stats(pcm,rate,0,100),signal=stats(pcm,rate,100,ms+100);
  const pulses=ms===4800?[0,420,1800,3650,4130].map(at=>({at,...stats(pcm,rate,100+at,100+at+170)})):[];
  const tail=mutedAt==null?null:stats(pcm,rate,100+mutedAt+80,100+ms);
  return {pre,signal,pulses,tail};
}
const audible=s=>s.rmsDb!==null&&s.rmsDb>=-60;
const quiet=s=>s.onset===null;
const timely=s=>audible(s)&&s.onset!==null&&s.onset<=100;
const db=s=>s.peakDb===null?'无信号':s.peakDb+' dBFS';
const timing=s=>s.onset===null?'未检出信号':'起音 '+s.onset+' ms，峰值 '+db(s);
function analyze(raw){
  const {rows,media,env}=raw,rate=env.rate;
  assert.ok(Number.isInteger(rate)&&rate>=8000&&rate<=192000);
  for(const list of [rows,media])assert.deepEqual(list.map(r=>r.id),plans.map(p=>p.id),'音频场景不完整');
  const checks=[],cases=[],measures=[],calibration=[];
  let normal;
  for(const [i,plan] of plans.entries()){
    const {id,title,ms,scene,muted}=plan,row=rows[i],clip=media[i],{mark,initial,hud,tick}=row;
    assert.ok(clip.image.startsWith('data:image/jpeg;base64,'));
    assert.equal(mark.frame-row.first,Math.round(rate/10));
    assert.equal(row.end-mark.frame,Math.round(rate*ms/1000));
    assert.equal(mark.muted,muted,'静音条件不匹配 '+id);
    assert.equal(row.imageTick,tick,'截图与事件不在同一步');
    assert.ok(row.imageFrame>=row.renderFrame&&row.renderFrame>=mark.frame,'事件与画面时序错误');
    const pcm=samples(clip.audio,rate,row.end-row.first);
    const mutedAt=id==='toggle'?round((row.change.frame-mark.frame)*1000/rate):null;
    if(id==='toggle')assert.ok(mutedAt>=100&&mutedAt<1600&&row.change.muted&&row.change.button==='打开声音',
      '未在前两段预警附近切换静音');
    const level=levels(pcm,rate,ms,mutedAt),{pre,signal,pulses,tail}=level;
    measures.push({id,mutedAt,renderedMs:round((row.renderFrame-mark.frame)*1000/rate),
      capturedMs:round((row.imageFrame-mark.frame)*1000/rate),...level});
    const check=(rule,what,ok,expected,actual,detail)=>{
      const key='audio/'+id+'/'+rule,name=title+' · '+what;
      checks.push({id:key,step:tick,ok:!!ok,message:name+'，'+actual,detail:{expected,actual,...detail}});
      cases.push({id:key,title:name,step:tick,ok:!!ok,expected,actual});
    };
    if(scene==='shot'){
      const shot=row.events.filter(e=>e.type==='pistol'),heard=row.events.filter(e=>e.type==='hear'&&e.detail.what==='gun');
      const gun=heard[0]?.detail.who;
      const listener=row.hearers.find(h=>h.id===gun);
      const info={gun,listener,ammo:row.ammo};
      if(id==='shot')normal=info;
      check('world','枪声与敌兵反应',mark.trusted&&tick===180&&initial.tick===tick&&initial.ammo===4&&row.ammo===3&&
        shot.length===1&&heard.length===1&&listener?.mode==='search'&&hud.visible&&hud.ammo.includes('3 / 0')&&
        JSON.stringify(info)===JSON.stringify(normal),'一发子弹，敌兵听见后搜索',
        (listener?.name??gun??'无听者')+' · '+(listener?.mode==='search'?'搜索':listener?.mode??'无反应')+'，余弹 '+row.ammo,
        {events:row.events,hud,initial,mark,listener:listener??null});
      if(id==='resume'){
        const {suspended,returned,ready}=row.lifecycle;
        const hidden=returned.lifecycle.some(e=>e.type==='visibilitychange'&&e.hidden);
        const blur=returned.lifecycle.some(e=>e.type==='blur'&&e.trusted);
        check('recovery','回到游戏',suspended.state==='suspended'&&(blur||hidden)&&returned.page==='pause'&&
          !ready.hidden&&!ready.page&&ready.state==='running',
          '切页暂停，返回后恢复运行',(hidden?'页面隐藏':blur?'窗口失焦，未隐藏':'未观察到切页')+'，返回后 '+ready.state,{lifecycle:row.lifecycle});
      }
    }else{
      const near=scene==='bridge',warn=row.events.filter(e=>e.type==='bridgeWarn'),wake=row.events.filter(e=>e.type==='wakeBridge');
      const shown=hud.tip.includes('桥板在裂');
      check('world','事件与提示',tick===18720&&initial.tick===18719&&initial.near===near&&
        initial.waiting===near&&!row.waiting&&initial.phase==='open'&&row.phase==='warning'&&
        warn.length===1&&wake.length===+near&&shown===near&&hud.visible,near?'唤醒等候并显示桥裂预警':'远处不提示桥裂',
        '预警 '+warn.length+' 次，唤醒 '+wake.length+' 次，'+(shown?'显示桥裂提示':'无桥裂提示'),{events:row.events,hud,initial});
    }
    const silence=muted||scene==='far';
    const ok=silence?quiet(signal):timely(signal);
    const text=silence?'低于 −60 dBFS':ms===4800&&id==='warning'?'100 ms 内起音，五段预警可测':'100 ms 内有效起音';
    check('signal','总线输出',mark.state==='running'&&quiet(pre)&&ok&&
      (id!=='warning'||pulses.every(audible))&&(!silence||row.routes.length===0),
      text,timing(signal)+(id==='warning'?'，'+pulses.filter(audible).length+'/5 段':''),
      {pre,signal,pulses,mark,routes:row.routes,clipped:row.clipped});
    if(id==='toggle'){
      const late=pulses.filter(s=>s.at>mutedAt+80&&audible(s));
      check('residual','静音后残留',quiet(tail),'静音 80 ms 后低于 −60 dBFS',
        mutedAt+' ms 静音，后续 '+late.length+' 段，峰值 '+db(tail),{mutedAt,tail,late,change:row.change});
    }
    if(id==='shot'){
      const dropped=levels(pcm.slice().fill(0),rate,ms,null);
      const rule='audio/shot/signal';
      calibration.push({id:'missing-shot',step:tick,expected:[rule],detected:!timely(dropped.signal)?[rule]:[],
        detail:{source:'复制实射音轨并把所有样本置零',before:signal,after:dropped.signal}});
    }
  }
  return {...raw,checks,cases,measures,calibration};
}

async function collect(browser,root,version,log=()=>{}){
  const {source,sha256}=build(root,version),seam='/* SX QA SEAM */';
  assert.equal(source.split(seam).length,2);
  const html=source.replace(seam,()=>';('+install.toString()+')();');
  const ctx=await browser.newContext({viewport:{width:1024,height:576},serviceWorkers:'block'});
  const url='https://checker.invalid/index.html',errors=[],rows=[],media=[];
  try{
    const page=await ctx.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror',e=>errors.push(e.message));
    await ctx.route('**/*',r=>{
      if(r.request().url()===url&&r.request().isNavigationRequest())
        return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
      errors.push('额外请求 '+r.request().url());
      return r.abort();
    });
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      for(const type of ['blur','focus'])window.addEventListener(type,e=>{
        if(e.target===window)window.listenM5?.focus(type,e.isTrusted);
      },true);
      window.addEventListener('keydown',e=>{if(e.code==='Space')window.listenM5.stamp(e.isTrusted)},true);
    });
    await page.goto(url);
    await page.locator('button[data-page=new]').click();
    await page.waitForTimeout(650);
    const env=await page.evaluate(()=>window.listenM5.start());
    const wait=ms=>page.waitForFunction(n=>window.listenM5.ready(n),ms,{polling:20,timeout:ms+5000});
    for(const p of plans){
      log('音频 · '+version+' · '+p.title);
      const initial=await page.evaluate(p=>window.listenM5.prepare(p),p);
      let lifecycle=null;
      if(p.id==='resume'){
        const cdp=await ctx.newCDPSession(page);
        const suspended=await page.evaluate(()=>window.listenM5.interrupt());
        try{
          await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:false});
          const other=await ctx.newPage();
          await other.bringToFront();
          await cdp.send('Page.setWebLifecycleState',{state:'frozen'});
          await page.waitForTimeout(150);
          await cdp.send('Page.setWebLifecycleState',{state:'active'});
          await page.bringToFront();
          await other.close();
          await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:true});
        }finally{await cdp.detach()}
        const returned=await page.evaluate(()=>window.listenM5.status());
        if(returned.page==='pause')await page.locator('button[data-page=back]').click();
        else await page.keyboard.press('KeyV');
        await page.waitForFunction(()=>window.listenM5.status().state==='running',null,{polling:20,timeout:3000});
        lifecycle={suspended,returned,ready:await page.evaluate(()=>window.listenM5.status())};
      }
      await page.waitForTimeout(170);
      const shot=p.scene==='shot';
      if(shot)await page.keyboard.press('Space');
      const event=await page.evaluate(isShot=>window.listenM5.observe(isShot),shot);
      const image='data:image/jpeg;base64,'+(await page.screenshot({type:'jpeg',quality:85})).toString('base64');
      const captured=await page.evaluate(()=>window.listenM5.captured());
      let change=null;
      if(p.id==='toggle'){
        await wait(220);
        change=await page.evaluate(()=>window.listenM5.mute());
      }
      await wait(p.ms+100);
      const {pcm,...span}=await page.evaluate(ms=>window.listenM5.read(ms),p.ms);
      rows.push({id:p.id,initial,lifecycle,change,...captured,...event,...span});
      const cut=change?'，'+round((change.frame-event.mark.frame)*1000/env.rate)+' ms 后切静音':'';
      media.push({id:p.id,title:p.title,caption:'第 '+event.tick+' 步 · 事件前保留 100 ms'+cut,
        image,audio:wave(Buffer.from(pcm,'base64'),env.rate)});
    }
    assert.deepEqual(errors,[]);
    return analyze({version,sha256,browser:browser.version(),env,rows,media});
  }finally{await ctx.close()}
}
module.exports={collect,analyze,wave,samples,levels,timely,quiet};
