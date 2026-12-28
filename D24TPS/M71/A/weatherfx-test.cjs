// Real scene, forecast, material hooks and window pass. GPU compilation and
// appearance still require a renderer. See camera-test and window-test too.
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied);
 let t=0;
 function at(h){
  life.time=h;
  t+=1000/fps;
  queue.shift()(t);
  const w=weather34(),u=skyFX34;
  assert.equal(u.dRain.value,w.rain);
  assert.equal(u.dCover.value,w.cloud);
  assert.equal(u.dWet.value,w.ground);
  assert.equal(u.dMist.value,w.mist);
  assert.equal(drops34.visible,w.rain>.002);
  assert(Number.isFinite(u.drift34.value)&&Number.isFinite(u.phase34.value));
  assert(sun.intensity>0&&sky.intensity>.3&&scene.fog.density>0);
  return {kind:w.kind,light:sun.intensity,rain:w.rain,drops:drops34.geometry.drawRange.count,
   ground:w.ground,fog:scene.fog.density,ambient:sky.intensity}
 }
 const I=at(15.25),II=at(16.15),III=at(16.67),IV=at(17.12),V=at(17.86),VI=at(18.85),VII=at(6.9);
 assert.deepEqual([I,II,III,IV,V,VI,VII].map(a=>a.kind),['sun','cloud','overcast','rain','storm','cloud','mist']);
 assert(!I.drops&&IV.drops>0&&V.drops>IV.drops&&!VI.drops);
 assert(I.light>V.light&&V.ambient>I.ambient);
 assert(VI.ground>.2&&I.ground===0);
 assert(V.fog>IV.fog&&VII.fog>V.fog&&VII.fog<I.fog*7);
 assert.equal(drops34.material.depthWrite,false);
 assert.equal(drops34.material.depthTest,true);
 assert(drops34.isLineSegments);
 console.log('PASS cloud banks, showers, storm, mist and lingering road sheen');
 const tex=drops34.material.uniforms.roofs34.value.image;
 const covered=(x,z)=>tex.data[4*(Math.floor((z+128)*2)*tex.width+Math.floor((x+128)*2))]===255;
 for(const {x,z} of farmSites)assert(covered(x,z));
 assert(covered(-78,-3)&&covered(-59,-22.5)&&!covered(0,16)&&!covered(7,river(7)));
 const render=renderer.render.bind(renderer);
 let outside=0,inside=0;
 renderer.render=(s,c)=>{
  if(c===room.windows.eye){
   assert(drops34.visible&&s.fog);
   outside++
  }else if(indoors()){
   assert(!drops34.visible&&!s.fog);
   inside++
  }
  render(s,c)
 };
 life.room=0;life.time=17.86;
 life.home={x:15,z:-5};
 Object.assign(player,{x:0,z:2,y:0,heading:PI});
 hero.position.set(0,0,2);rig.rot=rig.targetRot=0;rig.pitch=rig.targetPitch=.38;
 refreshScene();followView(0,true);queue.shift()(t+=1000/fps);
 assert(inside===1&&outside===1);
 console.log('PASS roof mask, rain on window view, dry interior');
 function patch(m,library){
  const s={...T.ShaderLib[library],uniforms:{}};
  m.onBeforeCompile(s);
  return s
 }
 let movingInk=0,movingPaint=0,dry=0;
 for(const m of world.children){
  if(m.material!==landscapeMat&&m.material!==contourMat)continue;
  const a=m.geometry.attributes;
  assert(a.flex34&&a.flex34.count===a.position.count);
  if(a.flex34.array.some(n=>n>50)){
   if(m.material===contourMat)movingInk++;
   else{
    assert.equal(m.customDepthMaterial,canopyDepth34);movingPaint++
   }
  }else dry++
 }
 assert(movingPaint&&movingInk&&dry);
 for(const [m,key] of [[landscapeMat,'basic'],[contourMat,'basic'],[canopyDepth34,'depth']]){
  const s=patch(m,key);
  assert(s.vertexShader.includes('flex34')&&s.uniforms.breeze34===skyFX34.breeze34)
 }
 const ground=scene.children.find(o=>o.material?.map?.image===linen);
 for(const m of [plankMat,ground.material]){
  const s=patch(m,'lambert');
  assert(s.fragmentShader.includes('puddle34')&&s.fragmentShader.includes('ring34'));
  assert(s.uniforms.dWet===skyFX34.dWet)
 }
 assert(patch(room.windows.panes[0].material,'basic').fragmentShader.includes('glass34'));
 console.log('PASS shared canopy/ink/shadow wind and glass, bridge and road hooks')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(e=>{console.error(e);process.exitCode=1});
