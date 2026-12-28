// The Maison and the belfry share a half-round pantile roof, lime render,
// limestone details and carpentry. Every measurement is in local metres.
function createBuilders(env) {
  const T=THREE, {group,mesh:add}=env, pi=Math.PI, sides=[-1,1];
  const palettes=[
    [0xffe5b6,0x74853f,0xea7647,0xff9361,0xce512c],
    [0xffdc9c,0x587f85,0xc95936,0xf88046,0xbc432d],
    [0xffedd0,0x63834c,0xde6642,0xee8961,0xc74c33]
  ];
  function place(m,x,y,z){m.position.set(x,y,z);return m}
  function box(p,x,y,z,w,h,d,color,ink=0) {
    return place(add(p,new T.BoxGeometry(w,h,d),color,ink),x,y,z);
  }
  function wallSide(p,x,z,yaw){
    const side=group(p,x,0,z);
    side.rotation.y=yaw;
    return side;
  }
  function at(x,z,yaw,scale){
    const p=group(env.root,x,env.height(x,z),z);
    p.rotation.y=yaw;p.scale.setScalar(scale);
    return p;
  }
  // A closed five-sided prism, including the plaster gable ends.
  function walls(p,w,d,eave,peak,color){
    const g=new T.Shape();
    g.moveTo(-d/2,-1.7);g.lineTo(d/2,-1.7);g.lineTo(d/2,eave);
    g.lineTo(0,peak);g.lineTo(-d/2,eave);g.closePath();
    const shape=new T.ExtrudeGeometry(g,{depth:w,bevelEnabled:false});
    shape.translate(0,0,-w/2).rotateY(pi/2);
    add(p,shape,color,.052);
    box(p,0,-.681,0,w+.12,1.962,d+.12,0xd2ab82,.021);
  }
  // Curved ridges formed from four strips per column. A fixed number of
  // combined colour buffers is independent of the number of tiles.
  function roof(p,w,d,eave,rise,tiles){
    const width=w+.98, length=Math.hypot(rise,d/2)+.49, pitch=Math.atan2(rise,d/2);
    const count=Math.round(width/.82),step=width/count;
    const rows=Math.ceil(length/1.38), run=length/rows;
    for(const side of sides){
      const plane=group(p,0,eave+rise,0);
      plane.rotation.y=side<0?pi:0;
      const g=group(plane);
      g.rotation.x=pitch;
      box(g,0,.045,length/2,width,.18,length,0x893f26,.051);
      box(g,0,.135,length/2,width-.06,.04,length,tiles[2]);
      const batches=[[],[],[]];
      for(let i=0;i<count;i++){
        for(let row=0;row<rows;row++){
          const vertices=batches[(i*7+row*11)%13===3?1:((i*3+row*5)%11===1?2:0)];
          const x=i*step-width*.5+.016,z=row*run;
          for(let j=0;j<4;j++){
            const point=(a,b)=>[x+(step-.032)*a/4,.154+.11*Math.sin(a*pi/4)+b*.047,z+b*run];
            const a=point(j,0), b=point(j+1,0), c=point(j,1), f=point(j+1,1);
            vertices.push(...a,...c,...b,...b,...c,...f);
            const lipA=[c[0],.143,c[2]], lipB=[f[0],.143,f[2]];
            vertices.push(...c,...lipA,...f,...f,...lipA,...lipB);
          }
        }
      }
      batches.forEach((verts,i)=>{
        if(!verts.length)return;
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
        geo.computeVertexNormals();
        add(g,geo,tiles[i],0);
      });
      for(const s of sides)box(g,s*(width*.5-.048),.14,length/2,.112,.177,length,tiles[2],.022);
    }
    const cap=add(p,new T.CylinderGeometry(.26,.26,width+.13,10),tiles[0],.032);
    cap.rotation.z=pi/2;cap.position.y=eave+rise+.104;
  }
  function arch(p,x,y,z,w,h,d,color,ink=0){
    const r=w/2,top=h-r;
    const shape=new T.Shape();
    shape.moveTo(-r,0);shape.lineTo(r,0);shape.lineTo(r,top);
    shape.absarc(0,top,r,0,pi,false);shape.lineTo(-r,0);
    const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:6});
    return place(add(p,geo,color,ink),x,y,z);
  }
  function door(p,x,y,scale=1){
    const frame=group(p,x,y,0);
    frame.scale.setScalar(scale);
    arch(frame,0,-.15,.02,1.99,3.43,.145,0xe5bf8d,.034);
    arch(frame,0,-.15,.15,1.69,3.26,.063,0x562c23,.029);
    arch(frame,0,-.14,.21,1.46,3.115,.022,0x925031);
    for(let i=-2;i<=2;i++){
      const h=2.385+Math.sqrt(.73*.73-i*i*.0784);
      box(frame,i*.28,h/2-.14,.24,.024,h,.015,0x68361f);
    }
    for(const h of [.54,2.01])box(frame,-.466,h,.26,.525,.076,.055,0x4e3429);
    box(frame,.473,1.242,.263,.102,.314,.045,0x5b3620);
    place(add(frame,new T.SphereGeometry(.086,7,5),0xffb738,.012),.473,1.22,.325);
    box(frame,0,-.098,.32,2.27,.361,.73,0xdab38c,.027);
    box(frame,0,3.193,.163,.317,.285,.153,0xffdcad,.023);
    return frame;
  }
  function window(p,x,y,shutter,features=false){
    const panel=group(p,x,y,.015);
    panel.scale.x=p.userData.paneWidth;
    box(panel,0,0,.069,1.42,1.62,.16,0x785136,.039);
    box(panel,0,0,.16,1.21,1.406,.048,0x493934);
    box(panel,0,.318,.19,1.105,.605,.025,0x616158);
    box(panel,0,0,.217,.092,1.456,.082,0xffd699);
    box(panel,0,0,.209,1.226,.097,.084,0xffd699);
    box(panel,0,-.869,.136,1.726,.179,.406,0xffdfab,.024);
    if(shutter) for(const s of sides){
      const leaf=group(panel,s*1.053,0,.121);
      leaf.rotation.y=-s*.11;
      box(leaf,0,0,0,.613,1.621,.137,shutter,.044);
      for(const level of [-.54,.54]){
        box(leaf,0,level,.083,.575,.077,.064,shutter);
        box(leaf,-s*.246,level,.119,.147,.074,.046,0x5d492b);
      }
    }
    if(features){
      box(panel,0,-.798,.37,1.53,.341,.382,0xb45b34,.026);
      box(panel,0,-.65,.37,1.62,.124,.44,0xdb7847,.019);
      for(let i=-2;i<=2;i++){
        const bush=place(add(panel,new T.IcosahedronGeometry(.225,0),i%2?0x709340:0x8caf32,0),i*.272,-.543,.365);
        bush.scale.set(1,.78,1);
        place(add(panel,new T.IcosahedronGeometry(.114,0),i%2?0xffc53e:0xf45945,0),i*.272+.041,-.393+(i%2)*.035,.458);
      }
    }
  }
  function trim(p,width){
    for(const s of sides){
      for(let i=0;i<4;i++){
        const w=i%2?.47:.75;
        box(p,(width/2-w/2+.022)*s,.463+i*.39,.046,w,.351,.118,i%2?0xe2bd91:0xebcba4,.009);
      }
    }
  }
  function house({x,z,a,s,v:variant,sy,paneScale}){
    const p=at(x,z,a,s),v=variant%3;
    p.scale.y=sy;
    const roofRatio=s/sy;
    function facade(x,z,yaw){
      const side=wallSide(p,x,z,yaw);
      side.userData.paneWidth=paneScale/s;
      return side
    }
    const [cream,shutter,...tiles]=palettes[v];
    walls(p,10,7.4,6.1,6.1+3.1*roofRatio,cream);
    // Keep the same roof pitch, chimney proportions and tile depth on narrow lots.
    const top=group(p,0,6.1,0);top.scale.y=roofRatio;
    roof(top,10,7.4,0,3.1,tiles);
    const flip=v===1?-1:1;
    const front=facade(0,3.7,0),back=facade(0,-3.7,pi);
    trim(front,10);trim(back,10);
    const doorX=-2.346*flip,doorWidth=1.32+.2*(s-.84);
    door(front,doorX,0).scale.x=doorWidth/s;
    const dx=doorX*s,dz=4.61*s;
    const rise=env.height(x,z)-env.height(x+dx*Math.cos(a)+dz*Math.sin(a),z+dz*Math.cos(a)-dx*Math.sin(a));
    if(rise>.23){
      box(front,doorX,-.27,.61,2.44*doorWidth/s,.29,.83,0xcdab86,.017);
      if(rise>.49)box(front,doorX,-.47,.84,2.54*doorWidth/s,.27,1.04,0xc49770,.015);
    }
    window(front,1.92*flip,1.94,shutter,true);
    window(front,1.867*flip,4.676,shutter);
    if(v!==0) window(front,-2.318*flip,4.676,shutter);
    for(const s of sides){
      window(back,2.37*s,4.615,shutter);
      window(back,2.37*s,1.916,s>0?shutter:null);
      const end=facade(5*s,0,s*pi/2);
      trim(end,7.4);
      window(end,0,6.1+.81*roofRatio,null);
      window(end,s*1.438,2,shutter);
      window(end,-s*1.169,4.19,null);
    }
    const cx=-2.553*flip;
    box(top,cx,2.824,-.76,1.041,3.447,.95,0xf2cea0,.053);
    box(top,cx,4.448,-.76,1.272,.356,1.199,0xffdfad,.053);
    box(top,cx,4.628,-.76,.84,.065,.701,0x6e4935);
    return p;
  }
  function chapelWindow(p,x,y,s){
    const w=group(p,x,y,0);w.scale.setScalar(s);
    arch(w,0,0,.015,1.37,3.18,.147,0xf1cc99,.036);
    arch(w,0,.137,.16,1.054,2.85,.032,0x445061,.025);
    box(w,0,1.467,.222,.081,2.716,.082,0xffd491);
    box(w,0,1.95,.225,1.047,.107,.07,0xffd491);
    box(w,0,.063,.128,1.491,.125,.362,0xffd9a7);
  }
  function clock(p){
    const clockFace=group(p,0,9.958,.12);
    for(const [r,d,z,color] of [[1.175,.207,0,0x644d41],[1.052,.144,.092,0xffdf97],[.955,.109,.151,0xfff4cc]]){
      const face=place(add(clockFace,new T.CylinderGeometry(r,r,d,28),color,0),0,0,z);face.rotation.x=pi/2;
    }
    for(let i=0;i<12;i++){
      const a=group(clockFace);a.rotation.z=i*pi/6;
      box(a,0,.817,.222,.057,i%3?.116:.184,.043,0x654639);
    }
    for(const [l,angle] of [[.542,1.048],[.752,-.955]]){
      const a=group(clockFace);a.rotation.z=angle;
      box(a,0,l/2,.254,.098,l,.068,0x3d3b34);
    }
  }
  function church(x,z,yaw=0,scale=1){
    const p=at(x,z,yaw,scale);
    const nave=group(p);nave.rotation.y=pi/2;
    walls(nave,15,9,6.25,9.587,0xffe9be);
    roof(group(nave,.33,0,0),14.56,9,6.25,3.337,[0xd76542,0xeb7952,0xc74b33]);
    for(const s of sides){
      const side=wallSide(p,s*4.5,0,s*pi/2);
      for(let n=-2;n<=2;n++){
        box(side,n*3.58,2.637,.179,.511,6.101,.537,0xeac89c,.036);
      }
      for(let n=-1.5;n<=1.5;n++)chapelWindow(side,n*3.58,1.519,1.139);
    }
    const rear=wallSide(p,0,-7.5,pi);
    for(let i=-1;i<=1;i++)chapelWindow(rear,2.064*i,1.447,1.162);
    const tower=group(p,0,0,5.482);
    box(tower,0,5.845,0,4.418,15.09,4.484,0xffe0ad,.066);
    box(tower,0,13.215,0,4.852,.472,4.859,0xf2c897,.05);
    box(tower,0,8.282,0,4.595,.219,4.668,0xefbe89,.035);
    for(const s of sides){
      const side=wallSide(tower,2.209*s,0,s*pi/2);
      for(let i=-1;i<=1;i+=2)chapelWindow(side,.91*i,10,.836);
    }
    const doorSide=wallSide(tower,0,2.242,0);
    door(doorSide,0,0,1.357);
    trim(doorSide,4.418);clock(doorSide);
    for(const s of sides)chapelWindow(doorSide,s*.819,11.534,.455);
    clock(wallSide(tower,0,-2.242,pi));
    for(const [rTop,rBot,h,y,col] of [[2.666,3.75,.796,13.81,0x50617a],[.137,2.676,4.263,16.311,0x53647f]]){
      const spire=place(add(tower,new T.CylinderGeometry(rTop,rBot,h,4),col,.054),0,y,0);
      spire.rotation.y=pi/4;
    }
    box(tower,0,18.799,0,.137,1.167,.129,0x614031,.024);
    box(tower,0,18.997,0,.788,.122,.119,0x614031,.023);
    return p;
  }
  return {house,church};
}
