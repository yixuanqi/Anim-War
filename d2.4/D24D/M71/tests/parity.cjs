// Run from the package root with node tests/parity.cjs. No network or disk-backed game saves.
'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const assert = require('node:assert/strict');
const {read,run} = require('./rig.cjs');
const output = path.resolve(__dirname,'../reports/parity.json');
const digest = s => crypto.createHash('sha256').update(s).digest('hex');

// Each generator lives inside its own built page at the shipped SX QA seam. Yield immediately
// after a simulation step, input boundary or version change. Never advance a second world to
// "catch up" if a menu, alarm, interaction or checkpoint behaves differently.
function* exercise(version, seed) {
  const switching = version === 'AB-switch', fixed = version === 'AB-B' || version === 'B';
  if(version !== 'raw') {
    if(version === 'B') assert.equal(useMotionFix,true,'Standalone B must start with the fix enabled');
    else setMotionVersionSX(fixed);
    assert.equal(useMotionFix,fixed);
  }
  assert.equal(SX_STEP,1/30);
  sxMute = true;
  const out = {namespace:SX_KEY,steps:0,checks:0,renderedSteps:0,scenes:{},switches:[],
    gun:{shots:0,visible:0,flashFrames:0,delay:[]},pistol:[],tracers:[],saves:[],fixtures:[]};
  let name, sceneInfo, p, guard, nextEvent, nextKey, hidden = 0, fire = null, shots = [], changed = [], preview;
  const db = window.localStorage, originalWrite = db.setItem.bind(db);
  db.setItem = (k,v) => {
    originalWrite(k,v);
    if([SX_KEY,SX_KEY+'.0',SX_KEY+'.1'].includes(k)) {
      changed.push([k.slice(SX_KEY.length),db.getItem(k)]);
    }
  };
  // These observers call through exactly once, keeping the original muzzle, all collision
  // boxes and both rays. HUD-only queries must not count as actual shots.
  const oldPath = firePathSX, oldStreak = streakSX;
  firePathSX = (...args) => {
    const r = oldPath(...args);
    const [eye,dir,m] = args;
    const path={eye:eye.toArray(),direction:dir.toArray(),muzzle:m.toArray(),
      aim:[r.aim.id,r.aim.f,r.q.toArray()],blocker:[r.hit.id,r.hit.f,r.hit.point.toArray()],near:r.near};
    if(fire) Object.assign(fire,path);
    else preview=path;
    return r;
  };
  streakSX = (start,end,hit) => {
    const ray = {scene:name,tick:sx.tick,from:start.toArray(),to:end.toArray(),hit};
    shots.push(ray); out.tracers.push(ray);
    return oldStreak(start,end,hit);
  };
  const check = (pass,rule) => {
    out.checks++;
    assert.ok(pass,version+' / '+name+' / tick '+sx.tick+' / '+rule);
  };
  const events = type => sxLog.filter(v=>v.type===type);
  const key = code => { inputSX(code); inputSX(code,false); };
  function setup(title,at=null,live=false,adjust=()=>{}) {
    name = title;
    check(!out.scenes[name],'unique case');
    sceneInfo = out.scenes[name] = {steps:0,events:[],inputs:[]};
    const d = freshSX();
    check(d.seed===seed,'same initial RNG seed');
    if(!live) for(const u of d.units) u.hp=0;
    if(at) {
      const [x,z,yaw,stance,pitch=0] = at;
      Object.assign(d.player,{x,z,view:yaw,yaw,stance,pitch,prone:+(stance===2),crouch:+(stance===1)});
    }
    adjust(d);
    preview=null; beginSX(d);
    p=sx.player; guard=sx.units[0]; nextEvent=nextKey=hidden=0;
    sceneInfo.start = [p.x,p.z,p.view,p.stance,p.pitch];
  }
  function readJob() {
    if(!m6Job) return null;
    const {id,k,from,to,search,npc,t,dur,tl,owner,curve:{v,pick,roll}}=m6Job;
    return {id,k,from,to,search,npc,t,dur,gsapTime:tl.totalTime(),active:owner===sx,v,pick,roll};
  }
  function sample(tag,probe) {
    const delta = sxLog.slice(nextEvent), actions = sxTape.slice(nextKey);
    nextEvent=sxLog.length; nextKey=sxTape.length;
    sceneInfo.events.push(...delta); sceneInfo.inputs.push(...actions);
    const record = {name,tag,world:sx,controls:{sxPage,sxHold,sxWait,sxAim,sxMouse,sxFocus,
        sxAxis,keys:[...sxKeys],sxStamp,sxLoadError,sxTip,sxTipTime,sxAcc,sxLast},
      camera:{pos:camera.position.toArray(),q:camera.quaternion.toArray(),fov:camera.fov,lens:focusLensSX},
      hud:[$('#sxListen').textContent,$('#sxCmd').textContent,$('#sxSense').textContent],
      job:readJob(),motionClock:[motion.t,sxAct.phase,sxAct.turn],delta,actions,
      preview,probe,shots,saveWrites:changed};
    shots=[]; changed=[];
    return record;
  }
  function* toggle(context) {
    yield sample('before '+context);
    if(switching) {
      const owner=sx, job=m6Job, timeline=job?.tl, next=!useMotionFix;
      setMotionVersionSX(next);
      check(useMotionFix===next && sx===owner && m6Job===job && m6Job?.tl===timeline,'same world and timeline');
      out.switches.push({scene:name,context,tick:sx.tick,to:next?'B':'A',job:readJob()});
    }
    yield sample('after '+context);
  }
  function rifleVisible() {
    const {rifle} = dutyActorsSX.get('guard');
    let mesh=false;
    for(let n=rifle;n;n=n.parent) if(!n.visible) return false;
    rifle.traverseVisible(o=>{ if(o.isMesh && o.material.visible && Math.abs(o.matrixWorld.determinant())>1e-10) mesh=true; });
    return mesh;
  }
  function verifyWeapon() {
    // Check the actual rendered mesh on every shot and throughout the flash. Record any
    // unarmed transition when a relief worker puts away a hammer, even when no shot occurs.
    const fired = sxLog.slice(nextEvent).some(v=>v.type==='shot');
    if(guard.mode!=='duty' && guard.hp>0 && !guard.gone || fired) {
      const visible=rifleVisible();
      if(!visible) {
        if(!hidden) out.gun.delay.push({scene:name,firstTick:sx.tick,frames:0});
        out.gun.delay.at(-1).frames=++hidden;
      } else hidden=0;
      if(fired) {
        out.gun.shots++;
        if(visible) out.gun.visible++;
      }
      if(guard.flash>0) out.gun.flashFrames++;
      if(fired || guard.flash>0) return visible;
    }
  }
  function* advance(n,drawEvery=1) {
    for(let i=1;i<=n;i++) {
      const tick=sx.tick;
      stepSX();
      const draw = i%drawEvery===0 || i===n;
      let visible;
      if(draw) {
        preview=null;
        sxRender(SX_STEP); out.renderedSteps++;
        visible=verifyWeapon();
      }
      out.steps++; sceneInfo.steps++;
      yield sample('step',draw?{colliders:transientSX,rifleOnFire:visible}:undefined);
      if(visible!==undefined) check(visible,'guard fired without a visible rifle');
      check(sx.tick===tick+1,'simulation advanced once');
    }
  }
  function* trigger() {
    const before=p.ammo;
    fire={scene:name,tick:sx.tick,hud:$('#sxListen').textContent};
    key('Space');
    const result=events('pistol').at(-1)?.detail;
    const data={...fire,result,hp:guard.hp,ammo:p.ammo};
    out.pistol.push(data); fire=null;
    yield sample('fire',data);
    check(p.ammo===before-1 && !!result && !!data.muzzle,'Space actually fired');
    assert.deepEqual(data.muzzle,result.muzzle);
    assert.deepEqual(data.muzzle,out.tracers.at(-1).from);
    return result;
  }
  function checkpoint(label) {
    const str=JSON.stringify(sx);
    check(saveSX() && JSON.stringify(readSX()?.d)===str,'save round trip '+label);
    out.saves.push({label,tick:sx.tick,slot:readSX().n});
    out.fixtures.push({label,state:JSON.parse(str)});
  }
  function* restore(label) {
    const prior=readSX().d;
    preview=null; beginSX(prior); p=sx.player; guard=sx.units[0]; nextEvent=nextKey=0;
    yield sample('load '+label,transientSX);
    check(!m6Job && validSX(sx),'valid loaded world');
  }

  // A blocked muzzle at the lip of the bank can be visible for just one display frame.
  // Sweep the pointer across the boundary, rather than checking only at a few pitches.
  let warnings=0, samples=0;
  for(const [face,yaw] of [['up',PI],['down',0],['left',-PI/2],['right',PI/2]]) {
    for(const z of [28,28.75,29.5,30.25,31,31.75]) {
      setup('HUD '+face+' '+z,[6.42,z,yaw,2,-.78],true,d=>Object.assign(d.player,{aim:1,armed:true}));
      sxAim=true;
      yield sample('begin');
      for(let i=0;i<150;i++) {
        if(i) lookSX(0,4);
        yield* advance(1);
        if(preview) samples++;
        if($('#sxListen').textContent.includes('枪口受阻')) warnings++;
      }
    }
  }
  out.hud={samples,warnings};
  check(samples===3600 && warnings>0 && warnings<samples,'both clear and blocked aim previews');

  // Boundary checks on actual starts and saves, with keys held across a switch.
  setup('spawn',null,true);
  yield sample('begin',{solidsSX,transientSX});
  inputSX('KeyW'); yield* advance(104); yield* toggle('crawl');
  yield* advance(23); yield* toggle('crawl');
  inputSX('KeyW',false);
  check(p.z<31 && p.prone===1,'reached ditch bank prone');
  key('KeyZ'); yield* advance(26); inputSX('KeyW');
  yield* advance(12); yield* toggle('walk'); yield* advance(4); yield* toggle('walk');
  check(p.move>.9 && p.stance===0,'walking');
  inputSX('KeyW',false); lookSX(-87,24); key('KeyQ'); yield* advance(5);
  check(p.dive>0,'actual dive'); yield* advance(30);
  checkpoint('bank'); yield sample('save bank');
  key('KeyY'); yield* advance(8); checkpoint('water'); yield sample('second save');
  db.setItem(SX_KEY+'.'+db.getItem(SX_KEY),'{broken');
  check(readSX()?.d.bag.water===1 && !!sxLoadError,'corrupt newest slot recovered');
  yield* restore('fallback'); check(p.stance===2 && sx.bag.water===1,'restored prone state');
  key('KeyB'); yield* advance(25); check(p.wrap>0,'bandaging');
  inputSX('KeyS'); yield* advance(2); inputSX('KeyS',false);
  check(!p.wrap && sx.bag.roll===1,'movement interrupted wrap');
  key('KeyB'); yield* advance(105); check(p.bound && sx.bag.roll===0,'completed single wrap');

  // Real terrain and prop masks. Seed only the target and initial position. Aim, muzzle,
  // sweeps, trigger, cooldown and damage go through the same controls as in free play.
  for(const [title,at,expected] of [
    ['uphill blocked',[6.42,29,PI,2,0],'bank'],
    ['uphill hit',[6.42,29,PI,2,-.435],'guard'],
    ['downhill hit',[6.42,29,0,2,.37],'guard'],
    ['cross slope hit',[6.42,29,PI/2,2,-.07],'guard'],
    ['near stone',[10.58,17.9,PI,0,0],'stone'],
    ['window frame',[15.8,.2,-PI/2,1,0],'scale-window']
  ]) {
    setup(title,at,false,d=>{
      const [x,z,yaw]=at;
      Object.assign(d.units[0],{x:x+sin(yaw)*5-cos(yaw)*.75,z:z+cos(yaw)*5+sin(yaw)*.75,
        hp:80,yaw:yaw+PI,mode:'contact',fact:{x,z,at:0,why:'see',until:16},cool:4});
    });
    yield sample('begin');
    check(!bodyBlockedSX(p,p.x,p.z),'unobstructed player start');
    key('KeyX'); yield* advance(6); yield* toggle('aim'); yield* advance(8); yield* toggle('aim');
    yield* advance(1); const hit=yield* trigger();
    check(hit.hit===expected && guard.hp===(expected==='guard'?27:80),'expected target '+expected);
    if(expected!=='guard') check(hit.near && sxTip.includes('枪口受阻'),'near obstruction');
    key('Space'); yield* advance(2); check(p.ammo===3,'cooldown prevented second shot');
  }
  function watch(d) { Object.assign(d.units[0],{x:-2,z:-6,yaw:PI/2,post:1}); }
  setup('crossfire',[8,-6,-PI/2,0],true,watch);
  yield sample('begin'); yield* advance(7);
  check(guard.mode==='notice','guard suspicion');
  yield* toggle('alert'); yield* advance(27);
  check(guard.mode==='contact','confirmed'); yield* toggle('alert');
  yield* advance(24); check(p.bleed && p.hp<52 && guard.shots===1,'initial guard shot');
  key('KeyX'); yield* advance(6);
  check((yield* trigger()).hit==='guard' && guard.hp===27,'wounded guard');
  yield* advance(39); yield* toggle('exchange'); yield* advance(6);
  check(guard.shots===2 && events('hurt').length===2,'second guard shot');
  yield* toggle('exchange');
  check((yield* trigger()).hit==='guard' && guard.hp===0,'guard down');
  yield* advance(33);
  check(events('report').length>0 && events('hear').some(e=>e.detail.what==='gun'),'report and gun noise');

  setup('lost and return',[8,-6,-PI/2,0],true,watch);
  yield sample('begin'); yield* advance(60);
  // Controlled displacement behind the actual opaque wall, leaving the last known point intact.
  const old={...guard.fact}; Object.assign(p,{x:-14,z:2.4});
  yield sample('behind wall',traceSX(eyeSX(guard),targetSX(p)));
  check(!seeSX(guard,p),'blocked line of sight');
  yield* advance(25);
  check(guard.mode==='search' && guard.fact.x===old.x && guard.fact.z===old.z,'search last seen point');
  yield* advance(510);
  check(guard.mode==='duty' && events('lost').length && events('resume').length,'return to duty');

  setup('low passage',[0,3,PI,2]);
  yield sample('begin'); inputSX('KeyW'); yield* advance(79);
  check(bodyBlockedSX(p,p.x,p.z,0,0)?.id==='truck' && !bodyBlockedSX(p,p.x,p.z),'truck clearance');
  key('KeyZ'); yield sample('stand blocked'); check(p.stance===2,'cannot rise under truck');
  yield* advance(94); inputSX('KeyW',false); key('KeyZ'); yield* advance(25);
  check(p.z< -3 && p.stance===0 && p.prone===0,'crawl through and rise');
  setup('window both ways',[-23.35,0,PI/2,0]);
  yield sample('begin');
  for(const side of [1,-1]) {
    key('KeyF'); yield* advance(12); check(p.vault>0 && p.lift>0,'vault lift');
    yield* toggle('vault'); yield* advance(21);
    check(!p.vault && side*(p.x+22)>0,'land past sill');
  }
  setup('rescue',[-4.8,6.4,PI,1],true);
  yield sample('begin'); key('KeyF'); key('KeyM');
  check(sxPage==='pause' && canSpareSX(),'read casualty tag');
  panelSX(''); giveRollSX(); giveRollSX(); yield* advance(4);
  check(sx.bag.spared && !sx.bag.roll && events('leftRoll').length===1,'give dressing exactly once');

  const sites={gate:[16.71,5.82,PI],meds:[18,-.32,PI],parts:[2.62,13.25,0],ledger:[21.5,1.25,.32]};
  const doorBlocked=()=>blockSX(18,4.61,2,.5)?.id==='sliding' &&
    traceSX(V(18,1.5,6.2),V(18,1.5,2.2)).id==='sliding';
  for(const [k,at] of Object.entries(sites)) for(const stance of [0,1,2]) {
    setup(k+' stance '+stance,[...at,stance]);
    yield sample('begin');
    check(nearActionSX()?.[0]===k,'actual prompt');
    key('KeyF'); key('KeyF'); yield* advance(4);
    if(stance===2 && k!=='ledger') {
      check(!m6Job && !events('objectStart').length && sxTip.includes('蹲'),'refused prone');
      continue;
    }
    check(m6Job?.id===k && events('objectStart').length===1 && !saveSX(),'start once, reject save');
    yield* toggle('GSAP '+k);
    const time=m6Job.t, tick=sx.tick;
    key('Escape'); for(let i=0;i<6;i++) stepSX();
    yield sample('paused');
    check(sxPage==='pause' && sx.tick===tick && m6Job.t===time,'pause freezes timeline');
    panelSX(''); yield* advance(5); yield* toggle('GSAP '+k);
    if(k==='gate') {
      yield* advance(20); check(!m6Job && sx.m6.gate===0 && doorBlocked(),'closed blocks sight and body');
      key('KeyF'); yield* advance(30);
      check(!m6Job && sx.m6.gate===1 && !doorBlocked() && !blockSX(18,4.61,2,.5),'open gate');
      continue;
    }
    if(k!=='ledger') {
      yield* advance(14);
      check(sx.m6[k]===1 && nearActionSX()?.[0]===k+'search','open chest');
      key('KeyF'); yield* advance(9);
    }
    const reward=({meds:'gauze',parts:'flask',ledger:'road'})[k];
    check(m6Job?.search && !sx.bag[reward],'no early item');
    yield* toggle('loot '+k); key('KeyF'); yield* advance(33); yield* toggle('loot '+k);
    check(!sx.bag[reward] && m6Job,'still pending');
    yield* advance(10);
    check(!m6Job && sx.bag[reward] && events('take').length===1,'one item at commit');
    if(k!=='ledger') {
      key('KeyF'); yield* advance(12); yield* toggle('lid close'); yield* advance(3);
      yield* toggle('lid close'); yield* advance(7);
      check(!m6Job && sx.m6[k]===0,'empty lid closed');
    }
    checkpoint(name); yield* restore(name); yield* advance(3);
    check(sx.bag[reward] && !events('take').length,'no extra item after reload');
    if(k==='ledger') {
      check(sx.story.filter(s=>s.includes('井台')).length===1,'copied road sheet');
      Object.assign(p,{x:5,z:-13}); key('KeyF'); yield sample('exit');
      check(sxPage==='end' && sx.bag.road,'evacuated with road sheet');
    }
  }
  for(const cause of ['movement','damage','aim','reload','death']) {
    setup('interrupt '+cause,[...sites.meds,1]);
    checkpoint('pre-'+cause); yield sample('begin');
    key('KeyF'); yield* advance(22); key('KeyF'); yield* advance(8);
    check(m6Job?.id==='medssearch','search active');
    yield* toggle('interrupt'); yield* advance(3); yield* toggle('interrupt');
    if(cause==='movement') inputSX('KeyS');
    if(cause==='aim') key('KeyX');
    if(cause==='damage'||cause==='death') hurtSX(cause==='death'?76:5,guard);
    if(cause==='reload') yield* restore('while searching');
    yield* advance(1);
    if(cause==='movement') inputSX('KeyS',false);
    check(!m6Job && sx.bag.roll===1 && !sx.bag.gauze && !events('take').length,'interrupted without reward');
    if(cause==='death') check(sxPage==='dead','death screen');
    else yield* advance(55);
    check(!sx.bag.gauze && sx.bag.roll===1,'no late GSAP reward');
  }

  // Long, unattended duty sequences use sparse draws. The diff still sees every 1/30 s world
  // tick, including the NPC opening the gate, automatic saves, embarking and leaving the map.
  setup('transport',null,true,d=>{d.m6.gate=0;});
  yield sample('begin'); yield* advance(320,20); yield* advance(10);
  check(m6Job?.npc && m6Job.id==='gate','NPC gate start'); yield* toggle('NPC gate');
  yield* advance(8); yield* toggle('NPC gate'); yield* advance(14);
  check(sx.m6.gate===1 && !m6Job,'NPC gate opened');
  yield* advance(11610-sx.tick,25);
  const route=['hammer','doorOff','patientLift','patientSafe','ledger','depart','yardExit'];
  let previous=0;
  for(const event of route) {
    const list=events(event);
    check(list.length===1 && list[0].tick>previous,'one ordered '+event);
    previous=list[0].tick;
  }
  check(events('grain').length===12 && sx.truck.loaded===12 && sx.freight.left===6 &&
    sx.units[5].job==='棚下养伤' && sx.truck.phase==='gone' && sx.units.filter(u=>u.gone).length===2,
    'cargo, patient and passengers');
  checkpoint('departed'); yield* restore('departed'); yield* advance(8);
  check(sx.truck.phase==='gone' && !events('yardExit').length,'no duplicate departure');

  // Natural relief assignment and hammer pose. Introduce only the player, never set the
  // guard's alert state, fire flags or cooldown. Q supplies the sound that interrupts work.
  setup('relief to rifle',null,true,d=>{d.units[2].hp=0;});
  yield sample('begin'); yield* advance(6150,25); yield* advance(30);
  check(events('relief').length===1 && guard.pose==='hammer','guard replaces missing porter');
  Object.assign(p,{x:-10.72,z:-4.4,stance:0,prone:0,yaw:0,view:0});
  sxRender(SX_STEP); key('KeyQ'); yield sample('noise');
  check(events('hear').some(e=>e.detail.who==='guard' && e.detail.what==='drop'),'drop heard by relief');
  yield* advance(153);
  check(guard.shots===3 && p.hp===0 && sxPage==='dead','sustained guard fire to death');
  check(out.gun.shots>=5 && out.gun.visible===out.gun.shots && out.gun.flashFrames>=out.gun.shots,'all guard shots visible');
  check(out.pistol.length===8 && out.tracers.length===out.pistol.length+out.gun.shots,'all live rays observed');
  if(switching) {
    for(const context of ['walk','crawl','aim','alert','GSAP gate','GSAP meds','GSAP parts','GSAP ledger','NPC gate']) {
      for(const to of ['A','B']) check(out.switches.some(s=>s.context===context && s.to===to),'switched '+context+' to '+to);
    }
  }
  return out;
}

