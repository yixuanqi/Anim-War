'use strict';
const assert=require('node:assert/strict');
const {build}=require('../animwar-m3/probe.cjs');

// Expected records are named by run and tick, but a name is assigned only
// after a byte-for-byte comparison with the full checkpoint from that run.
const plan=[
  ['empty-marker','首次拒写主键','empty','主键',null],
  ['empty-data','首次拒写内容','empty','槽0',null],
  ['empty-ok','首次保存成功','empty',null,'A270'],
  ['pair-marker','双槽正常，拒写主键','pair','主键','A180'],
  ['pair-data','双槽正常，拒写内容','pair','槽0','A180'],
  ['missing-marker','从无主键的槽 1 恢复，拒写主键','missing','主键','A180'],
  ['missing-ok','从无主键的槽 1 恢复，保存成功','missing',null,'A270'],
  ['broken-marker','从坏主槽回退至槽 0，拒写主键','broken','主键','A90'],
  ['broken-ok','从坏主槽回退至槽 0，保存成功','broken',null,'A270'],
  ['backup','拒写主键后再损坏最新槽','backup','主键','A90'],
  ['history-denied','第三局拒写历史','cross','历史','B180','A180'],
  ['history-data','第三局拒写内容','cross','槽0','B180','A180'],
  ['history-marker','第三局拒写主键','cross','主键','B180','A180'],
  ['history-ok','第三局保存成功','cross',null,'C270','B180']
].map(([id,title,setup,deny,expected,history=null])=>({id,title,setup,deny,expected,history}));

// Injected only at the QA seam. No access to a user's profile or to other origins.
function install(){
  if(location.origin!=='http://checker.invalid'||SX_KEY!=='animwar.shuangxi.d24.tps.banks.chapter.D')
    throw Error('章节或存储来源不匹配');
  sxMute=true;
  // The outer game closure shadows localStorage for older game modes.
  const db=window.localStorage,keys=['','.0','.1','.history'].map(s=>SX_KEY+s);
  const names=['主键','槽0','槽1','历史'];
  const read=()=>keys.map(k=>db.getItem(k));
  const button=id=>sxPanel.querySelector('button[data-page="'+id+'"]');
  const notice=()=>sxLoadError?sxPanel.querySelector('aside')?.textContent:'';
  function until(tick){
    for(let i=sx.tick;i<tick;i++)stepSX();
    if(sx.tick!==tick||sxPage)throw Error('未到达指定模拟步');
  }
  window.restoreProbe={
    play(action,tick){
      if(action)button(action).click();
      until(tick);
      return JSON.stringify(sx);
    },
    pause(){
      const before=read();
      inputSX('KeyM');inputSX('KeyM',false);
      if(sxPage!=='pause')throw Error('未触发暂停存档');
      return {before,after:read(),tip:notice()};
    },
    prepare({setup,deny}){
      if(db.length||sxPage!=='start')throw Error('需要全新隔离环境');
      const checkpoints={};
      function seed(run){
        button('new').click();
        for(const tick of [90,180]){
          until(tick);
          checkpoints[run+tick]=JSON.stringify(sx);
          if(!saveSX()||db.getItem(keys[tick/90])!==checkpoints[run+tick])
            throw Error('双槽建立失败 '+run+tick+' '+JSON.stringify(read().map(v=>v?.length>1?JSON.parse(v).tick:v)));
        }
        panelSX('start');
      }
      if(setup!=='empty')seed('A');
      if(setup==='cross')seed('B');
      if(setup==='missing'){db.removeItem(keys[0]);db.removeItem(keys[1])}
      if(setup==='broken')db.setItem(keys[2],'{');
      panelSX('start');
      const fresh=setup==='empty'||setup==='cross';
      button(fresh?'new':'load').click();
      if(fresh?sx.tick!==0:JSON.stringify(sx)!==checkpoints[setup==='broken'?'A90':'A180'])
        throw Error('拒写前的局或进度不正确');
      until(270);
      checkpoints[setup==='cross'?'C270':'A270']=JSON.stringify(sx);
      const before=read(),writes=[];
      const desc=Object.getOwnPropertyDescriptor(Storage.prototype,'setItem');
      try{
        Object.defineProperty(Storage.prototype,'setItem',{...desc,value:function(k,v){
          if(this===db){
            const name=names[keys.indexOf(k)];
            writes.push({name,denied:name===deny});
            if(name===deny)throw new DOMException('QA write denied','QuotaExceededError');
          }
          return desc.value.call(this,k,v);
        }});
        inputSX('KeyM');
        inputSX('KeyM',false);
      }finally{Object.defineProperty(Storage.prototype,'setItem',desc)}
      if(sxPage!=='pause')throw Error('刷新前未暂停，可能触发额外保存');
      const after=read(),tip=notice();
      if(setup==='backup')db.setItem(keys[2],'{');
      return {checkpoints,before,after,writes,tip,persisted:read(),step:sx.tick};
    },
    resume(){
      if(sxPage!=='start'||performance.getEntriesByType('navigation')[0]?.type!=='reload')
        throw Error('没有真实刷新到开始菜单');
      const opened=read(),tip=notice(),label=button('load')?.textContent??'';
      button('load')?.click();
      const loaded=sxPage?null:JSON.stringify(sx);
      // Ask for history through the actual menu handler. No death is simulated.
      if(loaded)panelSX('dead');
      const historyLabel=button('history')?.textContent??'';
      if(historyLabel)button('history').click();
      const history=historyLabel&&!sxPage?JSON.stringify(sx):null;
      return {opened,tip,label,loaded,historyLabel,history,end:read()};
    }
  };
}

