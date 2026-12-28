// Beret is a head-local attachment. Its low leather band sits on the
// forehead, while the crown rolls to the opposite side from the badge.
function makeBeret(head, api) {
  const {group, mesh, oval} = api, hat = group(head);
  hat.name = '栗红贝雷帽';
  const T = THREE, tau = Math.PI * 2;

  // Sections run bottom to top. Shift the crown without tilting the
  // whole cap, keeping both cheeks clear when the rabbit looks down.
  function shell(name, rows, colour, ink) {
    const pos = [], index = [], n = 48;
    for (const [i,[radius,y,shift=0,tilt=0,dz=0]] of rows.entries()) {
      for (let j=0; j<n; j++) {
        const a = j*tau/n, u = Math.sin(a);
        pos.push(shift + radius*u, y + tilt*u, dz + .902*radius*Math.cos(a));
        if (i) {
          const a=(i-1)*n+j, b=(i-1)*n+(j+1)%n;
          index.push(a,b,b+n, a,b+n,a+n);
        }
      }
    }
    const top = rows.length*n;
    pos.push(0,rows[0][1],0, 0,rows[rows.length-1][1]+.001,0);
    for (let j=0; j<n; j++) {
      const k=(j+1)%n;
      index.push(top,k,j, top+1,top-n+j,top-n+k);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(index);
    g.computeVertexNormals();
    const item=mesh(hat,g,colour,ink);
    item.name=name;
  }
  shell('皮帽沿',[
    [.498,.042], [.524,.048,0,.010], [.54,.064,0,.011],
    [.538,.09,0,.013], [.523,.15,0,.017], [.502,.178]
  ],0x71362a,.009);
  shell('斜裁帽身',[
    [.455,.117], [.534,.121,-.012,.023,.004], [.569,.143,-.041,.065,.006],
    [.59,.175,-.069,.113,.01], [.601,.21,-.077,.14,.012],
    [.599,.25,-.079,.143,.012], [.578,.307,-.072,.133,.009],
    [.552,.345,-.069,.111,.006], [.514,.387,-.057,.09,.004],
    [.44,.427,-.039,.065], [.338,.46,-.026,.042],
    [.215,.487,-.012,.025], [.09,.498,0,.01]
  ],0xb53732,.014);
  oval(hat,0x9e2a28,0,.503,.006,.048,.027,.046,.006);

  // Small raised brass star. A shallow bevel catches the same light
  // as the cloth, including when the user rotates to profile.
  const pin=group(hat,.211,.314,.470);
  pin.rotation.set(-.19,.455,.13,'YXZ');
  const shape = new T.Shape();
  for (let i=0;i<10;i++){
    const a=i*tau/10, r=i%2 ? .042 : .084;
    const x=-Math.sin(a)*r,y=Math.cos(a)*r;
    if (!i) shape.moveTo(x,y);
    else shape.lineTo(x,y);
  }
  shape.closePath();
  const star=mesh(pin,new T.ExtrudeGeometry(shape,{
    depth:.031,bevelSegments:2,bevelThickness:.006,bevelSize:.005
  }),0xffcc5e,.005);
  star.position.z=-.014;
  star.name='黄铜星徽';
  return hat;
}
