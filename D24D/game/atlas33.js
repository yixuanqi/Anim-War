// A north-up field sheet. Drawing uses a private seed so opening the map
// never changes a loot roll or a patrol. Only the unmarked paper is cached.
const atlas33=(()=>{
 let north=false;
 const offset=()=>north?1372:683;
 const N=1024,X=x=>601+x*5.68,Y=z=>offset()+z*5.68,ink='#664527',cream='#fff2c9',red='#b02e24',blue='#1c6464';
 const symbols={
  water:['水源','#21789d','M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2ZM8 15q0 3 3 3'],
  food:['食物','#97501c','M3 13Q4 5 15 4C23 3 23 12 18 17Q12 22 5 20Q1 19 3 13ZM8 8l3 4m2-7 3 4'],
  house:['住处','#924627','M2 11l10-8 10 8m-17-2v12h14V9m-9 12v-7h4v7'],
  camp:['营火','#c44f18','M9 17Q2 14 8 6l2 4q3-4 1-8 5 2 5 8l2-2q4 8-4 9 2-2-2-5-3 3-1 5ZM5 19l14 3M5 22l14-3'],
  danger:['危险','#ab281f','M12 3 2 21h20ZM12 10v4m0 3v.1'],
  patrol:['巡逻','#773331','M3 7Q5 0 10 4l-1 8-5-1ZM4 14l5 1v2q-3 3-5-1ZM14 11Q15 4 20 8l-1 8-5-1ZM14 18l5 1v2q-4 3-5-1Z'],
  look:['瞭望','#476736','M1.5 12Q12-3 22.5 12 12 27 1.5 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
  flag:['自定','#643d5b','M12 2v6m-1 8v6M2 12h6m8 0h6M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM12 12h.1']
 };
 const layers=[];
 let g,seed,tool='',selected=null,selection='',sheet,notice='',bound=false;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const wig=n=>(rand()*2-1)*n;
 function paint(fill,stroke,width){
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
 }
 function oval(x,y,r,s,c,b,w=1,a=0){
  g.beginPath();g.ellipse(x,y,r,s,a,0,TAU);paint(c,b,w)
 }
 function poly(p,c,b,w=1){
  g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
  if(c)g.closePath();
  paint(c,b,w)
 }
 const line=(p,c=ink,w=2)=>poly(p,null,c,w);
 function local(x,y,k,angle,fn){
  g.save();g.translate(x,y);g.scale(k,k);g.rotate(angle);fn();g.restore()
 }
 function text(str,x,y,size,c=ink,rim=cream,width=5){
  g.font='bold '+size+'px STKaiti,KaiTi,"Noto Serif CJK SC",serif';
  g.textAlign='center';g.textBaseline='middle';
  if(rim){g.strokeStyle=rim;g.lineWidth=width;g.strokeText(str,x,y)}
  g.fillStyle=c;g.fillText(str,x,y)
 }
 function setup(ctx){
  g=ctx;g.setTransform(1.5,0,0,1.5,0,0);g.lineCap='round';g.lineJoin='round'
 }
 function wash(x,y,rx,ry,c,n=16){
  const phase=wig(3),p=[];
  for(let i=0;i<n;i++){
   const a=i*TAU/n,r=1+wig(.087)+.047*sin(5*a+phase);
   p.push(x+rx*cos(a)*r,y+ry*sin(a)*r)
  }
  poly(p,c)
 }
 function paper(){
  g.fillStyle='#f5e3b7';g.fillRect(0,0,N,N);
  for(let j=0;j<155;j++)wash(rand()*N,rand()*N,15+rand()*144,18+rand()*84,j%3?'#fffbe21a':'#c2903b0a');
  for(let i=0;i<4;i++)local(512,512,1,i*PI/2,()=>{
   for(let j=0;j<3;j++){
    const p=[-512,-512,512,-512];
    for(let k=512;k>=-512;k-=4)p.push(k,-500+wig(10)+j*5);
    poly(p,'#ad6f3116')
   }
  });
  for(let i=0;i<6;i++)local(i===0||i===3?845:132+i*119,i<3?974:27,1,0,()=>{
   for(let k=0;k<17;k++)wash(wig(44),wig(28),2+rand()*6,rand()*8,'#a0673422')
  })
 }
 function texture(){
  // Cross-folds, a faint printed border, paper fibres and pinpricks.
  for(let i=0;i<2;i++)local(512,512,1,i*PI/2,()=>{
   for(const x of i?[0]:[-170,170]){
    const crease=g.createLinearGradient(x-15,0,x+20,0);
    if(!crease)continue;
    for(const [t,c] of [[0,'#75482000'],[.39,'#75482017'],[.43,'#7548202d'],[.447,'#fffeea60'],[.51,'#fffde233'],[1,'#fffee700']])crease.addColorStop(t,c);
    g.fillStyle=crease;g.fillRect(x-15,-512,35,N)
   }
  });
  for(let k=0;k<5100;k++){
   const x=rand()*N,y=rand()*N;
   line([x,y,x+wig(3),y+wig(2)],k%3?'#5b401818':'#fffcdb70',.5+rand()*1.1)
  }
  for(const gap of [15,21]){
   g.strokeStyle='#754925a6';g.lineWidth=gap===15?2:.9;g.strokeRect(gap,gap,N-2*gap,N-2*gap)
  }
  for(let k=0;k<4;k++)local(512,512,1,k*PI/2,()=>{
   poly([-490,-495,-485,-490,-490,-485,-495,-490],ink);
   for(let i=0;i<15;i++)line([-449+64*i,-497,-449+64*i,-487],ink,1)
  })
 }
 function tree(x,y,k,evergreen){
  local(x,y,k,wig(.08),()=>{
   oval(3,0,13,4,'#7857192d');
   line([0,0,0,-16],'#70512e',2.6);
   if(evergreen){
    poly([0,-39,-8,-25,-5,-26,-11,-15,-7,-16,-15,-6,-4,-9,0,-6,13,-8,8,-14,12,-13,6,-25,8,-23],'#789666','#616137',1.45);
    poly([-1,-33,7,-21,4,-22,10,-14,6,-15,10,-9,1,-10],'#446d53a8');
    line([-8,-12,-3,-16,-7,-15,-3,-23],'#c8ce8a',1.9)
   }else{
    const p=[];
    for(let i=0;i<24;i++){
     const a=i*TAU/24,r=i%3===0?.85:1+wig(.045);
     p.push(15*r*cos(a),-23+18*r*sin(a))
    }
    poly(p,rand()<.5?'#a7b450':'#bed072','#6a6d34',1.3);
    wash(5,-18,9,11,'#637c4280',10);wash(-6,-30,5,6,'#fbeb8b9a',9);
    line([0,-4,1,-18,6,-24],'#564b2d',1.55);line([1,-14,-5,-19],'#584421',1.3)
   }
  })
 }
 function land(){
  for(const [x,z,w,d] of [[-28,-73,44,40],[20,-78,49,39],[-38,-33,54,17],[28,-24,41,26],[-16,15,49,37],[31,19,40,32]]){
   for(let j=0;j<4;j++)wash(X(x)+wig(13),Y(z)+wig(11),w*5.5,d*5.6,'#bcca6b1e',49)
  }
  // Ochre hatching represents wheat, not passability or loot.
  for(const [a,b,c,d] of plots){
   const x=X(a),y=Y(b),w=X(c)-x,h=Y(d)-y;
   poly([x,y,x+w-1,y+wig(4),x+w-2,y+h-3,x+2,y+h],'#e6b13d8f','#bd833faa',1.8);
   for(let i=5;i<w-4;i+=8)line([x+i,y+5+wig(2),x+i-4,y+h-5+wig(3)],i%5?'#ba792c6e':'#fff0a7',2.5);
   for(let j=0;j<w*h/350;j++)local(x+4+rand()*(w-7),y+9+rand()*(h-10),.77,wig(.27),()=>{
    line([-4,-8,0,-3,3,-7],'#9b652f9c',1.5);line([0,-11,0,0],'#956c33',1.5)
   })
  }
  for(const [x,z,r,n] of [[-47,-86,16,52],[-53,-62,8,13],[48,-64,11,25],[41,-35,10,12],[52,24,11,18],[-50,-26,11,19],[-49,26,13,22],[-13,34,7,11],[-13,-52,7,8],[33,-18,8,11]]){
   const group=[];
   for(let i=0;i<4;i++)wash(X(x)+wig(12),Y(z)+wig(4),r*6,r*5,'#789e531f');
   for(let i=0;i<n;i++){
    const a=rand()*TAU,d=r*Math.sqrt(rand());
    group.push([X(x+d*cos(a)),Y(z+d*sin(a))])
   }
   for(const [px,py] of group.sort((a,b)=>a[1]-b[1]))tree(px,py,.6+rand()*.53,z< -50||rand()<.3)
  }
  // A few pencilled contour rings around actual rises.
  for(const [x,z,r] of [[-23,-27,16],[52,21,18],[14,-89,20],[-50,-82,21],[-60,17,17],[-14,49,14]]){
   for(let k=0;k<4;k++){
    const p=[];
    for(let i=0;i<=64;i++){
     const a=i*TAU/64,d=r*5.4*(.51+k*.17+.058*sin(3*a)+.035*cos(5*a)+wig(.015));
     p.push(X(x)+d*cos(a),Y(z)+d*sin(a)*.69)
    }
    line(p,'#98733947',1.6)
   }
  }
  for(let i=0;i<145;i++){
   const px=250+rand()*670,py=67+rand()*858;
   line([px-5,py-4,px,py,px+1,py-6,px+2,py,px+6,py-4],'#7b80265e',1.55)
  }
  const road=[X(-13),N+24];
  for(const p of paths[0].pts)road.push(X(p.x)+wig(.65),Y(p.z));
  road.push(X(36),-24);
  for(const [c,w] of [['#a17238',23],['#e8be74',20],['#fff0be',16]])line(road,c,w);
  g.setLineDash([2,4,4,7]);line(road,'#9573419a',1.5);g.setLineDash([])
 }
 function northland(){
  // The second sheet overlaps the first around the church. Both use the
  // same metres per pixel, including pin input, route tracing and zoom.
  for(const [x,z,size] of [[-38,-199,29],[43,-189,21],[-30,-144,34],[39,-119,18],[0,-103,26]]){
   for(let k=0;k<4;k++){
    const edge=[];
    for(let j=0;j<=62;j++){
     const angle=TAU*j/62,r=size*5.68*(.52+.17*k+.07*sin(angle*4)+wig(.015));
     edge.push(X(x)+r*cos(angle),Y(z)+.9*r*sin(angle))
    }
    wash(X(x),Y(z),size*5.5,size*5.6,'#88a46315',37);
    line(edge,'#9572344e',1.65)
   }
  }
  for(const [x,z,n,d] of [[-46,-134,46,15],[-27,-153,23,14],[-38,-179,31,13],[-20,-206,28,15],[29,-204,23,14],[54,-147,35,13],[20,-115,11,12]]){
   const pts=[];
   for(let i=0;i<n;i++)pts.push([X(x+wig(d)),Y(z+wig(d))]);
   for(const [a,b] of pts.sort((a,b)=>a[1]-b[1]))tree(a,b,.52+rand()*.7,true)
  }
  const road=[[21,-95],[23,-99],[16,-107],[3,-116],[0,-127],[0,-137]].flatMap(([x,z])=>[X(x),Y(z)]);
  for(const [col,width] of [['#ab804c',20],['#f0d197',17],['#ffefbf',13]])line(road,col,width);
  g.setLineDash([2,5]);line(road,'#987041',1.6);g.setLineDash([]);
  text('北 方 山 岭',X(-11),Y(-217),27,'#5e6b40');
  text('松 林',X(-46),Y(-169),22,'#596b46');
  local(X(53),Y(-117),.72,-.12,()=>{
   for(let i=0;i<3;i++)poly([-31+i*29,0,i*29,-60+wig(14),33+i*29,0],'#c3b885','#705333',3)
  })
 }
 function intelRoutes(){
  const q=reportedSites35();
  const pick=id=>q.find(p=>p.report===id);
  if(north&&q.some(p=>p.z< -110)){
   const y=Y(-150);
   g.setLineDash([15,9]);line([X(-62),y,X(62),y],red,3);g.setLineDash([]);
   for(let x=-60;x<62;x+=8){
    line([X(x)-6,y-6,X(x)+6,y+6],red,2);
    line([X(x)-6,y+6,X(x)+6,y-6],red,2)
   }
   text('封 锁 线',X(-14),y-24,19,red)
  }
  function path(id,lead,beyond){
   const p=pick(id);if(!p)return;
   const pts=lead.concat([[p.x,p.z]],p.rumour?[]:beyond).flatMap(([x,z])=>[X(x),Y(z)]);
   line(pts,'#fff4d580',9);
   g.setLineDash(p.rumour?[7,10]:[]);
   line(pts,p.rumour?'#37687ca8':'#266693',p.rumour?4:5);g.setLineDash([])
  }
  if(north){
   path('west',[[-15,-108],[-32,-117],[-42,-131]], [[-38,-150],[-43,-159],[-39,-169]]);
   path('road',[[0,-127]], [[0,-169]]);
   path('drain',[[37,-120]],[[37,-169]]);
   path('flag',[[0,-177]],[])
  }else path('westBridge',[[-24,-29],[-28,-35]],[[-29,-56],[-31,-62]]);
 }
 function stream(memory){
  const course=[];
  for(let i=-112;i<86;i+=.7)course.push(X(i),Y(river(i))+wig(.85));
  for(const [c,w] of [['#b18b4d40',64],['#f7edc6',56],['#5a8371',47],['#afd6bd',43],['#62b0bc',36],['#57a0ad',20]]){
   line(course,memory?'#77796c2a':c,w)
  }
  if(memory)return;
  for(let i=0;i<105;i++){
   const x=-111+rand()*196,y=Y(river(x))+wig(15);
   line([X(x)-8,y+1,X(x),y,X(x)+rand()*20,y+wig(2)],i%2?'#fffcd0ae':'#207585a6',1+rand()*1.3)
  }
  for(let i=0;i<40;i++){
   const x=-107+rand()*190,z=river(x)+(i%2?1:-1)*(4+rand());
   oval(X(x),Y(z),3+rand()*3,2.3,'#deca96','#917443',1)
  }
  local(148,Y(river(-80)),1,-.045,()=>text('双 溪 河',0,1,22,'#275762','#e9f1c8',4))
 }
 function compass(){
  local(136,138,1,0,()=>{
   oval(0,0,71,71,'#fff1c385',ink,2);oval(0,0,61,61,null,ink,1.2);
   for(let j=0;j<48;j++)local(0,0,1,TAU*j/48,()=>line([0,-71,0,j%3?-66:-61],ink,j%3?1.1:1.7));
   for(let j=1;j<=8;j++)local(0,0,1,PI*j/4,()=>{
    const d=j%2?53:84;
    poly([-12,0,0,-d,12,0],j===8?'#e8834b':'#fff7cf',ink,1.8);
    poly([0,0,0,-d,12,0],j===8?red:ink)
   });
   oval(0,0,10,10,'#ffcb62',ink,2);oval(0,0,4,4,ink);
   text('北',0,-98,25,red);text('S',0,99,20);text('W',-96,1,20);text('E',96,1,20)
  })
 }
 function title(memory){
  local(150,884,1,-.057,()=>{
   line([-96,-33,-30,-32,-24,-27,22,-27,29,-32,96,-33],ink,2);
   for(const i of [-1,0,1])poly([i*12,-33,i*12+4,-37,i*12,-41,i*12-4,-37],ink);
   text(memory?'记 忆 草 图':north?'北 坡 小 径':'双 溪 河 谷',0,3,32);
   line([-97,30,0,33,97,30],ink,2);line([-71,36,0,38,71,36],ink,1);
   text('CARNET  DE  ROUTE',0,58,16,'#82572d',null)
  });
  if(memory)return;
  const x=847,y=973;
  for(let i=0;i<4;i++)poly([x+i*28,y,x+(i+1)*28,y,x+(i+1)*28,y+7,x+i*28,y+7],i%2?cream:ink,ink,1.6);
  text('0',x,y-13,19);text('20 m',x+112,y-13,18)
 }
 function underlay(memory){
  const c=document.createElement('canvas');c.width=c.height=1536;setup(c.getContext('2d'));
  seed=north?1795:3751;paper();
  if(north){if(!memory)northland()}
  else{if(!memory)land();stream(memory)}
  compass();title(memory);texture();return c
 }
 function block(x,y,w,h,c,b=ink,l=2){
  poly([x,y,x+w,y-1,x+w-1,y+h,x+1,y+h],c,b,l)
 }
 function mill(){
  oval(5,0,38,7,'#67452b45');
  poly([-25,0,-15,-48,14,-50,26,-1],cream,ink,3);
  poly([10,-43,14,-48,25,-3,9,-2],'#d7a058');
  poly([-23,-44,-20,-52,-6,-62,6,-62,18,-52,23,-45],'#c35b33',ink,3);
  oval(1,-8,7,10,'#965123',ink,2);block(-6,-10,14,9,'#975323');
  line([13,-11,22,-12],'#996136');line([-22,-8,-14,-7],'#996136');
  local(0,-45,1,.595,()=>{
   for(let i=0;i<4;i++)local(0,0,1,i*PI/2,()=>{
    line([0,-1,0,-50],ink,3.7);
    poly([0,-8,0,-50,14,-48,10,-8],'#fff4cc',ink,2.5);
    for(let y=-15;y> -49;y-=9)line([1,y,10,y+1],'#bd8948',1.6)
   });
   oval(0,0,7,7,'#cd632b',ink,2.8);oval(0,0,2,2,ink)
  })
 }
 function church(){
  oval(7,0,50,9,'#544a313f');
  block(-18,-40,56,42,'#ffdf9e',ink,2.6);
  poly([-20,-39,-5,-61,25,-61,43,-37],'#bc593e',ink,2.6);
  for(let i=0;i<3;i++)line([-1+12*i,-56,8+12*i,-43],'#943c29',2);
  for(let x=14;x<40;x+=13)block(x,-29,6,16,'#586f71');
  block(-32,-68,36,71,'#fff5d2',ink,3);block(-2,-66,9,69,'#dcb377');
  poly([-38,-65,-14,-105,11,-66],'#496e7b',ink,3);
  poly([-34,-67,-14,-102,-13,-67],'#88a6a3');
  line([-14,-98,-14,-119],'#694720',3);line([-21,-113,-7,-113],ink,3);
  oval(-14,-45,12,12,'#ffde8a',ink,2);line([-14,-53,-14,-44,-9,-42],ink,2);
  oval(-15,-14,9,11,'#9b5931',ink,2);block(-24,-15,19,16,'#a75f38');line([-15,0,-15,-20])
 }
 function bridge(){
  block(-19,-39,39,77,'#d9994e',ink,3);
  for(let i=-32;i<37;i+=8)line([-17,i,18,i-1],'#865031',1.9);
  for(let x of [-20,20]){
   line([x,-40,x,39],ink,6);line([x-1,-40,x-1,37],'#f0bd72',2);
   for(let i=-36;i<=37;i+=24)oval(x,i,4,4,'#fbdf9a',ink,2.6)
  }
 }
 function house(barn){
  oval(0,0,34,6,'#69461d40');
  block(-26,-26,52,29,barn?'#bd643c':cream,ink,3);
  block(0,-27,26,30,barn?'#9e4d3b':'#deab6b',ink,2);
  block(12,-48,7,20,'#a35c3e');
  poly([-33,-23,-13,-46,13,-46,32,-24,4,-24,-13,-43,-27,-24],'#c25636',ink,2.8);
  poly([-25,-21,-13,-40,0,-22],barn?'#bc6c3a':cream);
  block(-19,-16,13,18,'#79432c');
  if(barn){line([-17,-15,-9,-1],cream);line([-9,-15,-16,0],cream)}
  else block(8,-17,10,11,'#537e7e')
 }
 function well(){
  oval(0,-2,23,7,'#d7b682',ink,2);block(-22,-16,45,14,'#e4d6ac');
  oval(0,-16,22,8,'#f5dea6',ink,2);oval(0,-16,14,5,'#53a6bd',ink,2);
  for(const x of [-14,14])line([x,-14,x,-42],ink,4);
  line([-14,-29,14,-29]);line([-2,-29,-2,-16]);
  poly([-27,-35,-10,-50,9,-50,26,-35],'#b65430',ink,3)
 }
 function chest(){
  block(-23,-29,46,32,'#dfa637',ink,3);
  block(-23,-29,46,11,'#f4c053',ink,3);
  for(const a of [-15,15])line([a,-27,a,0],ink,4);
  block(-4,-21,9,10,cream)
 }
 function pointIcon(p){
  if(p.rumour){
   ring(0,-13,29,'#755838','#fae5b4cb');text('?',0,-12,46,'#775439',cream,4)
  }else if(p.kind==='pennant'){
   line([0,0,0,-61],ink,5);
   poly([0,-60,48,-46,0,-26],'#377495',ink,3);
   poly([1,-51,41,-45,1,-36],'#fef1c9');oval(0,-62,5,5,'#f1bd56',ink,2)
  }else if(p.kind==='forest'){
   tree(-13,2,1.3,true);tree(13,1,1.1,true);
   line([-7,6,4,-9,0,-16,3,-23],cream,5)
  }else if(p.kind==='checkpoint'){
   block(-26,-40,52,41,'#9d4434',ink,3);
   line([-12,-31,11,-8],cream,7);line([11,-31,-12,-8],cream,7)
  }else if(p.kind==='culvert'){
   block(-31,-30,62,32,'#c7a580',ink,3);oval(0,-7,18,17,'#594937');
   poly([-15,-8,15,-8,25,8,-27,8],'#7dabb4',ink,2);line([-10,-1,6,-1],cream,3)
  }else if(p.kind==='house'||p.kind==='barn')house(p.kind==='barn');
  else if(p.kind==='well')well();
  else if(p.kind==='bridge')bridge();
  else if(p.kind==='mill')mill();
  else if(p.kind==='church')church();
  else if(p.kind==='cache'||p.kind==='box')chest();
  else if(p.kind==='wood'){tree(-7,4,.98,true);tree(8,4,1.25,true)}
  else if(p.kind==='fruit'){
   tree(0,4,1.36,false);
   for(const [x,y] of [[-12,-22],[6,-34],[12,-17]])oval(x,y,5,5,'#dd4d31',ink,1.5)
  }else if(p.kind==='camp'){
   poly([-14,-2,-21,-16,-14,-35,-6,-21,-1,-46,14,-26,21,-14,14,-2],'#f07526',ink,2.7);
   poly([-7,-2,-9,-14,-4,-8,2,-25,10,-5],'#ffef84');
   line([-20,3,19,-4],ink,5);line([18,3,-19,-4],ink,5)
  }else symbol('danger',0,-8,.94);
 }
 function symbol(key,x,y,k){
  const [label,c,path]=symbols[key]||symbols.flag;
  local(x,y,k,0,()=>{
   oval(1,2,22,22,'#75472c61');oval(0,0,21.5,21.5,'#fff6d3',c,3.6);
   if(typeof Path2D==='undefined'){text(label[0],0,1,20,c,null);return}
   g.scale(1.37,1.37);g.translate(-12,-12);g.lineWidth=2.2;g.strokeStyle=c;g.stroke(new Path2D(path))
  })
 }
 function flag(x,y){
  local(x,y,1,0,()=>{
   line([0,1,0,-53],cream,9);line([0,0,0,-53],ink,4);
   poly([0,-52,43,-39,0,-23],red,cream,4);
   poly([0,-52,43,-39,0,-23],null,ink,2);oval(0,-53,4,4,'#e4a334',ink,2)
  })
 }
 function ring(x,y,r,c,fill){
  g.setLineDash([9,6]);oval(x,y,r,r,fill,c,3);g.setLineDash([])
 }
 function route(r,live){
  if(!r.points.length)return;
  const [u,v]=r.points[0],a=r.points[r.points.length-1];
  const points=r.points.flatMap(([x,z])=>[X(x),Y(z)]);
  const c=live?'#a45127':blue;
  if(r===selected)line(points,'#f1a12299',20);
  line(points,'#fff9e3ce',10);
  g.setLineDash(live?[4,9]:[10,9]);line(points,c,5);g.setLineDash([]);
  oval(X(u),Y(v),7,7,cream,c,4);
  oval(X(a[0]),Y(a[1]),7,7,c,cream,2)
 }
 const me=()=>indoors()?life.home:player;
 const exact=s=>s.nav>=1||s.compass||s.cart>=2;
 // A well, a wood pile and a berry bush can be less than 3 m apart.
 // Keep their true anchor dots; offset crowded illustrations with leader lines.
 const callouts=[];
 function records(m){
  callouts.length=0;
  const boxes=[[X(-22),Y(7),61,15],...m.pins.map(p=>[X(p.x),Y(p.z),21,21])];
  const blocked=(a,b,w,h)=>a<w+25||b<h+25||a>N-w-25||b>N-h-25||
   boxes.some(([x,y,u,v])=>Math.abs(a-x)<u+w&&Math.abs(b-y)<v+h);
  const signs=landmarks().filter(p=>!m.points.some(q=>q.kind===p.kind&&Math.abs(q.x-p.x)<10));
  // A shelter visited on foot goes on the current sheet. It does not
  // count as a measured drawing or grant any cartography progress.
  const homes=[];
  for(const [i,time] of Object.entries(m.shelters||{})){
   if(!farmSites[i]||m.points.some(p=>p.id==='home'+i))continue;
   const {x,z}=farmSites[i];
   homes.push({id:'home'+i,kind:'house',x,z,time,label:houseNames[i],shelter:true})
  }
  const clues=reportedSites35().filter(p=>!m.points.some(q=>q.id===p.id));
  const all=signs.concat(m.points,homes,clues).filter(p=>Y(p.z)>25&&Y(p.z)<N-22);
  const fixed=p=>!p.rumour&&['church','mill','bridge'].includes(p.kind);
  all.sort((p,q)=>Number(fixed(q))-Number(fixed(p)));
  for(const p of all){
   const x=X(p.x),y=Y(p.z),large=fixed(p),bridge=p.kind==='bridge';
   const height=bridge?0:large?46:16;
   let a=x,b=y-height;
   if(!large&&blocked(a,b,23,23)){
    outer:for(const radius of [38,53,72,94])for(const angle of [0,4,2,6,1,7,3,5]){
     const u=x+radius*cos(angle*PI/4),v=y-height+radius*sin(angle*PI/4);
     if(blocked(u,v,23,23))continue;
     a=u;b=v;break outer
    }
    line([x,y,a,b],cream,4);line([x,y,a,b],ink,2);oval(x,y,4,4,ink,cream,1)
   }
   boxes.push([a,b,bridge?24:large?45:23,large?45:23]);
   callouts.push({p,a,b,h:height,bridge,large,rough:signs.includes(p)})
  }
  text('风 车 麦 田',X(-22),Y(7),23,'#7e5624','#ffe491');
  for(const e of callouts){
   const {p,a,b,h,bridge,large,rough}=e;
   if(same(p,selected))ring(a,b,large?45:31,'#9a4d1e','#ffd358ba');
   g.globalAlpha=p.kind==='post'&&life.time-p.time>5?.45:rough?.84:1;
   local(a,b+h,large?1:.81,0,()=>pointIcon(p));g.globalAlpha=1;
   if(!large&&!p.report&&m.points.length+homes.length>4&&p!==selected)continue;
   const size=large?25:22,w=p.label.length*size/2+4;
   const side=p.x<0?-1:1;
   for(const [tx,ty] of [[a+(bridge?side*(w+25):0),b+(bridge?0:h+22)],[a+side*(w+26),b],[a-side*(w+26),b],[a,b-(large?69:40)]]){
    if(blocked(tx,ty,w,14))continue;
    boxes.push([tx,ty,w,14]);text(p.label,tx,ty,size);e.caption=[tx,ty,w];break
   }
  }
 }
 function chart(s){
  const m=s.map,here=me(),x=X(here.x),y=Y(here.z);
  const cache=life.field31?.cache;
  const bg=layers[2*Number(north)+Number(!m)]??=underlay(!m);
  seed=1861;setup($('#map').getContext('2d'));
  g.scale(zoom,zoom);g.translate(-left,-top);g.drawImage(bg,0,0,N,N);
  const canLocate=exact(s);
  if(!canLocate){
   const u=X(Math.round(here.x/10)*10),v=Y(Math.round(here.z/10)*10);
   ring(u,v,52,'#b43423','#e4543035')
  }
  if(m){
   intelRoutes();
   for(const p of m.captures||[]){
    const a=X(p.x),b=Y(p.z);
    for(const d of [-1,1])oval(a+9*d,b-6*d,11,6,null,'#703520',4,-.6);
    line([a-3,b-12,a+3,b-2,a-1,b+4,a+4,b+13],cream,6)
   }
   for(const p of m.points)if(p.kind==='post'&&s.cart>=3&&life.time-p.time<=5)ring(X(p.x),Y(p.z),18*5.68,'#b73926b0','#b7392623');
   for(const r of m.routes)route(r,false);
   if(m.recording)route(m.recording,true);
   records(m);
   for(const p of m.pins){
    if(same(p,selected))ring(X(p.x),Y(p.z),30,'#b14b29','#ffd264b3');
    symbol(p.kind,X(p.x),Y(p.z),1)
   }
  }
  if(cache){
   const a=X(cache.x),b=Y(cache.z);
   ring(a,b,47,'#b37415','#ffd66664');local(a,b,1,0,chest);text('遗失装备',a,b+23,24)
  }
  if(canLocate){
   local(x,y,1,-here.heading,()=>{
    oval(0,0,25,25,'#fcf4cd99');
    const arrow=[0,24,-17,-19,0,-11,17,-19];
    poly(arrow,'#c54429',cream,8);poly(arrow,'#d94728','#861f17',2.2);
    poly([0,18,-11,-13,0,-7],'#fe8d56')
   })
  }
  if(m?.goal)flag(X(m.goal.x),Y(m.goal.z))
 }
 let zoom=1,left=0,top=0,pan=null,suppress=false;
 function panTo(x,y){
  left=clamp(x,0,N-N/zoom);top=clamp(y,0,N-N/zoom)
 }
 function bindZoom(){
  const map=$('#map'),btn=$('#magnify33');
  btn.onclick=()=>{
   zoom=zoom===1?2:1;
   const target=selected?.x!=null?selected:me();
   panTo(X(target.x)-N/(2*zoom),Y(target.z)-N/(2*zoom));
   draw()
  };
  map.onpointerdown=e=>{
   suppress=false;
   if(zoom===1||e.button!==0||pan)return;
   pan={id:e.pointerId,x:e.clientX,y:e.clientY,left,top};
   map.setPointerCapture(e.pointerId)
  };
  map.onpointermove=e=>{
   if(pan?.id!==e.pointerId)return;
   const dx=e.clientX-pan.x,dy=e.clientY-pan.y,k=N/map.getBoundingClientRect().width/zoom;
   if(!suppress&&Math.hypot(dx,dy)<5)return;
   suppress=true;panTo(pan.left-k*dx,pan.top-k*dy);chart(skills33())
  };
  map.onlostpointercapture=map.onpointerup=map.onpointercancel=e=>{if(pan?.id===e.pointerId)pan=null}
 }
 function reset(){
  north=(me()?.z??0)< -104;zoom=1;left=top=0;pan=null;suppress=false;
  selected=sheet=null;callouts.length=0;tool=selection=notice=''
 }
 const same=(p,q)=>p&&q&&p.x===q.x&&p.z===q.z&&p.label===q.label;
 const markerTime=p=>'第 '+(Math.floor(p.time/24)+1)+' 天 '+timeStr(p.time);
 const stamps=[];
 function bind(){
  if(bound)return;
  bound=true;bindZoom();
  $('#turn35').onclick=()=>{
   const to=!north;reset();north=to;sheet=skills33().map;draw()
  };
  for(const [key,[label,tint,d]] of Object.entries(symbols)){
   const b=document.createElement('button');
   b.setAttribute('aria-label','标记'+label);b.dataset.ink=key;
   b.style.setProperty('--ink',tint);
   b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'+label;
   b.onclick=()=>{
    selected=null;notice=selection='';tool=tool===key?'':key;draw()
   };
   stamps.push(b);$('#stamps33').append(b)
  }
  $('#map').onclick=onMap;
  $('#removePin33').onclick=()=>{
   const m=skills33().map,i=m?.pins.indexOf(selected);
   if(!m||i<0)return;
   if(same(selected,m.goal))setGoal33(null);
   m.pins.splice(i,1);selected=null;selection='';notice='已擦去手绘标记。';remember();draw()
  };
  $('#setPin33').onclick=()=>{
   const m=skills33().map;if(!m)return;
   const clear=!selected||same(selected,m.goal);
   setGoal33(clear?null:selected);
   selected=null;selection=tool='';notice=clear?'已收起目的地旗帜。':'';
   pencil33();remember();draw()
  }
 }
 const landmarks=()=>[
  {x:-23,z:-29,kind:'mill',label:'风车岭'},
  {x:10,z:-88,kind:'church',label:'白石教堂'},
  {x:7,z:river(7),kind:'bridge',label:'双溪大桥'}
 ];
 function onMap(e){
  if(suppress){suppress=false;return}
  const m=skills33().map;
  if(!m)return;
  const b=$('#map').getBoundingClientRect();
  const a=left+(e.clientX-b.x)*N/b.width/zoom,v=top+(e.clientY-b.y)*N/b.height/zoom;
  if(!Number.isFinite(a+v))return;
  const x=Math.round((a-601)/5.68*10)/10,z=Math.round((v-offset())/5.68*10)/10;
  const inside=x>=-93&&x<=62&&z>=-225&&z<=43&&(x>=-62||z>=-39&&z<=16);
  notice=selection='';selected=null;
  if(tool){
   if(!inside){notice='这处在行军范围外，请换个位置。';draw();return}
   if(m.pins.length>=32){tool='';notice='地图已满，点选旧标记可擦去。';draw();return}
   const p={x,z,time:life.time,kind:tool,label:symbols[tool][0]};
   m.pins.push(p);selection='mark';selected=p;tool='';
   pencil33();remember();draw();return
  }
  // Prioritise nearby pins over a trail beneath them. Tapping on the
  // drawn building as well as on its ground position selects the record.
  let best=Math.max(25,16*N/b.width/zoom);
  function hit(p,type,delta){
   if(delta>=best)return;
   best=delta;selected=p;selection=type
  }
  const d=(p,h=0)=>Math.hypot(a-X(p.x),v-Y(p.z)+h);
  for(const p of m.pins)hit(p,'mark',d(p)*.74);
  for(const {p,a:u,b:t,caption,rough,h} of callouts){
   const type=rough?'landmark':'point';
   hit(p,type,Math.min(d(p),Math.hypot(a-u,v-t),Math.hypot(a-u,v-t+h*.7)));
   if(caption&&Math.abs(a-caption[0])<caption[2])hit(p,type,Math.abs(v-caption[1])+6)
  }
  if(!selected)for(const r of m.routes){
   for(const [x,z] of r.points)hit(r,'route',Math.hypot(a-X(x),v-Y(z)))
  }
  draw()
 }
 function distanceNote(metres){
  const q=body.amount,pace=1.36*1.27*(1-.222*q)*(1+.072*q);
  const hours=metres/pace*rate/36;
  return '步行约 '+Math.ceil(hours*60)+' 分钟，水分 −'+Math.ceil(hours*3.95*1.16)+'，精力 −'+Math.ceil(hours*5)+'。'
 }
 function notes(s){
  const m=s.map,p=selected,goal=m?.goal;
  let title='',note='',prompt=$('#setPin33');
  prompt.hidden=true;
  $('#removePin33').hidden=selection!=='mark';
  if(!m){
   title='行囊里的地图被收走了';
   note=(life.field31?.cache?'金圈是遗失装备的大致位置。':'')+'可回营取回原图，或到农舍领纸重绘。'
  }else if(tool){
   title='落笔 · '+symbols[tool][0];
   note='点地图放置标记。再点一次工具即可收笔。'
  }else if(selection==='route'){
   title=p.label;note=markerTime(p)+' 绘制';
   const metres=trailLength33(p.points);
   if(s.cart>=2)note+=' · '+Math.round(metres)+' 米';
   if(s.cart>=3)note+='。'+distanceNote(metres)
  }else if(p){
   title=(selection==='mark'?'手绘 · ':'')+p.label;
   note=selection==='landmark'?'出发前得到的草图。到附近观察后可以实地测绘。':markerTime(p)+(p.shelter?' 到访':' 记录');
   const intel=p.note35||scoutKey35(p)||scoutKey35({id:p.kind==='bridge'?'main':p.kind});
   if(intel&&known35(intel))note=(p.rumour?'听闻 · 大致位置。':'已确认。')+intelText35(intel);
   if(p.kind==='post'&&life.time-p.time>5)note+=' · 情报过时，请重新侦察。';
   else if(p.kind==='post')note+=s.cart>=3?'。红圈估计巡逻范围，敌人可能已离开。':'。敌人可能已离开。';
   else if(s.cart>=2&&!p.rumour)note+=' · 直线约 '+Math.round(Math.hypot(p.x-me().x,p.z-me().z))+' 米';
   note+=homeNote34(p);
   prompt.hidden=false;prompt.textContent=same(p,goal)?'取消目的地':'设为目的地'
  }else if(goal){
   title='目的地 · '+goal.label;
   note='红旗处是你选定的地点。点别处的图记可更换目的地。';
   prompt.hidden=false;prompt.textContent='取消目的地'
  }else{
   title=Y(me().z)<0||Y(me().z)>N?'你在另一张图上':exact(s)?'红箭头标出所在位置和朝向':'你在红色虚线圈附近';
   note=zoom>1?'拖动查看各处，点图记可指定目的地。':'虚线问号是传闻，按 Q 观察核实，E 速写。点图记设为目的地。'
  }
  $('#place33').textContent=title;
  $('#note33').textContent=notice||note
 }
 function draw(){
  bind();
  const s=skills33(),m=s.map,locked=!!life.field31?.captive;
  if(sheet!==m){reset();sheet=m;$('#guidebook .margin33').scrollTop=0}
  $('#atlasTitle33').textContent=m?(north?'北坡地图':'行军地图'):'记忆草图';
  $('#turn35').textContent=north?'河谷 ↓':'北坡 ↑';
  $('#turn35').title=north?'翻到河谷':'翻到北坡';
  $('#surveyCount33').textContent=m?ranks33[s.cart]+' · 实绘 '+m.points.length+' 处 · 路线 '+m.routes.length+' 段':'西谷仓 · 遗失装备';
  $('#here33').textContent=exact(s)?'位置':'约略位置';
  $('#here33').classList.toggle('exact33',exact(s));
  $('#mapKey33').hidden=!m;
  $('#pinCount33').textContent=(m?.pins.length||0)+' / 32';
  for(const b of stamps)b.setAttribute('aria-pressed',String(tool===b.dataset.ink));
  $('#map').classList.toggle('stamp33',!!tool);
  $('#map').classList.toggle('zoom33',zoom>1);
  const zoomText=zoom===1?'放大地图':'缩回全图';
  $('#magnify33').setAttribute('aria-label',zoomText);$('#magnify33').title=zoomText;
  $('#plus33').style.display=zoom===1?'':'none';
  const r=m?.recording,rec=$('#recordRoute33'),paper=$('#pickPaper33');
  $('#abandon33').hidden=!r;
  rec.hidden=!m;paper.hidden=!!m;
  rec.disabled=!m||s.cart<1||indoors()||locked;
  rec.textContent=r?'收笔 · 整理路线':'开始记录路线';
  rec.setAttribute('aria-pressed',String(!!r));
  paper.textContent=indoors()?'领取绘图纸':'进入农舍领取绘图纸';paper.disabled=!indoors()||locked;
  const tip=$('#routeTip33');
  tip.hidden=!m;
  tip.textContent=!s.cart?'记录 3 类地标后可绘制路线，已记录 '+s.kinds.length+' 类。':indoors()||locked?'回到野外才能记录路线。':
   r?'已走 '+Math.floor(trailLength33(indoors()?r.points:[...r.points,[player.x,player.z]]))+' 米，走满 11 米并离起点 9 米可收笔。':'按下后记录脚步，再打开地图收笔。';
  $('#restart').disabled=locked;
  notes(s);chart(s)
 }
 function locate(id){
  const m=skills33().map;
  const spot=reportedSites35().find(p=>p.report===id)||m?.points.find(p=>p.id===id);
  north=(spot?.z??0)< -104;
  zoom=1;left=top=0;selected=null;tool=selection=notice='';
  draw();
  if(!m)return;
  const e=callouts.find(({p})=>spot?p.id===spot.id:id==='mill'?p.kind==='mill':id==='mainBridge'&&p.kind==='bridge'&&p.x===7);
  if(!e)return;
  selected=e.p;selection=e.rough?'landmark':'point';draw()
 }
 return {draw,reset,locate}
})();
function drawMap(){atlas33.draw()}
function resetAtlas33(){atlas33.reset()}
