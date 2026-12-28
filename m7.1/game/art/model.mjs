// Source uses Three coordinates +Y up. Sculta is Z up. Units in metres.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const tools=path.resolve(process.env.SCULTA_HOME||'tools');
const digest=x=>createHash('sha256').update(x).digest('hex');
for(const [f,hash] of [['edge.mjs','e0cb1523e63b132c67ea8aef970b1503c94714060780b6fcc742036b2e98266d'],['sculta.wasm','277de6b599761a1ac1ed0e110f77b8cc6a0ab2bb4eb0b4e1b3e53f8556512c1e']])
 if(digest(fs.readFileSync(path.join(tools,f)))!==hash)throw Error('Sculta 6b63c235 incompatible tool '+f);
const {loadSculta}=await import(pathToFileURL(path.join(tools,'edge.mjs')));
const api=await loadSculta(fs.readFileSync(path.join(tools,'sculta.wasm')));
const edit=process.argv.includes('--edited');
for(let p of ['models','dist'])fs.mkdirSync(p,{recursive:true});
const wood='78422e', dark='492d29', pine='b57946', honey='d6934d', iron='39464b',gold='e9b65d',brass='b9793a', jade='28625d',mint='579387',cream='ffe8b0',red='ae3a2b',paper='f9d79c',gray='88766b',tile='b45835';
let lines,part,grp='',piv,seed=1775,plan=[],stats=[],data={};
function rand(){ seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296 }
let pick=a=>a[Math.floor(a.length*rand())], f=x=>+x.toFixed(5), v=(x,y,z)=>[f(x),f(-z),f(y)].join(',');
let b=(x,y,z,w,h,d,c,bevel=0,rx=0,ry=0,rz=0)=>part('box('+[w,d,h].map(f)+')'+(bevel?' | bevel(all,'+bevel+')':''),c,x,y,z,rx,ry,rz);
let cyl=(x,y,z,r,h,c,axis='y',n=10,rx=0,ry=0,rz=0)=>part('cyl('+f(r)+','+f(h)+',segs='+n+',axis='+({y:'z',x:'x',z:'y'})[axis]+')',c,x,y,z,rx,ry,rz);
function asset(name,fn){
 lines=['units("m")'];grp='';piv=null;
 part=(expr,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
 const rgb=[0,2,4].map(k=>f(parseInt(c.slice(k,k+2),16)/255));
 lines.push('p'+lines.length+' = '+expr+((rx||ry||rz)?' | rot('+v(rx,ry,rz)+')':'')+' | move('+v(x,y,z)+') | mat("m'+c+'",color=('+rgb+'))'+(grp?' | group("'+grp+'",pivot=('+v(...piv)+'))':''))
 };
 fn();
 const file='models/'+name+'.sculta';const src=edit?fs.readFileSync(file,'utf8'):lines.join('\n')+'\n';
 if(!edit)fs.writeFileSync(file,src);
 const s=api.createSession();
 try{
 const obs=s.eval(src,{strict:true});if(!obs.ok||obs.boolean_approximate)throw Error('geometry '+obs.text);
 const parts=Object.values(obs.parts);
 if((!edit&&parts.length!==lines.length-1)||parts.some(p=>!p.watertight||p.boundary_edges||p.non_manifold_edges||p.degenerate_faces||p.nan_verts||p.volume<=0))throw Error('invariants '+name+' '+parts.length);
 let buf=Buffer.from(s.exportSceneBytes('glb'));
 fs.writeFileSync('models/'+name+'.glb',buf);
 let gl=JSON.parse(buf.toString('utf8',20,20+buf.readUInt32LE(12)));
 if(gl.nodes.filter(n=>n.mesh!==undefined).length!==parts.length)throw Error('lost parts');
 const tris=gl.nodes.filter(t=>t.mesh!==undefined).map(t=>gl.meshes[t.mesh]).reduce((n,m)=>n+m.primitives.reduce((a,p)=>a+gl.accessors[p.indices].count/3,0),0);
 const stat={name,source:digest(src),glb:digest(buf),parts:parts.length,tris,bytes:buf.length,watertight:true,boundary:0,nonmanifold:0,degenerate:0};
 stats.push(stat);console.log(name,parts.length,tris,buf.length)
 }catch(e){console.error(name,e.message.slice(0,550));process.exit(1)}finally{s.free()}
}
function moveGroup(name,...p){grp=name;piv=p}
function place(name,x,y,z,yaw=0,scale=1,tag=''){plan.push({name,x,y,z,yaw,scale,tag})}
function beam(ax,ay,bx,by,z,w,d,c){
 let a=Math.atan2(by-ay,bx-ax)*180/Math.PI;
 b((ax+bx)/2,(ay+by)/2,z,Math.hypot(bx-ax,by-ay),w,d,c,0,0,0,a)
}
const boards=[pine,'ad6b40','a5603b','bf7b49','ab6841'], tiles=['b3462c','be4e2e','ca5634','cb603b','dc7241','b54d33'];
// M6. The west windows, south lights and broken rear wall match Yard 01b.
function shell(shed){
 const n=shed?-4.5:-4,S=-n,h=4,w=shed?1.4:1.7,top=shed?2.66:2.78;
 function wall(vertical,at,lo,hi,bot=0,cap=4){
  const len=hi-lo,y=(bot+cap)/2;
  function strip(m,y,len,h,t,c,off=0){vertical?b(at+off,y,m,t,h,len,c):b(m,y,at+off,len,h,t,c)}
  strip((hi+lo)/2,y,len,cap-bot,.26,shed?wood:'edd1a2');
  if(shed){let N=Math.ceil(len/.49);for(let i=0;i<N;i++)strip(lo+(i+.5)*len/N,y,len/N-.013,cap-bot,.274,pick(boards))}
  if(!bot){strip((lo+hi)/2,.199,len,.398,.31,gray);strip((lo+hi)/2,.43,len,.102,.347,wood)}
  if(cap===4){strip((lo+hi)/2,3.78,len,.28,.36,dark);strip((lo+hi)/2,3.49,len,.25,.28,shed?'8b5030':'d1aa7a')}
 }
 wall(1,-5,n,-w-(shed?.5:0)); wall(1,-5,w-(shed?.5:0),S);
 wall(1,-5,-w-(shed?.5:0),w-(shed?.5:0),0,.84);
 wall(1,-5,-w-(shed?.5:0),w-(shed?.5:0),top);
 wall(0,n,-5,5);
 function opening(begin,mid){
  const L=mid-1.07,R=mid+1.07;
  wall(0,S,begin,L);wall(0,S,R,5);
  wall(0,S,L,R,0,1.06);wall(0,S,L,R,2.61,4);
  for(let a of [-1,1]){
   b(mid+a*1.132,1.835,S,.124,1.622,.32,wood);
   for(let y of [1.221,2.429])b(mid+a*1.132,y,S+.167,.115,.124,.036,brass);
  }
  b(mid,1.01,S,2.49,.094,.42,pine);b(mid,2.69,S,2.46,.153,.38,dark);
  b(mid,.988,S+.03,2.394,.044,.41,honey)
 }
 if(shed){
  opening(-5,-3.44);wall(1,5,n,-1.7);wall(1,5,.7,S);wall(1,5,-1.7,.7,2.82);
  for(let z of [-1.805,.805])b(5,1.42,z,.43,2.84,.21,dark);
  b(5,2.98,-.5,.47,.32,3.23,wood);b(5.24,2.96,-.5,.045,.1,3.6,honey)
 }else{
  wall(1,5,n,S);wall(0,S,-5,-2.6);opening(.6,3);wall(0,S,-2.6,.6,3.1);
  for(let x of [-2.72,.72]){b(x,1.56,4,.23,3.12,.47,wood);b(x,.28,4,.32,.56,.54,gray,.035)}
  b(-1,3.24,4,3.97,.31,.46,dark);
  for(let x of [-3.9]){b(x,2.04,4.16,1.44,1.55,.08,'344448');for(let i of [-1,0,1]){b(x+i*.69,2.04,4.24,.083,1.67,.095,wood);b(x,2.04+i*.745,4.24,1.55,.082,.096,wood)}
  b(x,1.19,4.18,1.84,.13,.18,jade);b(x,2.93,4.17,1.7,.15,.2,jade)}
 }
 for(let x of [-5,5])for(let z of [n,S]){b(x,2,z,.39,4,.39,wood);b(x,.36,z,.50,.72,.5,gray,.04);b(x,3.5,z,.45,.21,.45,pine)}
 for(let z of [n,S])for(let x of [-2.5,0,2.5])if(z===n||(shed&&x!==-2.5)){b(x,2,z,.17,4,.33,wood)}
 const M=shed?-.5:0;
 for(let j of [-1,1]){
  b(-5,1.75,M+j*(w+.065),.38,1.99,.138,dark);
  for(let k=0;k<4;k++)b(-5.21,1.77,M+j*(w+.24+.31*k),.108,1.76,.299,k%2?jade:mint);
  for(let y of [1.13,2.41])b(-5.28,y,M+j*(w+.704),.08,.125,1.22,wood)
 }
 b(-5,.814,M,.54,.122,2*w+.48,pine);b(-5,top+.08,M,.449,.17,2*w+.52,wood);
 for(let i=-5;i<5;i++)b(i+.5,.006,0,.992,.012,2*S-.27,shed?pick(boards):pick(['b38e69','be9975','c49d76']));
 for(let z of [n+.6,0,S-.6])b(0,3.89,z,9.85,.21,.21,wood);
}
asset('timber_barn',()=>shell(true));
asset('weigh_house',()=>shell(false));
function roof(width,depth,slope,shed=false){
 const L=depth*.5+.55,rad=slope*Math.PI/180,rise=L*Math.tan(rad);
 const span=width+1.36, shade=shed?'465960':'713627';
 for(let j of [-1,1]){
  const n=shed?6:8;
  b(0,rise/2, j*L/2,span,.175,L/Math.cos(rad),dark,0,slope*j);
  for(let i=0;i<n;i++){
    const t=(i+.5)/n;
    b(0,.12+rise*(1-t),j*L*t,span+.045,.106,L/Math.cos(rad)/n+.062,shed?pick(['617577','546d73','6d8080']):tiles[(i+1)%6],0,slope*j*1.13);
  }
  for(let i=-13;i<=13;i++){
    let x=span*i/26;
    if(shed)b(x,.171+rise/2,j*L/2,.084,.066,L/Math.cos(rad)+.09,'435a5c',0,slope*j);
    else cyl(x,.168+rise/2,j*L/2,.074,L/Math.cos(rad)+.14,pick(tiles),'z',7,slope*j)
  }
  b(0,-.04,j*L,span+.22,.195,.206,wood);
  b(0,.09,j*L,span+.16,.099,.231,shade);
  for(let x=-5;x<=5;x++)b(x*(width-.1)/10,-.177,j*(L-.44),.23,.201,1.055,pine,0,slope*.44*j);
  for(let k of [-1,1])b(k*(span/2+.045),rise/2,j*L/2,.17,.302,L/Math.cos(rad)+.31,wood,0,slope*j);
 }
 cyl(0,rise+.188,0,.192,span+.55,shade,'x',10);
 for(let side of [-1,1]){
   let x=side*(width*.5-.095), dh=depth*.5*Math.tan(rad);
   cyl(side*(span/2+.33),rise+.187,0,.213,.166,brass,'x',10);
   if(shed)continue;
   part('extrude2d([('+(-depth/2)+',0),('+(depth/2)+',0),(0,'+f(dh)+')],-.08,.08,plane="yz")','eac495',x);
   b(x+side*.1,.023,0,.18,.25,depth+.28,wood);
   for(let i=-2;i<=2;i++){
    let height=dh*(1-Math.abs(i)*.32);
    b(x+side*.086,height/2,i*depth*.16,.15,height,.206,wood)
   }
 }
}
asset('roof_oxide',()=>roof(10,8,22));
asset('roof_sienna',()=>roof(10,9,22));
asset('roof_zinc',()=>roof(12,7,16,true));
place('timber_barn',-17,0,.5);place('roof_sienna',-17,4,.5);
place('weigh_house',19,0,0);place('roof_oxide',19,4,0);
place('roof_zinc',3,4.35,12.5);
// Weigh station front with enamel signs, tiled stack, linen awning & sliding gate.
asset('portico',()=>{
 for(let i of [-1,1]){
  let x=i*2.85;b(x,1.79,.17,.216,3.58,.21,wood);
  beam(x,2.77,x-.76*i,3.51,.18,.15,.19,pine);
  for(let y of [1.28,2.9])b(x,y,.154,.25,.108,.24,brass);
  b(x,4.16,.65,.15,.156,1.61,wood,0,14);
  cyl(x,3.175,.26,.018,.79,iron);
  cyl(x,2.63,.211,.087,.33,'ffd67b','y',8);
  for(let y of [2.44,2.82])cyl(x,y,.211,.093,.079,iron);
  for(let j of [-1,1])b(x+j*.08,2.64,.211,.024,.382,.04,iron)
 }
 b(0,3.284,.61,6.16,.112,.155,iron);
 for(let j=-6;j<=6;j++){
  let c=(j%2)?'f4ce8b':'39766a';let x=.483*j;
  b(x,4.194,.822,.487,.054,1.709,c,0,14);
  b(x,3.878,1.638,.48,.211,.066,c);
  cyl(x,3.79,1.638,.238,.061,c,'z',12)
 }
 b(0,4,1.674,6.32,.075,.086,dark);
 b(0,3.94,1.74,2.94,.747,.128,dark,.031);
 b(0,3.94,1.819,2.826,.652,.058,jade,.015);
 for(let a of [-1,1])for(let t of [-1,1])cyl(a*1.31,3.94+.23*t,1.862,.03,.023,gold,'z',8)
});
place('portico',18,0,4);
for(let k of [-1,1]){
 let name=k<0?'gate_left':'gate_right';
 asset(name,()=>{
  b(0,1.526,0,1.592,3.05,.135,dark);
  for(let j=-2;j<=2;j++){
   const x=j*.314;
   b(x,1.519,0,.302,3.016,.166,pick(['38726a','35665f','447e70','396357']));
   for(let n=0;n<4;n++)b(x+rand()*.24-.12,.2+2.6*rand(),.084,.008,.13+rand()*.16,.004,'61977c')
  }
  for(let i of [-1,1]){
   for(let y of [.217,1.947,2.861]){
    b(0,y,.108*i,1.596,.149,.063,jade);
    for(let x of [-.683,.683])cyl(x,y,.158*i,.027,.036,gold,'z',7)
   }
   for(let x of [-.55,.55]){b(x,3.008,.095*i,.114,.37,.062,iron);cyl(x,3.141,.12*i,.086,.068,iron,'z')}
   beam(-k*.67,.36,k*.67,1.841,.107*i,.146,.067,mint);
   b(-k*.583,1.394,.12*i,.215,.486,.077,dark,.014);
   for(let y of [1.25,1.55])cyl(-k*.583,y,.19*i,.049,.151,gold,'z');
   cyl(-k*.583,1.4,.265*i,.036,.349,gold)
  }
  for(let y of [.45,.668,.894])b(0,y,.123,.86,.041,.02,paper)
 });
 place(name,18+k*.8,0,4.61,0,1,name)
}
asset('chimney',()=>{
 b(0,1.24,0,.773,2.49,.68,'975038',.032);
 for(let i=0;i<5;i++)b(i%2?.143:-.126,1.35+i*.217,.338,.42,.178,.035,'b06142');
 b(0,2.471,0,.94,.188,.86,cream,.028);b(0,2.592,0,.78,.073,.705,dark);
 for(let i of [-1,1])cyl(.195*i,2.79,0,.149,.36,iron,'y',8)
});place('chimney',21.94,4.04,-1.6);
asset('ridge_flag',()=>{
 cyl(0,1.796,0,.061,3.95,wood);cyl(0,3.788,0,.093,.17,gold);
 for(let j=0;j<9;j++){let x=.135+j*.257;
 b(x,3.13+.067*Math.cos(x*2.56),.092*Math.sin(x*2.56),.274,1.071-.032*j,.046,j===0?gold:j%2?'ac3825':'bf4529');
 if(j>1&&j<7)b(x,3.125+.067*Math.cos(x*2.56),.031+.092*Math.sin(x*2.56),.269,j===4?.701:.146,.033,cream)}
});place('ridge_flag',17,5.66,0,12);
// The bench faces toward the road (-Z).
asset('garage',()=>{
 for(let x of [-5.87,5.87])for(let z of [-3.36,3.36]){
  b(x,2.15,z,.297,4.3,.297,wood);
  b(x,.287,z,.464,.576,.446,gray,.063);
  b(x,3.533,z,.38,.182,.38,honey);
  beam(x,3.056,x-Math.sign(x)*1.109,4.09,z,.21,.235,pine)
 }
 for(let z of [-3.36,3.36]){b(0,4.069,z,12.46,.389,.388,dark);b(0,3.866,z,12.41,.094,.341,pine)}
 function rail(l,r,lo,hi){
  const count=Math.ceil((r-l)/.5),step=(r-l)/count;
  b((l+r)/2,(lo+hi)/2,3.41,r-l,hi-lo,.143,dark);
  for(let i=0;i<count;i++)b(l+(i+.5)*step,(lo+hi)/2,3.41,step-.009,hi-lo,.166,pick(boards));
 }
 rail(-5.84,2.25,0,.675);rail(-5.84,2.25,3.19,3.48);rail(2.25,5.84,0,3.48);
 for(let y of [.712,3.107])b(-1.795,y,3.41,8.09,y<1?.083:.166,.258,wood);
 b(2.335,1.89,3.41,.17,2.46,.258,dark);
 for(let i=0;i<7;i++)b(-5.215+i*1.11,3.053,3.58,1.105,.185,.152,i%2?'93885b':'a59869');
 for(let x of [-5.24,-2.65,-.69,1.76])b(x,3.053,3.662,.068,.229,.042,wood);
 for(let y of [.298,3.46])b(0,y,3.41,11.68,.185,.235,wood);
 b(4.07,2.91,3.41,3.54,.195,.235,dark);
 for(let x of [-4.97,-2.48,0,2.48,4.97])b(x,4.226,.012,.165,.247,7.924,pine);
 for(let x of [-4.92,4.92])for(let y of [3.98,4.146])b(x,y,-3.573,1.605,.07,.018,red);
 b(0,3.815,-3.592,3.01,.764,.145,dark,.026);b(0,3.815,-3.679,2.90,.675,.041,red);
 for(let x of [-3.7,3.7]){
  cyl(x,3.73,-3.22,.03,.78,iron);cyl(x,3.35,-3.22,.25,.156,iron,'y',8);cyl(x,3.222,-3.22,.134,.134,'ffcc6b','y',8)
 }
});
place('garage',3,0,12.5);
asset('tool_wall',()=>{
 for(let x of [-1.18,1.18])for(let z of [-.42,.42])b(x,.54,z,.135,1.08,.18,wood);
 for(let y of [.29,1.069])b(0,y,0,2.78,.159,1.128,pine);
 b(0,2.107,.53,2.903,1.55,.106,'345455');
 for(let i=0;i<6;i++){
  let x=-1.169+i*.47;b(x,2.11,.384,.066,.68+rand()*.373,.071,i<3?pine:gray);
  cyl(x,2.564,.399,.052,.194,brass,'z',7);
  if(i<3)b(x,2.416,.321,.28,.14,.11,iron,.015);
  else part('cyl(.139,.065,axis=y,segs=8) | cut(cyl(.084,.25,axis=y,segs=6))','b2aaa0',x,1.802,.342)
 }
 for(let k=0;k<4;k++){cyl(.35+.215*k,1.305,-.21,.104,.321,k%2?red:jade);cyl(.35+.215*k,1.466,-.21,.086,.03,iron)}
 for(let k=0;k<3;k++)b(-.72,1.208+k*.1,-.23,.71,.092,.4,gray,.018)
});place('tool_wall',6.87,0,15.23);
asset('tyres',()=>{
 for(let i=0;i<3;i++){
 part('cyl(.629,.334,segs=16) | cut(cyl(.329,.8,segs=16))','3b373a',0,.167+.334*i,0);
 for(let j=0;j<10;j++){let a=j*Math.PI/5+.147*i;
 b(Math.sin(a)*.62,.17+.334*i,Math.cos(a)*.62,.18,.187,.046,'514a49',0,0,a*180/Math.PI)}
 }
});place('tyres',-1.98,0,14.87);
asset('freight',()=>{
 for(let j=0;j<6;j++)b(0,.103+j*.19,0,1.426,.183,1.17,pick(boards));
 for(let i of [-1,1]){
  for(let j of [-1,1])b(.663*i,.59,.568*j,.155,1.172,.164,wood);
  for(let y of [.157,1.013]){b(0,y,.604*i,1.483,.153,.077,honey);b(.706*i,y,0,.082,.16,1.23,honey)}
  beam(-.575,.221,.575,.965,.613*i,.134,.068,pine)
  b(.38*i,.582,0,.086,1.196,1.31,iron);
 }
 b(0,.604,.667,.461,.322,.02,paper);
 for(let i=0;i<5;i++)b(-.14+i*.066,.58,.681,.024,.17,.014,wood)
});
asset('drum',()=>{
 cyl(0,.667,0,.498,1.334,jade,'y',14);
 for(let y of [.073,.42,.984,1.319])cyl(0,y,0,.524,.067,iron,'y',14);
 cyl(0,.733,0,.503,.245,'d0a456','y',14);cyl(.295,1.371,0,.075,.086,iron,'y',8);
});
for(let dry of [false,true])asset(dry?'water_chest':'supply_chest',()=>{
 const jade=dry?'31516b':'28625d',mint=dry?'5185a4':'579387';
 part('box(1.94,1.16,.92) | cut(box(1.76,.98,1.15,z0=-.36)) | bevel(vertical,.024)',jade,0,.497,0);
 for(let i of [-1,1]){
  if(i===1){b(0,.101,0,2.008,.122,1.22,wood,.021);part('box(2.008,1.22,.134) | cut(box(1.76,.98,.5))',wood,0,.858,0)}
  for(let k of [-1,1]){
   b(i*.684,.469,k*.604,.123,.896,.051,iron);
   for(let y of [.192,.681])cyl(i*.684,y,.637*k,.024,.03,gold,'z',6);
   b(i*.996,.492,k*.258,.06,.166,.118,brass);
  }
  cyl(i*1.032,.492,0,.037,.542,gold,'z',9);
  b(i*.784,.042,0,.258,.084,1.219,iron);
  cyl(i*.677,.973,-.597,.079,.286,iron,'x',10);
 }
 b(0,.47,.592,.434,.38,.042,mint);if(dry){b(0,.47,.627,.194,.211,.034,cream,.016);b(0,.597,.627,.081,.075,.033,cream)}
 else {b(0,.47,.616,.084,.308,.022,cream);b(0,.47,.618,.314,.084,.018,cream)}
 moveGroup('lid',0,.967,-.591);
 b(0,1.065,0,2,.206,1.236,jade,.035);
 for(let j=-2;j<=2;j++)b(0,1.171,j*.232,1.808,.036,.216,dry?(j%2?'608fa1':'4d7289'):(j%2?'538c76':'477765'));
 for(let x of [-.68,.68]){b(x,1.089,0,.139,.24,1.282,iron,.012);b(x,.899,.65,.166,.379,.071,brass,.018);cyl(x,.804,.697,.048,.051,gold,'z',8)}
 if(dry){
  b(0,1.207,.09,.401,.032,.488,cream,.013);b(0,1.205,-.222,.155,.03,.173,cream);b(0,1.206,-.334,.224,.031,.07,cream);
  b(0,1.227,.103,.413,.02,.092,iron)
 }else{b(0,1.205,0,.74,.023,.146,cream);b(0,1.206,0,.146,.023,.729,cream)}
});
asset('dressings',()=>{
 for(let i of [-1,1]){
  b(i*.427,.49,0,.786,.524,.837,'c78d4b',.047);
  b(i*.427,.761,0,.148,.048,.877,jade);
  for(let j of [-1,1]){cyl(i*.43,.86,j*.19,.127,.671,'ffe2ac','x',12);cyl(i*.43,.86,j*.19,.133,.142,'d39553','x',12)}
 }
});
asset('canteens',()=>{
 b(0,.314,0,1.625,.315,.84,'b88348',.047);
 for(let i of [-1,1]){
  let x=i*.409;
  b(x,.697,.083,.677,.416,.618,'729487',.102);
  b(x,.698,.117,.688,.431,.121,wood,.037);
  cyl(x,.728,-.253,.117,.155,iron,'z',10);
  cyl(x,.728,-.392,.134,.126,gold,'z',10);
  b(x,.924,.114,.17,.045,.131,brass,.011)
 }
});
for(let [x,z,k] of [[18,-1.74,0],[2.62,14.689,180]]){
 let n=k?'parts':'meds';place(k?'water_chest':'supply_chest',x,0,z,k,1,n);place(k?'canteens':'dressings',x,-.065,z,k,1,n+'_goods')
}
asset('ledger_desk',()=>{
 for(let x of [-1.143,1.143])for(let z of [-.587,.587])b(x,.61,z,.143,1.22,.14,dark);
 b(0,.962,0,2.48,.38,1.216,wood);b(0,1.202,0,2.762,.151,1.527,pine,.029);
 for(let x of [-.62,.62]){
  b(x,.962,-.611,1.117,.29,.093,pine);cyl(x,.962,-.708,.066,.133,brass,'z',8);
 }
 for(let i=0;i<4;i++){
  b(-.76,1.321+i*.108,.099,.71,.085,.768,i%2?red:jade,.01,0,i*4);
  b(-.76,1.322+i*.108,.099,.722,.052,.766,paper,0,0,i*4)
 }
 for(let y of [1.358,1.852])cyl(.954,y,.312,.19,.119,iron);
 cyl(.954,1.597,.312,.142,.409,'ffc55c');cyl(.954,1.975,.312,.094,.153,iron);
});place('ledger_desk',22,0,2.8);
asset('waybill',()=>{
 b(0,0,-.25,.724,.054,.835,'ffe6b5',0,0,6);
 for(let i=0;i<8;i++)b(.01,.032,-.49+i*.063,.503,.012,.017,wood,0,0,6);
 b(.183,.036,-.028,.115,.017,.121,red);
});place('waybill',22,1.311,2.8,0,1,'waybill');
asset('stove',()=>{
 b(0,.66,0,1.973,1.32,1.188,gray,.058);b(0,1.362,0,2.133,.145,1.375,iron,.025);
 b(0,.6,.605,1.222,.856,.125,dark,.043);
 for(let i=0;i<6;i++)b(-.51+i*.201,.581,.682,.056,.724,.047,iron);
 cyl(0,2.714,-.19,.231,2.654,iron);
 for(let y of [1.774,3.256])cyl(0,y,-.19,.26,.089,gray);
});place('stove',-20,0,-3.19);
asset('firewood',()=>{
 for(let j=0;j<3;j++)for(let i=-2;i<=2;i++){
  let x=i*.569,y=j*.473+.259,z=rand()*.055;
  cyl(x,y,z,.279,1.658,pick([wood,dark]),'z',9);
  cyl(x,y,z-.839,.215,.035,pick([honey,pine]),'z',9);
  cyl(x-.038,y,z-.862,.102,.018,wood,'z',8)
 }
});place('firewood',-17.97,0,3.75);
asset('beam_scale',()=>{
 b(0,.143,0,1.632,.286,1.427,iron,.047);b(0,.303,0,1.579,.048,1.364,gray);
 b(-.741,.832,0,.174,1.664,.211,jade);
 cyl(-.741,1.676,0,.474,.266,jade,'z',18);cyl(-.741,1.676,.156,.405,.067,brass,'z',18);
 cyl(-.741,1.676,.196,.367,.027,cream,'z',18);
 for(let j=-5;j<=5;j++)b(-.741+.313*Math.sin(j*.393),1.676+.313*Math.cos(j*.393),.218,.022,.069,.021,iron,0,0,0,-j*22.5);
 beam(-.741,1.674,-.863,1.907,.228,.051,.021,red);cyl(-.741,1.68,.238,.043,.02,dark,'z')
});place('beam_scale',-8,0,-7);
asset('grain',()=>{
 b(0,.25,0,1.155,.511,.777,'e1aa62',.145);
 for(let s of [-1,1]){
  b(.322*s,.251,0,.115,.529,.789,'f4ca84',.048);
  b(.31*s,.254,0,.032,.537,.794,'9e5535',.012)
 }
 b(0,.516,0,.29,.021,.31,cream);b(0,.534,0,.219,.018,.063,red);
});
for(let j=0;j<2;j++)for(let i=0;i<3;i++)place('grain',-6.23+i*1.223,0,-8.43+j*.805);
place('grain',-8.06,.323,-7.13,3,.77);
asset('cut_stone',()=>{
 b(0,.135,0,1.416,.269,.677,'867066',.018);
 for(let i of [-1,1])b(i*.353,.231,.011*i,.694,.422,.684,i>0?'b1a088':'c7aa88',.041);
 b(.08,.396,.357,.43,.02,.024,'99a344')
});
for(let [x,z,w,h] of [[-20,16.81,6,3],[-6.65,16.81,3,2],[9.32,15.942,5,3],[9.46,-8.849,4,3],[-24.07,-7.95,5,2],[25.91,1.58,5,3]]){
 for(let i=0;i<w;i++)for(let j=0;j<h;j++)place('cut_stone',x+(i+.5)*1.417,j*.442,z,(j+i)%2?180:0)
}
asset('water_tower',()=>{
 for(let x of [-.995,.995])for(let z of [-.995,.995]){
  b(x,2.79,z,.205,5.58,.205,dark);
  b(x,.31,z,.345,.622,.345,gray,.035)
 }
 for(let s of [-1,1]){
  for(let i=0;i<2;i++){
   beam(-.94,i*2.51+.359,.94,i*2.51+2.66,s*.994,.149,.148,pine);
   beam(.94,i*2.51+.359,-.94,i*2.51+2.66,s*.994,.149,.148,pine);
   b(.993*s,1.477+i*2.51,0,.145,2.954,.151,pine,0,s*39);
  }
  for(let y of [2.78,5.387]){b(s*.995,y,0,.256,.167,2.576,wood);b(0,y,s*.995,2.576,.163,.261,wood)}
 }
 b(0,5.655,0,3.62,.227,3.62,wood);cyl(0,7.011,0,1.622,2.488,'628687','y',16);
 for(let i=0;i<16;i++){
  let a=i*Math.PI/8;
  b(1.59*Math.sin(a),7.023,1.59*Math.cos(a),.069,2.472,.081,jade,0,0,i*22.5)
 }
 for(let h of [5.881,6.384,7.799,8.231])cyl(0,h,0,1.654,.112,iron,'y',16);
 cyl(0,7.103,0,1.63,.455,'dc9b50','y',16);
 part('cone(1.908,.212,.819,segs=16)',red,0,8.733,0);
 cyl(0,9.189,0,.162,.166,iron);
 for(let x of [-.317,.317])b(x,2.932,1.178,.053,5.82,.066,iron);
 for(let i=0;i<13;i++)b(0,.247+.413*i,1.179,.652,.061,.069,iron)
});
place('water_tower',12.2,0,-5.96);
asset('hanging_board',()=>{
 b(0,0,0,2.626,.71,.092,dark,.021);b(0,0,.052,2.519,.634,.045,red);
 for(let x of [-1.132,1.132])cyl(x,0,.084,.033,.028,gold,'z',8)
});
place('hanging_board',-11.727,3.529,0,90);
asset('floor_runner',()=>{
 b(0,.023,0,2.185,.027,4.129,'9b412f');
 for(let s of [-1,1]){
  for(let x of [.863,1.018])b(s*x,.039,0,.039,.009,4.131,'e09956');
  for(let z of [1.88,1.988])b(0,.039,s*z,2.188,.008,.045,'e1aa69')
 }
 for(let j=-2;j<=2;j++)b(0,.041,j*.682,.344,.01,.344,'d68347',0,0,45)
});place('floor_runner',18,0,1.379);
// New physical obstacles only. All building and stone collisions remain under sx-land.
const extra=[];
function stock(name,x,z,layer){
 const [w,h,d]=name==='drum'?[1.051,1.411,1.051]:[1.514,1.188,1.363];
 const y=layer?h:0;
 place(name,x,y,z,0,1);
 extra.push([x,y+h*.5,z,w,h,d,name,0])
}
stock('freight',22.69,-2.96,0);
stock('freight',21.118,-2.96,0);
stock('freight',22.69,-2.96,1);
stock('drum',8.21,11.72,0);
for(let [x,z] of [[2.62,14.689],[18,-1.74]])extra.push([x,.485,z,2.021,.97,1.25,'chest',0]);
for(let x of [-.995,.995])for(let z of [-.995,.995])extra.push([12.2+x,2.79,z-5.96,.255,5.58,.255,'pole',0]);
fs.writeFileSync('dist/plan.json',JSON.stringify({plan,extra,stats},null,1));

