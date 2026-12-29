'use strict';
const assert=require('node:assert/strict');
const {build}=require('../animwar-m3/probe.cjs');

const layouts=[
  {id:'desktop',width:1280,height:720,touch:false},
  {id:'portrait',width:390,height:844,touch:true},
  {id:'narrow',width:320,height:640,touch:true},
  {id:'landscape',width:844,height:390,touch:true}
];

// Executed at the existing QA seam only. Each observation uses the game's
// normal WebGL render + DOM HUD, without overriding the camera or draw calls.
function install(){
  if(location.origin!=='http://checker.invalid'||window.localStorage.length||
    SX_KEY!=='animwar.shuangxi.d24.tps.banks.chapter.D')throw Error('需要隔离的空白正常章');
  sxMute=true;
  const tap=k=>{inputSX(k);inputSX(k,false)};
  function advance(until,draw=false){
    while(sx.tick<until&&!sxHold&&!sxPage){
      stepSX();
      if(draw)sxRender(SX_STEP);
    }
    if(until!==sx.tick)throw Error('画面探针停在 '+sx.tick+' / '+until);
  }
  // M4 chapter input to the bank. Waiting must be interrupted by the actual
  // event rather than a synthetic clock, story flag or a copied warning.
  function bank(){
    beginSX(freshSX());
    tap('KeyZ');advance(25);
    for(const [turn,n] of [[-662.946558,24],[346.790416,524],[349.086262,555],[8.603814,83],[-6.968302,66]]){
      lookSX(turn,0);inputSX('KeyW');advance(sx.tick+n);inputSX('KeyW',false);
    }
    tap('KeyZ');advance(1302);lookSX(-2.187669,0);
    for(const t of [15240,18350,18719]){
      while(sx.tick<t){if(!sxWait)tap('KeyT');advance(Math.min(t,sx.tick+30))}
      if(t!==18719&&sxWait)tap('KeyT');
    }
    sxRender(SX_STEP);
  }
  // Rasterize the projected triangles for an upper bound on the on-screen
  // fruit area. Actual colour and visibility come only from Chrome pixels.
  function appleMask(){
    const target=document.createElement('canvas');
    target.width=innerWidth;target.height=innerHeight;
    const ctx=target.getContext('2d');
    ctx.fillStyle='white';
    looseApplesSX.traverse(obj=>{
      const pos=obj.geometry?.attributes.position;
      if(!pos||!obj.geometry.attributes.color)return;
      const vertices=Array.from({length:pos.count},(_,i)=>{
        const v=V().fromBufferAttribute(pos,i).applyMatrix4(obj.matrixWorld).project(camera);
        return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2];
      });
      const idx=obj.geometry.index?.array||vertices.map((_,i)=>i);
      for(let j=0;j<idx.length;j+=3){
        ctx.beginPath();ctx.moveTo(...vertices[idx[j]]);
        ctx.lineTo(...vertices[idx[j+1]]);ctx.lineTo(...vertices[idx[j+2]]);ctx.fill();
      }
    });
    const pixels=ctx.getImageData(0,0,innerWidth,innerHeight).data,runs=[];
    for(let y=0;y<innerHeight;y++){
      let start=-1;
      for(let x=0;x<=innerWidth;x++){
        if(x<innerWidth&&pixels[4*(y*innerWidth+x)+3]>=128){if(start===-1)start=x}
        else if(start!==-1){runs.push([y,start,x]);start=-1}
      }
    }
    return runs;
  }
  const rect=r=>[r.left,r.top,r.right,r.bottom].map(n=>Math.round(100*n)/100);
  function state(target){
    const text=id=>$('#'+id).textContent;
    const controls=[...document.querySelectorAll('#sxTouch button,#sxPad,#sxBook')].filter(el=>el.offsetWidth);
    const buttons=controls.map(el=>{
      const r=el.getBoundingClientRect();
      return {key:el.dataset.act||el.id,box:rect(r),hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
    });
    const el=$('#'+target),letters=[];
    if(el.firstChild?.nodeType===Node.TEXT_NODE){
      for(let i=0;i<el.textContent.length;i++){
        if(!el.textContent[i].trim())continue;
        const range=document.createRange();range.setStart(el.firstChild,i);range.setEnd(el.firstChild,i+1);
        letters.push({char:el.textContent[i],box:rect(range.getBoundingClientRect())});
      }
    }
    const ret=$('#sxRet'),p=sx.player;
    return {step:sx.tick,x:p.x,z:p.z,stance:p.stance,view:p.view,pitch:p.pitch,aim:p.aim,ammo:p.ammo,
      apples:!!sx.bag.apples,fruitVisible:looseApplesSX.visible,energy:p.energy,held:sxHold,wait:!!sxWait,
      phase:sx.river.phase,warning:sx.river.warnAt,near:nearBreach24(p),ret:!ret.hidden,blocked:ret.classList.contains('blocked'),
      cmd:text('sxCmd'),tip:text('sxTip'),listen:text('sxListen'),target,letters,box:rect(el.getBoundingClientRect()),
      buttons,events:sxLog.filter(e=>['bridgeWarn','wakeBridge','take'].includes(e.type)).map(e=>[e.tick,e.type,e.detail])};
  }
  window.m5Visual={
    info:()=>({width:innerWidth,height:innerHeight,touch:sxTouch,dpr:devicePixelRatio,
      buffer:[renderer.domElement.width,renderer.domElement.height]}),
    menu(which){
      if(which==='pause')tap('KeyM');
      if(sxPage!==which)throw Error('菜单前提未满足 '+which);
      const panel=$('#sxPage'),top=panel.scrollTop;
      const controls=[...panel.querySelectorAll('button,a[href]')].map(el=>{
        // A scrollable menu can legitimately extend below the first screen.
        // Check reachability after scrolling, not its initial screen position.
        el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
        const r=el.getBoundingClientRect();
        return {key:el.dataset.page||el.getAttribute('href'),text:el.textContent,box:rect(r),scrollTop:panel.scrollTop,
          hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
      });
      panel.scrollTop=top;
      return {which,step:sx.tick,controls,clientWidth:panel.clientWidth,scrollWidth:panel.scrollWidth};
    },
    action(id){
      if(id==='apples'){
        const d=freshSX();Object.assign(d.player,{x:11.6,z:19.3,view:PI,yaw:PI,pitch:.72,prone:0,stance:0});
        beginSX(d);advance(1,true);
      }else if(id==='eat'){
        tap('KeyF');sxRender(0);
      }else if(id==='aim'){
        const d=freshSX();Object.assign(d.player,{x:-22.87,z:2.38,layer:'land',view:PI/2,yaw:PI/2,
          stance:0,prone:0,pitch:.1});
        beginSX(d);tap('KeyX');advance(6,true);
      }else if(id==='release'){
        tap('KeyX');advance(14,true);
      }else if(id==='bank')bank();
      else if(id==='next')advance(sx.tick+1,true);
      else throw Error('未知画面输入');
    },
    state,appleMask
  };
}

// Decode lossless compositor captures in a detached browser canvas. Never
// use WebGL readPixels for a HUD check, since it would miss the DOM overlays.
async function pixels({shots,clip,letters,mask,retain}){
  async function decode(data){
    const bytes=Uint8Array.from(atob(data),s=>s.charCodeAt(0));
    const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0);image.close();
    return {canvas,ctx};
  }
  const [base,blank,noButtons,noButtonsBlank,clipped,clippedBlank]=await Promise.all(shots.map(s=>s?decode(s):null));
  const {canvas,ctx}=base,w=canvas.width,h=canvas.height;
  if(w!==innerWidth||h!==innerHeight)throw Error('截图与测量视口不同');
  const result={};
  if(retain)result.image=canvas.toDataURL('image/jpeg',.86);
  const diff=(a,b,k)=>Math.max(...[0,1,2].map(i=>Math.abs(a[k+i]-b[k+i])));
  if(mask){
    const a=ctx.getImageData(0,0,w,h).data,b=blank.ctx.getImageData(0,0,w,h).data;
    let total=0,visible=0,warm=0,dark=0,light=0,left=w,top=h,right=0,bottom=0;
    for(const [y,x0,x1] of mask){
      left=Math.min(left,x0);right=Math.max(right,x1);top=Math.min(top,y);bottom=Math.max(bottom,y+1);
      for(let x=x0;x<x1;x++){
        total++;
        const k=(y*w+x)*4;
        if(diff(a,b,k)<18)continue;
        const r=a[k],g=a[k+1],blue=a[k+2];
        visible++;light+=.2126*r+.7152*g+.0722*blue;
        if(r>65&&r-g>20&&r-blue>40&&g>=blue)warm++;
        if(Math.max(r,g,blue)<48)dark++;
      }
    }
    return {total,visible,warm,dark,light:Math.round(light),box:[left,top,right,bottom]};
  }
  const center=ctx.getImageData(w/2-18,h/2-18,36,36).data;
  let orange=0,slash=0,reverse=0;
  for(let y=0;y<36;y++)for(let x=0;x<36;x++){
    const k=(y*36+x)*4;
    if(center[k]<235||center[k+1]<150||center[k+1]>215||center[k+2]>125)continue;
    orange++;
    if(Math.abs(x+y-35)<=2&&Math.abs(x-17.5)<=8)slash++;
    if(Math.abs(x-y)<=2&&Math.abs(x-17.5)<=8)reverse++;
  }
  result.sight={orange,slash,reverse};
  if(!clip)return result;
  const {x,y,width,height}=clip;
  const basePixels=ctx.getImageData(x,y,width,height).data;
  function read(img){
    if(img.canvas.width!==width||img.canvas.height!==height)throw Error('裁切区域尺寸变化');
    return img.ctx.getImageData(0,0,width,height).data;
  }
  const hidden=read(blank),clear=noButtons?read(noButtons):basePixels,clearHidden=noButtonsBlank?read(noButtonsBlank):hidden;
  const cut=clipped&&read(clipped),cutHidden=clippedBlank&&read(clippedBlank);
  function ink(a,b){
    let area=0,power=0;
    const chars=letters.map(({char,box:[l,t,r,bottom]})=>{
      let found=0;
      for(let py=Math.max(0,Math.round(t)-y);py<Math.min(height,Math.round(bottom)-y);py++)
        for(let px=Math.max(0,Math.round(l)-x);px<Math.min(width,Math.round(r)-x);px++){
          const d=diff(a,b,4*(py*width+px));
          if(d<20)continue;
          found+=d;area++;power+=d;
        }
      return found;
    });
    return {area,power,chars};
  }
  result.ink={actual:ink(basePixels,hidden),reference:ink(clear,clearHidden)};
  if(cut)result.calibration=ink(cut,cutHidden);
  return result;
}

