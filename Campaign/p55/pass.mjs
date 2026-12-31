// The two original routes still own their preparation and final hand-offs.
// The narrow passage connects the far sides of the culvert and the checkpoint.
const Z=-13.8, end=3.55, rail=1.48, gate=2.72;
const {abs,min,max}=Math;
const iron=0x404a4a, gold=0xffbd44, chalk=0xffe8b2, wood=0x70452e, green=0x386e65;

function works(api,ground,dark){
  const {T,root,box,wall,sign}=api;
  const barriers=[],signs=[],handles=[],banks=[];
  // Sample each tread on the same grade as the actor, including the change
  // in slope near the summit. The light patch follows this surface too.
  const path=[],colors=[],indices=[];
  for(let i=0;i<24;i++){
    const color=new T.Color([0xac8158,0xbb9163,0x96704e][i%3]);
    const start=path.length/3;
    for(const offset of [-1.44,-.2,1.44])for(const edge of [.008,.292]){
      const x=-3.6+.3*i+edge,z=Z+offset;
      path.push(x,ground(x,z)+.032,z);colors.push(color.r,color.g,color.b);
    }
    for(const k of [start,start+2])indices.push(k,k+2,k+1,k+1,k+2,k+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(path,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const deck=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));
  deck.name='pass-deck';deck.receiveShadow=true;root.add(deck);
  for(const side of [-1,1]){
    // Retaining walls line the rock cut. Keep the sightline along its length open.
    const bank=new T.Group();root.add(bank);
    const solid=api.walls.find(w=>w.x===0&&w.w===5.72&&Math.sign(w.z-Z)===side);
    if(solid){
      // A second, recessed camera stop stays inside the same solid cliff.
      // Only the near bank can be cut away, never the one in front of the player.
      wall(0,Z+side*2.85,5.72,.1,solid.height);
      banks.push({bank,solid,side});
    }
    for(let i=0;i<7;i++){
      const x=(i-3)*.8,z=Z+side*2.94,h=2.4+.48*((i+side+2)%3);
      box(x,ground(x,z)+h*.5-.45,z,.82,h,2.66,[0x68756c,0x7c8474,0x576a63][i%3],0,bank);
      box(x,ground(x,z)+h-.45,z,.8,.14,2.69,0x958e76,0,bank);
      box(x,ground(x,Z)+.46,Z+side*rail,.91,.14,.13,wood,0,bank).rotation.z=.48;
      if(dark&&side===-1)
        box(x,ground(x,Z)+.77,Z-rail,.91,.94,.07,green,0,bank).rotation.z=.48;
    }
    const x=side*gate,y=ground(x,Z);
    for(const edge of [-1,1]){
      const z=Z+edge*rail;
      box(x,y+1.38,z,.22,3.22,.22,wood);
      box(x,y+1.6,z,.24,.17,.24,gold);
    }
    box(x,y+2.9,Z,.23,.22,3.35,iron);
    const arm=new T.Group();arm.position.set(x,y,Z);root.add(arm);
    for(const h of [.42,1.12])box(0,h,0,.16,.18,2.94,wood,0,arm);
    for(let i=-3;i<=3;i++){
      box(0,.78,.42*i,.13,1.52,.18,iron,0,arm);
      box(0,1.17,.42*i,.18,.15,.19,i%2?gold:chalk,0,arm);
    }
    barriers.push({arm,block:wall(x,Z,.18,3.2,y+1.64)});
    const sx=side*end,sy=ground(sx,Z-1),sz=Z-1.05;
    box(sx,sy+.53,sz,.45,1.16,.35,green);
    box(sx,sy+1.1,sz,.56,.1,.46,iron);
    handles.push(box(sx,sy+.92,sz+.25,.09,.42,.1,gold));
    wall(sx,sz,.45,.35,sy+1.16);
    signs.push(sign(x,y+2.47,Z,side<0?'横栈 · 通山脊':'横栈 · 通低涵',2.7));
  }
  // A floodlight above the cut. Its footprint is the entire exposed span.
  const h=ground(0,Z)+5.2;
  box(0,h-1.92,Z-1.91,.24,4.34,.24,wood);
  box(0,h-.49,Z-1.32,.14,1.57,.13,iron).rotation.x=.78;
  box(0,h+.16,Z-1.1,.18,.2,1.9,iron);
  box(0,h,Z-.36,.91,.42,.72,iron);
  const glass=box(0,h-.21,Z-.36,.74,.09,.59,chalk);
  const pool=geo.clone();pool.setDrawRange(3*12,18*12);
  const light=new T.Mesh(pool,new T.MeshBasicMaterial({color:0xffd071,transparent:true,opacity:.57,depthWrite:false}));
  light.position.y=.012;light.name='pass-pool';root.add(light);
  const beam=new T.BufferGeometry(),corners=[0,h-.21,Z-.36];
  for(const [x,z] of [[-gate,Z-1.43],[gate,Z-1.43],[gate,Z+1.43],[-gate,Z+1.43]])
    corners.push(x,ground(x,z)+.04,z);
  beam.setAttribute('position',new T.Float32BufferAttribute(corners,3));
  beam.setIndex([0,1,2,0,2,3,0,3,4,0,4,1]);
  const cone=new T.Mesh(beam,
    new T.MeshBasicMaterial({color:0xffdb7b,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}));
  root.add(cone);
  function draw(open,lit){
    for(const {arm,block} of barriers)arm.visible=block.enabled=!open;
    for(const {solid} of banks)solid.cameraSoft=open&&abs(api.p.x)<gate&&abs(api.p.z-Z)<1.5;
    handles.forEach((handle,i)=>handle.rotation.x=open&&(i?api.d.wire:api.d.grate)?2.25:.48);
    signs.forEach((s,i)=>s.visible=!open&&abs(api.p.x)>3.1&&((api.p.x>0)===!!i));
    cone.visible=light.visible=glass.visible=lit;
  }
  function frame(eye){
    for(const {bank,solid,side} of banks)bank.visible=!eye||!solid.cameraSoft||side*(eye.z-Z)<1.3;
  }
  return {draw,frame};
}

export function pass(api,map){
  const {s,d,p,local,point,sound,tell}=api;
  const cutters=s.history.includes('pickWire'),coat=s.history.includes('pickCoat');
  const dark=s.history.includes('dark'),radio=s.history.includes('radio');
  const {draw,frame}=works(api,map.ground,dark);
  const near=()=>abs(p.z-Z)<1.5&&abs(p.x)<4.51;
  const hidden=()=>api.isLow()&&(coat||dark);
  const openLabel=cutters?'用剪钳剪开横栈闸锁，断开灯线':coat?'用雨披裹住铁链，静静开闸':'砸开横栈闸锁，会引来巡灯';
  for(const side of [-1,1]){
    const x=side*end;
    point({id:side<0?'passWest':'passEast',x,z:Z,r:1.24,label:openLabel,
      when:()=>!local.from&&!!(side<0?d.grate:d.wire),
      run(){
        local.from=side;
        if(!cutters&&!coat)local.alarm=3;
        sound(cutters?'knock':coat?'paper':'gate');
        tell(cutters?'灯灭了。穿过横栈，到对面的黄柄检修箱。':
          (coat||dark)?'贴着护栏蹲行避灯。对面的黄柄箱能改道。':'闸响了。先等木板上的灯光熄灭，再去对面的检修箱。',5);
      }});
    point({id:side<0?'relayGrate':'relayWire',x,z:Z,r:1.24,
      when:()=>local.from===-side&&!(side<0?d.grate:d.wire),
      label:side<0?'转动副绞盘，吊起低涵木栅':'取备用线盘，接上南端引线',
      run(){
        if(side<0)api.relayGrate();else api.relayWire();
        sound(side<0?'gate':'paper');
        tell(side<0?'木栅吊起来了。往西南走两步，抽开检修门闩。':'引线接上了。绕过树桩，到黄布旁接北端。',5);
      }});
  }
  const original=map.objective,update=map.update;
  function route(){
    if(!near())return null;
    const from=local.from;
    if(!from)return [p.x<0?-end:end,'横栈闸锁',openLabel];
    if(abs(p.x)<gate||from*p.x>0&&!(from<0?d.wire:d.grate))
      return [-from*end,'检修箱',from<0?'向东穿过横栈，到黄柄箱接线':'向西穿过横栈，到黄柄箱开栅'];
    if(p.x<0&&!d.grate)return [-end,'副绞盘','用黄柄绞盘吊起木栅，给担架让路'];
    if(p.x>0&&!d.wire)return [end,'备用线盘','打开黄柄箱，取备用引线'];
    return null;
  }
  return {...map,frame,
    validateExtras(){
      const ranges={alarm:3,exposure:1,rest:4};
      return Object.entries(local).every(([k,v])=>k==='from'?v===-1||v===1:
        Object.hasOwn(ranges,k)&&Number.isFinite(v)&&v>=0&&v<=ranges[k])&&
        (!Object.keys(local).length||!!(local.from===-1?d.grate:local.from===1&&d.wire));
    },
    objective(){
      const guide=route();if(guide)return guide[2];
      if(!local.from&&abs(p.z-Z)<2.35){
        if(p.x<0&&d.gate)return '向北接人，或往东到横栈改走山脊';
        if(p.x>0&&d.splice)return '向北接电话，或往西到横栈改走低涵';
      }
      return original();
    },
    update(dt,t){
      update(dt,t);
      const guide=route();if(guide)api.mark(guide[0],Z,guide[1]);
      const heat=min(3,api.hits()),duration=2.6+heat*.65,phase=t%9;
      if(dt&&local.from){
        for(const k of ['alarm','rest'])if(local[k])local[k]=max(0,local[k]-dt);
      }
      const cut=!!local.from&&cutters,lit=!cut&&(phase<duration||!!local.alarm);
      draw(!!local.from,lit);
      if(!local.from)return;
      const danger=near()&&abs(p.x)<gate&&lit&&!hidden();
      if(dt){
        const gain=api.motion()==='run'?2:1;
        local.exposure=max(0,(local.exposure||0)+dt*(danger&&!local.rest?gain:-3));
        if(local.exposure>=.91-heat*.095){
          local.rest=4;local.exposure=0;
          api.hit();tell('木板上溅起碎屑！快退到闸外。',2.5);
        }
      }
      if(!near()||cut||local.from*p.x<=-gate)return;
      const seconds=Math.ceil(lit?max(local.alarm||0,duration-phase):9-phase);
      const clock=radio?'电台 · '+seconds+' 秒后'+(lit?'熄灯':'亮灯')+'　':'';
      const shelter=coat?'雨披':dark?'队伍的遮网':'';
      api.warn(clock+(hidden()?shelter+'遮住了身影':danger?(shelter?'灯照过来，立刻蹲下！':'灯照过来，快出闸！'):
        lit?(shelter?'蹲下避灯':'等灯灭了再走'):heat?'巡灯加密，趁暗穿过':'灯灭了，快过横栈'));
    }
  };
}
