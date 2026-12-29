(()=>{
  'use strict';
  const raw=document.querySelector('#spatial'), d=JSON.parse(raw.textContent);
  raw.remove();
  const root=document.querySelector('#geo');
  const el=(type,parent,cls,text)=>{
    const item=document.createElement(type);
    if(cls)item.className=cls;
    if(text!=null)item.textContent=text;
    parent.append(item);return item;
  };
  const button=(parent,name,fn)=>{
    const item=el('button',parent,'',name);item.onclick=fn;return item;
  };
  const select=(parent,label,items,fn)=>{
    const s=el('select',parent);s.setAttribute('aria-label',label);
    items.forEach(t=>s.add(new Option(t)));s.onchange=()=>fn(s.selectedIndex);return s;
  };
  const bar=el('div',root,'geo-tabs row'),tabs=el('div',bar,'row'),tools=el('div',bar,'row');
  const main=el('div',root,'geo-main'),view=el('div',main,'geo-view'),cv=el('canvas',view);
  cv.setAttribute('aria-label','空间示意图，选择任意采样点查看坐标和几何状态');
  const ctx=cv.getContext('2d'),info=el('div',main,'geo-info');
  const legend=el('div',root,'row geo-legend'),sub=el('p',root,'geo-sub');
  const notes=el('details',root,'geo-notes');
  const modes=[{key:'atlas',name:'分层地图'},...d.groups];
  const colors={'.':'#356f76','#':'#8395b3','X':'#d3646f','?':'#f0af54','<':'#937aca','>':'#ef92bc','-':'#112744'};
  const labels={'.':'几何连通','#':'碰撞占用','X':'禁止通行','?':'未连通','<':'只出不进','>':'只进不出','-':'无该层通路'};
  const palette=['#61f6cd','#ffb060','#8fb0ff','#fba3b6','#bec1ff'];
  const fmt=n=>n.toLocaleString('zh-CN');
  let group,track,phase=0,layer=0,pos=0,zoom=1,timer,center,selection,metrics,title,range,play,output,jumps;
  const offscreen=new Map();
  const stop=()=>{clearInterval(timer);timer=null;if(play)play.textContent='播放';};
  const stat=(k,v)=>{
    const cell=el('div',metrics);el('small',cell,'',k);el('strong',cell,'',v);
  };
  const colorKey=(color,label)=>{
    const span=el('span',legend);el('i',span).style.background=color;span.append(label);
  };
  const eachTrack=()=>group.tracks||[];
  function bounds(){
    const g=d.planes[layer];
    if(!track)return {x:g.x+d.pitch*(g.w-1)/2,z:g.z+d.pitch*(g.h-1)/2,w:g.w*d.pitch+4,h:g.h*d.pitch+4};
    const xs=[],zs=[];
    for(const f of track.frames){
      xs.push(f.x);zs.push(f.z);
      for(const a of [f.eye,f.peer,f.ghost,f.point])if(a){xs.push(a[0]);zs.push(a[1]);}
    }
    const min=Math.min(...xs),max=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
    return {x:(min+max)/2,z:(top+bottom)/2,w:Math.max(7,max-min+5),h:Math.max(6,bottom-top+4)};
  }
  function draw(){
    const W=view.clientWidth,H=view.clientHeight,ratio=Math.min(2,devicePixelRatio||1);
    if(!W||!H)return;
    if(cv.width!==Math.round(W*ratio)||cv.height!==Math.round(H*ratio)){
      cv.width=Math.round(W*ratio);cv.height=Math.round(H*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.fillStyle='#0e1c33';ctx.fillRect(0,0,W,H);
    const b=bounds(),k=Math.min((W-20)/b.w,(H-36)/b.h)*zoom;
    const cx=center?.x??b.x,cz=center?.z??b.z;
    const X=x=>W/2+(x-cx)*k,Z=z=>H/2+(z-cz)*k;
    const text=(t,x,z,c='#fff',align='left')=>{
      ctx.font='bold 12px "Microsoft YaHei UI", sans-serif';ctx.textAlign=align;
      ctx.lineWidth=3;ctx.strokeStyle='#132442';ctx.strokeText(t,x,z);ctx.fillStyle=c;ctx.fillText(t,x,z);
    };
    const dot=(x,z,r,c)=>{ctx.beginPath();ctx.arc(X(x),Z(z),r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
      ctx.strokeStyle='#0d1d35';ctx.lineWidth=1.5;ctx.stroke();};
    const line=(a,b,c,w=2,broken=false)=>{
      ctx.beginPath();ctx.moveTo(X(a[0]),Z(a[1]));ctx.lineTo(X(b[0]),Z(b[1]));ctx.strokeStyle=c;
      ctx.lineWidth=w;ctx.setLineDash(broken?[5,4]:[]);ctx.stroke();ctx.setLineDash([]);
    };
    const g=d.planes[layer],p=d.phases[phase],cells=p.mapped[layer],key=phase+'-'+layer;
    if(!offscreen.has(key)){
      const map=document.createElement('canvas');map.width=g.w;map.height=g.h;
      const c=map.getContext('2d');
      for(let i=0;i<cells.length;i++){c.fillStyle=colors[cells[i]];c.fillRect(i%g.w,Math.floor(i/g.w),1,1);}
      offscreen.set(key,map);
    }
    ctx.imageSmoothingEnabled=false;
    ctx.globalAlpha=track ? .44 : 1;
    ctx.drawImage(offscreen.get(key),X(g.x-d.pitch/2),Z(g.z-d.pitch/2),g.w*d.pitch*k,g.h*d.pitch*k);
    ctx.globalAlpha=1;
    const interval=k>38?1:k>8?5:20;
    for(let x=Math.ceil((cx-W/2/k)/interval)*interval;x<cx+W/2/k;x+=interval)line([x,cz-H/k],[x,cz+H/k],'#b7def01b',1);
    for(let z=Math.ceil((cz-H/2/k)/interval)*interval;z<cz+H/2/k;z+=interval)line([cx-W/k,z],[cx+W/k,z],'#b7def01b',1);
    if(track&&layer===0){
      for(const [id,l,f,r,b] of d.obstacles){
        if(X(l)>W||Z(f)>H||X(r)<0||Z(b)<0)continue;
        ctx.fillStyle='#8799b6a8';ctx.fillRect(X(l),Z(f),(r-l)*k,(b-f)*k);
        if(Math.max(r-l,b-f)*k>72&&k>15&&Z((f+b)/2)>38)
          text(id,Math.max(35,Math.min(W-40,X((l+r)/2))),Z((f+b)/2)+4,'#e3edff','center');
      }
    }
    const path=(c,end,col,width,all=false)=>{
      ctx.beginPath();let down=false;
      for(let i=0;i<=end;i++){
        const f=c.frames[i];
        if(!all&&f.layer!==layer){down=false;continue;}
        if(!down)ctx.moveTo(X(f.x),Z(f.z));else ctx.lineTo(X(f.x),Z(f.z));down=true;
      }
      ctx.strokeStyle=col;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke();
    };
    if(!track){
      const routes=d.groups.find(g=>g.key==='route').tracks;
      for(const t of routes.filter(t=>t.phase===p.phase)){
        path(t,t.frames.length-1,palette[0],3);
        const f=t.frames.find(f=>f.layer===layer);
        if(f)dot(f.x,f.z,3,palette[0]);
      }
      if(!layer)for(const [x,z,label] of d.landmarks)text(label,X(x)+5,Z(z)-6);
      if(selection)dot(selection.x,selection.z,5,'#fff');
    }else{
      const f=track.frames[pos];
      path(track,track.frames.length-1,'#bdcdff75',5,true);
      path(track,pos,palette[0],3,true);
      for(const [a,color] of [[f.eye,palette[1]],[f.peer,palette[2]]]){
        if(!a)continue;
        const [x,z,yaw,visible]=a;
        line(a,[f.x,f.z],visible?color:'#ff8b91',2,!visible);
        const angle=Math.PI/2-yaw;
        ctx.beginPath();ctx.moveTo(X(x),Z(z));ctx.arc(X(x),Z(z),Math.min(k*4,65),angle-.49,angle+.49);
        ctx.fillStyle=color+'45';ctx.fill();dot(x,z,6,color);
      }
      if(f.point)dot(f.point[0],f.point[1],9,'#f3f59b77');
      if(f.ghost){
        ctx.beginPath();ctx.arc(X(f.ghost[0]),Z(f.ghost[1]),k*.5,0,2*Math.PI);
        ctx.strokeStyle=palette[3];ctx.lineWidth=1.5;ctx.setLineDash([4,4]);ctx.stroke();ctx.setLineDash([]);
        dot(...f.ghost,9,palette[3]);
      }
      if(f.yaw!=null)line([f.x,f.z],[f.x+.7*Math.sin(f.yaw),f.z+.7*Math.cos(f.yaw)],'#dafdf1',2);
      dot(f.x,f.z,6,palette[0]);
      text('玩家',X(f.x)+10,Z(f.z)-8,palette[0]);
      if(f.ghost)text(track.ref,X(f.ghost[0])+12,Z(f.ghost[1])+18,palette[3]);
      if(f.eye)text('观察者',X(f.eye[0])+9,Z(f.eye[1])-8,palette[1]);
      if(f.peer)text('传令者',X(f.peer[0])+9,Z(f.peer[1])-8,palette[2]);
    }
    text('↑ 北',14,22);text(d.phaseNames[p.phase]+' · '+d.layerNames[layer],W-12,22,'#e2edff','right');
    ctx.fillStyle='#d9eefc';ctx.fillRect(15,H-15,interval*k,2);text(interval+' m',15,H-21);
    if(selection)text(selection.label,W-12,H-15,'#fff','right');
    cv.onclick=e=>{
      const i=Math.round((cx+(e.offsetX-W/2)/k-g.x)/d.pitch),j=Math.round((cz+(e.offsetY-H/2)/k-g.z)/d.pitch);
      if(i<0||j<0||i>=g.w||j>=g.h)return;
      const x=g.x+i*d.pitch,z=g.z+j*d.pitch;
      selection={x,z,label:[x,z].join('，')+'  '+labels[cells[j*g.w+i]]};
      if(!track&&zoom>1)center=selection;
      draw();
    };
  }
  function seek(i){
    pos=Math.min(Math.max(0,i),track.frames.length-1);
    const f=track.frames[pos];
    range.value=pos;output.textContent=f.step+' / '+track.steps+' 步';
    range.style.setProperty('--progress',100*pos/Math.max(1,track.frames.length-1)+'%');
    title.textContent=f.stage+'　'+(f.step/30).toFixed(2)+' s';
    title.className=f.alert?'geo-alert':'geo-chip';
    metrics.replaceChildren();f.metrics.forEach(m=>stat(...m));
    for(const el of jumps.children)el.setAttribute('aria-pressed',String(Number(el.dataset.step)===f.step));
    draw();
  }
  function choose(index){
    stop();track=group.tracks[index];selection=null;zoom=1;center=null;
    phase=d.phases.findIndex(p=>p.phase===track.phase);
    layer=track.frames.some(f=>f.layer===1)?1:0;
    info.replaceChildren();legend.replaceChildren();
    const s=select(info,'选择诊断场景',eachTrack().map(t=>t.title+' · '+t.status),choose);s.selectedIndex=index;
    title=el('strong',info);metrics=el('div',info,'geo-metrics');
    el('p',info,'',track.note);
    const time=el('div',info,'row geo-time');
    play=button(time,'播放',()=>{
      if(timer)return stop();
      if(pos===track.frames.length-1)seek(0);
      play.textContent='暂停';
      timer=setInterval(()=>{seek(pos+1);if(pos===track.frames.length-1)stop();},1000/30);
    });
    button(time,'‹',()=>{stop();seek(pos-1);});
    button(time,'›',()=>{stop();seek(pos+1);});
    range=el('input',time);range.type='range';range.min=0;range.max=track.frames.length-1;
    range.setAttribute('aria-label','模拟步');range.oninput=()=>{stop();seek(Number(range.value));};
    output=el('output',time);jumps=el('div',info,'row geo-jumps');
    for(const j of track.jumps){
      const b=button(jumps,j.step+' · '+j.text,()=>{stop();seek(j.step-track.frames[0].step);});
      b.dataset.step=j.step;if(j.text.startsWith('异常'))b.dataset.bad='true';
    }
    colorKey(palette[0],'玩家');
    if(track.ref)colorKey(palette[3],track.ref+' 对照');
    if(track.domain==='vision'){
      colorKey(palette[1],'观察者');colorKey('#ff8b91','遮挡视线');
      if(track.frames[0].peer)colorKey(palette[2],'另一观察者');
      colorKey('#f3f59b','记忆点');
    }else colorKey('#bdcdff','完整轨迹');
    el('span',legend,'','状态示意 · '+d.version+' · 30 Hz');
    seek(track.focus-track.frames[0].step);
  }
  function overview(){
    track=null;center=null;zoom=1;selection=null;
    info.replaceChildren();legend.replaceChildren();
    el('h2',info,'','区域连通与实走覆盖');
    const p=d.phases[phase],rows=d.groups.find(g=>g.key==='route').tracks,all=rows.filter(t=>t.phase===p.phase);
    const success=all.filter(r=>!r.bad.length).length;
    metrics=el('div',info,'geo-metrics');
    stat('本阶段实走符合预期',success+' / '+all.length);
    stat('全部实走场景',rows.length+' / '+rows.length);
    stat('双向连通格',fmt(p.counts.both));stat('单向连通格',fmt(p.counts.onlyIn+p.counts.onlyOut));
    stat('障碍占用格',fmt(p.obstructed));stat('未连通格',fmt(p.counts.unlinked));
    stat('阶段禁止格',fmt(p.restricted));stat('层外排除格',fmt(p.outside));
    el('p',info,'','网格统计合计两层，间距 '+d.pitch+' 米。彩色细线是本阶段实走轨迹。点击地图查看坐标，放大后点击可重新居中。');
    for(const n of d.notes){
      const link=button(info,n.title+' · '+n.x+'，'+n.z,()=>{
        layer=0;tools.querySelectorAll('select')[1].selectedIndex=0;
        center=n;selection={...n,label:n.title};zoom=8;draw();
      });
      link.style.fontSize='13px';
      el('p',info,'',n.text);
    }
    for(const c of ['.','#','?','<','X'])colorKey(colors[c],labels[c]);
    colorKey(palette[0],'实走');draw();
  }
  function show(idx){
    stop();group=modes[idx];tools.replaceChildren();notes.replaceChildren();
    [...tabs.children].forEach((t,i)=>t.setAttribute('aria-pressed',String(i===idx)));
    if(idx===0){
      phase=0;layer=0;
      select(tools,'桥梁阶段',d.phases.map(p=>d.phaseNames[p.phase]),i=>{phase=i;overview();});
      select(tools,'空间层',d.layerNames,i=>{layer=i;overview();});
      button(tools,'放大',()=>{zoom=Math.min(16,zoom*2);if(selection)center=selection;draw();});
      button(tools,'复位',overview);overview();
      sub.textContent='几何推定采用四邻接网格，未连通区域待实际操作复核。没有实走的区域不纳入通过数。';
    }else{
      el('span',tools,'geo-chip',group.tracks.length+' 组 · '+d.version);
      choose(0);sub.textContent=group.text;
    }
    el('summary',notes,'','展开场景清单 · 选择一项查看逐步诊断');
    for(const [i,g] of modes.entries()){
      if(!i)continue;
      el('p',notes,'',g.name+'　'+g.text);
      const list=el('div',notes,'geo-list');
      g.tracks.forEach((t,j)=>{
        const b=button(list,t.title,()=>{show(i);choose(j);root.scrollIntoView();});
        el('span',b,t.bad.length?'geo-alert':'geo-chip',t.label+' · '+t.status+' · '+t.steps+' 步');
      });
    }
  }
  modes.forEach((m,i)=>button(tabs,m.name,()=>show(i)));
  show(0);new ResizeObserver(draw).observe(view);
})();
