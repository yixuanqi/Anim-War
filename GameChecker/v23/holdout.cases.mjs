// Independent, pre-scored inputs. No detector imports or AnimWar meshes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

export const commitments={
  replay:'b60be1fa7d7bf06f47c89d938d2e21e50fbe2ee69db6718e74a8a39d9ed75a09',
  observations:'87cc9d34d8f025a3cf8311e574f938195b548053fb38c6550260079ff3981175',
  tea:'2f24e86a67604d7b30f78366d3384683bae8a588f4e72892ae7dad7d86d81e2b'
};
function read(path,key){
  const bytes=readFileSync(path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),commitments[key],key);
  return bytes.toString('utf8');
}
const {sin,cos,PI}=Math;
const series=(n,f)=>Array.from({length:n},(_,i)=>f(i));

// Synthetic walking only. Each foot alternates stationary support and a
// raised swing. A second stance foot remains planted during the transfer.
export function gait(){
  function trial(id,expected,axis=0,fps=30){
    const steps=Math.round(.5*fps), n=4*steps+1;
    const frames=series(n,i=>({time:i/fps,feet:series(2,k=>{
      const phase=i/steps+1-k, u=phase%2;
      const a=Math.min(1,Math.max(0,(u-1.1)/.8));
      const distance=.7*(Math.floor(phase/2)+.5*(1-cos(PI*a)))+.35*k;
      const height=.115*sin(PI*a);
      const point=d=>[8+d*cos(axis)-.2*k*sin(axis),height,-4+d*sin(axis)+.2*k*cos(axis)];
      return {toe:point(distance+.24),heel:point(distance)};
    })}));
    return {id,expected,frames,options:{fps,expectedFrames:n}};
  }
  const still=trial('g04','pass');
  for(const frame of still.frames) frame.feet=structuredClone(still.frames[0].feet);
  const slide=trial('g05','slip',PI/2),sink=trial('g06','penetration',.6);
  const lift=trial('g07','airborne',-.7),skate=trial('g08','slip',0,60);
  for(const f of slide.frames)for(const p of Object.values(f.feet[1])) p[2]+=f.time*.48;
  for(const f of sink.frames.slice(31,42)) f.feet[1].heel[1]-=.055;
  for(const f of lift.frames.slice(7,28))for(const foot of f.feet)
    for(const p of Object.values(foot))p[1]+=.16;
  for(const f of skate.frames)for(const foot of f.feet)
    for(const p of Object.values(foot))p[0]-=.29*f.time;
  const gap=trial('g09','coverage'),end=trial('g10','coverage'),bad=trial('g11','coverage');
  gap.frames.splice(15,6);
  end.frames.pop();
  delete bad.frames[21].feet[1].toe;
  return [trial('g01','pass'),trial('g02','pass',PI/2,60),trial('g03','pass',-2.1,24),
    still,slide,sink,lift,skate,gap,end,bad];
}

const rect=(x,y,w,h,z)=>{
  const a=[x,y,z], b=[x+w,y,z], c=[x+w,y+h,z], d=[x,y+h,z];
  return [[a,b,c],[c,d,a]];
};
const scene=(face,weapon,extra={})=>({face,weapon,width:800,height:800,
  matrix:[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],...extra});

// Synthetic foreground/background pairs plus a gap between disconnected
// surfaces and a crossing in depth. Both projected layers matter for clarity.
export function sight(){
  const face=rect(-.32,-.28,.64,.56,0), plate=(x,z)=>rect(x,-.21,.52,.42,z);
  const row=(id,status,weapon,extra={},intersects=false)=>
    ({id,expected:{status,intersects},views:[scene(face,weapon,extra)]});
  return [
    row('v01','pass',plate(.4,-.3)),
    row('v02','risk',plate(-.2,-.3)),
    row('v03','risk',plate(-.2,.3)),
    row('v04','pass',[...plate(-.89,.5),...plate(.37,.5)]),
    row('v05','risk',plate(.4,.1),{muzzle:rect(-.13,-.1,.26,.2,-.1)}),
    row('v06','risk',plate(-.26,.25).map(t=>t.map(([x,y])=>[x,y,x+.06])),{},true),
    {id:'v07',expected:{status:'unknown'},views:[scene([],plate(.1,.2))]},
    {id:'v08',expected:{status:'unknown'},views:[scene(face,[])]},
    {id:'v09',expected:{status:'unknown'},views:[scene(rect(1.1,0,.4,.3,0),plate(.2,.5))]}
  ];
}

