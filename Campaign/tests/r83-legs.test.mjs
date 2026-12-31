import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import T from '../../D24TPS/game/three.js';
import {plant} from '../r83/legs.mjs';
import {march,posture} from '../r83/stride.mjs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const base=read('../../D24TPS/game/rabbit.js').split('const trunk=group(torso)')[0];
const costume=new Function('THREE','makeStorybookMat','coat',
  base+read('../r8/limbs.js')+'\nreturn {hero,legs,torso}');
const rig=read('../r8/actors.mjs');
const hinge=new Function('const {max,sqrt}=Math;\n'+
  rig.slice(rig.indexOf('function hinge('),rig.indexOf('export function actor('))+'\nreturn hinge')();
const v=(...xyz)=>new T.Vector3(...xyz);
const scale=.614,dt=1/30;
const mean=list=>list.reduce((a,b)=>a+b,0)/list.length;

// Same ground speed, same floor and character. Count contacts directly
// from the lowest tread vertex, independently of the animation's phase.
function walk({pain=.27,load=false,front=false,side=0,turns}){
  const {hero:skin,legs,torso}=costume(T,color=>new T.MeshBasicMaterial({color}),new T.MeshBasicMaterial());
  const a=new T.Group();a.add(skin);skin.scale.setScalar(scale);
  a.userData.legs=legs;
  const travel=(load?1.6:3)*dt,rows=[];
  const soles=legs.map(({foot,calf})=>{
    calf.userData.tuck=null;
    return foot.getObjectByName('sole');
  });
  if(turns)a.rotation.y=Math.PI;
  for(let i=0;i<=(turns?.length??180);i++){
    const info={pain,dt:i?dt:0,...(load?{load,front}:{mode:'walk'})};
    const amount=i?(load?.69:1):0,low=posture(a,load?.055:0,info);
    const phase=i*travel*Math.PI/(load?.364:.51),t=i*dt;
    const hip=.713+.038*Math.abs(Math.cos(phase))*amount-.208*low+.008*Math.sin(t*3);
    if(turns&&i){
      const yaw=turns[i-1],delta=yaw-a.rotation.y;
      a.position.x+=travel*Math.sin(yaw);a.position.z+=travel*Math.cos(yaw);
      a.rotation.y+=Math.max(-.45,Math.min(.45,.42*Math.atan2(Math.sin(delta),Math.cos(delta))));
    }else a.position.set(side*travel*i,0,side?0:travel*i);
    const at=a.position.clone(),knees=[];
    plant({a,skin,torso,legs,scale,hip,phase,amount,low,info,floor:()=>0,v,hinge,
      span(mesh,from,to){
        if(legs.some(k=>k.thigh===mesh)){
          assert.ok(Math.abs(from.distanceTo(to)-.309)<.001,'thigh length at '+i);
          knees.push(to.clone().multiplyScalar(scale));
        }
      }});
    if(!load)march({a,arms:[],low,amount,info,t,torso,head:new T.Group()});
    assert.deepEqual(a.position,at);
    a.updateMatrixWorld(true);
    const feet=soles.map((sole,j)=>{
      const p=v(),points=sole.geometry.attributes.position;
      let gap=Infinity;
      for(let k=0;k<points.count;k++)
        gap=Math.min(gap,p.fromBufferAttribute(points,k).applyMatrix4(sole.matrixWorld).y);
      assert.ok(gap>=0,'sole through floor at '+i);
      const down=gap<=.012,mark=sole.localToWorld(v(0,-.2,.14)),prev=rows.at(-1)?.feet[j];
      if(down&&prev?.down)assert.ok(prev.mark.distanceTo(mark)<1e-7,'foot slide at '+i);
      if(side&&prev)assert.ok(prev.knee.distanceTo(knees[j])<.115,'knee jump at '+i);
      return {gap,down,mark,knee:knees[j]};
    });
    assert.ok(feet.some(f=>f.down),'lost support at '+i);
    assert.ok(legs[1].foot.position.x>legs[0].foot.position.x+.28,'crossed feet at '+i);
    rows.push({feet,shift:torso.position.x});
  }
  return rows;
}

test('R8.3 a second reversal releases the stretched leg first',()=>{
  // Last four moving segments from seed 11788. At tick 18 the trailing
  // heel and the crossing toe need to move on the same simulation tick.
  const turns=[[11,7],[2,5],[4,7],[7,5]].flatMap(([n,k])=>Array(n).fill(k*Math.PI/4));
  const rows=walk({pain:.48,turns});
  assert.ok(rows[17].feet.every(f=>f.down));
  assert.ok(rows[18].feet[0].down&&!rows[18].feet[1].down);
});

function steps(rows,index){
  const track=rows.map(r=>r.feet[index]),plants=[],swings=[],beats=[];
  let start=0;
  for(let i=1;i<track.length;i++){
    if(track[i].down===track[i-1].down)continue;
    if(!track[i].down)beats.push(i);
    if(start)(track[i].down?swings:plants).push(i-start);
    start=i;
  }
  assert.ok(plants.length>=10&&swings.length>=10);
  return {beats,hold:mean(plants),air:mean(swings),height:Math.max(...track.map(p=>p.gap))};
}

for(const side of [-1,1])test('R8.3 lateral '+side+' opens high and draws in low with separate timing',()=>{
  const rows=walk({load:true,side}),lead=side>0?1:0;
  const open=steps(rows,lead),close=steps(rows,1-lead);
  assert.ok(open.beats[0]<close.beats[0]);
  assert.ok(open.height>close.height+.015);
  assert.ok(open.air<close.air-.4);
  assert.ok(new Set(open.beats.slice(2).map((t,i)=>t-open.beats[i+1])).size>1);
  assert.notDeepEqual(steps(walk({load:true,side,front:true}),lead).beats,open.beats);
});

for(const load of [false,true])test('R8.3 '+(load?'rear carrier':'walker')+' unloads the sore leg at unchanged speed',()=>{
  const normal=walk({load}),hurt=walk({load,pain:.95});
  const left=steps(hurt,0),right=steps(hurt,1),before=steps(normal,0);
  assert.ok(left.hold<right.hold-.7&&left.hold<before.hold-.7);
  assert.ok(left.height<before.height*.7);
  if(!load)assert.ok(mean(hurt.map(r=>r.shift))>mean(normal.map(r=>r.shift))+.02);
  else assert.deepEqual(walk({load,front:true}),walk({load,front:true,pain:.95}));
});
