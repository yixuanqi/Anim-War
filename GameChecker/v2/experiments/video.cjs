'use strict';
// C2.5. Estimate lateral drift from a pair of render passes, never from pose
// transforms: ordinary image, then the exact same view without head geometry.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {env}=require('../core/harness.cjs');
const {digest}=require('../core/integrity.cjs');
const options={viewport:{width:416,height:360}};
function probe(){
 const film=document.createElement('canvas');film.width=832;film.height=408;
 const ctx=film.getContext('2d',{willReadFrequently:true}),lens=new T.PerspectiveCamera(39,416/360,.1,140);
 let unit,axis,rig,side;
 window.videoSetup=()=>{
  const d=freshSX(),p=d.player;unit=d.units.find(e=>e.role==='guard'&&!e.watch24);
  if(!unit)throw Error('No on-foot armed actor');
  const xs=solidsSX.map(b=>b.x),zs=solidsSX.map(b=>b.z);
  const candidates=[];
  for(let x=Math.ceil(Math.min(...xs));x<=Math.max(...xs);x+=4)
  for(let z=Math.ceil(Math.min(...zs));z<=Math.max(...zs);z+=4)
  for(let yaw of [0,Math.PI,Math.PI/2,-Math.PI/2]){
   const dx=sin(yaw),dz=cos(yaw),q={x:x+dx*27,z:z+dz*27};
   if(d.units.some(e=>e!==unit&&gapSX(e,q)<30))continue;
   let ok=true,h=[];
   for(let i=-1;i<=28;i++){
    const a=x+dx*i,b=z+dz*i;
    if(riverLane24(a,b,'land',d.river)!=='land'||blockSX(a,b,3,i<15?5.45:1)){ok=false;break}
    h.push(heightSX(a,b))
   }
   if(!ok)continue;
   if(traceSX(V(x,h[1]+1.65,z),V(q.x,h[28]+.51,q.z)).id)continue;
   const score=Math.max(...h)-Math.min(...h)+.003*Math.hypot(x,z);
   candidates.push({x,z,q,yaw,score});
  }
  candidates.sort((a,b)=>a.score-b.score);const l=candidates[0];if(!l)throw Error('No clear observation corridor');
  Object.assign(unit,{x:l.x,z:l.z,yaw:l.yaw});
  Object.assign(p,{...l.q,view:l.yaw,yaw:l.yaw,prone:1,stance:2,crouch:0,pitch:-.12});
  beginSX(d);axis=V(sin(l.yaw),0,cos(l.yaw));side=V(axis.z,0,-axis.x);
  rig=dutyActorsSX.get(unit.id);
  return {found:candidates.length,l,id:unit.id,pose:'prone',input:'Space',valid:validSX(d)&&!bodyBlockedSX(p,p.x,p.z),height:canvas.height,width:canvas.width}
 };
 window.gcFilm=()=>{
  stepSX();drawDutySX(sx,1/30);
  const center=rig.root.position.clone(),prev=scene.background;
  ctx.fillStyle='#112728';ctx.fillRect(0,0,832,408);
  const render=(dir,x)=>{
   lens.position.copy(center).addScaledVector(dir,5.25);lens.position.y+=1.52;
   lens.lookAt(center.x,center.y+1.26,center.z);
   renderer.render(scene,lens);ctx.drawImage(canvas,x,0,416,360)
  };
  const visibility=rig.head.visible;let n=0,sum=0,sy=0;
  try{
   if(!prev)scene.background=new T.Color(0xbfd7e4);
   render(axis,0);const before=ctx.getImageData(0,0,416,360);
   rig.head.visible=false;render(axis,0);const after=ctx.getImageData(0,0,416,360);
   for(let i=0;i<before.data.length;i+=4){
    if(Math.abs(before.data[i]-after.data[i])+Math.abs(before.data[i+1]-after.data[i+1])+Math.abs(before.data[i+2]-after.data[i+2])>85){
     const y=Math.floor(i/1664);if(y>220)continue;
     n++;sum+=(i/4)%416;sy+=y
    }
   }
   ctx.putImageData(before,0,0);
   rig.head.visible=visibility;render(side,416);
  }finally{rig.head.visible=visibility;scene.background=prev}
  ctx.font='bold 17px "Microsoft Yahei",sans-serif';ctx.fillStyle='#f8eaca';
  ctx.fillText('正面   /   '+(sx.tick/30).toFixed(2)+' s      '+(n>400?'头部中心  '+(sum/n-208).toFixed(1)+' px':'遮挡'),15,390);
  ctx.fillText('侧面   /   '+(unit.mode==='search'?'搜索':unit.mode==='contact'?'接敌':'观察')+'     '+(unit.speed||0).toFixed(2)+' m/s     0.5 ×',432,390);
  ctx.fillStyle='#f1bc62';ctx.fillRect(415,0,2,360);
  return {tick:sx.tick,mode:unit.mode,speed:unit.speed||0,yaw:unit.yaw,pixels:n,cx:n?sum/n:null,cy:n?sy/n:null,gun:rig.rifle.visible,jpg:film.toDataURL('image/jpeg',.89).split(',')[1]}
 }
}
function metrics(frames){
 const fit=frames.filter(f=>f.speed>1&&f.mode==='search'&&f.pixels>=400);
 const q=(xs,p)=>xs.slice().sort((a,b)=>a-b)[Math.floor((xs.length-1)*p)];
 const med=q(fit.map(f=>f.pixels),.5);
 const stable=fit.filter(f=>f.pixels>med*.65&&f.pixels<med*1.35&&Math.cos(f.yaw-fit[0].yaw)>.995);
 if(stable.length<20)return {coverage:stable.length,unscored:true};
 const xs=stable.map(f=>f.cx),swing=q(xs,.95)-q(xs,.05),width=Math.sqrt(med);
 let changes=0,last=0;const middle=q(xs,.5);
 for(const a of xs){const sign=a>middle+width*.018?1:a<middle-width*.018?-1:0;if(sign){if(last&&last!==sign)changes++;last=sign}}
 return {coverage:stable.length,medianArea:med,widthProxy:width,p90Pixels:swing,relative:swing/width,changes,first:stable[0].tick,last:stable.at(-1).tick}
}
async function collect(page,dir){
 const setup=await page.evaluate(()=>videoSetup());
 if(!setup.valid)throw Error('Invalid footage origin');
 await page.keyboard.press('Space');
 const frames=[],images=[];
 for(let i=0;i<123;i++){
  const {jpg,...frame}=await page.evaluate(()=>gcFilm());
  const img=Buffer.from(jpg,'base64');images.push(img);frames.push(frame);
  if([14,29,54,80,104,122].includes(i))fs.writeFileSync(path.join(dir,'t'+frame.tick+'.jpg'),img);
 }
 const f=path.join(dir,'motion.mp4');
 const enc=spawnSync(env.FFMPEG_PATH||'ffmpeg',['-v','error','-f','image2pipe','-framerate','15','-c:v','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','-n',f],{input:Buffer.concat(images),env,windowsHide:true,timeout:90000});
 if(enc.status!==0)throw Error(enc.stderr?.toString()||enc.error||'encode');
 const verify=spawnSync(env.FFMPEG_PATH||'ffmpeg',['-v','error','-xerror','-i',f,'-f','null','-'],{env,windowsHide:true});
 if(verify.status!==0)throw Error('decode failure');
 return {setup,frames,coverage:metrics(frames),video:digest(f)}
}
function analyse(data){
 const v=metrics(data.frames);return v.unscored?[{rule:'unscored',detail:v}]:v.relative>.075&&v.changes>=3?[{rule:'visual-sway',location:[v.first,v.last],detail:v}]:[]
}
module.exports={probe,collect,analyse,options,metrics};