function summarize(spec,first,second){
  const {checkpoints,writes,step,tip}=first;
  const name=s=>s===null?null:s==='{'?'损坏':Object.keys(checkpoints).find(k=>checkpoints[k]===s)??'未知记录';
  const slots=a=>[a[0],...a.slice(1).map(name)];
  assert.deepEqual(second.opened,first.persisted,'刷新时发生了额外写入');
  return {id:spec.id,step,writes,tip,before:slots(first.before),after:slots(first.after),opened:slots(second.opened),
    reopenTip:second.tip,label:second.label,loaded:name(second.loaded),historyLabel:second.historyLabel,
    history:name(second.history),readOnly:second.end.every((v,i)=>v===second.opened[i])};
}

const refused='记录失败，存储空间不足或写入被拒绝';
const recovered='最近记录异常，已找到另一份有效记录';
function analyze(raw){
  assert.deepEqual(raw.rows.map(r=>r.id),plan.map(p=>p.id),'刷新用例集合变化');
  const checks=[],cases=[];
  for(const [i,row] of raw.rows.entries()){
    const {id,title,setup,deny,expected,history}=plan[i];
    assert.equal(row.step,270);
    assert.deepEqual(row.writes.filter(w=>w.denied).map(w=>w.name),deny?[deny]:[],'故障未按计划生效 '+id);
    const original={empty:[null,null,null,null],pair:['1','A90','A180',null],missing:[null,null,'A180',null],
      broken:['1','A90','损坏',null],cross:['1','B90','B180','A180']};
    assert.deepEqual(row.before,original[setup==='backup'?'pair':setup],'初态错误 '+id);
    const open=[...row.after];
    if(setup==='backup')open[2]='损坏';
    assert.deepEqual(row.opened,open,'刷新前后不一致 '+id);
    const fallback=deny&&['backup','missing','broken'].includes(setup);
    const menu=t=>t?'15:'+Math.floor(40+Number(t.slice(1))/90):'';
    const label=expected?'继续 · '+menu(expected):'';
    const ok=row.loaded===expected&&row.label===label&&row.history===history&&
      row.historyLabel===(history?'历史存档 · '+menu(history):'')&&row.readOnly&&
      row.tip===(deny?refused:'')&&row.reopenTip===(fallback?recovered:'');
    const describe=(live,past)=>(live??'无继续入口')+(setup==='cross'?' / 历史 '+(past??'无'):'');
    const target=describe(expected,history),actual=describe(row.loaded,row.history);
    checks.push({id:'reload/'+id,message:title+'，应为 '+target+'，实际 '+actual,step:row.step,ok,detail:{target,label,row}});
    cases.push({id,title,step:row.step,expected:target,actual,ok});
  }
  const tabs=analyzeTabs(raw.tabs);
  return {...raw,checks:checks.concat(tabs.checks),cases:cases.concat(tabs.cases)};
}

