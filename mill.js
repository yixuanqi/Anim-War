// All dimensions are in village units. The sails are the sole moving assembly.
function createMillProps(env) {
  const T = THREE, pi = Math.PI, tau=2*pi;
  const {group,mesh}=env;
  const timber=0x844329, bark=0x613922, amber=0xbb6b36, metal=0x59483e;
  function plant(x,z,yaw,scale,name){
    const p=group(env.root,x,env.height(x,z),z);
    p.rotation.y=yaw;p.scale.setScalar(scale);p.name=name;
    return p;
  }
  function add(p,geo,c,x,y,z,w=0){
    const m=mesh(p,geo,c,w);m.position.set(x,y,z);return m;
  }
  const box=(p,c,x,y,z,W,H,D,w=0)=>add(p,new T.BoxGeometry(W,H,D),c,x,y,z,w);
  const drum=(p,c,x,y,z,r,R,h,w=0,n=20)=>add(p,new T.CylinderGeometry(r,R,h,n),c,x,y,z,w);
  const log=(p,c,x,y,z,r,h,w=0)=>drum(p,c,x,y,z,r,r,h,w,14);
  const ring=(p,c,x,y,z,r,t,w=0)=>add(p,new T.TorusGeometry(r,t,7,28),c,x,y,z,w);
  function relief(p,s,c,x,y,z,d,w=0){
    return add(p,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:10}),c,x,y,z,w);
  }
  function arch(p,c,x,y,z,r,h,d,w=0){
    const s=new T.Shape();
    s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h);
    s.absarc(0,h,r,0,pi,false);s.closePath();
    return relief(p,s,c,x,y,z,d,w);
  }
  function beam(p,c,a,b,r){
    const u=new T.Vector3(...a),v=new T.Vector3(...b);
    const m=log(p,c,...u.clone().lerp(v,.5).toArray(),r,u.distanceTo(v));
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return m;
  }
  function mill(x,z,yaw=0,scale=1){
    const p=plant(x,z,yaw,scale,'麦丘风车');
    const radius=y=>3.7-y*.095;
    drum(p,0xffdfae,0,3.7,0,radius(9.1),radius(-1.7),10.8,.064,44);
    drum(p,0xd5ae82,0,-.58,0,3.718,3.926,2.12,.038,36);
    drum(p,0xf1cd97,0,.465,0,3.71,3.75,.18,0,36);
    // Irregular islands of ochre stone showing through the whitewash.
    const stones=[0xf3c995,0xeabc85,0xf6d09a,0xedc597,0xf1cf9e];
    for(let j=0;j<17;j++){
      let a=j*2.39996+.96, h=.95+(j*3.17)%7.22;
      for(let i=0;i<4;i++){
        const y=h+(i>>1)*.476;
        const th=a+((i%2)*1.02+(i>>1)*.54)/radius(y);
        if(Math.cos(th)>.84&&y<4.1||Math.cos(th*4)>.73&&y>5.6)continue;
        const patch=group(p,0,0,0);patch.rotation.y=th;
        const w=.85+.11*Math.sin(j*9+i),h2=.213;
        const s=new T.Shape();
        s.moveTo(-w/2,-.17);s.lineTo(-w*.43,-h2);s.lineTo(.39*w,-h2);
        s.lineTo(.5*w,-.14);s.lineTo(.48*w,.18);s.lineTo(.39*w,h2);
        s.lineTo(-.38*w,.20);s.lineTo(-.5*w,.11);s.closePath();
        relief(patch,s,stones[(i+j*3)%5],0,y,radius(y)-.106,.126).rotation.x=-.095;
      }
    }
    const doorway=group(p,0,0,3.69);doorway.rotation.x=-.092;
    arch(doorway,0xd6a779,0,-.42,-.26,1.16,2.6,.34,.035);
    arch(doorway,bark,0,-.38,.068,.962,2.53,.065,.034);
    arch(doorway,0x9c5936,0,-.26,.129,.836,2.398,.033);
    for(let i=-2;i<=2;i++){
      const u=i*.33,y=2.125+Math.sqrt(.836*.836-u*u);
      box(doorway,0x76422b,u,y*.5,.165,.023,y,.019);
    }
    for(const y of [.51,1.78]){
      box(doorway,metal,-.579,y,.192,.566,.117,.059,.012);
      for(const a of [-.78,-.4])log(doorway,0xd1a777,a,y,.23,.032,.028).rotation.x=pi/2;
    }
    log(doorway,0xeaae51,.57,1.15,.237,.104,.165,.014).rotation.x=pi/2;
    box(p,0xdcac7d,0,.009,3.785,2.32,.295,.88,.036);
    for(let i=0;i<4;i++){
      const w=group(p);w.rotation.y=i*pi/2+.49;
      const sl=group(w,0,6.02,radius(6.02));sl.rotation.x=-.095;
      arch(sl,0xd8a675,0,0,-.118,.451,.914,.19);
      arch(sl,0x67412a,0,.09,.065,.308,.81,.044,.021);
      box(sl,0xb37e53,0,.042,.073,.94,.134,.19,.013);
    }
    drum(p,bark,0,8.94,0,3.32,3.22,.35,.057,32);
    drum(p,0xba432c,0,9.145,0,3.315,3.40,.29,.041,32);
    for(let j=0;j<4;j++){
      const base=9.237+j*1.065;
      const r=3.353-.79*j;
      drum(p,[0xd85e3a,0xcf5234,0xe46840,0xd85835][j],0,base+.544,0,r-.834,r,1.13,0,32);
    }
    drum(p,0xa53d28,0,13.51,0,.036,.291,.37,.025,20);
    // A deep axle keeps the lower tips clear of the inclined plaster shell.
    log(p,bark,0,10.3,2.95,.307,2.15,.026).rotation.x=pi/2;
    const blades=group(p,0,10.3,3.984);
    blades.userData.dynamic=true;blades.rotation.z=pi/4;
    for(let i=0;i<4;i++){
      const wing=group(blades);wing.rotation.z=i*pi/2;
      box(wing,bark,0,3.75,-.073,.281,7.52,.266,.043);
      const sail=new T.Shape();
      sail.moveTo(-.535,1.17);sail.lineTo(.535,1.17);sail.lineTo(1.003,7.51);
      sail.lineTo(-1.003,7.51);sail.closePath();
      relief(wing,sail,0xffedbe,0,0,.003,.128,.032);
      for(let j=1;j<4;j++){
        const v=1.17+j*1.584;
        box(wing,0xefd29c,0,v,.069,1.07+.235*j,.053,.14);
      }
      for(const side of [-1,1]){
        box(wing,timber,side*.771,4.34,.053,.138,6.44,.235,.034).rotation.z=-side*.0737;
      }
      box(wing,timber,0,7.535,.056,2.127,.136,.24,.034);
      box(wing,timber,0,1.165,.047,1.19,.137,.234,.031);
    }
    for(const [c,Z,r,d] of [[bark,.125,.77,.465],[amber,.408,.547,.172],[0x784125,.534,.202,.093]]){
      drum(blades,c,0,0,Z,r,r,d,.045,12).rotation.x=pi/2;
    }
    env.animate(t=>{blades.rotation.z=pi/4-.129*t-.412*skyFX34.drift34.value-.038*Math.sin(.79*t)});
    return p;
  }
  function cart(x,z,yaw=0,scale=1){
    const p=plant(x,z,yaw,scale,'谷仓草车');
    const b=group(p,0,0,-.398);
    log(b,bark,0,.943,0,.132,3.12).rotation.z=pi/2;
    for(const side of [-1,1]){
      const w=group(b,side*1.399,.946,0);w.rotation.y=side*pi/2;
      ring(w,bark,0,0,0,.833,.129,.022);
      ring(w,0xc47a41,0,0,.06,.815,.068);
      for(let i=0;i<5;i++)box(w,0xab5c2d,0,0,0,.092,1.56,.126).rotation.z=pi*i/5;
      drum(w,amber,0,0,.025,.214,.224,.369,.028,10).rotation.x=pi/2;
      log(w,metal,0,0,.245,.112,.09).rotation.x=pi/2;
      box(b,0x955229,side*.791,1.006,1.808,.151,.16,1.95,.023).rotation.x=.19;
      box(b,bark,side*.79,.545,1.31,.117,1.11,.142,.018).rotation.x=-.13;
    }
    box(b,bark,0,1.098,0,2.285,.19,3.65,.037);
    for(let i=0;i<3;i++){
      const Y=1.341+i*.332;
      for(const s of [-1,1]){
        const C=(i+s===1||i===0)?0xc7783e:0xb76032;
        box(b,C,s*1.099,Y,0,.126,.297,3.653,.014);
        box(b,C,0,Y,s*1.737,2.202,.297,.129,.014);
      }
    }
    for(const s of [-1,1])for(const k of [-1,1]){
      box(b,timber,1.146*s,1.649,k*1.553,.163,1.296,.183,.023);
      for(const y of [1.323,2])log(b,metal,1.236*s,y,k*1.553,.041,.045).rotation.z=pi/2;
    }
    for(let i=0;i<8;i++){
      const hay=add(b,new T.IcosahedronGeometry(1,1),[0xf6b32e,0xffcf4e,0xe9a12a][i%3],(i%2-.5)*.742,1.995+Math.sin(i*.878)*.098,(i>>1)*.812-1.24,.015);
      hay.scale.set(.692,.583,.628);
    }
    for(let j=0;j<2;j++){
      const axle=group(b,0,2.66,(j-.5)*1.391);axle.rotation.y=.102-j*.21;
      drum(axle,0xf7bf38,0,0,0,.635,.635,1.662,.039,14).rotation.z=pi/2;
      for(const s of [-1,1]){
        log(axle,0xa97236,s*.59,0,0,.652,.075).rotation.z=pi/2;
        for(const r of [.275,.466])ring(axle,0xd99124,s*.835,0,0,r,.032).rotation.y=pi/2;
      }
    }
    return p;
  }
  function well(x,z,yaw=0,scale=1){
    const p=plant(x,z,yaw,scale,'红瓦水井');
    const stone=[0xd8b796,0xc59978,0xe5c9a2,0xcfa685,0xe3b994];
    drum(p,0xa47657,0,-.27,0,1.412,1.43,2.239,0,16);
    drum(p,0x449a9e,0,.879,0,.959,.959,.063,0,20);
    for(let j=0;j<4;j++)for(let i=0;i<14;i++){
      const a=(i+.5*(j%2))*tau/14;
      const H=j===3?.246:.397;
      const W=j===3?1.522:1.459;
      const q=group(p);q.rotation.y=a;
      const s=new T.Shape();
      s.moveTo(-.211,.946);s.lineTo(.211,.946);s.lineTo(W*.219,W);
      s.lineTo(-W*.219,W);s.closePath();
      // Positive extrusion goes downward; the top stays level.
      relief(q,s,stone[(j*2+i*3)%5],0,.361+.404*j-(j===3?.142:0),0,H,.017).rotation.x=pi/2;
    }
    for(const s of [-1,1]){
      box(p,timber,s*1.283,2.49,0,.246,2.492,.268,.037);
      box(p,amber,s*1.283,3.346,0,.213,.169,3.236,.025);
      for(const d of [-1,1])box(p,0x96532f,s*1.281,2.989,d*.431,.155,1.146,.145,.017).rotation.x=d*.871;
    }
    log(p,amber,0,2.422,0,.147,3.298,.019).rotation.z=pi/2;
    box(p,bark,1.679,2.144,0,.116,.694,.135,.024);
    log(p,timber,1.805,1.855,0,.089,.287).rotation.z=pi/2;
    for(let i=-4;i<=4;i++)ring(p,0xddab59,i*.065,2.422,0,.168,.034).rotation.y=pi/2;
    beam(p,0xb97b37,[.06,2.455,.158],[.06,1.978,.158],.028);
    const bucket=group(p,.061,1.719,.16);
    drum(bucket,0xb66d38,0,-.224,0,.274,.225,.435,.022,14);
    log(bucket,0x633b25,0,-.007,0,.232,.041);
    for(const h of [-.055,-.374])ring(bucket,metal,0,h,0,.266+h*.11,.031).rotation.x=pi/2;
    ring(bucket,metal,0,-.003,0,.259,.021);
    for(const s of [-1,1]){
      const roof=group(p,0,4.425,0);roof.rotation.x=s*.584;
      box(roof,bark,0,0,1.054*s,3.86,.146,2.11,.039);
      for(let i=0;i<3;i++){
        const h=.181-i*.036;
        box(roof,i===1?0xc24a2e:0xd55c36,0,h,(.38+i*.7)*s,3.929,.123,.751,.021);
        for(let k=-4;k<=4;k++)box(roof,0xe86a3d,.427*k,h+.055,(.38+i*.7)*s,.077,.057,.747);
      }
    }
    log(p,0xb0442e,0,4.577,0,.127,3.96,.027).rotation.z=pi/2;
    return p;
  }
  return {mill,cart,well};
}
