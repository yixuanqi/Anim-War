function createToonGradientTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#8b7d70';
  ctx.fillRect(0, 0, 1, 1);
  ctx.fillStyle = '#c9bfb2';
  ctx.fillRect(1, 0, 1, 1);
  ctx.fillStyle = '#f2ece1';
  ctx.fillRect(2, 0, 1, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(3, 0, 1, 1);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}
const TOON_GRADIENT=createToonGradientTexture();
function makeStorybookMat(mapOrColor, isColor) {
  if (isColor) {
    return new THREE.MeshToonMaterial({
      color: mapOrColor,
      gradientMap: TOON_GRADIENT,
    });
  }
  return new THREE.MeshToonMaterial({
    map: mapOrColor,
    gradientMap: TOON_GRADIENT,
  });
}
// part into a shared indexed mesh with the original four-step ramp.
const coat = makeStorybookMat(0xffffff, true);
coat.vertexColors = true;

function part(parent, x, y, z, draw) {
  const position = [], normal = [], color = [], indices = [];
  function oval(hex, x, y, z, w, h, d, tilt = 0, segments = 12, yaw = 0) {
    const g = new THREE.SphereGeometry(1, segments, Math.max(6, Math.round(segments * 0.7)));
    g.scale(w, h, d).rotateZ(tilt).rotateY(yaw).translate(x, y, z);
    const c = new THREE.Color(hex);
    const offset = position.length / 3;
    for (const i of g.index.array) indices.push(offset + i);
    position.push(...g.attributes.position.array);
    normal.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) color.push(c.r, c.g, c.b);
    g.dispose();
  }
  draw(oval);
  const shape = new THREE.BufferGeometry();
  shape.setIndex(indices);
  for (const [name, data] of Object.entries({ position, normal, color })) {
    shape.setAttribute(name, new THREE.Float32BufferAttribute(data, 3));
  }
  const mesh = new THREE.Mesh(shape, coat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
