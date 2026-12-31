// Independent probes. Freeze this file before opening the detectors.
// No meshes, labels or poses from the title under investigation.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import T from '../../D24TPS/game/three.js';

export const commitments = {
  islands: '87cc9d34d8f025a3cf8311e574f938195b548053fb38c6550260079ff3981175',
  replay: 'b60be1fa7d7bf06f47c89d938d2e21e50fbe2ee69db6718e74a8a39d9ed75a09',
  tea: '2f24e86a67604d7b30f78366d3384683bae8a588f4e72892ae7dad7d86d81e2b'
};
function read(file, key) {
  const bytes = readFileSync(file);
  if (createHash('sha256').update(bytes).digest('hex') !== commitments[key])
    throw Error('Unrecognized input: '+key);
  return bytes.toString('utf8');
}
const {cos,sin,PI} = Math;
const ellipsoid = (x,y,z) => new T.SphereGeometry(1, 16, 12).scale(x,y,z);
const box = (x,y,z,segments=1) => new T.BoxGeometry(x,y,z,segments,segments,segments);
const vertexArray = geom => {
  const p=geom.getAttribute('position');
  return Array.from({length:p.count}, (_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]);
};
function profile(rows, alongZ=false) {
  const points=[];
  for(const [h,rx,ry,rise=0] of rows)for(let j=0;j<16;j++){
    const a=2*PI*j/16;
    points.push(alongZ?[rx*cos(a),rise+ry*sin(a),h]:[rx*cos(a),h,rise+ry*sin(a)]);
  }
  return points;
}
// Deliberately include a bevel, tessellated cuboids, a curved mitten sleeve,
// a straight tapered tube and low-budget capes. A risk is a review request.
export function forms(){
  const bevel=box(1,.44,1.65,7), v=bevel.attributes.position;
  const limit=new T.Vector3(.41,.13,.735);
  for(let i=0;i<v.count;i++){
    const p=new T.Vector3().fromBufferAttribute(v,i), q=p.clone().clamp(limit.clone().negate(),limit);
    q.addScaledVector(p.sub(q).normalize(),.09);v.setXYZ(i,q.x,q.y,q.z);
  }
  const sole=profile([[-.7,.04,.03],[-.56,.27,.06],[-.28,.27,.05],
    [.02,.22,.04,.045],[.33,.33,.045],[.62,.29,.04],[.8,.13,.04],[.81,.03,.02]],true);
  const top=profile([[-.7,.09,.14,.16],[-.54,.28,.32,.29],[-.3,.28,.33,.32],
    [.03,.24,.22,.24],[.34,.32,.13,.16],[.54,.3,.12,.15],[.76,.16,.07,.11],[.8,.04,.04,.08]],true);
  const sleeve=profile([[-.6,.13,.14,.08],[-.47,.15,.14,.05],[-.4,.12,.12,.01],
    [-.06,.21,.22,-.05],[.1,.2,.23,-.1],[.27,.22,.23,-.1],[.54,.24,.24]]);
  const tapered=profile([[-.55,.14,.14],[-.45,.15,.16],[-.1,.16,.16],[.22,.18,.19],[.55,.22,.23]]);
  const fabric=(folds,divisions)=>{
    const points=[];
    for(let i=0;i<=divisions;i++)for(let j=0;j<=divisions;j++){
      const x=i/divisions-.5,z=j/divisions-.5;
      points.push([x,.21-.65*x*x-.19*z*z+.068*cos(z*folds*PI+x*5),z*1.7]);
    }
    return points;
  };
  const row=(id,kind,expected,...parts)=>({id,kind,expected,parts:parts.map(p=>p.isBufferGeometry?vertexArray(p):p)});
  return [
    row('s01','shoe',true,box(.7,.1,1.6),box(.7,.53,1.6)),
    row('s02','shoe',true,box(.8,.1,1.44,12),box(.81,.47,1.43,10)),
    row('s03','shoe',true,bevel,bevel.clone().scale(1,.7,.95)),
    row('s04','shoe',false,sole,top),
    row('s05','shoe',false,sole.map(p=>p.map(x=>x*7)),top.map(p=>p.map(x=>x*7))),
    row('s06','shoe',false,sole,top.filter((_,i)=>i%2===0)),
    row('a01','sleeve',true,ellipsoid(.2,.2,.2),ellipsoid(.21,.21,.21)),
    row('a02','sleeve',true,ellipsoid(.23,.61,.19),ellipsoid(.21,.42,.13)),
    row('a03','sleeve',true,ellipsoid(2.5,3.2,1.9),ellipsoid(1.7,3.2,1.6)),
    row('a04','sleeve',false,sleeve,tapered),
    row('a05','sleeve',false,tapered,tapered),
    row('a06','sleeve',false,sleeve.filter((_,i)=>i%2===0),sleeve),
    row('c01','cover',true,box(2.6,.6,3,9)),
    row('c02','cover',true,new T.IcosahedronGeometry(1,0).scale(1,.53,2)),
    row('c03','cover',true,new T.OctahedronGeometry(1,0).scale(.5,.18,1.01)),
    row('c04','cover',false,fabric(3,9)),
    row('c05','cover',false,fabric(7,27)),
    row('c06','cover',false,fabric(4,11).map(([x,y,z])=>[x*.01,y*.01,z*.01]))
  ];
}
function pair(id,expected,a,b,[x,y,z],rotation=0,scale=1){
  const parent=new T.Group(), left=new T.Mesh(a), right=new T.Mesh(b);
  parent.add(left,right);right.position.set(x,y,z);
  parent.scale.setScalar(scale);parent.rotation.set(rotation*.7,rotation,-rotation*.23);
  parent.position.set(2,-.9,1.5);parent.updateMatrixWorld(true);
  return {id,expected,left,right};
}
export function solids(){
  const row=(id,expected,a,b,x,...rest)=>pair(id,expected,a,b,[x,0,0],...rest);
  return [
    row('g01',false,box(2,1,1),box(1,3,2),1.5),
    row('g02',true,box(3,.18,.3),box(.19,1.6,2),0,.9),
    row('g03',true,box(2,2,2),ellipsoid(.2,.15,.1),.3,.53),
    row('g04',false,ellipsoid(1,1,1),ellipsoid(1,1,1),2,.74),
    row('g05',true,ellipsoid(1,.56,1),ellipsoid(.8,.45,.8),1.4,.38),
    row('g06',false,box(.3,.7,1),new T.CylinderGeometry(.4,.4,1.5,16),.56,.7,.025),
    row('g07',true,box(.3,.7,1),new T.CylinderGeometry(.4,.4,1.5,16),.4,.7,.025),
    row('g08',false,box(1,1,1),box(1,1,1),1,.18,67),
    row('g09',true,box(1,1,1),box(1,1,1),.66,.18,67),
    row('g10',false,new T.TorusGeometry(1,.17,10,32),ellipsoid(.5,.5,.5),0,.53)
  ];
}
// Recorded 2D collision runs from a different title. Convert the central
// navigation strip to extruded prisms. This exercises transfer in 2.5D only.
// Each record counts once. The second camera is correlated with the first.
export function harbor(){
  const capture=JSON.parse(read(new URL('../v21/island/run1/public.json',import.meta.url),'islands'));
  const replay=JSON.parse(read(new URL('../v21/island/run1/replay.json',import.meta.url),'replay'));
  return replay.map(({id,query,pixels})=>{
    const f=capture.find(row=>row.id===id), q=new URLSearchParams(query);
    const expected=['omit','offset'].includes(q.get('survey'))&&q.get('inlet')==='0';
    const r=Math.round(f.radius*24), face=f.visible===null?null:Math.round(f.visible*24)+r;
    const obstacles=face===null? [0,0,Math.round(f.clearance*12)+10] : [face+16,0,0];
    return {id,expected,frames:pixels.map((track,index)=>track.map(x=>
      pair(id,expected,box(2*r,6,2*r),box(32,12,20),[obstacles[0]-x,0,obstacles[2]],index*PI/2,1/24)))};
  });
}
// Optional public asset probe: read numeric turning profiles only. No sibling
// code execution, file copies, network I/O or dependency for clean checkouts.
export function pottery(path){
  const src=read(path,'tea').split(/\r?\n/);
  const shape=(n)=>{
    const match=src[n-1].match(/lathe\(\w+, (\[\[[\d\s,.\[\]]+\]\]), \w+, (\d+)/);
    if(!match)throw Error('Bad profile '+n);
    const p=JSON.parse(match[1].replace(/([\[\s])\./g,'$10.')).map(([x,y])=>new T.Vector2(x,y));
    const lathe=new T.LatheGeometry(p,Number(match[2]));
    if(n===579)lathe.scale(1.23,.74,.73);
    lathe.computeBoundingBox();lathe.translate(0,-lathe.boundingBox.min.y,0);
    return lathe;
  };
  // Real closed tea-ware components. Inject broad crossings or generous
  // clearance under new relative poses, not defects attributed to the game.
  const pairs=[[434,579,.46],[602,366,.28],[434,366,.38],[602,579,.37],[357,434,.24],[368,434,.38]];
  return pairs.flatMap(([a,b,dx],index)=>[true,false].map(cross=>
    pair('t'+index+(cross?'a':'b'),cross,shape(a),shape(b),[cross?dx:1.18,.009,0],.31*index,index%2?.3:3)));
}