const outOfBounds=([l,t,r,b],w,h)=>l<-.5||t<-.5||r>w+.5||b>h+.5||r<=l||b<=t;
const overlap=([l,t,r,b],[x,y,u,v])=>l<u&&r>x&&t<v&&b>y;
function bounds(row,layout){
  const {width:w,height:h}=layout,[l,t,r,b]=row.box;
  const off=row.letters.filter(({box})=>outOfBounds(box,w,h)||box[0]<l-.5||box[1]<t-.5||box[2]>r+.5||box[3]>b+.5);
  return {ok:row.letters.length>0&&!off.length&&!outOfBounds(row.box,w,h),off:off.map(c=>c.char)};
}
function visibility(row,layout,sample=row.ink?.actual){
  const boundary=bounds(row,layout),ref=row.ink?.reference;
  if(!sample||!ref||!ref.power)return {ok:false,lost:1,obscured:'',boundary};
  const lost=Math.min(1,Math.max(0,1-sample.power/ref.power));
  const obscured=row.letters.filter((c,i)=>ref.chars[i]>300&&sample.chars[i]<.4*ref.chars[i]).map(c=>c.char).join('');
  return {ok:boundary.ok&&sample.area>=row.letters.length*6&&lost<=.07&&!obscured,
    lost:+lost.toFixed(4),obscured,boundary};
}
function visibleFruit(measure){
  const {total,visible,warm,dark}=measure;
  return total>=60&&visible>=total*.40&&warm>=visible*.50&&dark<visible*.35;
}
const slashVisible=s=>s.orange>=65&&s.slash>=24&&s.slash>=s.reverse+10;
const asPng=buf=>buf.toString('base64');
async function inspect(page,layout,target,retain=false,calibrate=false){
  const row=await page.evaluate(key=>window.m5Visual.state(key),target);
  const [l,t,r,b]=row.box;
  const x=Math.max(0,Math.floor(l)),y=Math.max(0,Math.floor(t));
  let clip={x,y,width:Math.min(layout.width,Math.ceil(r))-x,height:Math.min(layout.height,Math.ceil(b))-y};
  const original=await page.screenshot({type:'png'}),shots=[asPng(original)];
  if(clip.width>0&&clip.height>0&&row.letters.length){
    // Glyph-only differencing keeps the backing chip, coordinates and
    // surrounding scene fixed. All style overrides live for one capture.
    const blank='#'+target+'{-webkit-text-fill-color:transparent!important;text-shadow:none!important}';
    const hide='#sxTouch,#sxPad,#sxBook{visibility:hidden!important}';
    const cut='#'+target+'{clip-path:inset(0 55% 0 0)!important}';
    const crop=async style=>asPng(await page.screenshot({type:'png',clip,style}));
    shots.push(await crop(blank));
    if(row.buttons.some(c=>overlap(row.box,c.box)))shots.push(await crop(hide),await crop(hide+blank));
    else shots.push(null,null);
    if(calibrate)shots.push(await crop(cut),await crop(cut+blank));
  }else clip=null;
  const {image,...measured}=await page.evaluate(pixels,{shots,letters:row.letters,clip,retain});
  return {row:{...row,...measured},image,original};
}

