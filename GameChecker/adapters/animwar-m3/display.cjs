'use strict';
// Convert the game-specific data into layer rasters, tracks and annotations.
module.exports=function display({map,paths,vision,rise,side,edges}){
  const fixed=!!rise.reference,original='原版 '+(rise.reference||rise).version;
  const version=fixed?'修复候选':original;
  const parts={land:'陆地',ford:'浅滩下层',stone:'石桥',timber:'木桥',KeyS:'S',KeyW:'W',KeyD:'D',KeyA:'A',
    ArrowLeft:'←',ArrowRight:'→',KeyF:'F',wall:'实墙',board:'告示牌',crate:'货箱',rail:'栏杆',
    table:'桌子',post:'立柱',sill:'窗台',bankRock:'岸石',phantom:'虚假阻挡',jam:'封死退路',
    duty:'当班',contact:'确认',notice:'起疑',search:'搜索',hear:'听见',see:'目击',glimpse:'瞥见',
    report:'传令',east24:'东岗',check24:'查验员',confirm:'确认',lost:'丢失',shot:'开火',interrupted:'传令中断',resume:'返岗'};
  const tr=v=>parts[v]||v||'无';
  const fmt=v=>v.toFixed(2);
  const xy=f=>fmt(f.x)+'，'+fmt(f.z);
  const pct=v=>Math.round(v*100)+'%';
  const policy={pass:'应通行',deny:'禁止穿越',oneway:'只出不进'};
  const phaseNames={open:'桥面完好',warning:'断桥预警',broken:'桥面已断'};
  const point=(step,text)=>({step,text});
  function track(c,domain,ref){
    const vision=domain==='vision';
    const bad=c.checks.filter(r=>!r.ok),injected=c.kind==='injected';
    const jumps=[],first=c.frames[0],last=c.frames.at(-1);
    const label=vision?'感知':policy[c.policy]||'对照';
    const status=injected?'注入命中':bad.length?'失败':'通过';
    let focus=bad[0]?.step??c.turn?.[0]??c.frames.find(f=>f.events?.some(e=>e.startsWith('confirm:')))?.step??last.step;
    const title=c.title;
    if(c.id==='east-loss')focus=137;
    if(c.id==='sign-rise')focus=82;
    if(c.id==='corner')focus=12;
    if(c.id==='ally')focus=c.frames.find(f=>f.ally&&!f.cool&&f.mode==='contact')?.step??focus;
    const frames=c.frames.map((f,i)=>{
      const other=ref?.frames[i],metrics=[];
      const eventNames=(f.events||[]).map(e=>e.split(/[:→]/).map(tr).join(' · '));
      if(vision){
        if(eventNames.length)jumps.push(point(f.step,eventNames.join(' / ')));
        if(c.id==='east-loss'&&f.step===54)jumps.push(point(f.step,'双线遮挡'));
        const block=b=>b==='stone'?'石墙':b?tr(b):'通';
        metrics.push(['观察者',tr(c.observer)+' · '+f.job],['距离 / 夹角',fmt(f.distance)+' m / '+fmt(f.angle)+'°'],
          ['头线 / 胸线',f.blocked.map(block).join(' / ')],['警觉 / 状态',pct(f.heat)+' · '+tr(f.mode)],
          ['信息来源',tr(f.source)+(f.sender?' · '+tr(f.sender):'')],['记忆剩余',f.ttl==null?'—':fmt(f.ttl)+' s'],
          ['开火条件',f.hold],['声音',f.noise||'—']);
        if(f.peer)metrics.push(['另一名警卫',tr(f.peer.mode)+' · '+pct(f.peer.heat)]);
        if(f.msgTTL!=null)metrics.push(['传令时限',fmt(f.msgTTL)+' s']);
      }else{
        const prev=c.frames[i-1];
        if(!prev||prev.stage!==f.stage)jumps.push(point(f.step,f.stage));
        metrics.push(['当前位置',xy(f)],['所在层',tr(f.layer)],['输入',tr(f.input)],['身体重叠',tr(f.blocked)]);
        if(f.prone!=null)metrics.push(['趴下进度',pct(f.prone)]);
        if(f.top!=null)metrics.push(['身体顶部',fmt(f.top)+' m']);
        if(f.ahead!=null)metrics.push(['移动方向前方',tr(f.ahead)]);
        if(f.height!=null)metrics.push(['脚下高度',fmt(f.height)+' m'+(f.wet?' · 涉水':'')]);
        if(other)metrics.push([ref.version+' 坐标',xy(other)],[ref.version+' 重叠',tr(other.blocked)]);
      }
      return {step:f.step,x:f.x,z:f.z,layer:f.layer==='ford'?1:0,yaw:vision?undefined:f.yaw,
        metrics,stage:vision?eventNames.join(' / ')||tr(f.mode):f.stage,
        alert:vision?!f.visible:!!f.blocked,ghost:other&&[other.x,other.z],
        eye:vision?[f.ex,f.ez,f.yaw,f.visible]:null,
        peer:f.peer&&[f.peer.x,f.peer.z,f.peer.yaw,f.peer.blocked.filter(v=>!v).length],
        point:f.fx==null?null:[f.fx,f.fz]};
    });
    for(const r of bad)jumps.push(point(r.step,'异常 · '+r.id));
    if(c.id==='sign-rise')jumps.push(point(32,'原版嵌入'),point(82,'后退结束'),point(99,'原版脱困'));
    if(c.id==='corner')jumps.push(point(12,'B 版嵌入'));
    let note=c.scenario;
    if(c.scenario==='sign'){
      const dz=r=>r.frames[81].z-r.frames[51].z;
      note='按 S 退 30 步，'+(ref?'原版 '+fmt(dz(ref))+' m，':'')+version+' '+fmt(dz(c))+' m。';
      if(c.id==='sign-rise')note+='起身时原版只检查当下高度，先钻入告示牌下，再被牌面卡住。';
    }
    if(c.id==='east-loss')note='东岗第 66 步失去视野，查验员第 110 步确认目标，137 步传话。东岗搜索报告点，未隔墙直接目击。';
    if(injected)note=bad[0].message+'。该异常只发生在故障注入样本。';
    return {id:c.id,title,status,label,domain,phase:c.phase||'open',frames,jumps:jumps.sort((a,b)=>a.step-b.step),
      focus,note,ref:ref?.version,steps:last.step,origin:[first.x,first.z],bad:bad.map(r=>r.id)};
  }
  const pathsFor=k=>paths.cases.filter(c=>c.kind===k).map(c=>track(c,'route'));
  const sightFor=k=>vision.cases.filter(c=>c.kind===k).map(c=>track(c,'vision'));
  const route=pathsFor('current'),sight=sightFor('current');
  sight.unshift(...sight.splice(sight.findIndex(t=>t.id==='east-loss'),1));
  const riseSet=rise.cases.map((c,i)=>track(c,'rise',fixed?{...rise.reference.cases[i],version:original}:null));
  const [old,now]=map.corners;
  riseSet.push(track({...now,id:'corner',title:'秤房 · 趴下转向',scenario:'旧 B 版在第 12 步嵌入桌沿。第 31 步统一视角，B 后退 '+fmt(old.dist)+' m，'+version+' 后退 '+fmt(now.dist)+' m。',checks:[]},'rise',old));
  const notes=[];
  for(const q of map.phases[0].disconnected){
    let text='普通步行未连通，缺少通行设计依据。';
    if(q.x===-18.5&&q.z===-3)text='柴房内部。网格未模拟翻窗，已用 F 实走往返。';
    if(q.x===-40.5&&q.z===-32){
      const d=Math.max(...map.pocket.map(r=>r.distance));
      text='西桥南端石块与护栏之间。人工放置两点，各试 16 个方向，最大位移 '+fmt(d)+' m。未证明能从正常路线进入，保留复核。';
    }
    notes.push({x:q.x,z:q.z,title:q.count+' 格未连通',text});
  }
  for(const f of paths.review)notes.push({...f,text:f.reason});
  const overlap=s=>s.summary.filter(r=>r.first).length;
  const lines=s=>overlap(s)+' 组重叠，'+s.stuck+' 组后退为零';
  const groups=[
    {name:'卡墙复现',key:'rise',tracks:riseSet,text:'36 组侧移接近告示牌。'+(fixed?'原版 '+lines(side.reference)+'。':'')+version+' '+lines(side)+'。'},
    {name:'实走通路',key:'route',tracks:route,text:'各场景从指定起点开始，记录按键、层级、碰撞和脱离。'+edges.rows.length+' 组有效墙面另测，'+edges.skipped.length+' 组因越界、高度或起点占用排除。'},
    {name:'AI 感知',key:'vision',tracks:sight,text:'前 5 组为桥口完整模拟，其余为受控感知。头胸两线只说明几何遮挡，朝向、职责、持续时间与枪线单独判断。'},
    {name:'故障注入',key:'fault',tracks:[...pathsFor('injected'),...sightFor('injected')],text:'只在隔离场景中制造故障，列出的命中不计入真实历史问题。'}
  ];
  return {version,browser:map.browser,groups,notes,phaseNames,planes:map.planes,phases:map.phases,pitch:map.pitch,
    obstacles:map.objects.map(([name,...coords])=>[name==='stone'?'石墙':tr(name),...coords]),
    landmarks:[[-44,-46,'西木桥'],[67,-46,'东石桥'],[16,-31,'旧渡口'],[-22,0,'柴房'],[22,2,'秤房'],[6,34,'起点']],
    layerNames:['地面与桥面','桥下浅滩']};
};
