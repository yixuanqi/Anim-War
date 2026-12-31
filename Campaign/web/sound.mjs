// Short diegetic effects only. No score and no external sound files.
let audio,muted=false;
export function mute(value){muted=value;if(audio)audio[value?'suspend':'resume']().catch(()=>{})}
export function sound(kind){
  if(muted)return;
  try{
    audio??=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    const presets={step:[82,.087,.04],paper:[980,.16,.024],water:[270,.24,.048],
      knock:[134,.139,.11],bell:[729,.59,.05],gate:[61,.22,.07]};
    const [f,d,v]=presets[kind]??presets.knock;
    const t=audio.currentTime,g=audio.createGain();
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(v,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    g.connect(audio.destination);
    const tone=audio.createOscillator();tone.type=kind==='bell'?'sine':'triangle';
    tone.frequency.setValueAtTime(f,t);tone.frequency.exponentialRampToValueAtTime(f*(kind==='bell'?.996:.51),t+d);
    tone.connect(g);tone.start(t);tone.stop(t+d);
    if(kind==='bell')return;
    const n=audio.createBufferSource(),filter=audio.createBiquadFilter();
    const b=audio.createBuffer(1,Math.ceil(d*audio.sampleRate),audio.sampleRate),a=b.getChannelData(0);
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
    n.buffer=b;filter.type='lowpass';filter.frequency.value=kind==='paper'?4900:f*5;
    n.connect(filter);filter.connect(g);n.start(t);
  }catch{}
}
