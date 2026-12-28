// Run with --source or --release --file=dist/index.html.
'use strict';
const {context,code}=require('./p3test.cjs');
async function check(){
 for(let i=0;!readied&&i<180;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied,'boot '+$('#loading span').textContent);
 const run=n=>{for(let i=0;i<n*fps;i++)game(last+1000/fps)};
 const place=(x,z,a=0)=>{
  still();Object.assign(player,{x,z,y:floorAt(x,z),heading:a+PI});
  hero.position.set(x,player.y,z);hero.rotation.y=player.heading;
  rig.rot=rig.targetRot=a;rig.pitch=rig.targetPitch=z< -155?-.15:.1;followView(0,true)
 };
 const tap=(x,z,n=false)=>$('#map').onclick({clientX:(601+x*5.68)*120/1024,clientY:((n?1372:683)+z*5.68)*120/1024});
 const reload=()=>{remember();assert(restore());loadField31();refreshScene()};
 for(const e of front31.ai.units){e.hp=0;e.mode='down'}
 assert.equal(intelCount35(),0);
 openIntel35();
 assert(book33&&guideUp&&$('#folio33').innerHTML.includes('给家里的信'));
 closeGuide();
 assert(learn35('letter')&&!learn35('letter')&&!learn35('imaginary'));
 assert(intelCount35()===1&&reportedSites35().some(p=>p.rumour&&p.report==='westBridge'));
 openIntel35();
 $('[data-clue="letter"]').click();
 assert(!book33&&guideUp&&$('#note33').textContent.includes('听闻'));
 $('#setPin33').click();
 const m=skills33().map;
 assert(m.goal&&!m.goal.known&&!m.points.length);
 $('#turn35').click();
 assert.equal($('#atlasTitle33').textContent,'北坡地图');
 $('#stamps33').children[0].click();tap(-34,-174,true);
 assert(m.pins.some(p=>p.x===-34&&p.z===-174));
 $('#turn35').click();assert.equal($('#atlasTitle33').textContent,'行军地图');
 closeGuide();
 console.log('PASS opening letter, journal, hearsay, north/south sheets, destination and stamp');
 life.time=13;
 for(const [id,x,z] of [['westBridge',-29,river(-29)+6],['west',-38,-139],['road',0,-139],['drain',37,-139],['flag',-2.85,-168]]){
  place(x,z);toggleSurvey33();run(.15);
  const pick=survey33.list.find(p=>scoutKey35(p)===id);
  assert(pick,'cannot see '+id+' among '+survey33.list.map(p=>p.id));
  survey33.choice=pick.id;
  run(1.36);assert(known35(id),id);endSurvey33()
 }
 assert(!m.points.length&&!skills33().cart);
 assert(!m.goal||!m.goal.rumour35&&m.goal.x===-29);
 assert(reportedSites35().filter(p=>!p.rumour).length>=4);
 learn35('chapel');learn35('order');
 openChart33();assert.equal($('#atlasTitle33').textContent,'北坡地图');
 atlas33.locate('drain');assert($('#note33').textContent.includes('已确认'));
 closeGuide();
 console.log('PASS Q observation confirms all three approaches and flag without granting cartography experience');
 place(1,4);recordPoint33({id:'post0',kind:'post',x:7,z:-30,label:'狼兵出没'});life.time+=6;
 openChart33();tap(7,-30);assert($('#note33').textContent.includes('过时'));
 closeGuide();
 openIntel35();assert($('#folio33').innerHTML.includes('已过时'));
 $('[data-clue="post0"]').click();assert($('#note33').textContent.includes('过时'));
 closeGuide();
 capture31('saved dispatches');assert(!skills33().map&&known35('chapel'));
 learn35('barn');reload();
 assert(known35('barn')&&known35('westBridge'));
 assert(life.field31.cache.chart.captures.length===1);
 assert(life.field31.cache.chart.roster35&&known35('order'));
 const cache=life.field31.cache;
 place(cache.x,cache.z);life.field31.captive=null;syncCustody32();
 assert(recover31()&&skills33().map.roster35&&skills33().map.pins.some(p=>p.z===-174));
 const count=intelCount35();reload();assert.equal(intelCount35(),count);
 die32('test');newRun32();
 assert.equal(intelCount35(),0);assert(!skills33().map.pins.length);
 console.log('PASS dated sightings, confiscation, retained clues, route recovery and death')
}
const api=context();
Function(...Object.keys(api),code+'\nreturn ('+check.toString()+')()')(...Object.values(api))
 .catch(e=>{console.error(e);process.exitCode=1});
