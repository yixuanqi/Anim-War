// State and interface boundaries. Position, damage and inventory are injected here only.
// For continuous movement and the two exits see ridge-aidroute.cjs.
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const file=path.resolve(__dirname,'dist/index.html');
process.argv.push('--release','--file='+file);
const {context,code}=require('./p3test.cjs');
const digest=()=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
async function check(){
 for(let i=0;!readied&&i<200;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied);
 const tap=code=>{for(const ev of ['onkeydown','onkeyup'])window[ev]({code,preventDefault(){}})};
 function frames(t){for(let i=0;i<Math.ceil(t*fps);i++)queue.shift()(last+1000/fps)}
 function place(x,z){Object.assign(player,{x,z,y:floorAt(x,z)});hero.position.set(x,player.y,z);ridgeHUD41(0)}
 function begin(){startRidge41('C',0,34);params.sound=false;frames(.15);place(-2,-135)}
 begin();
 const user=propsAid41.man;
 assert.equal($('#life41').textContent,'34/73');assert.equal($('#health41').textContent,'健康 55');
 assert.equal(focusAid41(2.8),relayMan41);
 assert.equal(propsAid41.pole.visible,false);
 assert.equal(propsAid41.kit.visible,true);
 assert(avoidAlly41(-3,-133.35)[1]<=-134.26);
 place(-3,-125.2);assert.equal(focusAid41(12),null,'crate must block offer');
 tap('KeyF');assert(!task);
 place(-3,-136.5);tap('KeyF');assert(!task);
 place(-2,-135);tap('KeyM');const when=ridge41.elapsed;
 tap('KeyF');frames(.5);assert(!task&&when===ridge41.elapsed);
 tap('KeyM');frames(.2);tap('KeyF');frames(.65);
 assert(task?.aid41&&getQty('bandage')===1);
 tap('Escape');assert(!task&&!ridge41.aid.helped&&getQty('bandage')===1);
 $('#assist41').click();assert(task?.aid41);frames(.25);life.hp-=5;frames(.2);
 assert(!task&&getQty('bandage')===1&&!ridge41.aid.helped,'cancel with hit');
 tap('KeyF');frames(.4);tap('KeyW');
 assert(!task&&!ridge41.aid.helped&&getQty('bandage')===1,'cancel with move');
 begin();changeQty('bandage',-1);tap('KeyF');assert(!task&&!ridge41.aid.helped);
 place(47,-134);changeQty('bread',capacity-loadOf());assert.equal(loadOf(),capacity);
 tap('KeyF');assert(!ridge41.aid.taken);changeQty('bread',-1);
 $('#assist41').click();assert(ridge41.aid.taken&&!propsAid41.kit.visible);
 tap('KeyF');assert.equal(getQty('bandage'),1);
 place(-2,-135);const hp=life.hp;
 tap('KeyF');frames(1.7);assert(task&&getQty('bandage')===1&&!ridge41.aid.helped);
 frames(.75);assert(!task&&ridge41.aid.helped&&propsAid41.pole.visible&&propsAid41.wrap.visible);
 assert.equal(life.hp,hp);assert(!ridge41.wound.stable);assert.equal(getQty('bandage'),0);
 assert.equal(nearestFlag41(),eastFlag41);assert(ridgeMap41().includes('东侧接应'));
 place(-34,-171);frames(.2);assert.equal(ridge41.status,'won');assert(ridge41.attempts[0].aided);
 begin();assert(!ridge41.aid.helped&&!ridge41.aid.taken&&propsAid41.kit.visible);
 assert.equal(user,propsAid41.man);assert(!propsAid41.pole.visible&&!propsAid41.wrap.visible);
 assert(!ridgeMap41().includes('东侧接应'));assert.equal(getQty('bandage'),1);
 return {fps,checks:['vitals','collision','visibility','range','pause','escape','hit','walk','no-stock','capacity','one-pickup','no-early-charge','no-self-heal','west-still-open','retry-reset']}
}
(async()=>{
 const sha256=digest(),results=[];
 for(const fps of [8,15,30,60]){
  const api={...context(),location:{search:''},fps};
  results.push(await Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api)));
  console.log('PASS aid boundaries',fps)
 }
 if(sha256!==digest())throw Error('Build changed during test');
 fs.mkdirSync(path.resolve(__dirname,'qa/411'),{recursive:true});
 fs.writeFileSync(path.resolve(__dirname,'qa/411/aid.json'),JSON.stringify({sha256,results},null,2)+'\n')
})().catch(e=>{console.error(e);process.exitCode=1})
