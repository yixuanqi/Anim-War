import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildC1} from '../chapters/c1-map.mjs';
import {chapterEntry} from '../core/fixtures.mjs';
import {act, available} from '../core/campaign.mjs';
const T=createRequire(import.meta.url)('../../D24TPS/game/three.js');

function setup(profile='early', d={}) {
  const root=new T.Group(), hero=new T.Group(), points={}, walls=[], scenes=[];
  const ctx={T,root,hero,d,p:{x:0,z:22,yaw:0},points,walls,scenes,
    s:chapterEntry({chapter:'c1',profile,runId:'church-'+profile}),
    tree(x,z){this.wall(x,z,.8,.8)},
    npc(x,z,ry){
      const o=new T.Group();o.position.set(x,0,z);o.rotation.y=ry;
      o.userData.walk=()=>{};root.add(o);return o;
    },
    wall(x,z,w,depth,height=3){const o={x,z,w,depth,height,enabled:true};walls.push(o);return o},
    point(o){assert.equal(points[o.id],undefined);points[o.id]=o},
    sound(){},tell(){},mark(){},
    shot(eye,look,fov=44){assert.ok([...eye,...look,fov].every(Number.isFinite));},
    say(t){assert.ok(typeof t==='string');},
    async commit(id){ctx.s=act(ctx.s,id)},
    async film({duration,frame,finish}) {
      assert.ok(duration>0);scenes.push(duration);
      for(let t=0;t<=duration;t+=.25)frame(t);
      finish();
      assert.ok(hero.visible);
    }
  };
  ctx.level=buildC1(ctx);
  return ctx;
}

const near=(point,x,z)=>Math.hypot(x-point.x,z-point.z)<=point.r;
function walk(ctx,x,z){
  const a=ctx.p.x,b=ctx.p.z,n=Math.ceil(Math.hypot(x-a,z-b)*8);
  for(let i=1;i<=n;i++){
    const u=a+(x-a)*i/n,v=b+(z-b)*i/n;
    for(const w of ctx.walls){
      const dx=Math.max(0,Math.abs(w.x-u)-w.w*.5),dz=Math.max(0,Math.abs(w.z-v)-w.depth*.5);
      assert.ok(!w.enabled||Math.hypot(dx,dz)>.44,'blocked '+[u,v]+' by '+JSON.stringify(w));
    }
  }
  Object.assign(ctx.p,{x,z});
  ctx.level.update(1/30,1);
}
async function interact(ctx,id){
  const q=ctx.points[id];
  assert.ok(q&&near(q,ctx.p.x,ctx.p.z)&&(!q.when||q.when()),id+' unreachable');
  const before=JSON.stringify(ctx.s);
  if(q.confirm){
    assert.ok(typeof q.confirm==='function'?q.confirm():q.confirm);
    assert.equal(JSON.stringify(ctx.s),before);
  }
  await q.run();
}
test('Closed entrance includes both projecting boards without blocking the notice',async()=>{
  const c=setup();
  const face=Math.max(...c.walls.filter(w=>w.enabled&&Math.abs(w.x)<w.w*.5&&w.z>9&&w.z<11).map(w=>w.z+w.depth*.5));
  assert.ok(face>=10.215&&face<10.25,'visible boards end at 10.215, collider at '+face);
  walk(c,0,10.7);await interact(c,'front');
});
test('Both signed exits remain reachable when no church investigation took place',async()=>{
  for(const profile of ['early','ford','late'])for(const [id,x,z,entry] of [['post',12,-8,'postal'],['alley',-10,-17,'laundry']]){
    const ctx=setup(profile);
    assert.deepEqual(ctx.level.spawn,[0,22,0]);
    assert.ok(ctx.points[id].confirm);
    walk(ctx,x,22);walk(ctx,x,z);await interact(ctx,id);
    assert.equal(ctx.s.entry,entry);
    assert.deepEqual(ctx.s.history,[id]);
    assert.deepEqual(ctx.s.known,[]);
  }
});
test('Chapel side aisle connects both exits, cutscenes never grant a second receipt',async()=>{
  for(const profile of ['early','late']){
    const ctx=setup(profile);
    walk(ctx,-10,22);walk(ctx,-10,9);await interact(ctx,'fold');
    assert.deepEqual(ctx.s.known,['fold']);
    walk(ctx,-10,-5);walk(ctx,0,-5);await interact(ctx,'readRoster');
    assert.ok(ctx.scenes.includes(12));
    assert.deepEqual(available(ctx.s),['alley','post']);
    assert.deepEqual(ctx.s.proof,['roster']);
    walk(ctx,12,-5);walk(ctx,12,-8);await interact(ctx,'post');
    assert.deepEqual(ctx.s.known,['fold','roster','receipt']);
  }
});
test('Re-entering the nave keeps the front doors closed and the side door open',async()=>{
  const ctx=setup();walk(ctx,0,11);assert.throws(()=>walk(ctx,0,7),/blocked/);
  walk(ctx,-10,11);walk(ctx,-10,-5);walk(ctx,0,-5);
  await interact(ctx,'readRoster');
  walk(ctx,-10,-5);walk(ctx,-10,9);await interact(ctx,'fold');
  walk(ctx,-10,-17);await interact(ctx,'alley');
  assert.deepEqual(ctx.s.known,['roster','fold']);
  assert.equal(ctx.s.entry,'laundry');
});
