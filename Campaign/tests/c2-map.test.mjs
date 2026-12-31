import {test} from 'node:test';
import assert from 'node:assert/strict';
import T from '../../D24TPS/game/three.js';
import {act} from '../core/campaign.mjs';
import {chapterEntry} from '../core/fixtures.mjs';
import {buildC2} from '../chapters/c2-map.mjs';

// Exercise the actual scene graph and point callbacks without a browser clock.
function field(s,d={}) {
  const root=new T.Group(), points={},blocks=[],films=[];
  const group=()=>{ const g=new T.Group();root.add(g); return g; };
  const ctx={s,d,T,root,walls:blocks,hero:group(),p:{x:0,z:0,yaw:0},npc:()=>{const a=group();a.userData.walk=()=>{};return a;},
    point:a=>{assert.ok(!points[a.id]);points[a.id]=a;},sign:group,box:group,tree:group,
    wall(x,z,w,depth,height=3){const a={x,z,w,depth,height,enabled:true};blocks.push(a);return a;},
    mark(){},sound(){},tell(){},say(){},shot(eye,look){assert.ok([...eye,...look].every(Number.isFinite));},
    commit:async id=>{ctx.s=act(ctx.s,id);},
    film:async f=>{films.push(f.duration);for (const t of [0,1,3,5,7,8.9]) f.frame(Math.min(t,f.duration));f.finish?.();}
  };
  const map=buildC2(ctx);
  const move=(x,z)=>{ctx.p.x=x;ctx.p.z=z;ctx.hero.position.set(x,0,z);map.update(1/30,0);};
  move(...map.spawn);
  const enabled=id=>!points[id].when||points[id].when();
  async function use(id){
    const a=points[id];move(a.x,a.z);assert.ok(enabled(id),id+' must be available');
    await a.run();map.update(1/30,0);if(ctx.s.chapter==='c2')assert.ok(map.validate());
  }
  return {ctx,map,move,use,points,enabled,blocks,films};
}
const entry=(commands=['alley'],profile='early')=>chapterEntry({chapter:'c2',runId:'village',commands,profile});

test('Both sides of the crossing clear without a stand-off between player and lorry',()=>{
  for(const carrying of [false,true])for(const north of [true,false]){
    const {ctx,map}=field(entry(),carrying?{rack:true,started:true,carry:true,gate:true}:{});
    const x=carrying?-6:6;
    const dz=(north?-1:1)*(carrying?1.6:3)/30;
    let maxWait=0,wait=0,blocked=0;
    // Hold on the shoulder through the whole cycle to probe every arrival
    // time, then walk across when the lorry has just started approaching.
    ctx.p.x=x;ctx.p.z=north?(carrying?-10:-12.4):-15.55;
    for(let tick=1;tick<=1140;tick++){
      map.update(1/30,tick/30);
      if(map.canMove(x,ctx.p.z+dz))wait=0;
      else {blocked++;maxWait=Math.max(maxWait,++wait)}
    }
    assert.ok(blocked>0 && maxWait<=48,JSON.stringify({carrying,north,blocked,maxWait}));
    for(let tick=1;tick<=180;tick++){
      if(map.canMove(x,ctx.p.z+dz))ctx.p.z+=dz;
      map.update(1/30,38+tick/30);
    }
    assert.ok(north?ctx.p.z<-15.54:ctx.p.z>-10.03);
  }
});

test('A wall-hidden avatar returns before the ticket or stretcher closeup and prompts follow the gate',async()=>{
  for(const [start,action] of [['ruts','ticket'],['rack','lift']]){
    const a=field(entry());await a.use(start);
    a.ctx.hero.visible=false;
    a.ctx.shot=()=>assert.equal(a.ctx.hero.visible,true,action);
    await a.use(action);
    if(action==='lift'){
      await a.use('rest');await a.use('latch');await a.use('relay');
      assert.doesNotMatch(a.points.rest.label(),/开门/);
    }
  }
});

test('Every lift angle clears the open laundry rack, including approaches near its hinged end',async()=>{
  for(const [x,z] of [[-6,4.5],[-6,5.15],[-7.45,5],[-4.3,4.5],[-6,6.3]]){
    const a=field(entry());await a.use('rack');a.move(x,z);
    const rack=new T.Box3(new T.Vector3(-8.74,0,3.8),new T.Vector3(-8.28,2.1,9.1));
    a.ctx.shot=(eye,look)=>{
      const origin=new T.Vector3(...eye),target=new T.Vector3(...look);
      const ray=new T.Ray(origin,target.clone().sub(origin).normalize());
      const hit=ray.intersectBox(rack,new T.Vector3());
      assert.ok(!rack.containsPoint(origin)&&(!hit||origin.distanceTo(hit)>origin.distanceTo(target)),
        'rack obstructs camera at '+eye+' from '+[x,z]);
    };
    await a.points.lift.run();
  }
});

