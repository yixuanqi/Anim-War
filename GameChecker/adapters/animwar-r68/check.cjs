'use strict';
const {sin,cos,hypot,atan2,abs,max,min,PI}=Math,D=180/PI,deg=x=>atan2(sin(x),cos(x))*D;
const delta=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const stats=a=>{let v=a.filter(Number.isFinite).sort((a,b)=>a-b),p=q=>v[max(0,Math.ceil(q*v.length)-1)];return {n:v.length,p95:p(.95),p99:p(.99),max:p(1)}};
function shotError(f,s){
 if(!f)throw Error('missing displayed frame');
 const [x,y,w,h]=f.canvas,[u,v]=f.ret||[x+w/2,y+h/2],m=f.matrix,p=f.proj;
 const rx=m.slice(0,3),ry=m.slice(4,7),rz=m.slice(8,11),off=delta(s.a,m.slice(12,15));
 const depth=max(.1,-dot(delta(s.q,m.slice(12,15)),rz)),k=(-depth-dot(off,rz))/dot(s.dir,rz);
 const point=off.map((a,i)=>a+k*s.dir[i]);
 return hypot((dot(point,rx)*p[0]/depth-p[8]-(2*(u-x)/w-1))*w/2,(dot(point,ry)*p[5]/depth-p[9]-(1-2*(v-y)/h))*h/2)
}
function assess(raw,opt={}){
 const {frames,events,ticks=[],shots=[]}=raw,a=frames[0];if(!a||frames.length<2)throw Error('missing frames');
 const fail={},counts={},warn=[],values={},metrics=[],shotsPx=[];
 let yaw=a.view,pitch=a.pitch,cumulative=0,travel=0,prev,lastInput=a.t,stopYaw=a.yaw,stopPitch=a.dip,lo=Infinity,hi=-Infinity,sign=0,reverses=[],flips=[],priorResidual;
 function test(key,bad,f,v){
  if(!bad)return;
  counts[key]=(counts[key]||0)+1;
  const detail={key,i:f.i,tick:f.tick,input:f.input,t:f.t,value:v};
  fail[key]??=detail;if(key.startsWith('G5'))warn.push(detail)
 }
 for(const f of frames){
  if(prev&&(f.i!==prev.i+1||f.t<prev.t)||![f.yaw,f.dip,f.fov,...f.pos].every(Number.isFinite))throw Error('missing or invalid frame '+f.i);
  let dx=0,dy=0;
  if(prev){
   for(const e of events.filter(e=>e.frame===f.i&&e.type==='look')){
    const k=e.focus?.00245*(opt.focus||1):.0045*(opt.look||1)*(1-e.aim)+.0025*(opt.aim||1)*e.aim;
    dx-=e.dx*k*(opt.x||1);dy+=e.dy*k*(opt.y||1)*(opt.invert?-1:1);
    (values.response??=[]).push(f.t-e.t)
   }
   for(const step of ticks.filter(r=>r.tick>prev.tick&&r.tick<=f.tick)){
    const k=name=>+step.keys.includes('Arrow'+name);
    dx+=1.94/30*(k('Left')-k('Right'));dy+=(k('Down')-k('Up'))/30*(opt.invert?-1:1)
   }
   yaw+=dx;pitch=min(1,max(-.78,pitch+dy));travel+=dx*D;cumulative+=deg(f.yaw-prev.yaw);
   if(dx||dy){lastInput=f.t;stopYaw=f.yaw;stopPitch=f.dip}
  }
  const y=opt.axisFromView?f.view:yaw,p=opt.axisFromView?f.pitch:pitch;
  const body=abs(deg(f.body-a.body)),model=abs(deg(f.model-a.model)),drift=hypot(deg(f.yaw-stopYaw),deg(f.dip-stopPitch));
  const error=max(abs(deg(f.yaw-y)),abs(deg(f.dip-p))),roll=abs(f.roll*D);
  const rel=delta(f.pos,f.anchor),planned=delta(f.end,f.anchor),res=delta(rel,planned);
  const local=[dot(res,[-cos(y),0,sin(y)]),dot(res,[sin(y)*sin(p),cos(p),cos(y)*sin(p)]),dot(res,[sin(y)*cos(p),-sin(p),cos(y)*cos(p)])];
  const dt=prev?f.t-prev.t:0,rawDelta=prev?hypot(...delta(f.pos,prev.pos)):0;
  const residual=dt>0?hypot(...delta(local,priorResidual))*16.7/dt:0,zoom=prev?abs(f.fov-prev.fov):0;
  const row={i:f.i,t:f.t,tick:f.tick,dx:dx*D,dy:dy*D,body,model,travel,cumulative,error,roll,residual,rawDelta,zoom,dt,local,dist:f.dist,fov:f.fov,source:f.source,visible:f.visible};
  metrics.push(row);for(const k of ['body','model','error','roll','residual','rawDelta','zoom','dt'])(values[k]??=[]).push(row[k]);
  if(opt.pure)test('G1',body>1||model>1||hypot(f.x-a.x,f.z-a.z)>.001||prev&&f.noise>prev.noise+.001,f,[body,model]);
  test('G2',error>.5||roll>.1,f,[error,roll]);
  if(f.t-lastInput>=1000)test('G2-stop',drift>.2,f,drift);
  test('G3',!opt.variable&&abs(f.fov-((opt.fov??54)+(f.aspect<1?15:0)))>.1||opt.open&&!f.visible,f,f.fov);
  test('G4',f.inside||f.clip||f.path||f.wall||f.clear<.04,f,[f.inside,f.clip,f.path,f.wall,f.clear]);
  test('G5-arm',residual>.25,f,residual);
  test('G5-zoom',!opt.variable&&zoom>1,f,zoom);
  if(prev){
   let ds=f.dist-prev.dist;if(abs(ds)>.003){const next=Math.sign(ds);if(sign&&sign!==next)reverses.push(f.t);sign=next}
   if(f.visible!==prev.visible)flips.push(f.t);
   for(const seq of [flips,reverses]){while(seq.length&&seq[0]<f.t-300)seq.shift()}
   test('G5-cycle',flips.length>=2||reverses.length>=2,f,[flips.length,reverses.length]);
   test('G6',!opt.axisFromView&&abs(dx)>.00001&&abs(deg(f.yaw-prev.yaw))<.00001,f,dx*D)
  }
  if(opt.flat){const r=f.pos[1]-f.floor-(f.end[1]-f.anchor[1]);lo=min(lo,r);hi=max(hi,r);test('G7',hi-lo>.01,f,hi-lo)}
  prev=f;priorResidual=local
 }
 for(const s of shots){let f=frames.find(f=>f.i===s.frame),px=shotError(f,s);shotsPx.push(px);test('G4-shot',!(px<=2)||s.solid!==s.hit,f,px)}
 return {fail,counts,warn,metrics,travel,cumulative,stats:Object.fromEntries(Object.entries(values).map(([k,a])=>[k,stats(a)])),shotsPx}
}
module.exports={assess,stats,shotError,deg}