// Two real pages in one disposable origin. Only the game writes storage.
// The two runs start from one save. The older page never selects a rollback.
const tabPlan=[
  ['serial','第二页打开最新进度后保存',360],
  ['stale','旧页面在第 180 步暂停',180],
  ['twice','旧页面再前进一步并暂停',181]
];
async function collectTabs(ctx,page,url,id,errors){
  const play=(p,action,tick)=>p.evaluate(([a,t])=>window.restoreProbe.play(a,t),[action,tick]);
  const pause=p=>p.evaluate(()=>window.restoreProbe.pause());
  const checkpoints={A90:await play(page,'new',90)};
  const first=await pause(page);
  assert.deepEqual(first.before,[null,null,null,null]);
  assert.deepEqual(first.after,['0',checkpoints.A90,null,null]);
  const other=await ctx.newPage();
  other.on('pageerror',e=>errors.push(e.message));
  async function join(tick){
    await other.goto(url);
    assert.equal(await play(other,'load',tick),checkpoints['A'+tick],'两个页面没有读到同一局');
  }
  if(id!=='serial')await join(90);
  checkpoints.A270=await play(page,'back',270);
  const newest=await pause(page);
  assert.deepEqual(newest.after,['1',checkpoints.A90,checkpoints.A270,null]);
  if(id==='serial')await join(270);
  const order=id==='serial'?[360]:id==='stale'?[180]:[180,181],events=[];
  const names=a=>[a[0],...a.slice(1).map(s=>s===null?null:Object.keys(checkpoints).find(k=>checkpoints[k]===s)??'未知记录')];
  for(const [i,tick] of order.entries()){
    checkpoints['A'+tick]=await play(other,i?'back':'',tick);
    const event=await pause(other);
    events.push({tick,tip:event.tip,before:names(event.before),after:names(event.after)});
  }
  await other.reload();
  const result=await other.evaluate(()=>window.restoreProbe.resume());
  assert.deepEqual(result.opened,result.end);
  return {id,events,opened:names(result.opened),label:result.label,
    loaded:Object.keys(checkpoints).find(k=>checkpoints[k]===result.loaded)??'未知记录'};
}
function analyzeTabs(tabs){
  assert.deepEqual(tabs.map(r=>r.id),tabPlan.map(p=>p[0]));
  const checks=[],cases=[];
  for(const [i,row] of tabs.entries()){
    const [id,title,step]=tabPlan[i],expected=id==='serial'?'A360':'A270';
    assert.deepEqual(row.events.map(e=>e.tick),id==='twice'?[180,181]:[step]);
    let state=['1','A90','A270',null];
    for(const e of row.events){
      assert.deepEqual(e.before,state,'双页存储不连续');
      state=e.after;
    }
    assert.deepEqual(row.opened,state);
    const ok=row.loaded===expected&&row.label==='继续 · '+(id==='serial'?'15:44':'15:43')&&state.includes(expected);
    const actual=row.loaded+(state.includes('A270')?'，保留 A270':'，两槽均无 A270');
    cases.push({id,title,step,expected,actual,ok});
    checks.push({id:'tabs/'+id,message:title+'，应从 '+expected+' 继续，实际 '+actual,step,ok,detail:row});
  }
  return {checks,cases};
}

async function collect(browser,root,version,log=()=>{}){
  const {source,sha256}=build(root,version),seam='/* SX QA SEAM */';
  assert.equal(source.split(seam).length,2);
  const html=source.replace(seam,()=>';('+install.toString()+')();');
  const url='http://checker.invalid/index.html',rows=[],tabs=[];
  for(const spec of [...plan,...tabPlan.map(([id,title])=>({id,title,tabs:true}))]){
    const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:800,height:600}});
    try{
      const page=await ctx.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await ctx.route('**/*',r=>{
        if(r.request().isNavigationRequest()&&r.request().url()===url)
          return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
        errors.push('额外请求 '+r.request().url());
        return r.abort();
      });
      // Keep native navigation timing so we can independently confirm a reload.
      // Only stepSX advances the world between menu actions.
      await ctx.addInitScript(()=>{window.requestAnimationFrame=()=>0});
      await page.goto(url);
      if(spec.tabs){
        const tab=await collectTabs(ctx,page,url,spec.id,errors);
        assert.deepEqual(errors,[]);
        tabs.push(tab);
        log(version+' · '+spec.title+' → '+tab.loaded);
        continue;
      }
      const first=await page.evaluate(s=>window.restoreProbe.prepare(s),spec);
      await page.reload();
      const second=await page.evaluate(()=>window.restoreProbe.resume());
      assert.deepEqual(errors,[]);
      const row=summarize(spec,first,second);
      rows.push(row);
      log(version+' · '+spec.title+' → '+(row.loaded??'无')+' / 历史 '+(row.history??'无'));
    }finally{await ctx.close()}
  }
  return analyze({rows,tabs,version,sha256,browser:browser.version()});
}
module.exports={plan,analyze,analyzeTabs,collect,summarize};
