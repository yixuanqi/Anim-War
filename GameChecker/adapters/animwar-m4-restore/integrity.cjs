'use strict';
const assert=require('node:assert/strict');

// The QA seam serializes this function into an empty browser context. No
// application bindings are replaced. The only edited bytes are in test slot 1.
function run(){
  const db=window.localStorage,key=SX_KEY;
  if(location.origin!=='http://checker.invalid'||db.length||
      key!=='animwar.shuangxi.d24.tps.banks.chapter.D')throw Error('只允许隔离的空白正常章');
  sxMute=true;
  beginSX(freshSX());
  const keys=[key+'.0',key+'.1',key,key+'.history'];
  const read=()=>keys.map(k=>db.getItem(k));
  function checkpoint(step,slot){
    for(let i=sx.tick;i<step;i++)stepSX();
    if(sx.tick!==step||!saveSX()||db.getItem(key)!==String(slot)||
        db.getItem(keys[slot])!==JSON.stringify(sx))throw Error('未取得真实安全存档 '+step);
  }
  // No movement, seed changes, scene jumps or forged clock. Step 32760 is
  // when the stationary player first hears the returning vehicle.
  checkpoint(90,0);checkpoint(180,1);
  const early=read();
  checkpoint(32759,0);checkpoint(32760,1);
  const late=read();
  const engine=JSON.parse(late[1]).story[0];
  const rows=[];
  const get=(state,path)=>path.split('.').reduce((a,k)=>a[k],state);
  function exercise(pair,id,path='',value=null){
    const originals=pair.slice(0,2).map(s=>JSON.parse(s));
    const d=JSON.parse(pair[1]),before=path?get(d,path):null;
    if(path){
      const parts=path.split('.'),field=parts.pop();
      const obj=parts.reduce((a,k)=>a[k],d);
      if(!Object.hasOwn(obj,field)||JSON.stringify(before)===JSON.stringify(value))
        throw Error('单字段注入未生效 '+id);
      obj[field]=value;
    }
    const bytes=pair.slice();
    bytes[1]=JSON.stringify(d);
    keys.forEach((k,i)=>bytes[i]===null?db.removeItem(k):db.setItem(k,bytes[i]));
    if(JSON.stringify(read())!==JSON.stringify(bytes))throw Error('构造双槽失败 '+id);
    panelSX('start');
    const issue=sxLoadError?sxPanel.querySelector('aside').textContent:'';
    const button=sxPanel.querySelector('button[data-page="load"]');
    const label=button?.textContent??'',slot=readSX()?.n??null;
    if(button)button.click();
    const loaded=!!button&&!sxPage;
    const row={id,path,before,value,ticks:originals.map(s=>s.tick),slot,issue,label,loaded,
      actualStep:loaded?sx.tick:null,sameRun:loaded&&originals.every(s=>s.run24&&s.run24===sx.run24),
      exact:loaded&&JSON.stringify(sx)===bytes[slot],
      preserved:JSON.stringify(bytes)===JSON.stringify(read())};
    if(loaded){
      if(id==='water'){inputSX('KeyY');inputSX('KeyY',false)}
      // Pause normally triggers another save. Record both the visible effect
      // and whether slot 0 still contains the untouched previous checkpoint.
      inputSX('KeyM');inputSX('KeyM',false);
      if(sxPage!=='pause')throw Error('未进入暂停页 '+id);
      const after=read();
      row.pause={pointer:after[2],backupIntact:after[0]===pair[0],
        slots:after.slice(0,2).map(s=>{
          const state=JSON.parse(s);
          return {step:state.tick,value:path?get(state,path):null};
        }),
        status:sxPanel.querySelector('small').textContent,
        heard:sxPanel.querySelector('p').textContent.includes(engine),
        known:sx.haul.known.engine??null};
      if(id==='energy'){
        // Distinguish same-step persistence from the next tick's clamp.
        sxPanel.querySelector('button[data-page="back"]').click();
        stepSX();
        if(sx.tick!==row.actualStep+1)throw Error('暂停返回后的时钟异常');
        row.next={step:sx.tick,energy:sx.player.energy};
      }
      if(id==='bank'){
        // Only render the death panel for its text. This is not a real death.
        panelSX('dead');
        row.preview=sxPanel.querySelector('p').textContent;
      }
    }
    rows.push(row);
  }
  exercise(early,'clean');
  exercise(early,'ammo','player.ammo',5);
  exercise(early,'grain','freight.left',JSON.parse(early[1]).freight.left+1);
  exercise(early,'bridge','river.phase','broken');
  exercise(early,'water','bag.water',-1);
  exercise(early,'roll','bag.roll',2);
  exercise(early,'energy','player.energy',101);
  exercise(early,'bank','river.side','north');
  exercise(early,'premature','story',[engine]);
  exercise(late,'heard');
  exercise(late,'forgotten','story',[]);
  const timeline=[...early.slice(0,2),...late.slice(0,2)].map(s=>{
    const d=JSON.parse(s);
    return {step:d.tick,seed:d.seed,z:d.player.z,side:d.river.side,phase:d.river.phase,
      crossings:d.river.journey.length,story:d.story,known:d.haul.known,energy:d.player.energy,
      ammo:d.player.ammo,left:d.freight.left,water:d.bag.water,roll:d.bag.roll,gauze:d.bag.gauze};
  });
  return {rows,timeline};
}

