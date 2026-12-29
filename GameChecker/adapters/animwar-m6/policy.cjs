'use strict';
const {random,covering}=require('../../core/explore.cjs');
const {fileSha}=require('../../core/model.cjs');
const plan=require('./plan.json');
const assert=require('node:assert/strict');
const hash='8c3fe9892680781af51c5fa16972ece4aecac8eb9ab254ba092bb8afa08aadc5';
assert.equal(fileSha(require.resolve('./plan.json')),hash,'M6 路线与保留集基线已变更');
const menu=['rise','low','dive','focus','aim','shoot','use','wrap','wait','pause','blur','idle'];
const move=['advance','reverse','riseAdvance','left','right'];
const allowed=device=>device==='touch'?menu:menu.concat(move);
const matrix=covering(plan.factors,plan.seed);
const pick=(arr,rng)=>arr[Math.floor(rng()*arr.length)];
const risk=['aim blur shoot','use pause shoot use','low wait dive','focus aim wrap shoot',
  'roll riseAdvance reverse','dive use shoot','wrap pause use','wait aim shoot','use aim blur use'];
const fromTuple=([location,pose,gear,delay,device,route])=>({location,pose,gear,delay,device,route});
const lengths={idle:21,advance:30,reverse:30,riseAdvance:26,use:9,shoot:7,dive:5,low:9,aim:6,
  roll:26,rise:26,pistol:1,focus:3,pause:1,blur:1,left:14,right:14,wait:5,wrap:6};
function make(point,words,phase,seed,rng){
  const {location,pose,gear,delay,device}=point;
  const actions=[];
  const add=(op,frames)=>actions.push({op,frames});
  if(pose==='crouch')add('low',26);
  else if((pose==='prone')!==(location==='ditch'))add('rise',26);
  add(gear==='holster'?'idle':gear,delay);
  const boundary=actions.length;
  for(const w of words){
    const op=w==='roll'?'rise':device==='touch'&&w==='riseAdvance'?'rise':device==='touch'&&w==='reverse'?'idle':w;
    if(!allowed(device).includes(op))throw Error('不支持的输入 '+device+'/'+op);
    let n=lengths[w];
    if(rng&&rng()<.38)n=pick([1,2,5,6,9,14,21,26,28,30,33],rng);
    add(op,n);
  }
  return {location,pose,gear,delay,device,seed,phase,boundary,actions};
}
function holdout(){
  const {locations,delays,routes,seed}=plan.holdout,rng=random(seed);
  return locations.flatMap((location,i)=>routes.map((route,j)=>{
    const device=['touch','keyboard','mouse'][j],pose=j===1?'prone':pick(plan.factors.pose,rng);
    const point={location,device,pose,gear:pick(plan.factors.gear,rng),delay:delays[(i+j)%3]};
    return make(point,route.split(' '),'holdout',seed);
  }));
}
function policy(kind){
  assert.ok(['fixed','auto'].includes(kind));
  const rng=random(plan.seed),corpus=[],counts=new Map(),recent=new Map();
  let i=0;
  function accept(spec,gain){
    const key=[spec.location,spec.pose,spec.gear,spec.device].join('/');
    const merit=gain.paths*3+gain.states*2+gain.edges+gain.orders*2;
    if(merit||!recent.has(key)){
      const candidate={spec,merit,used:0};
      corpus.push(candidate);recent.set(key,candidate);
    }
    counts.set(key,(counts.get(key)||0)+1);
  }
  function draw(){
    const n=i++;
    if(kind==='fixed'){
      const p=fromTuple(plan.fixed[n%plan.fixed.length]);
      return make(p,p.route.split(' '),'fixed',plan.seed);
    }
    if(n<matrix.rows.length)return make(matrix.rows[n],risk[n%risk.length].split(' '),'pairs',plan.seed);
    const randomPoint=()=>Object.fromEntries(Object.entries(plan.factors).map(([k,v])=>[k,pick(v,rng)]));
    if(n%4===0||!corpus.length){
      const pts=Array.from({length:12},randomPoint);
      const cost=p=>counts.get([p.location,p.pose,p.gear,p.device].join('/'))||0;
      const p=pts.reduce((x,y)=>cost(x)<cost(y)?x:y);
      return make(p,pick(risk,rng).split(' '),'frontier',plan.seed,rng);
    }
    // A deterministic tournament favors novel paths / transitions while
    // reducing the score of parents already explored many times.
    const score=x=>(1+x.merit)/(1+x.used);
    const parent=Array.from({length:6},()=>pick(corpus,rng)).reduce((a,b)=>score(a)>score(b)?a:b);
    parent.used++;
    const {spec:s}=parent;
    const p={location:s.location,pose:s.pose,gear:s.gear,delay:s.delay,device:s.device};
    const field=pick(['location','pose','gear','delay'],rng);
    p[field]=pick(plan.factors[field],rng);
    const words=s.actions.slice(s.boundary).map(a=>a.op);
    const at=Math.floor(rng()*words.length),alternate=pick(allowed(p.device),rng);
    if(n%3===0&&words.length<7)words.splice(at,0,alternate);
    else if(n%3===1&&words.length>=4)words.splice(at,1);
    else words[at]=alternate;
    return make(p,words,'mutate',plan.seed,rng);
  }
  return {draw,accept};
}
module.exports={policy,plan,matrix,hash,holdout,allowed,lengths};
