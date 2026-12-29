'use strict';

// Runs only through the M3 QA seam, in a fresh, network-blocked browser context.
// Capture observations here. Decisions about recovery and calibration stay in Node.
function run(){
  if(location.origin!=='http://checker.invalid'||window.localStorage.length!==0)
    throw Error('存档探针要求独立的空白浏览器上下文');
  sxMute=true;
  const db=window.localStorage,key=SX_KEY;
  const suffixes=['','.0','.1','.history'],owned=suffixes.map(s=>key+s);
  const keys=['chapter','shore','ford'].flatMap(area=>
    ['','c.','d.','d.preview.','tps.','tps.preview.'].map(v=>'animwar.shuangxi.d24.'+v+'banks.'+area+'.D'));
  keys.push('animwar.shuangxi.d24.yard.D');
  for(const site of ['yard','sill'])for(const version of ['d','tps'])
    keys.push('animwar.shuangxi.d24.trial.'+site+'.'+version+'.banks.chapter.D');
  const legacy=keys.filter(k=>k!==key).flatMap(k=>suffixes.map(s=>k+s));
  if(key!=='animwar.shuangxi.d24.tps.banks.chapter.D')throw Error('当前章节的存档键不在预期集合中');
  for(const k of legacy)db.setItem(k,'old:'+k);
  const changed=()=>legacy.filter(k=>db.getItem(k)!=='old:'+k);
  const bytes=()=>owned.map(k=>db.getItem(k));
  function restore(data=[]){
    owned.forEach((k,i)=>data[i]==null?db.removeItem(k):db.setItem(k,data[i]));
  }
  const step=n=>{for(let i=0;i<n;i++)stepSX()};
  const rows=[];
  const button=a=>sxPanel.querySelector('button[data-page="'+a+'"]');
  const tip=()=>sxLoadError?sxPanel.querySelector('aside')?.textContent??'':'';
  const capture=(id,data)=>rows.push({id,...data,changed:changed()});
  const clean=()=>!sxKeys.size&&!sxHold&&!sxFocus&&!sxMouse&&!sxAim&&!sxWait&&
    sxAxis.every(v=>v===0)&&sxDrag===null&&sxPadId===null&&!sxTape.length&&
    !m6Job&&!sx.player.wrap&&!sx.player.press&&!sx.player.vault;
  function checkpoint(id,tick){
    const before=JSON.stringify(sx),saved=saveSX(),rec=readSX();
    capture(id,{step:tick,saved,slot:rec?.n??null,tick:rec?.d.tick??null,
      sameRun:!!sx.run24&&rec?.d.run24===sx.run24,
      exact:db.getItem(key)===String(rec?.n)&&db.getItem(key+'.'+rec?.n)===before});
    return before;
  }

  beginSX(freshSX());
  step(90);
  const first=checkpoint('first',90);
  step(90);
  const second=checkpoint('second',180),pair=bytes();
  const incompatible=s=>JSON.stringify({...JSON.parse(s),ver:999});
  // Go through the actual menu handler. When no slot is usable, an attempted
  // save must not overwrite the damaged originals. Death can return to origin.
  function menu(id,page,expected,action='load'){
    const before=bytes(),at=sx.tick;
    inputSX('KeyW');
    if(page==='dead')inputSX('KeyR');
    else {inputSX('KeyX');tpsRightMouse(true)}
    const active=sxKeys.has('KeyW')&&(page==='dead'?!!sx.player.press:sxMouse&&sxAim);
    panelSX(page);
    const notice=tip(),b=button(action),label=b?.textContent??'';
    const selection=action==='history'?null:readSX(page==='start'?undefined:sx.run24);
    if(b)b.click();
    const loaded=!!b&&!sxPage;
    const checkpoint=expected&&JSON.parse(expected);
    const saved=!b&&!expected?saveSX():null;
    capture(id,{step:at,tip:notice,label,loaded,saved,slot:selection?.n??null,
      tick:loaded?sx.tick:null,exact:loaded&&JSON.stringify(sx)===expected,
      sameRun:loaded&&checkpoint?!!checkpoint.run24&&sx.run24===checkpoint.run24:null,
      inputReset:loaded?active&&clean():null,preserved:JSON.stringify(before)===JSON.stringify(bytes())});
  }

  menu('resume','start',second);
  const mutation=legacy[1],old=db.getItem(mutation);
  db.setItem(mutation,'polluted');
  const polluted=changed();
  db.setItem(mutation,old);
  restore([null,null,second]);
  beginSX(freshSX());
  menu('missing-pointer','start',second);
  for(const [id,a,b] of [['latest',first,'{'],['broken','{','['],
      ['version',first,incompatible(second)],['incompatible',incompatible(first),incompatible(second)]]){
    restore(['1',a,b]);
    beginSX(freshSX());
    menu(id,'start',a===first?first:null);
  }
  restore(pair);
  beginSX(freshSX());
  const origin=sxOrigin24;
  step(90);
  checkpoint('new-run',90);
  const mixed=bytes();
  db.setItem(key+'.0','{');
  menu('origin','dead',origin);
  restore(mixed);
  step(180);
  checkpoint('rotate',180);
  menu('history','dead',second,'history');

  // Deny either the data write or just the commit marker. Restore the native
  // API even when the game throws. Exercise the pause menu's real autosave.
  function refused(id,data,deniedKey){
    restore(data);
    if(data[0]===null){beginSX(freshSX());step(270)}
    else {beginSX(JSON.parse(second));step(90)}
    const proto=Storage.prototype,original=Object.getOwnPropertyDescriptor(proto,'setItem');
    let denied=0,notice;
    try{
      Object.defineProperty(proto,'setItem',{...original,value:function(k,v){
        if(this===db&&k===deniedKey){
          denied++;
          throw new DOMException('Checker: storage refused','QuotaExceededError');
        }
        return original.value.call(this,k,v);
      }});
      panelSX('pause');
      notice=tip();
    }finally{Object.defineProperty(proto,'setItem',original)}
    const after=bytes(),rec=readSX();
    panelSX('start');
    capture(id,{step:sx.tick,tip:notice,reopenTip:tip(),denied,slot:rec?.n??null,tick:rec?.d.tick??null,
      label:button('load')?.textContent??'',sameRun:rec?rec.d.run24===sx.run24:null,
      preserved:data[0]===after[0]&&data[2]===after[2]&&data[3]===after[3],
      alternateChanged:after[1]!==data[1],exact:!!rec&&JSON.stringify(rec.d)===second});
  }
  refused('write-denied',pair,key+'.0');
  refused('pointer-denied',pair,key);
  refused('first-write-denied',[null,null,null,null],key+'.0');
  refused('first-denied',[null,null,null,null],key);
  return {rows,legacyCount:legacy.length,polluted,mutation};
}

