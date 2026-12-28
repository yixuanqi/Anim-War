// Both arrows are in camera space. Keep west on the left even if the nearest
// destination changes. The existing arrow and distance remain the active pair.
function compass415(){
 const b=$('#bearing41'),a=ridge41.aid,flag=nearestFlag41();
 const spin=(id,p)=>{$(id).style.transform='rotate('+vAngle(azimuth33(p)+rig.rot)+'rad)'};
 const range=p=>Math.ceil(gapTo(p))+' m';
 spin('#arrow41',flag);
 // The prospective rendezvous is a promise, never a second eligible target.
 // Only compare it in-world if we can see and can still help the operator.
 const offer=!a.helped&&!task&&!panel&&getQty('bandage')&&
  gapTo(relayMan41)<=12&&focusAid41(12)===relayMan41;
 if(offer){
  const note='救助后可去东旗 '+range(eastFlag41);
  if(b.dataset.plan!==note)b.dataset.plan=note
 }else if(b.dataset.plan)delete b.dataset.plan;
 if(!a.helped){
  if(b.dataset.dual){
   delete b.dataset.dual;
   b.setAttribute('aria-label','查看蓝白旗方向')
  }
  const approach=gapTo(goal41)<12;
  put('#distance41',(approach?'蓝白旗接应区 ':offer?'西旗 ':'蓝白旗　')+range(goal41));return
 }
 if(!b.dataset.dual&&!$('#guide415')){
  b.insertAdjacentHTML('beforeend','<span id="guide415"></span><svg viewBox="0 0 24 24" id="otherArrow415" aria-hidden="true"><path d="m12 2 9 19-9-5-9 5z" fill="#92dbf0" stroke="#edfffb"/></svg><span id="other415"></span>')
 }
 const west=flag===goal41,other=west?eastFlag41:goal41;
 const side=west?'west':'east';
 if(b.dataset.dual!==side){
  b.dataset.dual=side;
  b.removeAttribute('aria-label')
 }
 const label=p=>(p===goal41?'西侧旗 ':'东侧旗 ')+range(p);
 spin('#otherArrow415',other);
 put('#distance41',label(flag));
 put('#other415',label(other));
 put('#guide415',(a.prefer?'指定':'就近')+(west?'·西旗':'·东旗')+'\n'+(pointer351.desktop?'M 选旗':'点此选旗'))
}

function mapFlags415(){
 const both=ridge41.aid.helped;
 const pending=!both&&ridge41.status==='play';
 const condition=getQty('bandage')||!ridge41.aid.taken?'救助后':'未接通';
 // Dashed empty flag, no data-flag415, no focus or preference action.
 const plan=pending?'<g data-planned415="east" transform="translate('+eastFlag41.x+' '+eastFlag41.z+')" stroke="#945626"><path fill="#fff2cc" stroke-width=".85" stroke-dasharray="2 1.1" d="M0 1v-10l10 2-10 4"/><text text-anchor="middle" x="3" y="-11" font-size="6" fill="#84461b" stroke="#fff5da" stroke-width="1.65" font-weight="750" style="paint-order:stroke">东旗 · '+condition+'</text></g>':'';
 return plan+(both?[goal41,eastFlag41]:[goal41]).map(flag=>{
  const west=flag===goal41;
  const label=both?(west?'西侧接应 ':'东侧接应 ')+Math.ceil(gapTo(flag))+' m':pending?'西侧蓝白旗':'蓝白旗';
  return '<g transform="translate('+flag.x+' '+flag.z+')"><path data-flag415="'+(west?'west':'east')+'" fill="#14678f" stroke="#fff4d2" stroke-width=".55" d="M-1 1v-10l10 2-8 3v5z"/><text text-anchor="middle" y="-10.5" font-size="6" font-weight="750" fill="#174e69" stroke="#fbefcf" stroke-width="1.5" style="paint-order:stroke">'+label+'</text></g>'
 }).join('')
}

// Only the compass preference changes here. Both extraction checks stay in ridgeTravel41.
function drawRoute414(){
 const a=ridge41.aid;
 $('#route414')?.remove?.();
 // A sighting is actionable only while this attempt is still live.
 if(!a.helped||ridge41.status!=='play')return;
 const route=document.createElement('div');
 route.id='route414';
 const intel=document.createElement('div');
 intel.id='intel414';intel.textContent=intelLine414();
 route.append(intel);
 $('#result41').after?.(route);

 const group=document.createElement('div');
 group.setAttribute('role','group');
 group.setAttribute('aria-labelledby','compass414');
 group.innerHTML='<span id="compass414">指南针</span>';
 route.append(group);
 const buttons=[];
 function mark(){
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.prefer===(a.prefer||'')))
 }
 for(const [key,label] of [['west','西旗'],['','就近'],['east','东旗']]){
  const b=document.createElement('button');
  b.type='button';b.textContent=label;b.dataset.prefer=key;
  b.onclick=e=>{
   if(!route.isConnected||panel!=='review41'||ridge41.status!=='play'||ridge41.aid!==a||!a.helped)return;
   a.prefer=key;mark();
   if(e.detail)b.blur()
  };
  buttons.push(b);group.append(b)
 }
 // Enter and Space activate a keyboard-focused option. M and Escape still resume.
 group.onkeydown=e=>{if(e.code==='Enter'||e.code==='Space')e.stopPropagation()};
 mark()
}
