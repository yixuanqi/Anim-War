'use strict';
const {connectivity}=require('../../core/reachability.cjs');
// Sample physical clearance on two surfaces. No controls or actor movement here.
// Phase snapshots hold unrelated transient objects at their starting transforms.
function run(){
  sxMute=true;
  const d=freshSX();beginSX(d);
  const p=d.player, pitch=.5;
  const planes=[
    {id:'surface',x:-84,z:-91,w:345,h:271},
    {id:'lower',x:-52,z:-59.5,w:21,h:55}
  ];
  const step=[[1,0],[0,1],[-1,0],[0,-1]];
  const phases=[];
  for(const phase of ['open','warning','broken']){
    d.river.phase=phase;dynamicSX(d);
    const blocked={},grid=[],exit=[];
    for(const g of planes){
      let layer='',links='';
      for(let j=0;j<g.h;j++)for(let i=0;i<g.w;i++){
        const x=g.x+i*pitch,z=g.z+j*pitch;
        let l=riverLane24(x,z,g.id==='lower'?'ford':'land',{phase:'open'});
        if(g.id==='lower'?l!=='ford':l==='ford')l='';
        if(!l){layer+='-';links+='0';continue;}
        if(!riverLane24(x,z,l,d.river)){layer+='X';links+='0';continue;}
        const b=bodyBlockedSX(p,x,z,0,0,0,l);
        if(b){
          blocked[b.id]=(blocked[b.id]||0)+1;layer+='#';links+='0';continue;
        }
        const code={land:'L',timber:'T',stone:'S',ford:'F'}[l];
        let mask=15;
        if(z>=-60.5 && z<=-31.5){
          mask=0;
          for(const [k,[dx,dz]] of step.entries()){
            const a=x+dx*pitch,b=z+dz*pitch,to=riverLane24(a,b,l,d.river);
            if(!to||to==='ford'&&phase==='warning'&&underFall24(a,b)&&!underFall24(x,z))continue;
            mask|=1<<k;
          }
        }
        layer+=code;links+=mask.toString(16);
      }
      grid.push(layer);exit.push(links);
    }
    phases.push({phase,grid,exit,blocked});
  }
  d.river.phase='open';dynamicSX(d);
  // Follow up on the tiny second component. These points are placed by the
  // checker; we have no proof that a normal player can enter this pocket.
  const pocket=[];
  for(const x of [-40.5,-40])for(let i=0;i<16;i++){
    const pos={...p,x,z:-32,layer:'land',prone:0,crouch:0,stance:0};
    const yaw=i*Math.PI/8;
    const start=bodyBlockedSX(pos,x,pos.z)?.id||'';
    for(let k=0;k<48;k++)moveSX(pos,.05*Math.sin(yaw),.05*Math.cos(yaw));
    pocket.push({x,yaw,start,end:[pos.x,pos.z],distance:Math.hypot(pos.x-x,pos.z+32)});
  }
  const objects=[...solidsSX,...transientSX].filter(b=>b.t>.16&&b.b<2.45)
    .map(o=>[o.id,o.l,o.f,o.r,o.k,o.b,o.t]);
  return {planes,pitch,phases,start:[6.5,34],objects,pocket};
}
function analyze({planes,pitch,phases,start,objects,pocket}){
  const offsets=planes.map((_,k)=>planes.slice(0,k).reduce((n,g)=>n+g.w*g.h,0));
  function index(x,z,k=0){
    const g=planes[k],i=(x-g.x)/pitch,j=(z-g.z)/pitch;
    return i>=0&&i<g.w&&j>=0&&j<g.h?offsets[k]+j*g.w+i:-1;
  }
  // The ford can overlap the bridge. Preserve a lower-layer edge during
  // traversal and transfer to land only at the actual banks.
  const summary=phases.map(({phase,grid,exit,blocked})=>{
    const cells=grid.join(''),links=exit.join('');
    const edges=Array.from(cells,c=>'LTSF'.includes(c)?[]:null);
    const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
    for(const [k,g] of planes.entries()){
      for(let j=0;j<g.h;j++)for(let i=0;i<g.w;i++){
        const n=offsets[k]+i+j*g.w;
        if(!edges[n])continue;
        const mask=parseInt(links[n],16);
        for(let bit=0;bit<4;bit++){
          if(!(mask&(1<<bit)))continue;
          const [dx,dz]=dirs[bit],x=g.x+(i+dx)*pitch,z=g.z+(j+dz)*pitch;
          let dest=index(x,z,k);
          if(!edges[dest]){
            dest=index(x,z,1-k);
            if(!edges[dest]||!['LF','FL'].includes(cells[n]+cells[dest]))continue;
          }
          edges[n].push(dest);
        }
      }
    }
    const {counts,states}=connectivity(edges,index(...start));
    const codes={both:'.',unlinked:'?',onlyIn:'>',onlyOut:'<'};
    const mapped=grid.map((s,k)=>Array.from(s,(c,i)=>codes[states[offsets[k]+i]]||c).join(''));
    const disconnected=[];
    const seen=new Set();
    for(let n=0;n<cells.length;n++){
      if(states[n]!=='unlinked'||seen.has(n))continue;
      const q=[n];seen.add(n);
      for(let j=0;j<q.length;j++)for(const v of edges[q[j]]){
        if(states[v]==='unlinked'&&!seen.has(v)){q.push(v);seen.add(v);}
      }
      const k=n>=offsets[1]?1:0,g=planes[k],m=n-offsets[k];
      disconnected.push({x:g.x+m%g.w*pitch,z:g.z+Math.floor(m/g.w)*pitch,layer:cells[n],count:q.length});
    }
    const count=c=>cells.split(c).length-1;
    return {phase,mapped,counts,blocked,restricted:count('X'),obstructed:count('#'),outside:count('-'),
      disconnected:disconnected.sort((a,b)=>b.count-a.count)};
  });
  return {planes,pitch,start,objects,pocket,phases:summary};
}
module.exports={run,analyze};
