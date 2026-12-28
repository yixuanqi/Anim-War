// Weather Foley follows audio time rather than the accelerated travel clock.
// Keep a single stereo rain bed for the entire trip. Each channel reads a
// different section of the shared noise buffer at a slightly different rate.
let airSound34;
function pan34(a,node,pan){
 if(!a.createStereoPanner)return node;
 const p=a.createStereoPanner();p.pan.value=pan;node.connect(p);return p
}
function openSound34(a){
 const layers=[];
 for(const [rate,pan,freq] of [[.917,-.78,2600],[1.063,.78,2880],[.634,.05,340]]){
  const n=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
  n.buffer=noise;n.loop=true;n.playbackRate.value=rate;
  f.type='bandpass';f.Q.value=.81;f.frequency.value=freq;g.gain.value=0;
  n.connect(f).connect(g);pan34(a,g,pan).connect(bus);n.start(0,Math.random()*2);
  layers.push({g,f})
 }
 return {a,layers,next:0,drop:0,ember:0}
}
// Short filtered transients for close drops, the brim, eaves and puddles.
function tap34(at,hz,q,level,len,pan,end=hz){
 const a=audioCtx,n=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter();
 n.buffer=noise;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(hz,at);
 f.frequency.exponentialRampToValueAtTime(end,at+len*.7);
 const v=g.gain;v.setValueAtTime(0,at);v.linearRampToValueAtTime(level,at+.002);
 v.exponentialRampToValueAtTime(.0001,at+len);
 n.connect(f).connect(g);pan34(a,g,pan).connect(bus);
 n.start(at,Math.random()*2);n.stop(at+len+.01)
}
function splash34(){
 const w=weather34();
 if(!noise||audioCtx.state!=='running'||w.ground<.08||protected34())return;
 const t=audioCtx.currentTime,side=Math.random()-.5,g=w.ground*(.09+.075*motion.run);
 tap34(t+.012,1260,.76,g,.18,side,4400);
 tap34(t+.053,3470,2.3,g*.62,.12,-side,1150)
}
function weatherSound34(w,b){
 if(!params.sound||!noise||!bus||audioCtx?.state!=='running'||document.hidden)return;
 const a=audioCtx,t=a.currentTime;
 if(airSound34?.a!==a)airSound34=openSound34(a);
 const air=airSound34;if(t<air.next)return;
 air.next=t+.08;
 const room=indoors()||inBarn32(),cover=room||b.shelter,rain=w.rain;
 const gust=.83+.105*Math.sin(.69*t)+.065*Math.sin(1.72*t+.2);
 const patter=Math.pow(rain,.74)*(.058+.017*gust)*(room?.43:cover?.72:1);
 for(let i=0;i<3;i++){
  const {g,f}=air.layers[i];
  const hz=i===2?175+gust*w.wind*260:(room?880:cover?1600:2820)+i*225+rain*310;
  const vol=i===2?(.084*w.wind+.091*rain)*gust*(room?.35:1):patter*(1+.055*Math.sin(i*3+t*.85));
  g.gain.setTargetAtTime(vol,t,.19);f.frequency.setTargetAtTime(hz,t,.17)
 }
 if(b.heat>.18&&t>=air.ember){
  air.ember=t+.11+Math.random()*.58;fireCrackle()
 }
 // A few drips persist after the last shower. No catch-up bursts on resume.
 const drops=rain*6+w.ground*.65;
 if(drops>.06&&t>=air.drop){
  air.drop=t+(.26+Math.random()*1.29)/drops;
  const brim=!cover&&wearing.hat===0&&rain>.1&&Math.random()<.18;
  const hz=brim?1980:cover?600+870*Math.random():1280+Math.random()*3010;
  const level=(.056+.063*Math.random())*(room?.68:1);
  tap34(t,hz,brim?12:cover?5:2.2,level,brim?.126:cover?.145:.062,(2*Math.random()-1)*(brim?.18:.94),hz*(brim?1.01:1.42))
 }
}
