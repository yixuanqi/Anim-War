// One walker per trace, world X/Z and clearance over the local surface in metres.
// Each X/Z landmark must follow the same material point throughout the trace.
export const gaitLimits=Object.freeze({
  contact:.012, drift:.036, depth:.008, clearance:.025, flightSeconds:2/30
});

export function inspectGait(frames,{fps=30,expectedFrames=frames?.length}={}){
  const issues=[],stats={frames:0,contacts:0,maxDrift:0,maxDepth:0,maxFlight:0};
  function missing(index,reason){
    const time=frames?.[index]?.time;
    issues.push({kind:'coverage',index,time:Number.isFinite(time)?time:null,reason});
    return {ok:false,issues,stats};
  }
  if(!Number.isFinite(fps)||fps<=0||!Number.isInteger(expectedFrames)||expectedFrames<2||
    !Array.isArray(frames)||frames.length!==expectedFrames)return missing(0,'frame count or rate');
  const tracks=Array.from({length:2},()=>({toe:null,heel:null}));
  const limit=gaitLimits,epsilon=1e-8;
  let flight=null;
  for(let i=0;i<frames.length;i++){
    const {time,feet}=frames[i]??{};
    if(!Number.isFinite(time)||Math.abs(time-frames[0].time-i/fps)>.1/fps)
      return missing(i,'sample time');
    if(!Array.isArray(feet)||feet.length!==2)return missing(i,'missing foot');
    let lowest=Infinity;
    for(let foot=0;foot<2;foot++)for(const part of ['toe','heel']){
      const point=feet[foot]?.[part];
      if(!Array.isArray(point)||point.length!==3||![...point].every(Number.isFinite))
        return missing(i,'invalid '+foot+'.'+part);
      const [x,y,z]=point;
      lowest=Math.min(lowest,y);
      stats.maxDepth=Math.max(stats.maxDepth,-y);
      if(y < -limit.depth-epsilon)issues.push({kind:'penetration',time,foot,part,depth:-y,point});
      const track=tracks[foot];
      if(y>limit.contact+epsilon){track[part]=null;continue}
      // Measure displacement since planting, including the frame before a
      // restart or direction change. Never reset an anchor on a route boundary.
      if(track[part]===null){
        stats.contacts++;
        track[part]={x,z,time,reported:false};
      }
      const anchor=track[part],drift=Math.hypot(x-anchor.x,z-anchor.z);
      stats.maxDrift=Math.max(stats.maxDrift,drift);
      if(!anchor.reported&&drift>limit.drift+epsilon){
        issues.push({kind:'slip',time,foot,part,drift,since:anchor.time,from:[anchor.x,anchor.z],point});
        anchor.reported=true;
      }
    }
    if(lowest<=limit.clearance+epsilon)flight=null;
    else{
      flight??={time,reported:false};
      const duration=time-flight.time;
      stats.maxFlight=Math.max(stats.maxFlight,duration);
      if(!flight.reported&&duration>=limit.flightSeconds-epsilon){
        issues.push({kind:'airborne',time,since:flight.time,duration,lowest});
        flight.reported=true;
      }
    }
    stats.frames++;
  }
  return {ok:issues.length===0,issues,stats};
}
