'use strict';
// Select opposing free positions around solid wall segments, independently
// requiring the wall centre plane to cover both full eye-to-target segments.
function run(){
  sxMute=true;
  const d=freshSX();beginSX(d);
  const e=d.units.find(u=>u.id==='east24'),p=d.player;
  Object.assign(p,{layer:'land',prone:0,crouch:0,stance:0});
  const rows=[],skipped=[];
  for(const [idx,b] of solidsSX.entries()){
    if(b.id!=='wall'||b.local||b.axes24)continue;
    const horiz=b.r-b.l>b.k-b.f;
    for(const sign of [1,-1])for(const part of [-.25,0,.25]){
      const dx=horiz?0:sign,dz=horiz?sign:0;
      const cx=b.x+(horiz?(b.r-b.l)*part:0),cz=b.z+(!horiz?(b.k-b.f)*part:0);
      const gap=(horiz?b.k-b.f:b.r-b.l)/2+1.1;
      const x=cx-dx*gap,z=cz-dz*gap,ex=cx+dx*gap,ez=cz+dz*gap;
      const info={idx,part,sign,x,z,ex,ez};
      Object.assign(p,{x,z,yaw:Math.atan2(dx,dz)});
      Object.assign(e,{x:ex,z:ez,yaw:Math.atan2(-dx,-dz),layer:'land',mode:'duty'});
      const heights=[eyeSX(e).y,targetSX(p,true).y,targetSX(p,false).y];
      const reason=[p,e].some(a=>riverLane24(a.x,a.z,'land',d.river)!=='land')?'非陆地或越界':
        heights.some(y=>y<=b.b||y>=b.t)?'开口或高度不符':
        bodyBlockedSX(p,x,z)||bodyBlockedSX(p,ex,ez)?'端点被占用':'';
      if(reason){skipped.push({...info,reason});continue;}
      const sight=seeSX(e,p),rays=[true,false].map(h=>traceSX(eyeSX(e),targetSX(p,h)).id);
      let overlap=0;
      for(let i=0;i<Math.ceil(gap*2/.05);i++){
        moveSX(p,dx*.05,dz*.05);
        if(bodyBlockedSX(p,p.x,p.z))overlap++;
      }
      const approach=(p.x-x)*dx+(p.z-z)*dz;
      for(let i=0;i<12;i++)moveSX(p,-dx*.05,-dz*.05);
      const retreat=approach-((p.x-x)*dx+(p.z-z)*dz);
      rows.push({...info,heights,rays,sight,approach,retreat,overlap});
    }
  }
  return {rows,skipped};
}
function analyze({rows,skipped}){
  const checks=[
    ['wall/no-sight',r=>r.sight===0&&r.rays.every(Boolean),'实体墙两侧均不应直视'],
    ['wall/no-tunnel',r=>r.approach>.35&&r.approach<=.61&&r.overlap===0,'角色贴墙时不得进入墙体或被提前挡停'],
    ['wall/back',r=>r.retreat>.59,'从贴墙位置可以反向退出']
  ].map(([id,judge,message])=>{
    const failed=rows.filter(r=>!judge(r));
    return {id,ok:failed.length===0,message,detail:{有效:rows.length,不符合:failed.length,首例:failed[0]}};
  });
  if(!rows.length||new Set(rows.map(r=>r.sign)).size!==2)throw Error('缺少双向墙面样本');
  return {rows,skipped,checks};
}
module.exports={run,analyze};
