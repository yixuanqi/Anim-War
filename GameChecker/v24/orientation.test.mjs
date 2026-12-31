import test from 'node:test';
import assert from 'node:assert/strict';
import {orientation} from './orientation.mjs';
function shot(time,pitch,yaw=0){
  const p=pitch*Math.PI/180,y=yaw*Math.PI/180;
  const matrix=Array(16).fill(0);
  matrix[3]=Math.cos(p)*Math.sin(y);
  matrix[7]=-Math.sin(p);matrix[11]=-Math.cos(p)*Math.cos(y);
  return {time,matrix};
}
test('camera tilt is independent of world yaw, and sign reversal contributes to travel',()=>{
  const o=orientation([shot(0,0,20),shot(50,5,20),shot(100,-5,20)]);
  assert.ok(Math.abs(o.totalPitchTravel-15)<1e-6&&Math.abs(o.peakPitchRate-200)<1e-6);
  const p=orientation([shot(0,0,179),shot(40,0,-179)]);
  assert.ok(Math.abs(p.peakTurnRate-50)<1e-6&&p.peakPitchRate===0);
});
test('reject discontinuities, orthographic cameras and incomplete samples',()=>{
  for(const bad of [shot(0,0),shot(101,0),{time:50,matrix:Array(16).fill(0)},{time:50,matrix:[0]}])
    assert.throws(()=>orientation([shot(0,0),bad]));
});
