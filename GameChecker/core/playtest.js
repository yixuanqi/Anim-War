(()=>{
  'use strict';
  const data=JSON.parse(document.getElementById('audit-data').textContent).playtest;
  const host=document.getElementById('playtest');
  function el(tag,txt,cls){
    const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n;
  }
  function button(label,fn){const n=el('button',label);n.type='button';n.onclick=fn;return n}
  const head=el('div',null,'row pt-head'),menu=el('div',null,'row'),body=el('div',null,'pt-body');
  head.append(el('strong','独立试玩'),menu);host.append(head,body);
  let mode='scene',who=0,caseNo=1,scene=0,frame=0,side=0;
  function options(items,value,click){
    const box=el('div',null,'row pt-nav');
    for(const [v,label] of items){
      const b=button(label,()=>click(v));b.value=String(v);b.setAttribute('aria-pressed',value===v);box.append(b);
    }
    return box;
  }
  const photo=(src,label)=>{
    const img=el('img');img.src=src;img.alt=label;
    const b=button(null,()=>{
      const d=document.getElementById('zoom');d.querySelector('img').src=src;
      d.querySelector('strong').textContent=label;d.showModal();
    });
    b.className='pt-img';b.setAttribute('aria-label','放大'+label);b.append(img);return b;
  };
  function selectGuest(){
    return options(data.guests.map((g,i)=>[i,'试玩 '+g.id]),who,i=>{who=i;frame=0;show()});
  }
  function walk(){
    const g=data.guests[who],main=el('div'),aside=el('div',null,'pt-detail'),grid=el('div',null,'pt-grid');
    const banner=el('div',null,'row pt-line');
    banner.append(selectGuest(),el('span',g.label));
    const nav=el('div',null,'row pt-scrub'),slider=el('input');
    slider.type='range';slider.min=0;slider.max=g.rows.length-1;slider.value=frame;
    slider.setAttribute('aria-label','原图序号');
    const set=i=>{frame=Math.max(0,Math.min(g.rows.length-1,i));slider.value=frame;draw()};
    nav.append(button('上一张',()=>set(frame-1)),slider,button('下一张',()=>set(frame+1)));
    const screen=el('div'),marks=el('div',null,'row');
    for(const [i,label] of g.marks)marks.append(button(label,()=>set(i)));
    function draw(){
      const item=g.rows[frame],next=g.rows[frame+1];
      slider.style.setProperty('--played',100*frame/(g.rows.length-1)+'%');
      const id='图 '+frame+' / '+(g.rows.length-1);
      screen.replaceChildren(photo(item.src,g.id+' · '+id));
      aside.replaceChildren(el('small',id+'　累计输入 '+(item.ms/1000).toFixed(1)+' s'),
        el('h3','操作前的想法'),el('p',item.reason||'首次看到开始菜单'),el('code',item.input||'初始画面'),
        el('h3',next?'看完这张图，接着打算':'停下的原因'),el('p',next?next.reason:g.stop),
        el('small','时间只在输入期间推进。按键后的数字为毫秒。拖动可检查原图与相邻记录。'));
    }
    slider.oninput=()=>set(+slider.value);
    main.append(screen,nav,marks);grid.append(main,aside);body.append(banner,grid);draw();
  }
  function forecast(){
    const r=data.cards[caseNo],a=r.people[who],bar=el('div',null,'row pt-line');
    bar.append(options(data.cards.map((c,i)=>[i,c.label]),caseNo,i=>{caseNo=i;side=0;show()}),selectGuest());
    const grid=el('div',null,'pt-grid'),main=el('div'),aside=el('div',null,'pt-detail');
    main.append(photo(side?a.image:r.image,r.label+(side?' · 操作后':' · 操作前')),
      options([[0,'操作前'],[1,'操作后']],side,i=>{side=i;show()}));
    aside.append(el('small',r.prompt),el('h3','先写下的预判'),el('p',a.note),el('code',a.input),
      el('h3','这次操作的实测结果'),el('p',a.observed));
    const notes=el('details');notes.append(el('summary','查看该试玩者三次操作后的原话'),el('p',a.after));
    aside.append(notes);grid.append(main,aside);body.append(bar,grid);
  }
  function compare(){
    const item=data.comparisons[scene],duo=el('div',null,'pt-duo'),videos=[];
    const bar=options(data.comparisons.map((x,i)=>[i,x.label]),scene,i=>{scene=i;show()});
    body.append(bar,el('h3',item.title),el('p',item.summary),duo);
    for(const view of item.views){
      const part=el('div');
      if(view.video){
        const v=el('video');v.src=view.video;v.muted=true;v.playsInline=true;v.preload='auto';v.setAttribute('aria-label',view.label);
        videos.push(v);part.append(v);
      }else part.append(photo(view.image,view.label));
      part.append(el('strong',view.label),el('p',view.note));duo.append(part);
    }
    if(videos.length){
      const line=el('div',null,'row pt-scrub'),range=el('input'),time=el('span');
      range.type='range';range.min='0';range.max=String(item.ms);range.step='100';range.value=0;
      range.setAttribute('aria-label','对照时间');
      const sync=val=>{
        range.value=val;time.textContent=(val/1000).toFixed(1)+' s';
        range.style.setProperty('--played',100*val/item.ms+'%');
        const names=item.views.map(v=>{
          const t=v.frames[Math.min(v.frames.length-1,Math.round(val/100))];
          return item.measure==='energy'?t[3].toFixed(2):t[2].toFixed(2);
        });
        meter.textContent=item.caption+'　'+names.join('　/　');
      };
      const pause=()=>videos.forEach(v=>v.pause());
      const seek=t=>{pause();for(const v of videos)v.currentTime=t/1000;sync(t)};
      const start=button('同时播放',async()=>{
        if(videos[0].currentTime>=item.ms/1000-.03)seek(0);
        try{await Promise.all(videos.map(v=>v.play()))}catch{pause();time.textContent='请重新播放'}
      });
      const meter=el('b');
      range.oninput=()=>seek(+range.value);
      videos[0].ontimeupdate=()=>{
        const t=videos[0].currentTime;
        if(!videos[0].paused&&Math.abs(videos[1].currentTime-t)>.13)videos[1].currentTime=t;
        sync(Math.min(item.ms,Math.round(t*10)*100));
      };
      line.append(start,button('暂停',pause),range,time,button('末帧',()=>seek(item.ms)));
      body.append(line,meter);sync(0);
    }
    body.append(el('p',item.caveat,'pt-foot'));
  }
  function show(){
    for(const v of body.querySelectorAll('video')){v.ontimeupdate=null;v.pause()}
    menu.replaceChildren(options([['scene','同场对照'],['people','自由试玩'],['forecast','预判与结果']],mode,k=>{mode=k;show()}));
    body.replaceChildren();
    if(mode==='people')walk();else if(mode==='forecast')forecast();else compare();
  }
  show();
})();
