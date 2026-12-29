'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {sha,fileSha,read}=require('../../core/model.cjs');
const {probe,builds}=require('./probe.cjs');
const {runLegacy}=require('./legacy.cjs');
const {buildCandidate}=require('./candidate.cjs');
const modules=['rise','side','paths','vision','edges','map','corner'];
const titles={rise:'起身净空与脱离',side:'侧移进入 · 12 个位置 × 3 种角度',paths:'通路、层级与退路',
  vision:'感知、遮挡与传令',edges:'实墙两侧 · 净空、退出与直视',map:'分层连通图与贴边复现'};
const drivers=['probe.cjs','legacy.cjs','candidate.cjs','rise-clearance.patch',
  ...modules.map(m=>m+'.cjs'),...['perception','traversal','reachability'].map(m=>'../../core/'+m+'.cjs')]
  .map(m=>path.resolve(__dirname,m));
const fingerprint=sha(drivers.map(fileSha).join('\n'));
const faults={
  paths:{'false-block':'reach/open',jam:'motion/retreat',through:'boundary/wall'},
  vision:{blind:'sight/recognise',xray:'sight/wall',stale:'relay/stale'}
};
const lists={
  rise:'sign-rise sign-low sign-still',
  paths:'rail crate table post board wall sill window timber-open stone-open ford-open timber-broken stone-broken ford-broken evacuate dock corridor false-block jam through',
  vision:'east-open east-wall east-loss east-crate east-partial open rear wall ally sound report interrupted expired blind xray stale'
};
function evaluate(name,raw){
  if(!lists[name])return raw.checks;
  assert.deepEqual(raw.cases.map(c=>c.id),lists[name].split(' '));
  const checks=[];
  for(const c of raw.cases){
    const wanted=faults[name]?.[c.id];
    const start=name==='paths'?0:1;
    assert.ok(c.frames.length&&c.frames.every((f,i)=>f.step===i+start&&Number.isFinite(f.x)&&Number.isFinite(f.z)),c.id);
    assert.ok(c.checks.length&&c.checks.every(r=>typeof r.ok==='boolean'&&c.frames[r.step-start]),c.id);
    assert.equal(c.kind,wanted?'injected':'current');
    if(wanted){
      // Calibration is a precondition, never an extra product pass or historical failure.
      assert.deepEqual(c.checks.filter(r=>!r.ok).map(r=>r.id),[wanted],'注入故障签名变化 '+c.id);
    }else for(const r of c.checks)checks.push({...r,id:c.id+'/'+r.id});
  }
  return checks;
}
function mapChecks(data) {
  assert.deepEqual(data.phases.map(p=>p.phase),['open','warning','broken']);
  for(const p of data.phases){
    assert.ok(p.mapped.every((s,i)=>s.length===data.planes[i].w*data.planes[i].h));
    const total=data.planes.reduce((n,g)=>n+g.w*g.h,0);
    assert.equal(Object.values(p.counts).reduce((a,b)=>a+b,0)+p.restricted+p.obstructed+p.outside,total);
  }
  const [open,warning,broken]=data.phases;
  function cell(p,k,x,z){
    const g=data.planes[k];
    return p.mapped[k][((z-g.z)*g.w+x-g.x)/data.pitch];
  }
  const tests=[
    ['separate','木桥与桥底都可连通',cell(open,0,-44,-46)==='.'&&cell(open,1,-44,-46)==='.'],
    ['exit','预警时桥面只出不进',cell(warning,0,-44,-46)==='<'],
    ['breach','断口只移除桥面，保留桥下和东桥',cell(broken,0,-44,-46)==='X'&&cell(broken,1,-44,-46)==='.'&&cell(broken,0,67,-46)==='.']
  ];
  return tests.map(([id,message,ok],i)=>({id,ok,message,detail:data.phases[i].counts}));
}
function panel(out,results){
  const load=suite=>read(path.join(out,results.find(r=>r.suite===suite&&r.kind==='current').evidence));
  const map=load('map'),paths=load('paths'),vision=load('vision'),rise=load('rise'),side=load('side'),edges=load('edges');
  return require('./display.cjs')({map,paths,vision,rise,side,edges});
}

