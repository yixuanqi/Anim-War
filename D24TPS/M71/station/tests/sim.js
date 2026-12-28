if(medArgs.has('check'))setTimeout(()=>{
 const qa={passed:[],failures:[],views:[],timing:[]},check=(name,test,obs)=>{if(test)qa.passed.push(name);else qa.failures.push({name,obs})};
 const F=()=>{inputSX('KeyF');inputSX('KeyF',false)},advance=n=>{while(n-->0)stepSX()},walk=(n,k='KeyW')=>{inputSX(k);advance(n);inputSX(k,false)};
 const gate=()=>traceSX(V(medX,1.4,medZ+4.4),V(medX,1.4,medZ+2.2)).id;
 const click=a=>sxPanel.querySelector('[data-page="'+a+'"]').click();
 try{
  sxMute=true;
  check('isolated_record',SX_KEY.startsWith('animwar.lab.fieldcare.')&&SX_KEY.endsWith('.qa'),SX_KEY);
  check('gsap_version',gsap.version==='3.15.1',gsap.version);
  check('home_visible',sxPage==='start'&&!sxPanel.hidden);
  for(let i=0;i<5;i++){
   medCam=i;
   const v={name:medAngles[i][0]};
   for(let key of ['A','B']){
    click(key==='B'?'tent':'bare');
    let {calls,triangles}=renderer.info.render;
    v[key]={calls,triangles};
    check('visible_'+key+i,medRoot.visible===(key==='B')&&calls>0&&triangles>0)
   }
   qa.views.push(v);
  }
  const bounds=new T.Box3();
  medRoot.updateMatrixWorld(true);
  let meshTris=0;
  medRoot.traverse(o=>{
   if(o.isMesh&&o.material===landscapeMat){
    let g=o.geometry;meshTris+=g.index.count/3;
    for(let t=0;t<g.attributes.position.count;t++)bounds.expandByPoint(V().fromBufferAttribute(g.attributes.position,t).applyMatrix4(o.matrixWorld))
   }
  });
  qa.extent=[bounds.min.toArray(),bounds.max.toArray()];
  check('render_triangles',meshTris===medManifest.tris,meshTris);
  // Includes the flag tip at x = 3.985 + .159 + 8*.205 + .108, above the wall.
  const expected=[-4.748,-.0055,-3.7475,5.892,6.045,4.468];
  check('assembled_station_envelope',qa.extent.flat().every((n,i)=>Math.abs(n-[medX,medY,medZ][i%3]-expected[i])<.021),qa.extent);
  const groundTruth=__SCULTA_BOUNDS__,badParts=[];
  qa.partsChecked=0;
  for(let [model,parts] of Object.entries(groundTruth))for(let [id,reference] of Object.entries(parts)){
   let observed=medKit.observed?.[model]?.[id];qa.partsChecked++;
   if(!observed||reference.some((n,i)=>Math.abs(n-observed[i])>.0001))badParts.push([model,id,reference,observed])
  }
  check('sculta_vs_threejs_part_bounds',!badParts.length&&qa.partsChecked>0,[badParts.length,badParts.slice(0,2)]);
  click('visit');check('visit_start',sx.med.visit&&!sxPage&&medNear()?.[0]==='flap',medNear());
  check('visit_no_save',!saveSX());
  const guardView=()=>seeSX({...sx.units[0],x:medX,z:medZ+1.6,yaw:0,mode:'search'},sx.player);
  check('closed_blocks_soldier',guardView()===0,guardView());
  check('closed_sight',gate()==='aid_flap',gate());
  walk(31);check('closed_walk',sx.player.z>medZ+3.34&&sx.player.z<medZ+4.47,sx.player.z);
  medGo(0);F();advance(11);let mid=sx.med.flap;
  check('flap_intermediate',mid>0&&mid<1,mid);medKey('KeyJ');check('lock_during_motion',sx.med.on);
  panelSX('pause');advance(19);check('pause_freezes_gsap',sx.med.flap===mid);panelSX('');advance(28);
  check('open_sight',!gate()&&sx.med.flap===1,gate());
  check('open_reveals_player',guardView()>0,guardView());
  walk(21);check('no_closing_on_actor',medNear()?.[0]!=='flap'&&Math.abs(sx.player.z-medZ-3.19)<.52,[sx.player.z,medNear()]);
  walk(40);check('walk_to_chest',medNear()?.[0]==='lid',[sx.player.z,medNear()]);
  F();advance(10);medView();medRoot.updateMatrixWorld(true);
  const hinge=medJoints.lid.getWorldPosition(V());
  check('lid_pivot',hinge.distanceTo(V(medX-.911,1.395,medZ-2.537))<.0001&&medJoints.lid.rotation.x<0,hinge);
  advance(17);check('lid_opens',sx.med.lid===1&&medNear()?.[0]==='supply',medNear());
  const init=sx.bag.roll;
  F();advance(12);walk(4,'KeyS');check('movement_cancels_pickup',!medJob&&!sx.med.taken&&sx.bag.roll===init);
  medGo(1);F();advance(10);sx.player.hp--;advance(2);check('damage_cancels_pickup',!medJob&&!sx.med.taken&&sx.bag.roll===init);
  F();advance(31);check('no_early_award',!!medJob&&!sx.med.taken&&sx.bag.roll===init);
  F();advance(16);medView();check('one_roll',sx.med.taken&&sx.bag.roll===init+1&&!medJoints.rolls.visible);
  check('independent_gauze',!sx.bag.gauze&&!sx.bag.clean&&!sx.bag.readTag);
  F();advance(25);check('lid_closes',sx.med.lid===0);F();advance(25);check('no_respawn',sx.bag.roll===init+1&&medNear()?.[0]==='lid');
  medGo(2);F();check('cot_label_only',sx.med.card&&!sx.bag.readTag&&sx.story.some(t=>t.includes('空担架')),medNear());
  medGo(3);F();advance(22);medView();check('extinguish',sx.med.lamp===0&&!medJoints.wick.visible,medNear());F();advance(22);check('relight',sx.med.lamp===1);
  medGo(0);F();advance(31);check('flap_reclose',sx.med.flap===0&&gate()==='aid_flap');
  medKey('KeyJ');check('A_no_volumes',!sx.med.on&&!gate()&&!transientSX.some(t=>t.id.startsWith('aid_')));
  walk(21);medKey('KeyJ');check('safe_switch',!sx.med.on);
  medGo(0);medKey('KeyJ');check('B_retains_taken',sx.med.on&&sx.med.taken&&sx.bag.roll===init+1);
  medGo(1);const path=routeSX(sx.player,medX+.78,medZ-4.33);
  check('rear_exit_path',Math.hypot(path[0][0]-medX-.78,path[0][1]-medZ+4.33)<.5&&path.length<26,[path.length,path[0]]);
  check('side_window_open',!traceSX(V(medX+3.79,1.83,medZ+.7),V(medX+5,1.83,medZ+.7)).id);
  check('side_sill_blocks',traceSX(V(medX+3.79,.81,medZ+.7),V(medX+5,.81,medZ+.7)).id==='aid_sill');
  for(let on of [false,true]){
   medSwitch(on);medNew(true);medGo(4);advance(12125);
   let events=sxLog.filter(e=>['doorOff','patientLift','patientSafe','depart','yardExit'].includes(e.type)).map(e=>[e.type,e.tick]);
   qa.timing.push({on:sx.med.on,events,bags:sx.truck.loaded,truck:sx.truck.phase,door:sx.door.phase});
   check('lift_'+on,sx.med.on===on&&sx.door.phase==='bed'&&events.length===5,events);
   check('cargo_'+on,sx.truck.loaded===12&&sx.truck.phase==='gone',sx.truck.loaded);
   check('tour_safe_'+on,!dangerSX()&&sx.player.hp===52,sx.player.hp)
  }
  check('A_B_event_ticks_equal',JSON.stringify(qa.timing[0].events)===JSON.stringify(qa.timing[1].events));
  medHome();click('new');
  check('original_spawn',!sx.med.visit&&sx.player.z===34&&sx.player.stance===2&&!sxPage);
  let saved=saveSX(),r=readSX();
  check('new_record_roundtrip',saved&&r?.d.med.on&&r.d.player.z===34,sxLoadError);
  let p=sx.player;Object.assign(p,{x:11.5,z:3,stance:0,prone:0,view:1.57,yaw:1.57});advance(37);
  check('detection_live',sx.units.some(e=>e.heat>.08||e.mode!=='duty')||p.hp<52,sx.units.map(e=>[e.mode,e.heat]));
  medHome();click('load');check('restore_isolated',sx.player.z===34&&!sx.med.visit&&sx.med.on);
  medJump(sx,0);Object.assign(sx.units[0],{x:medX+.95,z:medZ+4.84});
  F();
  check('flap_noise_in_infiltration',sxLog.some(e=>e.type==='hear'&&e.detail.what==='rummage'),sxLog.at(-1));
  check('no_save_mid_action',!saveSX()&&medJob?.id==='flap');
  medHome();click('bare');click('visit');
  check('A_can_walk_through',!sx.med.on&&!medNear()&&gate()==='');
  walk(64);check('A_walk_original_grass',sx.player.z<medZ,sx.player.z);
  medHome()
 }catch(error){qa.failures.push({name:'exception',obs:String(error),stack:error.stack?.slice(0,420)})}
 window.stationQA=qa;console.log('AW_TEST '+JSON.stringify(qa));
 document.title='END '+qa.passed.length+' passed, '+qa.failures.length+' failed';
},180)
