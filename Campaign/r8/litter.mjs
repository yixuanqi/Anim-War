// Folding poles and a canvas sling. All dimensions below are local to the
// stretcher, so the carrier's dip rotates the head support and bedding too.
const { PI, sin, cos, abs, sqrt, exp } = Math;
const bell = x => exp(-x*x);
const signed = (x,p) => Math.sign(x)*Math.pow(abs(x),p);

export function litter(ctx,k,bed,patient) {
  const {T}=ctx, {box}=k;
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const paints=new Map();
  function piece(parent,name,geometry,color) {
    if(!paints.has(color))paints.set(color,new T.MeshLambertMaterial({color}));
    const m=new T.Mesh(geometry,paints.get(color));m.name=name;
    m.castShadow=m.receiveShadow=true;
    parent.add(m);return m;
  }
  function rod(parent,name,a,b,r,c){
    const d=b.clone().sub(a);
    const m=piece(parent,name,new T.CylinderGeometry(r,r,d.length(),14),c);
    m.position.copy(a).lerp(b,.5);
    m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());
    return m;
  }
  // The hand contacts the outside of the linen. The wrap shares the rail's
  // surface radius and sits on a thinner wooden handle.
  const oak=0x8e5d3b,leather=0x594330,brass=0xc8a168,hemp=0xc7ab76;
  for(const side of [-1,1]){
    const x=side*.4;
    rod(bed,'rail'+side,v(x,0,-2.82),v(x,0,.30),.0215,oak);
    for(const grip of [-2.49,-.08]){
      rod(bed,'binding',v(x,0,grip-.148),v(x,0,grip+.148),.023,hemp);
      for(const dz of [-.154,-.14,.14,.154]){
        rod(bed,'endTie',v(x,0,grip+dz-.005),v(x,0,grip+dz+.005),.023,leather);
      }
    }
    for(const z of [-2.12,-.4]){
      box(x,-.027,z,.061,.114,.076,leather,0,bed);
      rod(bed,'pin',v(x-.036,-.026,z),v(x+.036,-.026,z),.014,brass);
    }
    for(const z of [-2.108,-.412]){
      // Low folding feet with curved corners.
      const path=new T.CatmullRomCurve3([v(x,-.074,z),v(x,-.176,z),v(x*.92,-.195,z),
        v(x*.71,-.195,z),v(x*.64,-.176,z),v(x*.64,-.067,z)]);
      piece(bed,'stirrup',new T.TubeGeometry(path,18,.014,8,false),leather);
    }
  }
  for(const z of [-2.12,-.4])rod(bed,'spreader',v(-.4,-.065,z),v(.4,-.065,z),.018,oak);

  // Horizontally lofted linen forms: the pillow is pinched at the seam and
  // indented under the occiput instead of pushing the neck through the pad.
  function cushion(name,cx,cy,cz,w,h,d,tint,shape) {
    const verts=[],index=[],n=28;
    const points=[[-1,0],[-.97,.75],[-.84,.93],[-.49,.99],[0,1],[.52,.99],[.85,.945],[.97,.827],[1,.556],[1,0]];
    for(const [i,[e,r]] of points.entries())for(let j=0;j<n;j++){
      const a=j*2*PI/n, x=w*r*signed(cos(a),shape ? .55 : .28), z=d*r*signed(sin(a),shape ? .7 : .28);
      const lift=shape&&e>0?e*.017*(1-bell(x/.18)*bell((z-.074)/.14)):0;
      verts.push(x,e*h+lift,z);
      if(!i)continue;
      const b=i*n+j,f=i*n+(j+1)%n;
      if(i>1)index.push(b-n,b,f-n);
      if(i<points.length-1)index.push(f-n,b,f);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(index);
    geo.computeVertexNormals();
    const p=piece(bed,name,geo,tint);
    p.material.emissive.setHex(shape?0x3f392f:0x181309);
    p.position.set(cx,cy,cz);
    const edge=Array.from({length:n},(_,j)=>v(...verts.slice((n*4+j)*3,(n*4+j)*3+3)));
    piece(p,'piping',new T.TubeGeometry(new T.CatmullRomCurve3(edge,true),56,.004,5,true),
      shape?0xc4ae85:0x99875c);
    return p;
  }
  cushion('mattress',0,-.013,-1.26,.378,.036,.914,0xd3bd8e,false);
  const pillow=cushion('pillow',0,.042,-1.75,.335,.019,.197,0xf9efd4,true);

  for(const c of patient.children)if(c.geometry?.type==='CircleGeometry')c.visible=false;
  patient.rotation.set(-PI/2,0,0);patient.position.set(0,.174,-.715);
  patient.scale.setScalar(.82);bed.add(patient);
  patient.userData.skin.position.y=0;
  const {torso,head,ears,eyes,legs,ribbons,reach}=patient.userData;
  if(head) {
    const tail=torso.getObjectByName('cottontail');
    if(tail) {
      // Roll the tail into the hollow alongside the hip. The fur flattens
      // against the sling under the weight of the body.
      tail.position.set(-.32,.032,-.215);
      tail.scale.z*=.56;
    }
    // The dressing follows the forehead taper, leaving cheeks and ears free.
    const path=[[.518,.09],[.501,.129],[.48,.169],[.45,.21],[.423,.242]];
    const wrap=piece(head,'dressing',new T.LatheGeometry(path.map(([x,y])=>new T.Vector2(x+.018,y)),34),0xead7aa);
    wrap.scale.z=.9;
    const fold=piece(head,'fold',new T.LatheGeometry([new T.Vector2(.504,.167),new T.Vector2(.49,.193)],34),0xfff3d1);
    fold.scale.z=.9;
    const patch=new T.Group();head.add(patch);
    patch.position.set(.357,.161,.318);patch.rotation.set(-.36,.725,0,'YXZ');
    box(0,0,0,.146,.11,.034,0xe6bf85,0,patch);
    for(const x of [-.04,0,.04])box(x,0,.021,.011,.058,.006,0x93664b,0,patch,.2);
    for(const e of eyes??[])e.scale.y=.09;
    // The head is propped up, the shoulders rotated at the hips. No standing
    // gait is sampled, so elbows and heels do not bob through the canvas.
    head.position.set(0,1.222,.105);
    for(const [i,ear] of (ears??[]).entries())ear.rotation.set(i?-.8:-.72,0,(i?-.52:.48));
    for(const [i,ribbon] of (ribbons??[]).entries())ribbon.rotation.set(-.96,1.2+i*.38,0);
    for(const leg of legs??[]){
      const {side,foot,thigh,calf}=leg;
      const start=v(.155*side,.695,0),ankle=v(.198*side,.11,-.126);
      foot.position.copy(ankle);
      foot.rotation.set(.01,side*.17,side*.075);
      const axis=ankle.clone().sub(start),len=axis.length();axis.normalize();
      const knee=start.clone().lerp(ankle,.5)
        .addScaledVector(v(0,0,1).addScaledVector(axis,-axis.z).normalize(),sqrt(Math.max(0,.326**2-(len*.5)**2)));
      for(const [m,a,b,d] of [[thigh,start,knee,.448],[calf,knee,ankle,.38]]){
        if(!m)continue;
        const dir=b.clone().sub(a);m.position.copy(a).lerp(b,.5);
        m.scale.y=dir.length()/d+.18;m.quaternion.setFromUnitVectors(v(0,1,0),dir.normalize());
      }
      calf?.userData.tuck?.(foot);
    }
  }

  // Parametric cloth: separate knee ridges, a chest swell, and a soft drop
  // outside the canvas edges. Each side has its own bias and set of folds.
  function drape(u,q) {
    const a=u*PI*.5,s=sin(a),r=abs(s);
    const x=s*(.449+.008*sin(q*14+.67*u)+.006*sin(q*23-u*2));
    const z=-.851-.563*q+.009*sin(10*u+5*q)-.024*r*r*(1-q)+.004*r*r*q;
    const shoulders=.061*bell((q-.85)/.39);
    const knees=.040*bell((q-.16)/.16)*bell((r-.29)/.2);
    const fullness=.318+.036*sin(PI*q)+shoulders+knees;
    const ridge=.013*sin(13*u-5*q)+.009*sin(18*q+6*u)+.006*cos(26*u+q*7);
    const crease=-.022*bell((q-.44-.12*s)/.07)-.015*bell((q-.70+.135*s)/.055);
    const top=fullness+ridge+crease-.056*bell(q/.075)+.009*bell((q-.936)/.044);
    const y=-.072+(top+.072)*Math.pow(Math.max(0,cos(a)),.76)+.021*r*r*sin(15*q+3*u);
    return v(x,y,z);
  }
  const N=24, rows=[0,.014,.035,.052,.071,.09,.14,.19,.24,.29,.34,.39,.44,.49,.54,.59,.64,.69,.74,.79,.82,.84,.858,.89,.902,.935,.976,1];
  const vertices=[],colors=[],index=[];
  for(const [i,q] of rows.entries())for(let j=0;j<=N;j++){
    const u=j*2/N-1,p=drape(u,q);
    vertices.push(...p.toArray());
    const tint=q>.84?0x92c6b9:q<.09?0x689697:0x5a8e96;
    const c=new T.Color(tint);
    c.multiplyScalar(1-.21*abs(u)**3+.041*sin(q*29+u*12));
    colors.push(...c.toArray());
    if(!i||!j)continue;
    const a=i*(N+1)+j, b=a-N-1;
    index.push(b-1,b,a-1,b,a,a-1);
  }
  const surface=new T.BufferGeometry();
  surface.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  surface.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  surface.setIndex(index);surface.computeVertexNormals();
  const cover=piece(bed,'cover',surface,0xffffff);
  cover.material.vertexColors=true;cover.material.side=T.DoubleSide;
  cover.material.emissive.setHex(0x071113);
  function trim(path,radius,tint) {
    piece(cover,'trim',new T.TubeGeometry(new T.CatmullRomCurve3(path),36,radius,5,false),tint);
  }
  for(const [q,r,c] of [[0,.008,0x739b94],[.04,.004,0xd9c79f],[.083,.003,0xd9c79f],
    [.836,.006,0x31545a],[.89,.005,0xe2d6b9],[.919,.003,0xe2d6b9],[1,.011,0x9bbbb0]]){
    trim(Array.from({length:N+1},(_,j)=>drape(j*2/N-1,q)),r,c);
  }
  for(const side of [-1,1])trim(rows.map(q=>drape(side,q)),.005,0x94b0a2);
  function breathe(t) {
    const inhalation=.5+.5*sin(t*1.94+.26*sin(t*.64));
    cover.scale.y=1+.019*inhalation;
    pillow.scale.y=1+.094*inhalation;
    pillow.position.y=.023+.019*pillow.scale.y;
    if(!torso||!head)return;
    torso.position.set(0,.713,0);torso.rotation.set(.13+.006*inhalation,0,0);
    head.rotation.set(.04,.29+.013*inhalation,.008*sin(t*.9));
    for(const side of [-1,1])reach?.(side,side*.31,.71,-.02);
  }
  breathe(0);
  return breathe;
}