test('Thirty histories have the correct entry, one patient, a working kiln and no automatic rescues',async()=>{
  for (const profile of ['early','ford','late']) for (const via of ['alley','post'])
    for (const prefix of [[],['readRoster'],['fold'],['fold','readRoster'],['readRoster','fold']]){
      const s=entry([...prefix,via],profile),a=field(s);
      assert.deepEqual(a.map.spawn,[via==='alley'?-6:6,16,0]);
      assert.ok(a.map.validate());
      assert.equal(a.enabled('relay'),profile==='late');
      assert.ok(!a.enabled('trace')&&!a.enabled('carry'));
      assert.equal(a.ctx.root.getObjectByName('xiaohuai')?.name,'xiaohuai');
      await a.use('ruts');await a.use('ticket');assert.equal(a.ctx.s.people.laobai,'unknown');
      assert.ok(a.films.includes(9));await a.use('trace');
      assert.equal(a.ctx.s.entry,'tracks');assert.equal(a.ctx.s.people.xiaohuai,'unknown');
      assert.deepEqual(a.ctx.s.bag,s.bag);assert.equal(a.ctx.s.hero.hp,s.hero.hp);
    }
});

test('Carrying blocks the narrow drain. A dry rest, side latch, reload and second lift are distinct',async()=>{
  const a=field(entry());await a.use('rack');await a.use('lift');
  assert.ok(a.films.includes(9));assert.ok(a.map.carrying());assert.ok(!a.map.canMove(-2,-18.5));
  assert.equal(a.ctx.s.people.xiaohuai,'unknown');
  assert.ok(!a.enabled('carry'));await a.use('rest');
  const b=field(a.ctx.s,structuredClone(a.ctx.d));
  assert.ok(!b.map.carrying()&&b.enabled('relay')&&!b.enabled('lift'));
  assert.ok(b.map.canMove(-2,-18.5));await b.use('latch');await b.use('relay');
  assert.ok(b.map.carrying());assert.ok(!b.enabled('trace'));await b.use('carry');
  assert.equal(b.ctx.s.entry,'stretcher');assert.equal(b.ctx.s.people.xiaohuai,'kiln');
  assert.equal(b.ctx.s.people.laobai,'unknown');
});

test('Turning the wash wheel is deliberate. An interruption or proximity alone never writes the clue',async()=>{
  const a=field(entry());await a.use('rack');await a.use('wheel');
  a.map.update(.8,.8);a.move(3,1);a.map.update(5,5);
  assert.ok(!a.enabled('echo'));assert.ok(!a.ctx.s.known.includes('echo'));
  await a.use('wheel');
  for(let k=1;k<=110;k++)a.map.update(1/30,k/30);
  await a.use('echo');assert.ok(a.ctx.s.known.includes('echo'));assert.ok(!a.enabled('wheel'));
});

test('Both marked routes physically clear the rack, gate and oncoming traffic from either spawn',async()=>{
  for(const via of ['post','alley'])for(const route of ['carry','trace']){
    const {ctx,map,points,blocks,enabled}=field(entry([via]));
    let tick=0;
    async function visit(id){
      const a=points[id],p=ctx.p;
      for(const axis of ['x','z']){
        let wait=0;
        while(Math.abs(p[axis]-a[axis])>.065){
          const next={...p,[axis]:p[axis]+Math.sign(a[axis]-p[axis])*(map.carrying()?1.6:3)/30};
          if(!blocks.some(b=>b.enabled&&Math.abs(next.x-b.x)<b.w*.5+.29&&Math.abs(next.z-b.z)<b.depth*.5+.29)&&map.canMove(next.x,next.z)){
            p[axis]=next[axis];wait=0;
          }else if(++wait>180)assert.fail(id+' blocked '+JSON.stringify(p));
          map.update(1/30,++tick/30);
        }
      }
      assert.ok(enabled(id),id);await a.run();map.update(1/30,++tick/30);
    }
    for(const id of route==='carry'?['rack','lift','rest','latch','relay','carry']:['ruts','ticket','trace'])await visit(id);
    assert.equal(ctx.s.chapter,'c3');
  }
});