function firstDifference(a,b,field='') {
  if(Object.is(a,b)) return null;
  if(a && b && typeof a==='object' && typeof b==='object') {
    for(const key of new Set([...Object.keys(a),...Object.keys(b)])) {
      const next=Array.isArray(a) ? field+'['+key+']' : field ? field+'.'+key : key;
      const diff=firstDifference(a[key],b[key],next);
      if(diff) return diff;
    }
    const bKeys=Object.keys(b);
    if(Array.isArray(a)===Array.isArray(b) && Object.keys(a).every((k,i)=>bKeys[i]===k)) return null;
  }
  const compact = v => v===undefined ? '(missing)' : JSON.stringify(v).length<700 ? v : JSON.stringify(v).slice(0,700)+'…';
  return {field,expected:compact(a),actual:compact(b)};
}

const summary = {ok:false,runner:'node tests/parity.cjs',node:process.version,hz:30,
  comparison:'Exact JSON per fixed step and input boundary. All sx fields, events and controls, GSAP playhead, camera, HUD, gun rays, both save slots on write, transient colliders on rendered steps. No positional tolerances.',
  coverage:'Long duty intervals draw once per 20–25 simulation steps. All combat, aim and player interaction steps draw at 30 Hz. Controlled fixtures use initial actor placements. The spawn sequence uses the original start.',
  builds:{},versions:{},matchedSamples:0,firstDifference:null};

