'use strict';
// Reproduce a missed-paint interval with real game math and no renderer.
// Camera orientation must match immediately even on the longest interval.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const T=require('../../D24TPS/game/three.js'),{fileSha}=require('../../GameChecker/core/model.cjs');
const [target,id]=process.argv.slice(2);
assert.ok(['D24R6','D24R68'].includes(target));assert.match(id,/^R6-[\w-]+$/);
const root=path.resolve(__dirname,'../..'),src=path.join(root,target,'game'),dir=path.join(root,'Quality/evidence',id);
fs.mkdirSync(dir);
const refs={driver:fileSha(__filename)};
function read(name){const file=path.resolve(src,name);refs[name]=fileSha(file);return fs.readFileSync(file,'utf8')}
const fn=new Function('T',`
const {sin,cos,PI}=Math,V=(...args)=>new T.Vector3(...args),heightSX=()=>0,
camera=new T.PerspectiveCamera(54,16/9,.05,350),hero=new T.Object3D(),D24BANK=false,
mix=(a,b,t)=>a+(b-a)*t,clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const portrait=false,sx={tick:0},sxMouse=false;
let sxAim=false,sxFocus=false,bankLensBlocked24;
${read('../../D24TPS/game/sx-space.js')}
${read('r6-settings.js').split('const r6Controls=')[0]}
const r6Prefs={...r6Comfort};
${read('sx-look.js')}
${read('tps-camera.js')}
return (ms,mode)=>{
 tpsRig=null;sx.tick=0;sxAim=sxFocus=false;
 const p={x:0,z:0,view:.4,pitch:.04,aim:0,stance:0,crouch:0,prone:0,lift:0};
 const data=[];
 const draw=dt=>{
  sx.tick++;r6Camera(p,dt,0);
  const v=V();camera.getWorldDirection(v);
  const yaw=Math.atan2(v.x,v.z),offset=yaw-p.view;
  data.push({dt,angle:Math.abs(Math.atan2(Math.sin(offset),Math.cos(offset))),pitch:Math.abs(-Math.asin(v.y)-p.pitch),
    arm:tpsRig.arm,side:tpsRig.side,height:tpsRig.height,focus:tpsRig.focus,sight:tpsRig.sight,fov:camera.fov});
 };
 r6Prefs.focusZoom=mode==='focus'?6:0;
 draw(.016);
 if(mode==='release'){sxAim=true;for(let n=0;n<90;n++)draw(.016)}
 const before=data.at(-1);data.length=0;
 sxAim=mode==='aim';sxFocus=mode==='focus';
 p.crouch=+(mode==='low');p.view=-2.56;p.pitch=.19;
 draw(Math.min(ms/1000,.2));
 for(let n=0;n<90;n++)draw(.016);
 return {before,data}
}
`)(T);
const checks=[],issues=[];
for(const mode of ['aim','release','focus','low'])for(const ms of [8,16,33,50,83.2,100,150,183.4,200,399.9]){
 const {before,data}=fn(ms,mode),first=data[0],last=data.at(-1);
 const key=mode==='focus'?'focus':mode==='low'?'height':'sight';
 const at=mode==='focus'?1:mode==='low'?1.47:mode==='aim'?1:0;
 const advance=Math.abs((first[key]-before[key])/(at-before[key]));
 const T95=mode==='low'?155:mode==='release'?240:220;
 const cap=1-Math.pow(.05,Math.min(50,ms)/T95);
 const ok=Math.abs(advance-cap)<1e-6&&data.every(f=>f.angle<1e-6&&f.pitch<1e-6)&&Math.abs(last[key]-at)<1e-5;
 if(!ok)issues.push({mode,ms,advance,cap});
 checks.push({mode,ms,advance,cap,ok,before,first,last});
}
const result={target,refs,checks,issues};
fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(result,null,1));
console.log(checks.length,issues.length,issues[0],checks.find(s=>s.mode==='aim'&&s.ms===399.9).advance);
if(issues.length)process.exitCode=1;
