// Hand-painted toy carbine. The grip is the local origin, pointing along +Z.
function makeRifle(parent, api) {
  const {group, mesh, box, oval} = api;
  const prop = group(parent);
  prop.name = '木托短步枪';
  const steel = 0x585453, edge = 0x383235;

  // One smooth silhouette for the entire wooden body, so its ink outline
  // remains unbroken when the camera passes around the paws.
  function contour(rings, tone, power, ink) {
    const n = 20, verts = [], indices = [];
    const round = v => Math.sign(v)*Math.pow(Math.abs(v),power);
    for (const [i, [z, y, w, h]] of rings.entries()) {
      for (let j=0; j<n; ++j) {
        const t = j*Math.PI*2/n;
        verts.push(w*round(Math.cos(t)), y + h*round(Math.sin(t)), z);
        if (i>0) {
          const a=(i-1)*n+j, b=(i-1)*n+(j+1)%n;
          indices.push(a,b,a+n,b,b+n,a+n);
        }
      }
    }
    const last=(rings.length-1)*n;
    for(let j=1;j<n-1;j++) indices.push(0,j+1,j, last,last+j,last+j+1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    mesh(prop,g,tone,ink);
  }

  contour([
    [-.328,-.047,.041,.084],[-.322,-.047,.050,.094],
    [-.307,-.047,.053,.101],[-.286,-.046,.053,.102],
    [-.215,-.033,.049,.090],[-.110,-.013,.043,.064],
    [-.055,-.004,.041,.052],[.012,.003,.040,.049],
    [.070,.007,.045,.053],[.192,.008,.046,.055],
    [.350,.015,.045,.051],[.598,.025,.041,.044],
    [.630,.025,.040,.044],[.643,.025,.034,.038],
    [.649,.025,.023,.026]
  ],0xb96833,.69,.008);
  box(prop,0x633820,0,-.047,-.324,.106,.200,.032,.015,.006);
  contour([
    [.065,.085,.033,.033],[.257,.085,.033,.033],
    [.805,.085,.031,.031],[.829,.085,.031,.031],
    [.835,.085,.026,.026]
  ],steel,1,.007);
  oval(prop,0x292226,0,.085,.835,.018,.018,.001,0);
  box(prop,steel,0,.079,.142,.094,.086,.254,.026,.007);
  box(prop,edge,0,.120,.103,.079,.043,.054,.014,.005);
  box(prop,steel,0,.123,.778,.040,.056,.043,.012,.006);
  box(prop,edge,0,.058,.602,.094,.122,.032,.014,.004);
  oval(prop,0x73675b,-.048,.076,.093,.024,.024,.028,.005);
  const loop = mesh(prop,new THREE.TorusGeometry(.049,.010,8,20),steel,.004);
  loop.rotation.y=Math.PI/2;
  loop.position.set(0,-.046,.157);
  loop.scale.x=1.22;
  return prop;
}
