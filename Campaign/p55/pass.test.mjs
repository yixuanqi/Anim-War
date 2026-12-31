import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import T from '../../D24TPS/game/three.js';
import checker from '../../GameChecker/core/run.cjs';
import {pass} from './pass.mjs';

// Exercise the production rock cut and both remote levers in memory. There
// is no cloned map, test-only gap or synthetic unlock in these walks.
const {env}=checker.environment();
const win=process.platform==='win32';
const moduleText=execFileSync(win?'py':'python3',[
  ...win?['-3']:[],'-I','-B','-X','utf8','-c',
  "import runpy; print(runpy.run_path('build.py')['module']('chapters/c4-map.mjs'))"
],{cwd:fileURLToPath(new URL('.',import.meta.url)),env,encoding:'utf8',windowsHide:true});
const source=moduleText.replace('../r8/litter.mjs',new URL('../r8/litter.mjs',import.meta.url).href);
const {buildC4}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

function field(history=[],hits=0,d={},local={}){
  const root=new T.Group(),p={x:0,z:18},walls=[],points=[];
  let low=false,warning='',tick=0;
  const group=()=>{const g=new T.Group();root.add(g);return g};
  const api={T,root,p,d,local,walls,s:{history,bag:{},world:{contact:history.includes('radio')}},
    box:group,npc:group,tree:group,sign:group,
    wall(x,z,w,depth,height){const a={x,z,w,depth,height,enabled:true};walls.push(a);return a},
    point(a){points.push(a)},warn(msg){warning=msg},tell(){},sound(){},mark(){},
    isLow:()=>low,motion:()=>low?'low':'walk',hits:()=>hits,hit:()=>hits++};
  const map=pass(api,buildC4(api));
  function frame(dt=1/30){
    warning='';if(dt)tick++;
    map.update(dt,tick/30);
    assert.ok(map.validate()&&map.validateExtras());
  }
  function clear(x,z){
    return !walls.some(a=>a.enabled&&Math.abs(x-a.x)<a.w/2+.29&&Math.abs(z-a.z)<a.depth/2+.29)&&map.canMove(x,z);
  }
  function go(x,z){
    const {x:a,z:b}=p,n=Math.ceil(Math.hypot(x-a,z-b)*30/(low?1.48:3));
    for(let i=1;i<=n;i++){
      const u=a+(x-a)*i/n,v=b+(z-b)*i/n;
      assert.ok(clear(u,v),'blocked at '+[u,v]);
      p.x=u;p.z=v;frame();
    }
  }
  function nearest(){
    const distance=a=>Math.hypot(p.x-a.x,p.z-a.z);
    return points.filter(a=>(!a.when||a.when())&&distance(a)<a.r).sort((a,b)=>distance(a)-distance(b))[0];
  }
  function use(id){const a=nearest();assert.equal(a?.id,id);a.run();frame(0)}
  frame(0);
  return {map,p,d,local,go,use,nearest,frame,clear,low:x=>low=x,hits:api.hits,warning:()=>warning,
    lamp:()=>root.getObjectByName('pass-pool').visible};
}

for(const east of [true,false])test('Original route and optional crossing from '+(east?'east':'west'),()=>{
  const start=field(east?['radio','pickWire']:['dark','pickCoat']);
  const {go,use,low,nearest,d}=start;
  go(0,10);go(east?9:-9,10);
  if(east){
    go(9,-2);use('wire');go(9,-5);use('lookout');go(9,-13);use('splice');
    go(9,-18);assert.equal(nearest().id,'ridge');
    go(9,-14.4);go(5,-14.4);
  }else{
    go(-9,-3);use('grate');low(true);go(-9,-12);low(false);go(-5,-12);use('gate');
    go(-5,-18);assert.equal(nearest().id,'culvert');
    go(-5,-13.8);
  }
  const x=east?3.55:-3.55;
  go(x,-13.8);assert.equal(start.clear(Math.sign(x)*2.72,-13.8),false);
  use(east?'passEast':'passWest');low(true);go(0,-13.8);
  const resume=field(east?['radio','pickWire']:['dark','pickCoat'],0,{...d},{...start.local});
  Object.assign(resume.p,start.p);resume.low(true);resume.go(-x,-13.8);resume.low(false);
  if(east){
    resume.use('relayGrate');resume.go(-5,-12);resume.use('gate');resume.go(-5,-18);
    assert.equal(resume.nearest().id,'culvert');
  }else{
    resume.use('relayWire');resume.go(5,-14.4);resume.go(9,-14.4);resume.go(9,-13);
    resume.use('splice');resume.go(9,-18);assert.equal(resume.nearest().id,'ridge');
  }
  assert.ok(resume.nearest().confirm);
  assert.equal(start.hits()+resume.hits(),0);
});

test('A lit passage distinguishes gear, escort, radio and prior wounds',()=>{
  function exposure(history,hits,frames){
    const f=field(history,hits,{grate:true});
    Object.assign(f.p,{x:-3.55,z:-13.8});f.use('passWest');
    f.low(true);f.p.x=0;
    for(let i=0;i<frames;i++)f.frame();
    return f;
  }
  assert.equal(exposure(['pickWire','radio'],0,60).lamp(),false);
  assert.equal(exposure(['pickCoat','radio'],0,60).hits(),0);
  assert.equal(exposure(['dark'],0,60).hits(),0);
  assert.match(exposure(['radio'],0,22).warning(),/电台/);
  assert.equal(exposure(['radio'],0,22).hits(),0);
  assert.equal(exposure(['radio'],3,22).hits(),4);
  const exposed=exposure(['radio'],0,85);
  assert.equal(exposed.hits(),1);
  assert.ok(exposed.local.rest>0);
  exposed.local.rest=5;assert.equal(exposed.map.validateExtras(),false);
});