async function observe(browser,html,layout,version){
  const {width,height,touch}=layout,viewport={width,height};
  const ctx=await browser.newContext({viewport,isMobile:touch,hasTouch:touch,deviceScaleFactor:1,serviceWorkers:'block'});
  const url='http://checker.invalid/index.html',errors=[],media=[],frames=[];
  try{
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await ctx.route('**/*',route=>{
      if(route.request().url()===url&&route.request().isNavigationRequest())
        return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
      errors.push('额外请求 '+route.request().url());return route.abort();
    });
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
    await page.goto(url);
    const info=await page.evaluate(()=>window.m5Visual.info());
    assert.deepEqual([info.width,info.height,info.touch,info.dpr],[width,height,touch,1]);
    const start=await page.evaluate(()=>window.m5Visual.menu('start'));
    async function capture(action,phase,target,title,calibrate=false){
      await page.evaluate(id=>window.m5Visual.action(id),action);
      const {row,image,original}=await inspect(page,layout,target,!!title,calibrate);
      frames.push({...row,phaseId:phase});
      if(image){
        const text=row[target==='sxCmd'?'cmd':target==='sxListen'?'listen':'tip'];
        media.push({id:'visual-'+version+'-'+layout.id+'-'+phase,title:width+'×'+height+' · '+title,
          caption:version+' · 第 '+row.step+' 步 · '+text,image});
      }
      return original;
    }
    await capture('apples','fruit','sxCmd');
    await capture('next','fruit','sxCmd');
    const before=await capture('next','fruit','sxCmd','拾取前的落果');
    const mask=await page.evaluate(()=>window.m5Visual.appleMask());
    const after=await capture('eat','picked','sxTip',touch?null:'按 F 拾取后');
    const fruit=await page.evaluate(pixels,{shots:[asPng(before),asPng(after)],mask});
    await capture('aim','aim','sxListen','贴墙瞄准');
    await capture('next','aim','sxListen');
    await capture('next','aim','sxListen');
    await capture('release','release','sxCmd','松开瞄准');
    await capture('next','release','sxCmd');
    await capture('next','release','sxCmd');
    await capture('bank','waiting','sxTip');
    await capture('next','warning','sxTip','桥头预警',true);
    await capture('next','warning','sxTip');
    await capture('next','warning','sxTip');
    const pause=await page.evaluate(()=>window.m5Visual.menu('pause'));
    assert.deepEqual(errors,[]);
    return {view:{id:layout.id,info,frames,fruit,menus:[start,pause]},media};
  }finally{await ctx.close()}
}