function main() {
  // A preceding, separately allocated empty array must not mask a later field change.
  const fixture=hp=>({world:{story:[],units:[{id:'guard'},{id:'driver',hp}]}});
  assert.deepEqual(firstDifference(fixture(80),fixture(78)),{field:'world.units[1].hp',expected:80,actual:78});
  const baseline=JSON.parse(read('baseline.json'));
  summary.seed=baseline.seed; summary.commit=baseline.commit;
  const pages={raw:'A/dist/shuangxi.html',AB:'dist/Anim-War-Motion-AB.html',B:'game/dist/shuangxi.html'};
  const html={};
  for(const [id,file] of Object.entries(pages)) {
    html[id]=read(file);
    summary.builds[id]={file,sha256:digest(html[id])};
  }
  assert.equal(summary.builds.raw.sha256,baseline.files[pages.raw.slice(2)],'raw page differs from frozen baseline');
  const paths={raw:'raw','AB-A':'AB','AB-B':'AB','AB-switch':'AB',B:'B'};
  const streams={},hashes={},completed={};
  for(const [version,id] of Object.entries(paths)) {
    const command=exercise.toString()+'\nreport(exercise('+JSON.stringify(version)+','+summary.seed+'));';
    run(html[id],command,{report:stream=>{streams[version]=stream;}});
    assert.ok(streams[version],'missing QA seam for '+version);
    hashes[version]=crypto.createHash('sha256');
  }
  let raw=null;
  for(;;) {
    let done=0, expected, ref;
    for(const [version,stream] of Object.entries(streams)) {
      const item=stream.next();
      if(item.done) { completed[version]=item.value; done++; continue; }
      assert.equal(done,0,'a reference stream ended before '+version);
      const state=item.value;
      const data=JSON.stringify(state);
      hashes[version].update(data).update('\n');
      if(version==='raw') {raw=state; expected=data; ref='raw'; continue;}
      if(data!==expected) {
        const delta=firstDifference(JSON.parse(expected),JSON.parse(data));
        const index=delta.field.match(/^world\.units\[(\d+)\]/)?.[1];
        summary.firstDifference={reference:ref,version,sample:summary.matchedSamples,
          scene:raw.name,phase:raw.tag,tick:raw.world.tick,seconds:raw.world.sec,
          entity:index!=null ? raw.world.units[index].id : delta.field.startsWith('world.player')?'player':delta.field.split('.')[0],
          ...delta};
        throw Error('State divergence '+JSON.stringify(summary.firstDifference));
      }
      if(version==='AB-A') {expected=data;ref='AB-A';}
    }
    if(done) { assert.equal(done,Object.keys(paths).length,'unequal run lengths'); break; }
    summary.matchedSamples++;
  }
  const original=completed.raw;
  assert.ok(summary.matchedSamples>original.steps && original.steps>0 && Object.keys(original.scenes).length);
  assert.notEqual(original.namespace,completed['AB-A'].namespace,'review must use isolated saves');
  assert.notEqual(original.namespace,completed.B.namespace,'standalone must use isolated saves');
  for(const [version,result] of Object.entries(completed)) {
    const {namespace,steps,checks,renderedSteps,gun,hud,switches}=result;
    summary.versions[version]={namespace,steps,checks,renderedSteps,scenes:Object.keys(result.scenes).length,
      traceSha256:hashes[version].digest('hex'),gun,hud,toggles:switches.length};
    assert.equal(summary.versions[version].traceSha256,summary.versions.raw.traceSha256);
  }
  Object.assign(summary,{switches:completed['AB-switch'].switches,pistol:original.pistol,
    tracers:original.tracers,saveChecks:original.saves,saveSamples:original.fixtures,scenes:original.scenes});
  summary.ok=true;
  console.log('PASS parity',Object.keys(paths).length,'paths,',Object.keys(original.scenes).length,'scenes,',
    original.steps,'steps per path,',summary.matchedSamples,'matched samples,',summary.switches.length,'live switches,',
    original.pistol.length,'pistol shots,',original.gun.visible,'visible guard shots,',original.hud.samples,'aim previews');
}
try {
  main();
} catch(e) {
  summary.failure=e.stack?.slice(0,2300)||String(e);
  console.error(summary.failure); process.exitCode=1;
} finally {
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,JSON.stringify(summary,null,1)+'\n');
}
