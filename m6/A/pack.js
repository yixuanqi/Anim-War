// The harness follows the jacket rather than the arms. Everything is in hip space.
function addPack(torso, api) {
  const { group, oval, box, mesh } = api;
  const v = (x,y,z) => new THREE.Vector3(x,y,z);
  const canvas = 0xe6a435, binding = 0xcd7d2b, hide = 0xf0ad44;
  const blanket = 0xffdda1, fold = 0xcf9050;

  // A rounded strip swept from the bottom seam, over the shoulder and into the bag.
  // The support normals allow the webbing to lie flat as it turns under the arm.
  function webbing(side) {
    const anchors = [
      [.184,.285,-.280, .5,0,-1], [.293,.280,-.143, .9,0,-.55],
      [.348,.288,.014, 1,0,0], [.299,.322,.129, .87,0,.58],
      [.244,.397,.186, .61,.05,.8], [.208,.521,.202, .58,.08,.83],
      [.189,.650,.202, .55,.19,.85], [.182,.721,.175, .48,.44,.78],
      [.191,.770,.109, .46,.77,.47], [.192,.787,0, .36,1,0],
      [.184,.755,-.139, .45,.84,-.5], [.170,.686,-.216, .5,.33,-.8],
      [.158,.560,-.283, .48,0,-1]
    ];
    const curve = p => new THREE.CatmullRomCurve3(anchors.map(a => v(side*a[p],a[p+1],a[p+2])));
    const path=curve(0), support=curve(3);
    const profile=[[-.032,-.016],[.032,-.016],[.040,-.009],[.040,.009],
                   [.032,.016],[-.032,.016],[-.040,.009],[-.040,-.009]];
    const positions=[], indices=[], m=profile.length, sections=32;
    for(let i=0;i<=sections;i++){
      const u=i/sections, center=path.getPoint(u), tangent=path.getTangent(u);
      const across=support.getPoint(u).cross(tangent).normalize();
      const normal=tangent.clone().cross(across);
      for(let j=0;j<m;j++){
        const [width,depth]=profile[j];
        const point=center.clone().addScaledVector(across,width).addScaledVector(normal,depth);
        positions.push(point.x,point.y,point.z);
        if(i<sections){
          const a=i*m+j,b=i*m+(j+1)%m;
          indices.push(a,b,a+m,b,b+m,a+m);
        }
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    mesh(straps,geometry,hide,.008);
  }
  const straps=group(torso);
  for(const s of [-1,1]) webbing(s);

  const pack=group(torso,0,.365,-.385);
  pack.name='field pack';
  // Broad, lightly convex, unmarked canvas. Keep the lower edge clear of the tail.
  box(pack,canvas,0,0,0,.584,.448,.302,.109,.013);

  const roll=group(pack,0,.305,-.022);
  roll.name='bedroll';
  // Rotate a quarter-rounded rectangular profile around the long axis of the blanket.
  function spindle(radius,halfWidth,corner,color,atX,outline) {
    const p = [new THREE.Vector2(0,-halfWidth)];
    for(const side of [-1,1]){
      for(let i=0;i<=5;i++){
        const a=(i/5+(side<0?-1:0))*Math.PI/2;
        p.push(new THREE.Vector2(radius-corner+corner*Math.cos(a),
                   side*(halfWidth-corner)+corner*Math.sin(a)));
      }
    }
    p.push(new THREE.Vector2(0,halfWidth));
    const m=mesh(roll,new THREE.LatheGeometry(p,32),color,outline);
    m.rotation.z=-Math.PI/2;
    m.position.x=atX;
    return m;
  }
  spindle(.118,.315,.028,blanket,0,.011);
  for(const side of [-1,1]){
    const x=side*.157;
    // Webbing fastens around the roll and descends to the face of the pouch.
    spindle(.129,.029,.008,binding,x,.007);
    box(pack,binding,x,.168,-.140,.056,.19,.031,.01,.006);
    const spiral=[];
    for(let i=0;i<=38;i++){
      const u=i/38, angle=u*3.5*Math.PI, r=.006+u*.083;
      spiral.push(v(side*.316,r*Math.sin(angle),side*r*Math.cos(angle)));
    }
    mesh(roll,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral),40,.0065,6,false),fold,0);
  }

  const tail=oval(torso,0xfff6eb,0,.028,-.411,.146,.145,.145,.013);
  tail.name='cottontail';
  return {pack,roll,tail,straps};
}