// Harbor: restore only the central reef strip and ship in orthographic
// projection. z separation supplied here. One test per recorded seed, two
// correlated views. Truth from the scripted interventions, not the detector.
export function harbor(){
  const input=(name,key)=>JSON.parse(read(new URL('../v21/island/run1/'+name+'.json',import.meta.url),key));
  const obs=input('public','observations');
  return input('replay','replay').map(({id,query,pixels,keys})=>{
    const q=new URLSearchParams(query), f=obs.find(o=>o.id===id);
    const passage=q.get('inlet')==='1', risk=!passage&&['omit','offset'].includes(q.get('survey'));
    assert.equal(passage,f.visible===null);
    const r=Math.round(24*f.radius), y=Math.round(12*f.clearance);
    const x=passage?Math.round(24*f.passageAt):r+Math.round(24*f.visible);
    const views=pixels.map((track,i)=>{
      // Choose the recorded sample closest to 16px inside the reef.
      const near=track.reduce((a,b)=>Math.abs(b-x-16)<Math.abs(a-x-16)?b:a);
      const reef=passage?[...rect(x,y,32,30,-.2),...rect(x,-y-30,32,30,-.2)]:rect(x,-24,32,48,-.2);
      const turn=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].indexOf(keys[i]);
      assert(turn>=0);
      const project=ts=>ts.map(t=>t.map(([u,v,z])=>{
        const a=(u-x)/128, b=v/128;
        return [[a,b,z],[b,-a,z],[-a,-b,z],[-b,a,z]][turn];
      }));
      return scene(project(rect(near-r,-r,2*r,2*r,.2)),project(reef));
    });
    return {id,expected:{status:risk?'risk':'pass',intersects:false},views};
  });
}

// A boat has no feet. Use only the measured direction and displacement to
// drive a virtual biped, with a synthetic 1/3 s per keystroke. Give each
// distinct track one clean walk and one controlled sliding variant. They
// are paired controls, not independent captures or defects in the game.
export function transfer(){
  const replay=JSON.parse(read(new URL('../v21/island/run1/replay.json',import.meta.url),'replay'));
  const used=new Set(),rows=[];
  for(const {id,pixels:[track],keys:[key]} of replay){
    const signature=key+':'+track;
    if(used.has(signature))continue;
    used.add(signature);
    const angle=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].indexOf(key)*PI/2;
    const n=10*(track.length-1)+1;
    for(const slipping of [false,true]){
      const frames=series(n,i=>{
        const j=Math.min(Math.floor(i/10),track.length-2),t=(i-10*j)/10;
        const travel=track[j]*(1-t)+track[j+1]*t;
        // Complete the last step even for a partial final displacement.
        const progress=j+(track[j]===track[j+1]?0:t);
        const feet=series(2,k=>{
          let length=0,height=0;
          for(let s=k;s<track.length-1;s+=2){
            const d=track[s+1]-track[s];
            if(!d)break;
            const u=Math.max(0,Math.min(1,(progress-s-.1)/.8));
            const previous=s===0?0:track[s]-track[s-1];
            length+=(previous+d)/24*(.5-.5*cos(PI*u));
            height+=.09*sin(PI*u);
          }
          if(slipping) length+=.4*travel/24;
          const point=d=>[d*cos(angle)-.19*k*sin(angle),height,d*sin(angle)+.19*k*cos(angle)];
          return {heel:point(length),toe:point(length+.23)};
        });
        return {time:i/30,feet};
      });
      rows.push({id:id+(slipping?'b':'a'),expected:slipping?'slip':'pass',frames,
        options:{fps:30,expectedFrames:n}});
    }
  }
  return rows;
}

