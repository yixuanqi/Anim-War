// Shared rabbit tailoring in the original rig's skin units. Segments run
// from proximal -Y to distal +Y. The shoe faces +Z and pivots at the ankle.
{
  function rings(rows,n=18){
    const xyz=[],triangles=[];
    for(const row of rows){
      for(let i=0;i<n;i++){
        const a=TAU*i/n;
        xyz.push(...row(sin(a),cos(a)));
      }
    }
    for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
      const a=n*(j-1)+i,b=n*(j-1)+(i+1)%n;
      triangles.push(a,b,a+n,b,b+n,a+n);
    }
    const last=(rows.length-1)*n;
    for(let i=1;i<n-1;i++)triangles.push(0,i+1,i,last,last+i,last+i+1);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setIndex(triangles);g.computeVertexNormals();
    return g;
  }
  // Each horizontal station can have a different depth, centre and slant.
  function cloth(rows){
    return rings(rows.map(([h,w,d=w,x=0,z=0,fold=0])=>(s,c)=>[s*w+x,h+fold*c,c*d+z]));
  }
  function named(parent,name,g,col,w){
    const m=mesh(parent,g,col,w);
    m.name=name;
    return m;
  }
  // Merge coloured detailing locally. The stitching remains attached to the
  // ankle and the curled fingers follow a single wrist transform.
  function detail(parent,name,draw){
    const pos=[],norm=[],rgb=[],idx=[];
    function add(g,hex){
      const c=new T.Color(hex),offset=pos.length/3;
      for(const i of g.index.array)idx.push(offset+i);
      pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);
      for(let i=0;i<g.attributes.position.count;i++)rgb.push(c.r,c.g,c.b);
      g.dispose();
    }
    function piping(hex,r,points,count=9){
      const path=new T.CatmullRomCurve3(points.map(p=>V(...p)));
      add(new T.TubeGeometry(path,count,r,6),hex);
    }
    draw(add,piping);
    const g=new T.BufferGeometry();
    for(const [key,a] of Object.entries({position:pos,normal:norm,color:rgb}))
      g.setAttribute(key,new T.Float32BufferAttribute(a,3));
    g.setIndex(idx);
    const m=new T.Mesh(g,coat);
    m.name=name;m.castShadow=true;parent.add(m);return m;
  }
  // A curved digit with a tapered pad, elliptical cross section and a
  // rounded tip. Tangents are computed after mirroring the path.
  function digit(path,width,depth){
    return rings(path.map(([x,y,z,r],i)=>{
      const a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)];
      const t=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      const u=V(t.y,-t.x,0).normalize(),v=u.clone().cross(t);
      return (s,c)=>[x+(u.x*width*s+v.x*depth*c)*r,y+(u.y*width*s+v.y*depth*c)*r,z+v.z*depth*c*r];
    }),12);
  }
  function glove(side){
    const palm=cloth([[-.057,.021,.034],[-.054,.043,.068],[-.037,.067,.087],
      [.005,.080,.098],[.040,.073,.085],[.062,.052,.064],[.072,.022,.034]]);
    const paw=named(torso,'palm'+side,palm,fur,.004);
    const ink=paw.children[0],edge=ink.geometry;
    const fingers=detail(paw,'rest'+side,(add,pipe)=>{
      for(let i=-1;i<=1;i++){
        const z=i*.056,q=.013*Math.abs(i);
        add(digit([[0,.017,z,.76],[.008*side,.042,z,1],
          [.006*side,.086-q,z,1],[-.013*side,.108-q,z,.84],
          [-.037*side,.116-q,z,.47],[-.047*side,.114-q,z,.16]],.058,.031),fur);
      }
      add(digit([[-.026*side,.002,.041,.65],[-.064*side,.015,.055,1],
        [-.077*side,.042,.055,1],[-.067*side,.064,.042,.82],
        [-.053*side,.074,.035,.24]],.033,.041),0xffecd0);
      for(const z of [-.028,.028])pipe(0xc9986a,.003,
        [[.037*side,.074,z],[.028*side,.105,z],[-.021*side,.121,z]],5);
    });
    // Skin radius ~0.038 around the rail. The palm bears on the top, the
    // fingers close round the far side, and the thumb opposes them.
    const fist=detail(paw,'curl'+side,add=>{
      for(let i=-1;i<=1;i++){
        const z=i*.057;
        add(digit([[.036*side,-.015,z,.74],[.055*side,-.045,z,1],
          [.066*side,-.079,z,1],[.064*side,-.112,z,1],[.047*side,-.142,z,1],
          [.017*side,-.160,z,.98],[-.013*side,-.161,z,.83],
          [-.029*side,-.152,z,.51],[-.037*side,-.146,z,.17]],.024,.029),i===0?0xfff7e7:fur);
      }
      add(digit([[-.035*side,-.013,.026,.86],[-.058*side,-.043,.045,1],
        [-.071*side,-.078,.046,1],[-.072*side,-.109,.041,.91],
        [-.063*side,-.130,.034,.66],[-.052*side,-.138,.025,.22]],.029,.044),0xffebca);
    });
    fist.visible=false;
    const gunPalm=palm.clone().rotateZ(-side*PI/2).rotateX(-PI/2);
    const gunEdge=edge.clone().rotateZ(-side*PI/2).rotateX(-PI/2);
    // Keep all three grips allocation-free during playback.
    paw.userData.grip=(active,mode)=>{
      const weapon=active&&mode==='weapon';
      fingers.visible=!active;fist.visible=!!active;
      paw.geometry=weapon?gunPalm:palm;
      ink.geometry=weapon?gunEdge:edge;
      fist.rotation.set(weapon?-PI/2:0,0,weapon?-side*PI/2:0);
    };
    return paw;
  }

  function bootShape(side,stations){
    // The heel is narrower than the toe box. Sweep the arch away from the
    // ground and roll the front edge up without shortening the heel strike.
    return rings(stations.map(([y,w,heel,toe,roll=0])=>(s,c)=>{
      const z=.5*(toe+heel)+.5*(toe-heel)*c;
      const spread=1+.11*c-.075*Math.exp(-(((z-.018)/.048)**2));
      const rise=.021*Math.max(0,(z-.15)/.114)**2+.008*Math.exp(-(((z-.018)/.038)**2));
      return [w*Math.sign(s)*Math.abs(s)**.84*spread-side*.009*Math.max(c,0)**2,y+roll*rise,z];
    }),28);
  }
  function bootPair(side){
    const foot=group(hero);foot.name='boot'+side;
    const shape=rows=>bootShape(side,rows);
    named(foot,'sole',shape([[-.201,.092,-.134,.240,1],[-.201,.121,-.151,.256,1],
      [-.194,.133,-.156,.263,1],[-.181,.136,-.157,.264,1],
      [-.159,.135,-.155,.262,.77],[-.151,.124,-.148,.253,.74]]),0x532f26,.008);
    named(foot,'vamp',shape([[-.158,.12,-.146,.246,.7],[-.134,.128,-.148,.254,.7],
      [-.109,.126,-.144,.245,.7],[-.086,.122,-.142,.222,.48],
      [-.067,.119,-.137,.19,.30],[-.049,.116,-.129,.134],
      [-.023,.114,-.129,.108],[.01,.117,-.131,.106],[.032,.122,-.133,.115],
      [.076,.126,-.133,.123],[.087,.112,-.127,.113]]),boot,.008);
    detail(foot,'welt'+side,(add,pipe)=>{
      const rim=0xc98646,hide=0x764029,tan=0xf0bb71;
      add(shape([[-.163,.133,-.157,.263,.77],[-.156,.138,-.158,.265,.74],
        [-.145,.137,-.156,.264,.72],[-.141,.131,-.151,.259,.71]]),rim);
      add(shape([[.049,.124,-.134,.119],[.059,.133,-.141,.125],
        [.095,.134,-.141,.125],[.106,.128,-.136,.122],[.106,.108,-.115,.103]]),hide);
      add(shape([[.079,.134,-.142,.126],[.088,.135,-.142,.127]]),rim);
      // Heel seam and the short leather pull loop, visible from behind.
      for(const u of [-1,1])pipe(hide,.005,[[u*.044,-.138,-.140],[u*.04,-.078,-.132],
        [u*.034,-.011,-.124],[u*.038,.058,-.133]],6);
      pipe(rim,.013,[[0,.032,-.133],[0,.092,-.144],[0,.122,-.130],[0,.122,-.110],[0,.075,-.1]],8);
      // Two crossed pairs follow the slope of the instep.
      for(const u of [-1,1]){
        pipe(tan,.008,[[u*.061,-.052,.124],[0,-.034,.127+u*.005],[-u*.061,-.01,.091]],5);
        pipe(tan,.008,[[u*.061,-.01,.091],[0,.012,.119+u*.005],[-u*.061,.039,.104]],5);
        for(const [y,z] of [[-.052,.124],[-.01,.091],[.039,.104]])
          add(new T.SphereGeometry(.014,8,5).translate(u*.061,y,z),0x633526);
      }
      const seam=[[-.117,-.14],[-.11,-.104],[-.10,-.086],[-.09,-.076],
        [-.07,-.066],[-.04,-.062],[0,-.061],[.04,-.064],[.06,-.067],
        [.08,-.078],[.09,-.086],[.10,-.101],[.11,-.14]];
      pipe(hide,.003,seam.map(([x,y])=>[side*x,y,.173]),26);
    });
    return foot;
  }
  // Compress the cloth at the top of the boot. Use the bind mesh every time
  // so that a changing ankle angle cannot accumulate any deformation.
  function trouserHem(calf){
    const g=calf.geometry,edge=calf.children[0].geometry;
    const p=g.attributes.position,rest=p.clone(),n=g.attributes.normal;
    const q=edge.attributes.position,v=V(),a=new T.Matrix4(),b=new T.Matrix4();
    const smooth=T.MathUtils.smoothstep;
    calf.userData.tuck=foot=>{
      calf.updateMatrix();foot.updateMatrix();
      a.copy(foot.matrix).invert().multiply(calf.matrix);
      b.copy(a).invert();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(rest,i).applyMatrix4(a);
        if(v.y<.215){
          const r=Math.hypot(v.x,v.z+.01);
          const t=(1-smooth(v.y,.16,.215))*smooth(r,.063,.108);
          const h=.106+.04*smooth(r,.11,.24)-v.y;
          v.y+=.5*(h+sqrt(h*h+.00022))*t;
          v.applyMatrix4(b);
          p.setXYZ(i,v.x,v.y,v.z);
        }else p.setXYZ(i,rest.getX(i),rest.getY(i),rest.getZ(i));
      }
      p.needsUpdate=true;
      g.computeVertexNormals();
      for(let i=0;i<p.count;i++)q.setXYZ(i,p.getX(i)+.004*n.getX(i),
        p.getY(i)+.004*n.getY(i),p.getZ(i)+.004*n.getZ(i));
      q.needsUpdate=true;
    };
  }
  for(const side of [-1,1]){
    // A shallow cap, a broad deltoid and two oblique folds at the elbow.
    const upper=named(torso,'upper'+side,cloth([
      [-.22,.024],[-.209,.067],[-.184,.101],[-.139,.127],[-.075,.135],
      [-.015,.127,.126],[.035,.123,.119],[.065,.117,.117,0,0,.012],
      [.078,.123,.119,0,0,.013],[.094,.115,.115,0,0,.01],[.128,.111],
      [.166,.094],[.201,.062],[.22,.022]]),green,.005);
    const fore=named(torso,'fore'+side,cloth([
      [-.19,.021],[-.172,.058],[-.143,.091],[-.097,.112],
      [-.076,.116,.114,0,0,-.009],[-.061,.11,.109,0,0,-.01],
      [-.044,.119,.115,0,0,-.01],[-.016,.114],[.051,.106],[.084,.102],
      [.114,.091],[.157,.067],[.19,.027]]),green,.004);
    const cuff=named(torso,'cuff'+side,cloth([[-.047,.105],[-.041,.116],
      [-.026,.116],[-.021,.111],[.032,.11],[.042,.102],[.043,.082]]),0x85802f,.006);
    const paw=glove(side);
    arms.push({upper,fore,cuff,paw,side,shoulder:V(),elbow:V()});
    const thigh=named(hero,'thigh'+side,cloth([
      [-.224,.025],[-.205,.079],[-.171,.129],[-.113,.147,.154],
      [-.039,.15,.152],[.036,.141,.145],[.076,.135,.143,0,0,.013],
      [.089,.141,.147,0,0,.012],[.104,.134,.14],[.151,.126],
      [.193,.086],[.224,.032]]),olive,.005);
    const calf=named(hero,'calf'+side,cloth([
      [-.19,.024],[-.17,.071],[-.139,.115],[-.103,.128,.131],
      [-.045,.128,.132],[-.007,.122,.125],[.019,.128,.13,0,0,.012],
      [.034,.115,.119,0,0,.013],[.054,.108],[.108,.094],[.155,.065],[.19,.019]]),olive,.004);
    const foot=bootPair(side);
    trouserHem(calf);
    legs.push({side,thigh,calf,foot});
  }
}