const engine='隔着河风，听到了引擎声。';
const plan=[
  ['clean','合法 · 原地新档'],
  ['ammo','注入 · 手枪多出一发','player.ammo','ammo',5],
  ['grain','注入 · 仓库多出一袋粮','freight.left','left',17],
  ['bridge','注入 · 受击前桥面已断','river.phase','phase','broken'],
  ['water','注入 · 水量为负','bag.water','water',-1],
  ['roll','注入 · 未取净纱多出一卷','bag.roll','roll',2],
  ['energy','注入 · 精力超过上限','player.energy','energy',101],
  ['bank','注入 · 南岸断渠记为北岸','river.side','side','north'],
  ['premature','注入 · 提前写入引擎声','story','story',[engine]],
  ['heard','合法 · 首次听见引擎声'],
  ['forgotten','注入 · 已听见却删除手记','story','story',[]]
];

function describe(row){
  if(!row.loaded)return '未成功继续';
  const parts=['槽 '+row.slot+' · '+row.actualStep+' 步'];
  if(row.path&&row.slot===1){
    const p=row.pause;
    const stat=re=>p.status.match(re)?.[0]??'未显示';
    if(row.id==='water')parts.push('饮用后'+stat(/水 -?\d+/)+'，'+stat(/精力 -?\d+/));
    if(row.id==='roll')parts.push(stat(/绷带 -?\d+/));
    if(row.id==='energy')parts.push(stat(/精力 -?\d+/)+'，推进一步后 '+row.next.energy.toFixed(2));
    if(row.id==='bank'&&row.preview.includes('已经过了河'))parts.push('死亡页预览称已过河');
    if(row.path==='story')parts.push(p.heard?'手记有引擎声':'手记无引擎声');
    if(!p.backupIntact)parts.push('同一步暂停改写备用槽');
  }
  return parts.join(' · ');
}

// Check the scenario and single-field injection separately from the game's
// recovery result. Missing or shifted fixtures must not count as game failures.
function analyze(raw){
  const {rows,timeline}=raw;
  assert.deepEqual(timeline.map(t=>t.step),[90,180,32759,32760]);
  assert.deepEqual(timeline.map(t=>t.story),[[],[],[],[engine]]);
  assert.deepEqual(timeline.map(t=>t.known),[{},{},{},{engine:32760}]);
  assert.ok(timeline.every(t=>t.seed===38293&&t.z===34&&t.side==='south'&&!t.crossings&&t.ammo===4&&
    t.water===1&&t.roll===1&&!t.gauze&&t.energy>=0&&t.energy<=100));
  assert.deepEqual(timeline.map(t=>t.phase),['open','open','broken','broken']);
  assert.equal(timeline[1].left,16);
  assert.deepEqual(rows.map(r=>r.id),plan.map(s=>s[0]),'损坏注入与合法对照不完整');
  const checks=[];
  const cases=plan.map(([id,title,path='',field,value=null],i)=>{
    const r=rows[i],late=id==='heard'||id==='forgotten',base=late?3:1;
    const pair=timeline.slice(base-1,base+1);
    const step=pair[1].step,slot=path?0:1,target=pair[slot].step;
    assert.deepEqual(r.ticks,pair.map(t=>t.step));
    assert.deepEqual([r.path,r.before,r.value],[path,path?pair[1][field]:null,value]);
    const notice=path?'最近记录异常，已找到另一份有效记录':'';
    const ok=r.loaded===true&&r.slot===slot&&r.actualStep===target&&r.sameRun===true&&
      r.exact===true&&r.preserved===true&&r.issue===notice&&r.label.startsWith('继续')&&
      (!path||r.pause.backupIntact===true)&&
      r.pause.heard===(target===32760)&&r.pause.known===(target===32760?32760:null);
    const expected=(path?'提示恢复 · ':'')+'槽 '+slot+' · '+target+' 步';
    const actual=describe(r);
    checks.push({id:'integrity:'+id,ok,step,message:title+'，预期 '+expected+'，实测 '+actual,
      detail:{expected,notice,observed:r}});
    return {id,title,step,expected,actual,ok};
  });
  return {...raw,checks,cases};
}
module.exports={run,analyze};
