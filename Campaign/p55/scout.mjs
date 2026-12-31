// Optional field actions. Only the campaign ledger survives a map rebuild.
const oak=0x875939,beam=0x513c30,brass=0xe7ad55,linen=0xffedbf,
  teal=0x367582,blue=0x558f9e,iron=0x37434c,red=0xbb4b31;
const own=(api,id)=>api.s.history.includes(id);
const smooth=t=>{t=Math.max(0,Math.min(t,1));return t*t*(3-2*t)};
function group(api,x,y,z,name){
  const g=new api.T.Group();
  g.name=name;g.position.set(x,y,z);api.root.add(g);return g;
}
function cutters(api,x,y,z){
  const g=group(api,x,y,z,'剪钳');
  for(const s of [-1,1]){
    api.box(s*.102,-.15,0,.059,.42,.076,iron,0,g).rotation.z=s*.42;
    api.box(s*.143,-.242,0,.088,.27,.096,red,0,g).rotation.z=s*.42;
    api.box(s*.058,.11,0,.086,.16,.092,iron,0,g).rotation.z=-s*.3;
    api.box(s*.058,.209,0,.07,.093,.092,iron,0,g).rotation.z=s*.58;
  }
  api.box(0,.029,0,.126,.105,.122,brass,0,g);
  return g;
}
function cloak(api,x,y,z){
  const g=group(api,x,y,z,'雨披');
  for(let i=0;i<5;i++){
    api.box(0,.16-i*.118,0,.46+.089*i,.145,.16,i===4?blue:teal,0,g);
  }
  for(const s of [-1,1]){
    api.box(s*.105,.285,0,.26,.156,.183,blue,0,g).rotation.z=-s*.44;
    api.box(s*.217,-.082,.083,.055,.504,.032,blue,0,g).rotation.z=s*.23;
  }
  api.box(0,-.046,.089,.029,.61,.018,linen,0,g);
  api.box(0,.124,.116,.091,.08,.039,brass,0,g);
  return g;
}

function chapel(api,map){
  const {box,wall,point,sign}=api;
  const empty=()=>!own(api,'pickCoat')&&!own(api,'pickWire');
  const racks=[],refresh=()=>racks.forEach(sync=>sync());
  const objective=map.objective;
  map.objective=()=>empty()&&Math.abs(api.p.x)<4.5&&api.p.z>=17
    ?'左架剪钳，右架雨披。可取一件，也可以直接去蓝布侧门。':objective();
  for(const wire of [true,false]){
    const id=wire?'pickWire':'pickCoat',x=wire?-4.95:4.95,z=14.95;
    const title=wire?'剪钳':'雨披',other=wire?'雨披':'剪钳';
    const use=wire?'剪开北村洗衣房的东门':'在北村洗衣房南檐接水';
    // Keep the centre, both lanes and the two direction posts clear.
    box(x,.47,z,1.52,.94,.78,oak);
    box(x,.95,z,1.63,.085,.87,beam);
    box(x,1.48,z-.26,1.47,1,.12,0xbd905c);
    for(const side of [-1,1])box(x+side*.625,.975,z-.19,.09,2,.11,beam);
    wall(x,z,1.63,.87,2);
    const prop=(wire?cutters:cloak)(api,x,1.49,z-.055);
    prop.visible=!own(api,id);
    const plate=sign(x,.59,z+.46,title+' · 二选一',1.37);
    const reserve=sign(x,.59,z+.46,'留给接应队',1.37);
    const sync=()=>{
      plate.visible=empty();
      reserve.visible=!empty()&&!own(api,id);
    };
    // Both racks refresh after a pick, including a skipped inspection.
    sync();
    point({id,x,z:z+1,r:1.65,label:'取'+title+' · '+use,
      when:empty,confirm:'带上'+title+'，可以'+use+'。背包只剩一格，'+other+'会留给接应队。确定取走？',
      async run(){
        if(!empty())return;
        await api.commit(id);
        api.sound(wire?'knock':'paper');
        const visible=api.hero.visible;
        api.hero.visible=false;
        await api.film({duration:1.55,frame(t){
          const a=smooth((t-.48)/1.07);
          prop.position.set(x+.12*a,1.49+.08*Math.sin(a*Math.PI)-.84*a,z-.055+.78*a);
          prop.rotation.z=-a*.26;
          api.shot([x+.46,1.83,z+1.46],[x,1.44,z],42);
          api.say('阿穗　“'+other+'给下一队留着。”');
        },finish(){api.hero.visible=visible;prop.visible=false;refresh();}});
        api.tell('带上了'+title+'。可以'+use+'。',5);
      }});
    racks.push(sync);
  }
}