function adapter(fix,wolf=false){
  const baseline=wolf?'W':'TPS',version=fix?(wolf?'WRise':'Rise'):baseline;
  return {
    name:'地图与感知 · '+baseline+(fix?' 起身修复候选':' 原版'),
    drivers,scenes:()=>[],workParent:root=>path.join(root,'.m9-work'),
    caption:'定点实走与感知诊断，6 个注入反例独立校准。历史按规则计数。'+
      (fix?'候选仅在隔离副本构建，未替换原游戏。':'当前失败计入结果，保留原始轨迹。'),
    limitations:['固定种子 38293，模拟 30 Hz。普通步行网格间隔 0.5 米，几何推定与实际输入分列。未走到的点不判故障。',
      '覆盖已定义路线。阶段快照固定无关动态实体，不代表任意任务时刻。展示为状态重绘，不是实机画面。',
      '实墙抽样用物理移动与光线查询，单独列出外界、开口或起点占用等排除项。未检查所有渲染网格、肢体穿模、移动设备或真人体验。',
      '5 条桥口场景走完整模拟步，其余感知用例为受控站位和观察时钟。未穷举所有天气、时间和 NPC。'],
    spatial:panel,
    async runSuites(options){
      const {root,out,scratch,env,log}=options;
      const reference=wolf?buildCandidate(root,scratch,{wolf,fix:false}).base:root;
      const candidate=fix?buildCandidate(root,scratch,{wolf}).base:reference;
      const rows=await runLegacy({...options,candidate,variant:version});
      const chromium=require(env.PLAYWRIGHT_PATH).chromium;
      const browser=await chromium.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
      const sample=(name,v)=>probe(browser,v==='B'?root:v===baseline?reference:candidate,v,require('./'+name+'.cjs'));
      try{
        for(const name of modules.filter(m=>m!=='corner')){
          const start=Date.now();
          log('M3 · '+version+' · '+titles[name]);
          const raw=await sample(name,version);
          if(name==='map'){
            raw.checks=mapChecks(raw);
            raw.corners=[];
            for(const v of ['B',version]){
              const trace=await sample('corner',v);
              const prior=rows.find(r=>r.version===v&&r.suite==='tuck24');
              const r4=read(path.join(out,prior.evidence)).rows[0];
              assert.ok(Math.abs(trace.dist-r4.dist)<1e-8&&trace.frames[29].blocked===r4.blocked);
              raw.corners.push(trace);
            }
          }
          // The candidate is compared against its own freshly simulated baseline.
          if(fix&&(name==='rise'||name==='side')){
            const ref=await sample(name,baseline);
            const failed=evaluate(name,ref).filter(c=>!c.ok).map(c=>c.id);
            const ids=name==='rise'?['sign-rise/clearance','sign-rise/retreat']:
              Array.from({length:33},(_,i)=>'side/'+(i+3));
            assert.deepEqual(failed,ids,baseline+' 命中与已知基线不符');
            if(name==='side')assert.equal(ref.stuck,22);
            raw.reference=ref;
          }
          const checks=evaluate(name,raw);
          const evidence='raw/'+name+'.json';
          fs.writeFileSync(path.join(out,evidence),JSON.stringify(raw),{flag:'wx'});
          rows.push({id:'m3-'+name,kind:'current',suite:name,version,title:titles[name],checks,errors:[],
            evidence,command:'QA · '+name,sha256:builds[version][1],checkerSha256:fingerprint,durationMs:Date.now()-start});
        }
        return rows;
      }finally{await browser.close();}
    }
  };
}
module.exports={...adapter(false),adapter,evaluate,mapChecks};