// The rule table is deliberately outside the browser. Never derive expected
// slots, successful ticks or the required warning from the observed behavior.
const recovered='最近记录异常，已找到另一份有效记录';
const damaged='记录损坏或版本不兼容，未清除原件';
const denied='记录失败，存储空间不足或写入被拒绝';
const plan=[
  ['first','首次保存','save',0,90],
  ['second','轮换保存','save',1,180],
  ['resume','合法续档','load',1,180,''],
  ['missing-pointer','主键缺失，仅槽 1 可用','load',1,180,recovered],
  ['latest','最新槽损坏','load',0,90,recovered],
  ['broken','双槽损坏','blocked',null,null,damaged],
  ['version','最新槽版本不符','load',0,90,recovered],
  ['incompatible','双槽版本不符','blocked',null,null,damaged],
  ['new-run','另开一局','save',0,90],
  ['origin','本局槽损坏，备用属前局','load',null,0,damaged],
  ['rotate','新局覆盖双槽','save',1,180],
  ['history','主动回顾前局','load',null,180,''],
  ['write-denied','写入载荷被拒','deny',1,180,denied],
  ['pointer-denied','提交主键被拒','deny',1,180,denied],
  ['first-write-denied','首次写入载荷被拒','deny',null,null,denied],
  ['first-denied','首次提交主键被拒','deny',null,null,denied]
];

