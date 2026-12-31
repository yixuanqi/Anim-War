import {test} from 'node:test';
import assert from 'node:assert/strict';
import T from '../../D24TPS/game/three.js';
import {c1} from '../chapters/c1.mjs';
import {c2} from '../chapters/c2.mjs';
import {buildC1} from '../chapters/c1-map.mjs';
import {buildC2} from '../chapters/c2-map.mjs';
import {chapterEntry} from '../core/fixtures.mjs';
import {expedition} from './expedition.mjs';
import {scout} from './scout.mjs';

// Exercise the scene and production action guards without a browser or saves.
const actions=[...expedition(c1).actions,...expedition(c2).actions];
function replay(ids){
  const s=chapterEntry({chapter:'c1',runId:'scout'});
  for(const id of ids){
    const a=actions.find(v=>v.id===id);
    assert(!s.history.includes(id)&&(!a.when||a.when(s)),id);
    s.history.push(id);
    if(a.known)s.known.push(a.known);
    if(a.proof)s.proof.push(a.proof);
    a.effect?.(s);
    if(a.next){s.chapter=a.next;s.entry=a.entry;}
  }
  return s;
}

function field(ids=[],skip=false){
  const root=new T.Group(),points={},walls=[],p={},d={};
  function group(x=0,y=0,z=0,parent=root){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  const api={T,root,p,d,s:replay(ids),hero:group(),walls,points:[],
    point(o){assert(!points[o.id]);points[o.id]=o;api.points.push(o);},
    wall(x,z,w,depth,height=3){
      const a={x,z,w,depth,height,enabled:true};walls.push(a);return a;
    },
    tree(x,z,k){api.wall(x,z,.38*k,.38*k,4.8*k);},
    npc(x,z){const g=group(x,0,z);g.userData.walk=()=>{};return g;},
    box(x,y,z,w,h,depth,c,yaw,parent){return group(x,y,z,parent);},
    sign:(x,y,z)=>group(x,y,z),mark(){},say(){},sound(){},tell(){},
    shot(eye,target){assert([...eye,...target].every(Number.isFinite));},
    async commit(id){api.s=replay([...api.s.history,id]);},
    async film(f){
      f.frame(0);
      if(!skip)for(let i=1;i<=12;i++)f.frame(i*f.duration/12);
      f.finish();
    }};
  const chapel=api.s.chapter==='c1';
  const map=chapel?buildC1(api):buildC2(api);
  if(!chapel){
    // Mirror build.py's single omitted panel in the unbundled collision map.
    const old=walls.filter(a=>a.x===-1&&a.z===3&&a.w===.32&&a.depth===12);
    assert.equal(old.length,1);walls.splice(walls.indexOf(old[0]),1);
  }
  assert.equal(scout(api,map),map);
  const update=()=>map.update(1/30,0);
  [p.x,p.z]=map.spawn;update();
  function clear(x,z){
    return walls.every(a=>!a.enabled||Math.abs(a.x-x)>=a.w/2+.29||
      Math.abs(a.z-z)>=a.depth/2+.29)&&(!map.canMove||map.canMove(x,z));
  }
  function walk(x,z){
    const {x:a,z:b}=p,n=Math.ceil(Math.hypot(x-a,z-b)*10);
    for(let i=1;i<=n;i++){
      const u=a+(x-a)*i/n,v=b+(z-b)*i/n;
      assert(clear(u,v),'blocked at '+[u,v]);
      p.x=u;p.z=v;update();
    }
  }
  function nearest(){
    const dist=a=>Math.hypot(a.x-p.x,a.z-p.z);
    return Object.values(points).filter(a=>(!a.when||a.when())&&dist(a)<a.r)
      .sort((a,b)=>dist(a)-dist(b))[0]?.id;
  }
  async function use(id){
    assert.equal(nearest(),id);
    await points[id].run();update();assert(map.validate());
    assert(clear(p.x,p.z));
  }
  return {api,map,points,walk,clear,use,nearest};
}

test('Both tools are optional, exclusive and absent from the rack after reload',async()=>{
  for(const [x,id,name,other] of [[-4.95,'pickWire','剪钳','pickCoat'],[4.95,'pickCoat','雨披','pickWire']]){
    const f=field([],x<0);
    f.walk(x,22);f.walk(x,16);assert(f.points[id].confirm);
    await f.use(id);await f.points[other].run();
    assert.deepEqual(f.api.s.history,[id]);assert.deepEqual(f.api.d,{});
    for(const a of [f,field([id])]){
      assert(!a.api.root.getObjectByName(name).visible);
      assert(!a.points[id].when()&&!a.points[other].when());
    }
  }
  const f=field();
  f.walk(0,10.7);assert.equal(f.nearest(),'front');f.walk(-10,10.7);
  f.walk(-10,9);assert.equal(f.nearest(),'fold');f.walk(-10,-5);f.walk(0,-5);
  await f.use('readRoster');f.walk(12,-5);f.walk(12,-8);assert.equal(f.nearest(),'post');
  f.walk(12,-5);f.walk(-10,-5);f.walk(-10,-17);assert.equal(f.nearest(),'alley');
});

test('Wire opens a two-way footpath from inside. The loaded litter still needs the wide road',async()=>{
  const f=field(['pickWire','alley'],true);
  f.walk(-6,10.25);await f.use('rack');f.walk(-6,6.73);f.walk(-2,6.73);
  assert(!f.clear(-1,6));await f.use('cutHatch');assert.deepEqual(f.api.d,{rack:true});
  f.walk(-2,6);f.walk(6,6);f.walk(-6,6);f.walk(-6,4.5);
  await f.use('lift');assert(!f.clear(-1,6));f.walk(-6,-10);await f.use('rest');
  const again=field(f.api.s.history);
  assert(again.clear(-1,6));assert(!again.points.cutHatch.when());
  assert.equal(again.api.s.bag.water,1);
});

test('The resident recognises a three-name receipt and never dispenses a second bottle',async()=>{
  for(const rain of [true,false]){
    const f=field(['pickCoat','readRoster','post'],rain);
    assert(!f.clear(-1,6));
    if(rain){
      f.walk(-1,16);f.walk(-1,10.55);await f.use('catchRain');
      assert.equal(f.api.s.bag.water,2);f.walk(6,10.55);
    }
    f.walk(6,5.22);f.walk(0,5.22);await f.use('helpHatch');
    f.walk(0,6);f.walk(-6,6.5);assert.equal(f.nearest(),'rack');
    const loaded=field(f.api.s.history);
    loaded.walk(-6,10.25);assert.equal(loaded.nearest(),'rack');
    f.walk(6,6);
    for(const a of [f,field(f.api.s.history)]){
      await a.points.helpHatch.run();await a.points.catchRain.run();
      assert(a.clear(-1,6));assert.equal(a.api.s.bag.water,2);assert.deepEqual(a.api.d,{});
      assert(!a.api.root.getObjectByName('小水瓶').visible);
      assert(!a.points.catchRain.when()&&!a.points.helpHatch.when());
    }
    f.walk(-6,6.5);await f.use('rack');f.walk(-6,4.5);
    assert.equal(f.nearest(),'lift');
  }
});

test('Two choices remain distinct with both credentials. A solo name opens neither route',async()=>{
  for(const [id,z,water] of [['cutHatch',6.73,1],['helpHatch',5.22,2]]){
    const f=field(['pickWire','readRoster','post']);
    f.walk(6,z);f.walk(0,z);await f.use(id);
    assert(!f.points.helpHatch.when()&&!f.points.cutHatch.when());
    assert.equal(f.api.s.bag.water,water);
  }
  const f=field(['post']);
  f.walk(6,6);f.walk(0,6);await f.use('inspectHatch');assert(!f.clear(-1,6));
  f.walk(6,6);f.walk(6,-6);assert.equal(f.nearest(),'ruts');
  assert.deepEqual(f.api.s.history,['post']);
});