function village(api,map){
  const {box,wall,point,sign,p}=api;
  const has=id=>own(api,id),open=()=>has('cutHatch')||has('helpHatch');
  const full=()=>has('helpHatch')||has('catchRain');
  const free=()=>!map.carrying(),receipt=api.s.known.includes('receipt');
  // The P5.5 overlay omits the single solid east panel, retaining its posts.
  // A 2.7 m gap clears a walker, but not the 3.22 m stretcher envelope.
  for(const [z,depth] of [[.825,7.65],[8.175,1.65]]){
    box(-1,.72,z,.32,1.44,depth,0xd4c39c);
    wall(-1,z,.32,depth,3);
  }
  for(const z of [4.6,7.4])box(-1,1.34,z,.34,2.68,.14,beam);
  box(-1,2.65,4.56,.41,.12,5.98,oak);
  // The outer rail is solid even with the panel shut. This also keeps a
  // traveller at the attendant's elbow out of the panel's sliding path.
  box(-.78,.16,3.15,.16,.15,2.7,beam);
  wall(-.8,3.15,.2,2.7,2.4);
  for(let i=0;i<11;i++){
    const x=-3.42+i*.674;
    box(x,x< -1?.055:.004,6,.644,.012,1.83,i%2?0xb08d63:0xc69d68);
  }
  const panel=group(api,-.78,0,6,'洗衣房东门');
  for(let i=-4;i<=4;i++)box(0,1.19,i*.295,.109,2.38,.28,i%2?teal:blue,0,panel);
  for(const y of [.32,2.09])box(0,y,0,.16,.145,2.72,oak,0,panel);
  box(0,1.17,.98,.205,.38,.072,brass,0,panel);
  const tie=group(api,-.85,1.22,7.22,'绞紧的铁丝');
  for(const s of [-1,1])box(0,0,0,.38,.048,.59,iron,0,tie).rotation.x=s*.35;
  const bar=wall(-.8,6,.2,2.7,2.4);
  const helper=api.npc(.27,1.62,0,0xa47750);
  wall(.27,1.62,.58,.58,1.52).cameraSoft=true;
  api.attendant=helper;
  const locked=sign(-1,2.99,6,'横巷 · 洗衣房东门',2.5);
  const through=sign(-1,2.99,6,'洗衣房 ↔ 车道',2.4);
  function syncDoor(){
    const opened=open();
    panel.position.z=opened?3.15:6;
    locked.visible=bar.enabled=tie.visible=!opened;
    through.visible=opened;
  }
  syncDoor();

  // One spare bottle. A player who filled it here can still ask for the
  // door to be unlocked without receiving another ration.
  const jug=group(api,-1,.94,9.63,'小水瓶');
  box(-1,.38,9.6,1.13,.76,.79,oak);
  box(-1,.78,9.6,1.22,.094,.87,beam);
  wall(-1,9.6,1.22,.87,1.08);
  box(0,.035,0,.205,.286,.184,teal,0,jug);
  box(0,.215,0,.095,.096,.088,brass,0,jug);
  box(0,.029,.095,.135,.106,.012,linen,0,jug);
  box(-1.81,3.96,9.45,2.21,.19,.26,teal);
  box(-1.77,2.89,9.5,.17,2.16,.174,blue);
  box(-1.625,1.84,9.53,.45,.14,.151,blue);
  const rainSign=sign(-1.55,2.19,9.63,has('pickCoat')?'雨槽 · 接水':'接水需雨披',1.74);
  const syncWater=()=>{jug.visible=rainSign.visible=!full()};
  syncWater();
  const canCatch=()=>free()&&has('pickCoat')&&!full()&&!(p.z<9&&p.x< -1);
  point({id:'catchRain',x:-1,z:9.84,r:2.22,label:'张开雨披接水 · 水＋1',when:canCatch,
    async run(){
      if(!canCatch())return;
      await api.commit('catchRain');
      api.sound('water');
      const visible=api.hero.visible;
      api.hero.visible=rainSign.visible=false;
      const sheet=group(api,-1.23,1.41,9.58,'接水布');
      box(0,0,0,.86,.042,.43,teal,0,sheet).rotation.z=-.48;
      for(const s of [-1,1])box(0,.05,s*.194,.86,.082,.047,blue,0,sheet).rotation.z=-.48;
      const stream=box(.23,-.19,.04,.03,.22,.03,0x90d5ed,0,sheet);
      const drip=box(-.18,.278,-.05,.034,.194,.034,0x90d5ed,0,sheet);
      await api.film({duration:1.8,frame(t){
        sheet.scale.z=.14+.86*smooth(t*3);
        drip.visible=t>.24&&t<1.59;stream.visible=t>.32&&t<1.68;
        api.shot([-.14,1.76,11.21],[-1.28,1.42,9.53],39);
        api.say('把雨披折成一道槽，正好能灌满小瓶。');
      },finish(){api.hero.visible=visible;api.root.remove(sheet);syncWater();}});
      api.tell('收好雨披，小瓶里多了一份水。');
    }});
  async function unlock(id){
    const help=id==='helpHatch',water=help&&!full();
    if(open()||!free()||!(help?receipt:has('pickWire')))return;
    await api.commit(id);
    const visible=api.hero.visible;
    api.hero.visible=false;locked.visible=false;
    api.sound(help?'knock':'gate');
    const side=p.x< -1?-1:1;
    const tool=help?null:cutters(api,-.85+side*.23,1.01,7.22);
    if(tool)tool.rotation.y=side*Math.PI/2;
    await api.film({duration:2.25,frame(t){
      if(tool){
        tool.visible=t<.86;
        tool.position.y=1.01-.19*(1-smooth(t/.37))-.4*smooth((t-.55)/.31);
        tool.rotation.x=.32*smooth((t-.27)/.28);
      }
      tie.visible=t<.55;
      panel.position.z=6-2.85*smooth((t-.8)/1.4);
      if(tool&&t<.86)api.shot([-.85+side*1.29,1.38,7.43],[-.85,1.12,7.22],43);
      else api.shot([-1+side*3.38,1.75,6.6],[-1,1.22,5.7],49);
      api.say(help?'值守人　“邮亭报过三个名字。走这边。”':'剪断铁丝。推到头，门就不会滑回来。');
    },finish(){if(tool)api.root.remove(tool);api.hero.visible=visible;syncDoor();syncWater();}});
    api.tell((water?'值守人还给了一小瓶水。':'')+'横巷通了。担架得从北边宽门过。',5);
  }
  point({id:'cutHatch',x:0,z:6.73,r:2.12,label:'用剪钳开东门 · 横穿洗衣房',
    when:()=>free()&&!open()&&has('pickWire'),
    confirm:receipt?'自己剪开铁丝？也可以到门旁出示核收联，请值守人开门并领一瓶水。':'剪开铁丝，推开洗衣房东门？',
    run:()=>unlock('cutHatch')});
  point({id:'helpHatch',x:0,z:5.22,r:2.12,
    label:()=>full()?'出示核收联，请人开门':'出示核收联 · 开门，水＋1',
    when:()=>free()&&!open()&&receipt,
    run:()=>unlock('helpHatch')});
  point({id:'inspectHatch',x:0,z:6,r:2.12,label:'看门上缠的铁丝',
    when:()=>free()&&!open()&&!receipt&&!has('pickWire'),
    run:()=>api.tell('值守人　“没带剪钳？邮亭核收过三个人的名字，我就能给你开门。也能从南面绕过去。”',6)});
  // Coming from the east, the old approach was a 35 cm strip against
  // the rack. Keep its original handler and offer the inner crossbar.
  const rack=api.points?.find(a=>a.id==='rack');
  const outside=rack&&{label:rack.label,z:rack.z};
  const cord=group(api,-6,0,7.82,'晾架拉绳');
  box(0,.536,.55,.036,.036,1.41,linen,0,cord).rotation.x=-.66;
  box(0,.108,0,.45,.076,.081,teal,0,cord);
  const update=map.update,objective=map.objective;
  const inside=()=>open()&&rack?.when()&&p.x< -1.35&&p.x> -8.6&&p.z>3&&p.z<8.6;
  map.objective=()=>!api.d.ticket&&!api.d.ruts&&open()&&free()&&p.x>=-.6&&p.x<2&&p.z>=2&&p.z<8?'踩着浅色横板进洗衣房，或沿车道往北查车印':inside()?'在担架后面扶稳晾架，再接过横杆。':objective();
  map.update=(dt,t)=>{
    update(dt,t);
    helper.userData.walk(0,0,0,t);
    cord.visible=!!(open()&&rack?.when());
    if(inside()){
      rack.z=7.82;rack.label='拉绳，从里面撑起晾架';
      api.mark(-6,rack.z,'晾架内侧');
    }else if(rack&&rack.z!==outside.z)Object.assign(rack,outside);
    if(canCatch()&&p.z>=9&&Math.hypot(p.x+1,p.z-10.55)<5)
      api.mark(-1,10.55,'雨披 · 接水');
    else if(free()&&!open()&&(receipt||has('pickWire'))&&Math.hypot(p.x+1,p.z-6)<4.2)
      api.mark(-1,6,receipt?'核收联 · 开门':'剪钳 · 开门');
  };
}

export function scout(api,map){
  if(api.s.chapter==='c1')chapel(api,map);
  if(api.s.chapter==='c2')village(api,map);
  return map;
}
