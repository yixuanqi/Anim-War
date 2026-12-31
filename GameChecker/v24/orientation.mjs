// Supplementary telemetry after blind review. No comfort score or change to
// the sealed suite. WebGL perspective clip.w is camera-space forward depth.
export function orientation(frames){
  if(!Array.isArray(frames)||frames.length<2)throw Error('need consecutive frames');
  let last,peak=0,peakPitchRate=0,sweep=0,peakStep=0;
  let minPitch=90,maxPitch=-90;
  const factor=180/Math.PI,shots=[];
  for(const f of frames){
    if(!Number.isFinite(f.time)||f.matrix?.length!==16||!Array.from(f.matrix).every(Number.isFinite))
      throw Error('missing camera sample');
    const axis=[3,7,11].map(i=>f.matrix[i]),length=Math.hypot(...axis);
    if(length<1e-7)throw Error('expected perspective camera');
    const dir=axis.map(x=>x/length),pitch=-Math.asin(dir[1])*factor;
    minPitch=Math.min(pitch,minPitch);maxPitch=Math.max(pitch,maxPitch);
    if(last){
      const dt=(f.time-last.time)/1000;
      if(dt<=0||dt>.10001)throw Error('missing interval or cut');
      const dot=dir.reduce((s,x,i)=>s+x*last.dir[i],0);
      const angle=Math.acos(Math.max(-1,Math.min(1,dot)))*factor;
      const step=Math.abs(pitch-last.pitch);
      peak=Math.max(peak,angle/dt);
      peakPitchRate=Math.max(peakPitchRate,step/dt);
      peakStep=Math.max(peakStep,step);sweep+=step;
    }
    last={dir,pitch,time:f.time};
    shots.push(pitch);
  }
  return {count:shots.length,from:shots[0],to:shots.at(-1),minPitch,maxPitch,
    totalPitchTravel:sweep,peakStep,peakPitchRate,peakTurnRate:peak};
}