function inspect(rows){
  const checks=[];
  const cases=plan.map(([id,title,kind,slot,tick,notice],i)=>{
    const row=rows[i],start=checks.length;
    function check(rule,ok,message){
      checks.push({id:'save:'+id+':'+rule,ok:ok===true,step:row.step,message:title+' · '+message,
        detail:{expected:kind==='save'?{slot,tick}:{slot,tick,notice},observed:row}});
    }
    const legacyClean=Array.isArray(row.changed)&&row.changed.length===0;
    check('legacy',legacyClean,'旧版、片段、练习及其他章节的存档原值不变');
    if(kind!=='save')check('notice',row.tip===notice,'界面提示与异常类型一致');
    if(kind==='deny'){
      if(!row.denied)throw Error('未触发拒写故障 '+id);
      check('preserve',row.preserved&&(!id.endsWith('write-denied')||!row.alternateChanged),'拒写保留原主键及已提交记录');
    }
    if(kind==='load'||kind==='blocked')check('preserve',row.preserved,'读档与失败恢复保留原槽');
    if(kind==='blocked'){
      check('block',row.loaded===false&&!row.label&&row.slot===null&&row.saved===false,'无继续入口且拒绝覆盖坏档');
    }else if(kind==='deny'&&slot===null){
      check('commit',row.slot===null&&row.label===''&&!row.alternateChanged,'失败的首次提交不应作为可继续的存档');
    }else{
      check('record',row.exact&&row.slot===slot&&row.tick===tick&&row.sameRun,'目标槽、局身份与完整状态正确');
      if(kind==='save')check('write',row.saved,'安全点应当能保存');
      if(kind==='load'){
        const prefix=id==='origin'?'本局 · 回到起点':id==='history'?'历史存档':'继续';
        check('load',row.loaded&&row.label?.startsWith(prefix),'菜单提供正确的恢复入口');
        check('input',row.inputReset,'读档清空动作、等待、键鼠与摇杆状态');
      }
    }
    const expected=id==='origin'?'本局起点':id==='history'?'前局第 180 步':
      slot===null?'无继续入口':'槽 '+slot+' · 第 '+tick+' 步';
    const actual=row.label||(row.slot==null?'无继续入口':'槽 '+row.slot+' · 第 '+row.tick+' 步');
    return {id,title,expected,actual,slot:row.slot,tick:row.tick,sameRun:row.sameRun,
      tip:row.tip||'',inputReset:row.inputReset??null,legacyClean,ok:checks.slice(start).every(c=>c.ok)};
  });
  return {checks,cases};
}
function analyze(raw){
  const {rows,polluted,mutation,legacyCount}=raw;
  if(rows?.length!==plan.length||rows.some((r,i)=>r.id!==plan[i][0]||!Number.isInteger(r.step))||
     legacyCount!==88||!Array.isArray(polluted)||!mutation)
    throw Error('存档用例或旧键哨兵不完整');
  const {checks,cases}=inspect(rows);
  const injected=inspect(rows.map(r=>r.id==='resume'?{...r,changed:polluted}:r));
  const rule='save:resume:legacy',detected=injected.checks.filter(c=>c.id===rule&&!c.ok).map(c=>c.id);
  const calibration=[{id:'old-key-pollution',expected:[rule],
    detected,step:rows.find(r=>r.id==='resume').step,detail:{mutation,polluted}}];
  return {...raw,checks,cases,calibration};
}
module.exports={run,analyze};
