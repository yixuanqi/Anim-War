(() => {
  'use strict';
  const root=document.getElementById('av');
  const {av}=JSON.parse(document.getElementById('audit-data').textContent);
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text!=null)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const button=(text,action)=>{
    const b=node('button',text);
    b.onclick=action;
    return b;
  };
  const makeCanvas=(label,w,h)=>{
    const c=node('canvas');
    c.setAttribute('aria-label',label);
    c.width=w;c.height=h;
    return c;
  };
  const pair=(a,b)=>{
    const p=node('div',null,'av-pair');
    p.append(node('span',a),node('b',b));
    return p;
  };
  const clock=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
  const head=node('div',null,'av-head row'),modeBar=node('div',null,'row'),versions=node('div',null,'row');
  const body=node('div',null,'av-body');
  head.append(modeBar,versions);
  root.append(head,body);
  let mode='events',version=av.versions[0];
  const pick={events:av.start||0,visual:av.visualStart||0};

  function waveform(clip,player){
    const c=makeCanvas('音频振幅。点击跳转播放位置',840,112),ctx=c.getContext('2d');
    const peaks=clip.peaks;
    function draw(){
      ctx.fillStyle='#0f1928';ctx.fillRect(0,0,c.width,c.height);
      const t=player.currentTime*1000/clip.ms;
      for(const [i,v] of peaks.entries()){
        const h=Math.max(.5,Math.sqrt(v)*54);
        ctx.fillStyle=i/peaks.length<t?'#fbce7e':'#73ddcf';
        ctx.fillRect(i*c.width/peaks.length,56-h,Math.max(1,c.width/peaks.length-1),h*2);
      }
      for(const [ms,color] of [[100,'#edf1ff'],[clip.mute,'#ff7d8e'],[t*clip.ms,'#fed184']]){
        if(ms==null)continue;
        ctx.fillStyle=color;ctx.fillRect(c.width*ms/clip.ms,0,3,c.height);
      }
    }
    c.onclick=e=>{if(player.duration)player.currentTime=player.duration*e.offsetX/c.clientWidth};
    player.ontimeupdate=draw;
    draw();
    return c;
  }
  function gallery(){
    const clips=av[mode][version],i=pick[mode],clip=clips[i];
    const screen=button('',()=>{
      const dialog=document.getElementById('zoom');
      dialog.querySelector('img').src=clip.image;
      dialog.querySelector('strong').textContent=version+' · '+clip.title;
      dialog.showModal();
    });
    screen.className='av-screen';
    screen.setAttribute('aria-label','放大画面');
    const img=node('img');
    img.alt=clip.title;img.src=clip.image;
    screen.append(img,node('span','放大画面'));
    const side=node('div',null,'av-side'),nav=node('div',null,'av-nav');
    const select=node('select');
    select.setAttribute('aria-label','选择事件');
    for(const [j,c] of clips.entries())select.add(new Option((c.issue?'!  ':'')+c.title,j));
    const go=j=>{pick[mode]=(j+clips.length)%clips.length;show()};
    select.value=i;select.onchange=()=>go(Number(select.value));
    nav.append(button('‹',()=>go(i-1)),select,button('›',()=>go(i+1)));
    nav.firstChild.setAttribute('aria-label','上一项');nav.lastChild.setAttribute('aria-label','下一项');
    side.append(nav,node('p',clip.caption,'av-caption'));
    if(clip.crop){
      const c=makeCanvas('局部放大，粉框标出对比度损失最大的字',600,160);
      c.className='av-crop';
      function magnify(){
        const {line,box}=clip.crop;
        const w=Math.min(img.naturalWidth,line[2]-line[0]+42),h=Math.min(img.naturalHeight,line[3]-line[1]+32);
        const x=Math.max(0,Math.min(line[0]-21,img.naturalWidth-w));
        const y=Math.max(0,Math.min(line[1]-16,img.naturalHeight-h));
        c.width=w*3;c.height=h*3;
        const ctx=c.getContext('2d');
        ctx.scale(3,3);ctx.drawImage(img,x,y,w,h,0,0,w,h);
        ctx.strokeStyle='#ff7396';ctx.lineWidth=1;
        ctx.strokeRect(box[0]-x-1,box[1]-y-1,box[2]-box[0]+2,box[3]-box[1]+2);
      }
      if(img.complete&&img.naturalWidth)magnify();else img.onload=magnify;
      side.append(c,node('small','局部放大 · 粉框标出对比度损失最大的字'));
    }
    if(clip.audio){
      const a=node('audio');a.controls=true;a.preload='metadata';a.src=clip.audio;
      a.setAttribute('aria-label',clip.title);
      side.append(waveform(clip,a),node('small',clip.mute!=null?'白线为事件，粉线为切换静音，黄线为播放位置':'白线为事件，黄线为播放位置'),a);
    }
    for(const [k,v] of clip.facts)side.append(pair(k,v));
    if(clip.issue)side.append(node('p',clip.issue,'av-issue'));
    body.append(screen,side);
  }
  function trend(){
    const {rows,limit,caption}=av.trend;
    const left=node('div',null,'av-plot'),side=node('div',null,'av-side');
    const c=makeCanvas('分段帧时。点击选择时间段',1100,365),ctx=c.getContext('2d');
    const slider=node('input');slider.type='range';slider.min=0;slider.max=rows.length-1;
    slider.setAttribute('aria-label','选择长测时间段');
    const max=Math.ceil(Math.max(limit,...rows.map(r=>r.max))/20)*20+20;
    const duration=rows.at(-1).end;
    const x=ms=>66+ms/duration*1008,y=ms=>310-280*ms/max;
    const worst=rows.reduce((a,b)=>a.max>=b.max?a:b);
    function draw(index){
      slider.value=index;
      const r=rows[index];
      ctx.clearRect(0,0,c.width,c.height);
      ctx.font='20px "Segoe UI", sans-serif';
      ctx.textAlign='right';
      for(const val of [0,20,40,limit,max]){
        ctx.fillStyle=val===limit?'#ff91a1':'#bccbdd';
        ctx.fillText(String(val),54,y(val)+6);
        ctx.fillStyle=val===limit?'#b36274':'#435369';ctx.fillRect(66,y(val),1008,1);
      }
      ctx.textAlign='center';
      for(let i=0;i<=20;i+=5){
        ctx.fillStyle='#bccbdd';ctx.fillText(clock(60000*i),x(i*60000),346);
      }
      for(const row of rows){
        const w=x(row.end)-x(row.start);
        ctx.fillStyle=row.max>=limit?'#ff8498':'#e5b66e';
        ctx.fillRect(x(row.start),y(row.max),Math.max(1,w-1),y(row.p95)-y(row.max));
        ctx.fillStyle='#67d7c6';ctx.fillRect(x(row.start),y(row.p95),Math.max(1,w),310-y(row.p95));
      }
      ctx.fillStyle='#fff';ctx.fillRect(x(r.start),22,2,288);
      side.replaceChildren(node('h3',clock(r.start)+' – '+clock(r.end)+' · '+r.name),
        pair('采样帧数',r.n),pair('切换首帧',r.first+' ms'),pair('P50 / P95 / P99',[r.p50,r.p95,r.p99].join(' / ')+' ms'),
        pair('最长帧',r.max+' ms'),pair('≥ '+limit+' ms',r.long+' 帧'),pair('几何 / 纹理',r.geom+' / '+r.texture),
        node('p',r.note||'','av-caption'),button('定位最长帧',()=>draw(rows.indexOf(worst))));
    }
    slider.oninput=()=>draw(+slider.value);
    c.onclick=e=>{
      const ms=(e.offsetX/c.clientWidth*c.width-66)/1008*duration;
      const index=rows.findIndex(r=>r.end>=ms);
      draw(index===-1?rows.length-1:index);
    };
    left.append(node('p',caption),c,slider,node('small','帧时（ms） · 青色为 P95，金色到最高值，粉色为触发取证的长帧。拖动查看每一段。'));
    body.append(left,side);
    draw(rows.indexOf(worst));
  }
  function show(){
    body.querySelector('audio')?.pause();
    body.replaceChildren();
    for(const b of modeBar.children)b.setAttribute('aria-pressed',String(b.value===mode));
    for(const b of versions.children)b.setAttribute('aria-pressed',String(b.value===version));
    versions.hidden=mode==='trend';
    if(mode==='trend')trend();else gallery();
  }
  for(const [id,label] of [['events','音画事件'],['visual','画面与操作'],['trend','20 分钟帧时']]){
    const b=button(label,()=>{mode=id;show()});b.value=id;modeBar.append(b);
  }
  for(const id of av.versions){
    const b=button(id,()=>{version=id;show()});b.value=id;versions.append(b);
  }
  show();
})();
