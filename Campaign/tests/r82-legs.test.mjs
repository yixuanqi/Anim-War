import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import T from '../../D24TPS/game/three.js';
import {intersect} from '../../GameChecker/v22/contact.mjs';
import {plant} from '../r82/legs.mjs';

const {PI,sin,cos,abs,min,max}=Math;
const dt=1/30,scale=.614;
const v=(...xyz)=>new T.Vector3(...xyz);
const wrap=x=>Math.atan2(sin(x),cos(x));
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const base=read('../../D24TPS/game/rabbit.js').split('const trunk=group(torso)')[0];
const costume=new Function('THREE','makeStorybookMat','coat',
  base+read('../r8/limbs.js')+'\nreturn {hero,legs,torso}');

// Repeatable short diagonals, hard reversals and restarts, including turns
// while the incoming foot is still off the floor.
function* route(){
  let seed=924;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let segment=0;segment<80;segment++){
    const yaw=PI/4*Math.floor(random()*8),moving=random()>=.12;
    const ticks=2+Math.floor(random()*11);
    for(let i=0;i<ticks;i++)yield moving?yaw:null;
  }
  for(let i=0;i<25;i++)yield null;
}

for(const [mode,speed] of [['carry',1.6],['low',1.48],['walk',3],['run',5.2]]){
  test('R8.2 '+mode+' keeps the boots apart through turns and settles after braking',()=>{
    const {hero:skin,legs,torso}=costume(T,color=>new T.MeshBasicMaterial({color}),new T.MeshBasicMaterial());
    const a=new T.Group();a.add(skin);a.rotation.y=PI;
    skin.scale.setScalar(scale);skin.position.y=.044;
    const low=mode==='low'?1:0,carry=mode==='carry';
    const floor=(_,p,detail)=>detail&&abs(p.z-.92*Math.round(p.z/.92))<.019?.053:.044;
    // Sample the actual boot geometry. Only spy on the joint endpoints,
    // with no need to deform the trousers or draw the rest of the actor.
    const shoes=legs.map(({foot,calf})=>{
      calf.userData.tuck=null;
      return ['sole','vamp'].map(name=>foot.getObjectByName(name));
    });
    let phase=0,index=0,flight=0,steps=0;
    const previous=[null,null];
    function pose(info,amount=0){
      const hip=.713+.038*abs(cos(phase))*amount-.208*low+.008*sin(index*.1);
      plant({a,skin,torso,legs,scale,hip,phase,amount,low,info,floor,v,span(){},
        hinge(from,to,upper,lower){
          assert(from.distanceTo(to)<upper+lower+.008,'leg reach at tick '+index);
          return from;
        }});
    }
    const active=carry?{load:true,front:false,dt,pain:.48}:{mode,dt,pain:.48};
    pose(active);
    for(const direction of route()){
      index++;
      if(direction!==null){
        a.position.x+=sin(direction)*speed*dt;a.position.z+=cos(direction)*speed*dt;
        if(!carry)a.rotation.y=wrap(a.rotation.y+max(-.45,min(.45,.42*wrap(direction-a.rotation.y))));
        phase+=speed*dt*PI/(carry?.364:low?.33:mode==='run'?.82:.51);
      }
      if(carry)pose({}); // an independent scripted pose between ticks
      pose(direction===null&&!carry?{mode:'rest',dt}:active,direction===null?0:1);
      a.updateMatrixWorld(true);
      for(const left of shoes[0])for(const right of shoes[1])
        assert(!intersect(left,right,{tolerance:.002}).hit,'boot contact at tick '+index);
      let grounded=false;
      for(const [i,[sole]] of shoes.entries()){
        const points=sole.geometry.attributes.position,p=v();
        let clearance=Infinity;
        for(let j=0;j<points.count;j++){
          p.fromBufferAttribute(points,j).applyMatrix4(sole.matrixWorld);
          clearance=min(clearance,p.y-floor(null,p,true));
        }
        assert(clearance>=0,'penetration at tick '+index);
        if(clearance>.012){previous[i]=null;continue}
        grounded=true;
        const anchor=sole.localToWorld(v(0,-.2,.14));
        if(previous[i])assert(anchor.distanceTo(previous[i])<1e-6,'moving support at tick '+index);
        else steps++;
        previous[i]=anchor;
      }
      flight=grounded?0:flight+1;
      assert(flight<=(mode==='run'?2:0),'missed support at tick '+index);
    }
    assert(steps>60);
    assert(previous.every(Boolean),'both feet must settle');
  });
}
