import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import T from '../../D24TPS/game/three.js';

function costume(){
  const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
  const base=read('../../D24TPS/game/rabbit.js').split('const trunk=group(torso)')[0];
  const create=new Function('THREE','makeStorybookMat','coat',base+read('../r8/limbs.js')+'\nreturn {hero,arms,legs}');
  return create(T,color=>new T.MeshBasicMaterial({color}),new T.MeshBasicMaterial({vertexColors:true}));
}

test('local garment profiles remain compatible with the ankle, sole and two-link pose API',()=>{
  const {hero,arms,legs}=costume();
  assert.equal(arms.length,2);assert.equal(legs.length,2);
  for(const {foot,side} of legs){
    assert.equal(foot.name,'boot'+side);
    const [sole,vamp]=foot.children;
    assert.equal(sole.name,'sole');assert.equal(vamp.name,'vamp');
    sole.geometry.computeBoundingBox();
    const {min,max}=sole.geometry.boundingBox;
    assert.ok(Math.abs(min.y+.201)<.0001);
    assert.ok(min.z>=-.161&&max.z<=.27&&max.z-min.z>.38);
  }
  for(const {upper,fore,paw,side} of arms){
    assert.equal(upper.name,'upper'+side);assert.equal(fore.name,'fore'+side);
    assert.equal(paw.name,'palm'+side);
    upper.geometry.computeBoundingBox();fore.geometry.computeBoundingBox();
    assert.ok(Math.abs(upper.geometry.boundingBox.max.y-.22)<1e-5);
    assert.ok(Math.abs(fore.geometry.boundingBox.max.y-.19)<1e-5);
  }
  hero.traverse(o=>{
    if(!o.isMesh)return;
    for(const key of ['position','normal'])assert.ok(o.geometry.attributes[key].array.every(Number.isFinite));
  });
});

test('hands change grasp without adding parts and the carry pose clears the handle',()=>{
  for(const {paw} of costume().arms){
    const n=paw.children.length;
    for(const mode of ['weapon','carry','relax','carry'])paw.userData.grip(mode!=='relax',mode);
    assert.equal(paw.children.length,n);
    paw.updateWorldMatrix(true,true);
    let nearest=Infinity;
    paw.traverseVisible(o=>{
      if(!o.isMesh||o.material.side===T.BackSide)return;
      const pos=o.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const v=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
        nearest=Math.min(nearest,Math.hypot(v.x*.614,v.y*.614+.059));
      }
    });
    assert.ok(nearest>.022&&nearest<.025,'grip radius '+nearest);
  }
});

test('cloth stays above the boot laces and a repeated pose has no per-frame drift',()=>{
  for(const {calf,foot} of costume().legs){
    const worldY=new T.Vector3(0,1,0);
    const pose=(angle)=>{
      const knee=new T.Vector3(0,.306*Math.cos(angle),.306*Math.sin(angle));
      calf.position.copy(knee).multiplyScalar(.5);
      calf.scale.y=(.153+.077)/.19;
      calf.quaternion.setFromUnitVectors(worldY,knee.negate().normalize());
      calf.userData.tuck(foot);
      const p=calf.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(calf.matrix);
        if(v.z>.108)assert.ok(v.y>.102,'cloth at '+v.toArray());
      }
      return p.array.slice();
    };
    const start=pose(.62);
    for(const angle of [0,.22,1.18,.76,.1])pose(angle);
    assert.deepEqual(pose(.62),start);
  }
});
