// Production wardrobe buttons, field animations, item capacity and save migrations.
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied,'boot');
 let now=200;
 function run(seconds){
  for(let i=0;i<Math.ceil(seconds*fps);i++)queue.shift()(now+=1000/fps)
 }
 const click=id=>$('#'+id).click();
 const slot=i=>$('#slots').children[i].click();
 const tab=i=>$('#kitTabs34').children[i].click();
 const save=()=>JSON.parse(localStorage.getItem(SAVE));
 const room=i=>{
  life.home={x:0,z:16,heading:PI,rot:0,pitch:0};life.room=i;
  Object.assign(player,{x:0,y:i<0?floorAt(0,16):0,z:i<0?16:3.06});
  refreshScene()
 };
 const pair=()=>{
  click('kitConfirm34');assert(!dressing&&task?.kind==='change34');
  run(1.85);assert(!task)
 };
 run(.13);
 const start=loadOf();
 assert.equal(capacity,26);assert.deepEqual(carriedCoats34(),[0,3]);
 click('fold');assert(dressing);slot(2);
 assert(honey.visible&&wearing.coat===0&&$('#kitConfirm34').disabled,'undiscovered clothes');
 remember();assert.equal(save().look.coat,0,'preview saved');
 click('close');assert(jacket.visible&&!honey.visible);
 click('fold');slot(3);
 assert(linen34.visible&&!arms[0].cuff.visible&&arms[1].rolled34.visible);
 pair();assert.equal(wearing.coat,3);assert.equal(loadOf(),start+3);
 click('fold');slot(0);pair();assert.equal(loadOf(),start);
 room(0);
 click('fold');click('kitSearch34');
 assert.deepEqual(locker34(0),['金黄风衣']);assert(!searchLocker34());
 assert(honey.visible);pair();
 assert.equal(wearing.coat,2);assert.equal(loadOf(),start+3);
 assert(!locker34(0).length);
 kit34().wet[0]=71;
 click('fold');slot(0);click('kitStore34');
 assert.deepEqual(locker34(0),['野战夹克']);assert.equal(loadOf(),start);
 slot(0);click('kitStore34');
 assert.equal(loadOf(),start+3);assert.equal(kit34().wet[0],71);
 body34().rack={id:'hearth',coat:0,room:0};slot(0);
 assert($('#kitStore34').disabled&&$('#kitConfirm34').disabled);
 body34().rack=null;click('close');
 console.log('PASS shirt, preview isolation, search, wet garments, storage and drying lock');
 room(1);
 click('fold');click('kitSearch34');assert.deepEqual(locker34(1),['海蓝呢大衣']);
 changeQty('apple',capacity-loadOf());slot(1);
 assert($('#kitStore34').disabled&&!$('#kitConfirm34').disabled);
 pair();assert.equal(loadOf(),26);
 assert.deepEqual(locker34(1),['金黄风衣'],'overfull swap lost previous coat');
 room(2);click('fold');click('kitSearch34');
 assert.deepEqual(locker34(2),['胡萝卜小包']);
 assert($('#kitConfirm34').disabled);assert.equal(capacity,26);
 changeQty('apple',-getQty('apple'));slot(1);pair();assert.equal(capacity,16);
 room(3);click('fold');click('kitSearch34');assert.deepEqual(locker34(3),['栗红贝雷帽']);
 click('close');
 room(-1);click('fold');tab(2);slot(1);pair();
 assert.equal(wearing.scarf,1);assert.equal(loadOf(),start+3);
 click('fold');tab(3);slot(2);pair();assert.equal(capacity,8);
 click('fold');tab(3);slot(1);pair();assert.equal(capacity,16);
 remember();assert(restore());loadField31();
 assert.equal(capacity,16);assert.equal(wearing.coat,1);assert.deepEqual(locker34(1),['金黄风衣']);
 console.log('PASS different houses, occupied bags, safe swaps, scarf colors and reload');
 capture31('wardrobe test');
 const box=life.field31.cache;
 assert.equal(capacity,8);assert.equal(loadOf(),0);
 assert.equal(wearing.coat,1);assert.equal(wearing.scarf,1);assert.equal(wearing.hat,2);
 assert.deepEqual(carriedCoats34(),[1,3]);assert.equal(new Set(box.clothes).size,box.clothes.length);
 click('fold');assert(!dressing);
 // Leave only the spare coat behind on the first visit to a full equipment box.
 box.items={};life.field31.captive=null;syncCustody32();
 Object.assign(player,{x:box.x,z:box.z,y:floorAt(box.x,box.z)});
 changeQty('apple',16);
 assert(recover31()&&capacity===16);assert.deepEqual(box.clothes,['coat0']);
 assert(life.field31.cache===box&&wearing.hat===0);
 changeQty('apple',-16);assert(recover31()&&!life.field31.cache);
 assert.equal(loadOf(),3);assert(!recover31());
 const before=save();delete before.life.kit34;
 before.life.field31.disarmed=true;before.life.field31.cache={kit:true};
 localStorage.setItem(SAVE,JSON.stringify(before));
 assert(restore());kit34();
 assert(wearing.bag===2&&wearing.hat===2&&wearing.coat===1);
 assert.deepEqual(life.field31.cache.clothes.sort(),['bag1','hat0']);
 die32('test');newRun32();
 assert.deepEqual(wearing,defaults);assert.deepEqual(carriedCoats34(),[0,3]);
 assert.equal(capacity,26);assert.equal(spareLoad34(),0);assert(!locker34(1).length);
 console.log('PASS confiscation, partial reclamation, legacy disarmed migration and death')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(error=>{console.error(error);process.exitCode=1});
