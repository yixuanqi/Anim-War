'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {classify,analyse}=require('./rules.cjs');
const {scan}=require('./geometry.cjs');

const move={kind:'route',intent:2,progress:.4,visible:null,radius:.5,
  clearance:null,restricted:false,slope:.07};
const base={kind:'support',height:1,gaps:[.18,.2,.21,.19],suspended:false};
test('前缘距离、侧向净宽、禁行、上下坡与正常收步',()=>{
  assert.equal(classify(move).rule,'route.invisible');
  for (const patch of [{restricted:true},{clearance:.98},{slope:.82},{slope:-.82},
    {visible:.42},{progress:1.91},{intent:.54}]) {
    assert.equal(classify({...move,...patch}).flag,false);
  }
  assert.equal(classify({...move,visible:.68,progress:1.6}).rule,'route.penetration');
  assert.equal(classify({...move,visible:NaN}).invalid,true);
});
test('底部离地、侧挂、局部浅埋与穿插',()=>{
  assert.equal(classify(base).rule,'support.floating');
  assert.equal(classify({...base,suspended:true}).flag,false);
  for (const gaps of [[.01,0,.02,.13],[-.1,-.1,-.03,.01],[.04,-.04,0,0]]) {
    assert.equal(classify({...base,gaps}).flag,false);
  }
  assert.equal(classify({...base,gaps:[-.42,-.45,-.32,0]}).rule,'support.buried');
  assert.equal(classify({...base,gaps:[]}).invalid,true);
});
test('盲评不访问样本名称、位置或附加字段',()=>{
  for (const s of [move,base]) {
    const masked=new Proxy(s,{get(target,field) {
      assert.ok(Object.hasOwn(target,field),'不应读取 '+field);return target[field];
    }});
    assert.deepEqual(classify(masked),classify(s));
  }
});

// A tiny level unrelated to the game. The visual wall can be moved without
// modifying physics, and an independently suspended box has a removable plinth.
function sandbox({position=1.92,stand=false,shift=0}={}) {
  let armed=false;
  return {
    actor:{radius:.4,body:1.95,stepHeight:.19},
    begin(){armed=true;}, end(){armed=false;}, get active(){return armed;},
    floor:()=>0, ground:()=>0, water:()=>false, wet:()=>false,onDeck:()=>false,
    start:()=>({x:shift,z:0,layer:'flat'}),
    legal:(x,z,layer)=>Math.abs(x-shift)<=3 && Math.abs(z)<=2 ? {x,z,layer}:null,
    travel(p,dx,dz,intent) {
      const maxDist=dx?3-dx*(p.x-shift):2-dz*p.z;
      return {progress:Math.min(maxDist,intent),restricted:false,feedback:''};
    },
    geometry(add) {
      const x=position+shift;
      add({points:[[x,0,-2],[x,2,-2],[x,2,2],[x,2,2],[x,0,2],[x,0,-2]]});
      function block(y,t) {
        const a=[shift-2.9,y,-.4],b=[shift-2.9,y,.4],c=[shift-2.1,y,.4],d=[shift-2.1,y,-.4];
        const high=([x,_,z])=>[x,t,z];
        add({baseCandidate:true,points:[a,c,b,c,a,d,...[a,b,c,c,d,a].map(high)]});
      }
      block(.55,1.5);
      if (stand) block(0,.55);
    }
  };
}
test('独立渲染与移动结果能互证穿越、无形阻挡和支撑，平移不改变判定',()=>{
  for (const shift of [0,417,-500]) {
    const example=sandbox({shift}), records=scan(example), rows=analyse(records);
    assert.equal(example.active,false);
    assert.equal(records.stats.gridSites,35);
    for (const rule of ['route.invisible','route.penetration','support.floating'])
      assert.ok(rows.some(r=>r.rule===rule),rule);
    const supported=analyse(scan(sandbox({shift,stand:true,position:9})));
    assert.ok(supported.every(r=>r.rule==='route.invisible'));
    assert.ok(supported.some(r=>r.members.length>1));
  }
});
test('无几何证据立即失败并释放场景',()=>{
  const api=sandbox();
  api.geometry=()=>{};
  assert.throws(()=>scan(api),/渲染几何/);
  assert.equal(api.active,false);
});
test('缺少分层接口与缺少可选网格均明确标识未测',()=>{
  const {probe}=require('./index.cjs');
  const vm=require('node:vm');
  const script='('+probe.toString()+')()';
  const absent={window:{}};
  vm.runInNewContext(script,absent);
  const empty=scan(absent.window.gcSpatial);
  assert.equal(empty.samples.length,0);
  assert.match(empty.stats.unsupported.join(),/未测/);
  const stub=()=>false;
  const limited={window:{},T:{Vector3:stub},world:{traverseVisible:stub},sx:{player:{},river:{}},
    riverLane24:stub,bodyBlockedSX:stub,floorAtSX:stub,moveSX:stub,band24:stub,inDeck24:stub,riverWet24:stub};
  vm.runInNewContext(script,limited);
  assert.equal(limited.window.gcSpatial.ground(1,2),null);
  assert.equal(limited.window.gcSpatial.canReplay,false);
  assert.match(limited.window.gcSpatial.unsupported.join(),/支撑未测/);
});
