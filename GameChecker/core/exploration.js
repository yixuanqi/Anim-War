(()=>{
  'use strict';
  const root=document.querySelector('#explore');
  const {exploration:data}=JSON.parse(document.getElementById('audit-data').textContent);
  const el=(tag,value,cls)=>{
    const item=document.createElement(tag);
    if(value!=null)item.textContent=value;
    if(cls)item.className=cls;
    return item;
  };
  const button=(label,f)=>{
    const b=el('button',label);
    b.type='button';b.onclick=f;
    return b;
  };
  const canvas=(w,h,label)=>{
    const c=el('canvas');c.width=w;c.height=h;c.setAttribute('aria-label',label);return c;
  };
  const top=el('div',null,'row ex-top'),content=el('div',null,'ex-body');
  const modes=el('div',null,'row'),versions=el('div',null,'row');
  top.append(modes,versions);root.append(top,content);
  let mode='late',version=data.versions[0],pic=1,metric='states';
  function choose(parent,items,active,fn){
    parent.replaceChildren();
    for(const [value,label] of items){
      const b=button(label,()=>fn(value));
      b.value=value;b.setAttribute('aria-pressed',String(value===active));
      parent.append(b);
    }
  }
  function pair(label,value){
    const p=el('div',null,'ex-pair');p.append(el('span',label),el('b',value));return p;
  }
  function pictures(route){
    const {wait,enter,media,frames}=route,m=media[pic];
    const left=el('div',null,'ex-left'),details=el('div',null,'ex-side');
    const image=el('img');image.src=m.image;image.alt=m.title;
    const view=button(null,()=>{
      const dialog=document.getElementById('zoom');
      dialog.querySelector('strong').textContent=version+' · 第 '+m.step+' 步 · '+m.title;
      dialog.querySelector('img').src=m.image;
      dialog.showModal();
    });
    view.className='ex-image';view.setAttribute('aria-label','放大现场截图');view.append(image);
    const nav=el('div',null,'row ex-shots');
    choose(nav,media.map((x,i)=>[String(i),'第 '+x.step+' 步 · '+['首次重叠','直接后退','伏姿重试'][i]]),String(pic),
      value=>{pic=+value;show()});
    left.append(view,nav);
    const c=canvas(790,170,'逐步碰撞与位置。粉色为重叠，白线为当前截图');
    const ctx=c.getContext('2d'),values=frames.map(f=>f[1]),min=Math.min(...values),max=Math.max(...values);
    const x=t=>20+748*t/(frames.length-1),y=z=>119-80*(z-min)/Math.max(.01,max-min);
    ctx.fillStyle='#0c1726';ctx.fillRect(0,0,c.width,c.height);
    for(const [t,,blocked] of frames)if(blocked){ctx.fillStyle='#963d52';ctx.fillRect(x(t),18,Math.ceil(x(1)-20),115)}
    ctx.strokeStyle='#7be5d2';ctx.lineWidth=4;ctx.beginPath();
    for(const [t,z] of frames)ctx.lineTo(x(t),y(z));
    ctx.stroke();
    ctx.fillStyle='#fff';ctx.fillRect(x(m.step),9,3,132);
    ctx.font='21px sans-serif';ctx.textAlign='center';
    for(const t of [0,enter,enter+30,enter+56,frames.length-1])ctx.fillText(t,x(t),162);
    const steps=el('div',null,'ex-sequence');
    for(const [op,n] of [['Z',wait],['Z + W',enter-wait],['S',30],['Z',26],['S',30]]){
      const item=el('div');item.append(el('strong',op),el('span',n+' 步'));steps.append(item);
    }
    details.append(el('h3',route.immobile?'直接后退未移动':route.clear?'立即后退可退出':'检查退路'),
      el('p','告示牌 · 真实键盘 · 固定 30 Hz。点按 Z 切换伏姿，方向键按住至时段结束。'),steps,
      pair('首次重叠',route.first?'第 '+route.first+' 步':'未检出'),pair('最长连续重叠',(route.worst||0)+' 步'),
      pair('直接后退 30 步',route.retreat+' m'),pair('三次后退均检查位移',route.count+' / 3 次原地受阻'),
      pair('再次趴下后重试',route.clear?'此前已退出':route.retry+' m'+(route.escaped?' · 已退出':'')),c,
      el('small','横轴为模拟步。青线为纵向位置 Z，粉色区为碰撞重叠，白线对应左侧截图。'));
    content.append(left,details);
  }
  function chart(model){
    const {lines,comparison}=model;
    const left=el('div',null,'ex-left'),aside=el('div',null,'ex-side'),nav=el('div',null,'row ex-shots');
    choose(nav,Object.entries(data.labels),metric,key=>{metric=key;show()});
    const c=canvas(1040,435,'固定路线与自动探索在相同预算内的累计覆盖');
    const ctx=c.getContext('2d'),a=lines[0].counts[metric],b=lines[1].counts[metric],diff=comparison[metric];
    const peak=Math.max(4,Math.ceil(Math.max(a,b)/4)*4);
    const x=ms=>83+900*ms/lines[0].budgetMs,y=n=>366-315*n/peak;
    ctx.fillStyle='#0c1726';ctx.fillRect(0,0,c.width,c.height);
    ctx.font='24px sans-serif';ctx.textAlign='right';
    for(let i=0;i<=4;i++){
      const val=i*peak/4;
      ctx.fillStyle='#bdd1e4';ctx.fillText(val,66,y(val)+8);
      ctx.fillStyle='#395069';ctx.fillRect(x(0),y(val),903,1);
    }
    ctx.textAlign='center';
    for(let i=0;i<=10;i+=2){ctx.fillStyle='#bdd1e4';ctx.fillText(i+' s',x(i*1000),412)}
    for(const [i,l] of lines.entries()){
      ctx.strokeStyle=i?'#7be5d2':'#ffcd76';ctx.lineWidth=4;ctx.beginPath();
      let prev=0;ctx.moveTo(x(0),y(0));
      for(const p of l.series){ctx.lineTo(x(p.t),y(prev));ctx.lineTo(x(p.t),y(p[metric]));prev=p[metric]}
      ctx.lineTo(x(l.budgetMs),y(prev));ctx.stroke();
    }
    left.append(c,nav);
    aside.append(el('h3','10 秒内的'+data.labels[metric]),el('p','时间从输入生成开始，包含模拟和状态反馈。各自按完成时间累计去重。'),
      pair('固定路线',a),pair('自动探索',b),pair('两组共有',diff.common),pair('仅自动探索',diff.extra),
      pair('仅固定路线',diff.lost),el('small','金色为固定路线，青色为自动探索。覆盖数量不等同于可复现的问题数。'));
    content.append(left,aside);
  }
  function show(){
    choose(modes,[['late','持续受阻'],['early','短暂重叠'],['chart','探索覆盖']],mode,k=>{mode=k;pic=1;show()});
    choose(versions,data.versions.map(k=>[k,k]),version,k=>{version=k;show()});
    const model=data.byVersion[version];
    content.replaceChildren();
    if(mode==='chart')chart(model);else pictures(model.routes[mode]);
  }
  show();
})();
