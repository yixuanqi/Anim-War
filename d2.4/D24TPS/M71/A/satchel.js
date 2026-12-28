// Shares the pack pivot, shoulder harness and gait of the field pack.
function makeSatchel(pack, api) {
  const {group, mesh, oval, box} = api;
  const bag = group(pack);
  bag.name = '胡萝卜邮差包';
  const chestnut=0xa25430, caramel=0xd88037, leather=0x73351d;
  const handle = mesh(bag, new THREE.TorusGeometry(.081,.018,8,20,Math.PI), leather,.006);
  handle.position.set(0,.226,.04);
  handle.scale.y=.78;
  box(bag,chestnut,0,.023,.017,.493,.40,.25,.093,.012);
  box(bag,caramel,0,.149,.002,.515,.211,.297,.082,.01);
  box(bag,leather,0,.032,-.131,.098,.143,.052,.024,.006);
  oval(bag,0xffbe44,0,.013,-.162,.035,.035,.016,.005);
  oval(bag,0xffefaf,.009,.024,-.177,.011,.008,.003,0);

  // A tilted carrot pin on the outward (-Z) face. The taper rests on the flap.
  const pin = group(bag,-.131,.137,-.153);
  pin.rotation.z=.5;
  const profile = [[0,-.093],[.012,-.088],[.03,-.045],[.048,.021],
                   [.046,.043],[.034,.055],[0,.059]];
  const carrot = mesh(pin,new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),20),
                      0xff7820,.006);
  carrot.scale.z=.61;
  oval(pin,0xffcb66,.018,.024,-.025,.008,.016,.004,0).rotation.z=-.28;
  for (const s of [-1,1]) {
    const leaf=oval(pin,s<0?0x6ea43d:0xa5c53d,s*.018,.079,.003,.019,.042,.015,.005);
    leaf.rotation.z=-s*.51;
  }
  return bag;
}