const phases={fruit:[1,2,3],picked:[3],aim:[6,7,8],release:[14,15,16],waiting:[18719],warning:[18720,18721,18722]};
const words={fruit:'落果交互',aim:'枪口受阻',release:'窗洞提示',warning:'断桥预警'};
const percent=(n,total=1)=>total?Math.round(n*1000/total)/10+'%':'无';
const pose=(x,z)=>r=>Math.abs(r.x-x)<.001&&Math.abs(r.z-z)<.001;
function analyze(raw){
  const checks=[],cases=[],calibration=[];
  assert.deepEqual(raw.views.map(v=>v.id),layouts.map(l=>l.id),'视口集合缺失');
  for(const [i,{info,frames,fruit,menus}] of raw.views.entries()){
    const layout=layouts[i],{width,height,touch}=layout;
    assert.deepEqual([info.width,info.height,info.touch,info.dpr],[width,height,touch,1]);
    assert.deepEqual(frames.map(r=>[r.phaseId,r.step]),Object.entries(phases).flatMap(([k,v])=>v.map(t=>[k,t])),
      '取样帧或模拟步错误');
    const prefix=width+'×'+height+' · ';
    function check(key,title,step,ok,expected,actual,detail){
      const id='visual/'+layout.id+'/'+key;
      checks.push({id,step,ok:!!ok,message:prefix+title+'，预期 '+expected+'，实际 '+actual,detail});
      cases.push({id,title:prefix+title,step,expected,actual,ok:!!ok});
    }
    const phase=name=>frames.filter(f=>f.phaseId===name);
    assert.deepEqual(menus.map(m=>[m.which,m.step]),[['start',0],['pause',18722]]);
    const menuBad=menus.find(m=>m.scrollWidth>m.clientWidth+1||
      !(m.which==='start'?['new','#shore','#ford']:['back','mute','new','#shore','#ford']).every(k=>m.controls.some(c=>c.key===k))||
      m.controls.some(c=>!c.hit||!c.text||outOfBounds(c.box,width,height)));
    check('menu','开始与暂停菜单',menuBad?.step??0,!menuBad,
      '允许纵向滚动，全部按钮与章节入口可见且中心可点',
      menuBad?(menuBad.which==='start'?'开始菜单异常':'暂停菜单异常'):menus.flatMap(m=>m.controls).length+' 个入口可达',menus);
    const apple=phase('fruit'),picked=phase('picked')[0],aim=phase('aim'),release=phase('release');
    const waiting=phase('waiting')[0],warning=phase('warning');
    assert.ok(apple.every(pose(11.6,19.3))&&aim.every(pose(-22.87,2.38)),'角色初始位置变化');
    assert.ok(waiting.near&&waiting.wait&&waiting.phase==='open','未到达岸边的预警前状态');
    const taken=apple.every(r=>r.cmd.includes('捡起落果')&&!r.apples&&r.fruitVisible)&&
      picked.events.some(([step,event,kind])=>step===3&&event==='take'&&kind==='apples')&&
      picked.apples&&!picked.fruitVisible&&picked.tip.includes('一颗没磕坏')&&!picked.cmd.includes('落果')&&
      Math.abs(picked.energy-apple.at(-1).energy-16)<.001;
    check('fruit','落果拾取前后同机位像素',3,taken&&visibleFruit(fruit),
      '拾取一次，投影内可辨区域 ≥40%，其中暖色 ≥50%',
      (taken?'已拾取':'拾取异常')+'，可辨 '+percent(fruit.visible,fruit.total)+'，暖色 '+percent(fruit.warm,fruit.visible),fruit);
    const sightBad=aim.find(r=>!r.ret||!r.blocked||r.aim<=.6||r.ammo!==4||!r.listen.includes('枪口受阻')||
      r.cmd||r.tip.includes('窗洞')||!slashVisible(r.sight));
    check('sight','受阻准星与互动优先级',sightBad?.step??6,!sightBad,
      '连续三帧有橙色斜线和受阻说明，无窗洞提示',
      sightBad?'第 '+sightBad.step+' 步不一致':'3/3，中心橙色像素最少 '+Math.min(...aim.map(r=>r.sight.orange)),
      aim.map(({step,cmd,listen,blocked,sight})=>({step,cmd,listen,blocked,sight})));
    const releaseBad=release.find(r=>r.ret||r.blocked||r.aim>.01||r.listen.includes('枪口受阻')||
      !r.cmd.includes('窗洞')||slashVisible(r.sight));
    check('release','收起准星后恢复提示',releaseBad?.step??14,!releaseBad,
      '窗洞提示恢复，斜线与警告消失',releaseBad?'第 '+releaseBad.step+' 步不一致':'3/3 恢复',
      release.map(({step,cmd,listen,blocked,sight})=>({step,cmd,listen,blocked,sight})));
    const line='木桥在晃，先退开桥头';
    const warningBad=warning.find(r=>!r.near||r.wait||r.held||r.warning!==18720||r.phase!=='warning'||
      r.tip!==line||r.cmd.includes(line)||['bridgeWarn','wakeBridge'].some(type=>
        r.events.filter(([at,k])=>k===type&&at===18720).length!==1));
    check('bridge','桥头等待被预警打断',warningBad?.step??18720,
      !warningBad&&!waiting.tip.includes(line)&&waiting.tip.includes('等候'),
      '18720 步停止等待，预警连续三帧只显示一处',
      warningBad?'第 '+warningBad.step+' 步不一致':warning[0].tip,
      [waiting,...warning].map(({step,tip,cmd,phase,events})=>({step,tip,cmd,phase,events})));
    const controls=frames.find(f=>f.buttons.length!==(touch?11:1)||
      f.buttons.some(b=>!b.hit||outOfBounds(b.box,width,height)));
    check('controls','操作区边界与命中',controls?.step??1,!controls,
      touch?'家书、摇杆和九个触控按钮均在屏内且中心可点':'家书按钮在屏内且中心可点',
      controls?'第 '+controls.step+' 步异常':frames.length+' 帧均通过',controls?.buttons??frames[0].buttons);
    for(const [id,description] of Object.entries(words)){
      const samples=phase(id).map(f=>({step:f.step,text:f.letters.map(c=>c.char).join(''),...visibility(f,layout)}));
      const first=samples.find(f=>!f.ok),worst=samples.reduce((a,b)=>a.lost>b.lost?a:b);
      check('text-'+id,description+'可见性',first?.step??samples[0].step,!first,
        '连续三帧文字在屏内，遮挡损失 ≤7%，无严重遮字',
        samples.filter(s=>s.ok).length+'/3，最大损失 '+percent(worst.lost)+
          (worst.obscured?'，遮挡「'+worst.obscured+'」':''),samples);
    }
    const injection=warning[0];
    assert.ok(injection.calibration&&injection.ink?.reference?.power>0,'缺少预警裁切校准图');
    const clipped=visibility(injection,layout,injection.calibration);
    assert.ok(!clipped.ok&&clipped.lost>.25,'裁切预警的校准未命中');
    calibration.push({id:'clip-'+layout.id,step:18720,expected:'text-warning',detected:'text-warning',
      css:'clip-path: inset(0 55% 0 0)',lost:clipped.lost});
  }
  return {...raw,checks,cases,calibration};
}
async function collect(browser,root,version,log=()=>{}){
  const {source,sha256}=build(root,version),seam='/* SX QA SEAM */';
  assert.equal(source.split(seam).length,2);
  const html=source.replace(seam,()=>';('+install.toString()+')();');
  const views=[],media=[];
  for(const layout of layouts){
    log(version+' · 画面与界面 '+layout.width+'×'+layout.height);
    const result=await observe(browser,html,layout,version);
    views.push(result.view);media.push(...result.media);
  }
  return analyze({version,sha256,browser:browser.version(),views,media});
}
module.exports={collect,analyze,visibility,visibleFruit,slashVisible};
