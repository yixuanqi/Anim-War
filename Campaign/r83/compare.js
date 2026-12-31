let take=0;
for(const [index,button] of [...document.querySelectorAll('[data-take]')].entries()){
  button.onclick=()=>{
    if(index===take)return;
    const wasPlaying=playing;
    if(!take||!index)t=index ? .6 : 9.9;
    take=index;
    for(const b of document.querySelectorAll('[data-take]'))b.setAttribute('aria-pressed',b===button);
    $('#time').max=index?60:501;
    $('#key').hidden=$('#lift').hidden=!!index;
    $('#hands').textContent=index?'手部':'握杆';
    $('#tip').textContent=index?'两版同速向前，选择「军靴」观察落脚与换重心。':'前 9 秒抬起担架，随后横移、斜退、急停和直行。';
    draw();toggle(wasPlaying);
  };
}