// Read only confirmed numeric profiles of turned surfaces. New poses of
// identical silhouettes at different depths isolate projection from contact.
// Neither the sibling application nor its interactions are run.
export function pottery(file){
  const lines=read(file,'tea').split(/\r?\n/);
  return [357,366,368,434,579,602].flatMap(line=>{
    const [,data,count]=lines[line-1].match(/lathe\(\w+, (\[\[[\d\s,.\[\]]+\]\]), \w+, (\d+)/);
    const profile=JSON.parse(data.replace(/([\[\s])\./g,'$10.'));
    const h=profile.map(p=>p[1]), mid=(Math.min(...h)+Math.max(...h))/2;
    const scale=.28/Math.max(...profile.flatMap(([r,y])=>[r,Math.abs(y-mid)]));
    const n=Number(count), surface=[];
    const point=([r,y],j)=>[r*cos(2*PI*j/n)*scale,(y-mid)*scale,r*sin(2*PI*j/n)*scale];
    for(let i=1;i<profile.length;i++)for(let j=0;j<n;j++){
      const a=profile[i-1],b=profile[i];
      if(a[0])surface.push([point(a,j),point(a,j+1),point(b,j)]);
      if(b[0])surface.push([point(b,j),point(a,j+1),point(b,j+1)]);
    }
    const shifted=(dx,dz)=>surface.map(t=>t.map(([x,y,z])=>[x+dx,y,z+dz]));
    return [true,false].map(over=>({id:'t'+line+(over?'a':'b'),
      expected:{status:over?'risk':'pass',intersects:false},
      views:[scene(shifted(-.33,-.4),shifted(over?-.33:.33,.4))]}));
  });
}

// Synthetic blanket-like covers on horizontal supports. Open conforming
// sheets vs rigid slabs, inverted sags and sealed, bulky placeholder solids.
export function covers(){
  function sheet(id,risk,profile,n=12,scale=1,angle=0){
    const points=[],indices=[];
    for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
      const x=2*i/n-1,z=2*j/n-1;
      points.push([2+scale*(x*cos(angle)+1.6*z*sin(angle)),scale*profile(x,z),
        -3+scale*(1.6*z*cos(angle)-x*sin(angle))]);
      const k=i*(n+1)+j;
      if(i*j)indices.push(k-n-2,k-n-1,k,k,k-1,k-n-2);
    }
    return {id,expected:risk,mesh:{points,indices}};
  }
  function solid(id,n,ry){
    const points=[[0,ry,0],[0,-ry,0]],indices=[];
    for(let i=0;i<n;i++){
      const a=2*PI*i/n, j=2+i, k=2+(i+1)%n;
      points.push([cos(a),0,1.7*sin(a)]);
      indices.push(0,k,j,1,j,k);
    }
    return {id,expected:true,mesh:{points,indices}};
  }
  const fold=(x,z)=>.38-.45*x**4-.22*z**4+.046*cos(9*z+3*x);
  return [
    sheet('d01',false,fold),sheet('d02',false,fold,18,.018,.65),
    sheet('d03',false,(x,z)=>.4-.43*x*x-.18*z*z+.032*sin(12*x),8),
    sheet('d04',false,(x,z)=>.32-.53*Math.abs(x)**3+.035*sin(7*z+5*x),14,1,1.3),
    sheet('d05',false,(x,z)=>fold(x,z)-.14*x+.05*z,23),
    sheet('d06',true,()=>.3),sheet('d07',true,(x,z)=>.38-.27*x+.11*z,9),
    sheet('d08',true,(x,z)=>-fold(x,z)),
    solid('d09',7,.48),solid('d10',24,.73)
  ];
}
