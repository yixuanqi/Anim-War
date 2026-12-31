import {props,ease,oak,tea,sea,brass,paper} from './home-props.mjs';

const {PI,sin,cos}=Math;
function station(ctx,k){
  const {wall,npc,tree}=ctx,{box,rock,disc,lamp,table}=k;
  // Only dissolve individual foreground elements. Keep the walkable space,
  // shoulder direction, focal length and actor independent of these visuals.
  const foreground=[];
  function register(mesh,radius,kind){
    if(!mesh.isSprite)mesh.material=mesh.material.clone();
    const mat=mesh.material;
    mat.transparent=true;mat.depthWrite=false;
    foreground.push({mesh,radius,kind});return mesh;
  }
  const sign=(...a)=>register(ctx.sign(...a),a[4]/2,'sign');
  function frame(eye){
    const {p}=ctx;
    const dx=eye?eye.x-p.x:0,dz=eye?eye.z-p.z:0,length=Math.hypot(dx,dz)||1;
    for(const {mesh,radius,kind} of foreground){
      const pos=mesh.position,x=pos.x-p.x,z=pos.z-p.z;
      const dist=(x*dx+z*dz)/length, side=Math.abs(x*dz-z*dx)/length;
      let opacity=1;
      if(eye&&dist>0&&dist<=length+.36){
        const clearance=side-radius;
        const y=1.5+(eye.y-1.5)*dist/length;
        const vertical=kind==='sign'?Math.abs(pos.y-y)-mesh.scale.y/2:0;
        const fade=ease(Math.max(clearance,vertical),.19,.72);
        opacity=1-(1-fade)*ease(dist,0,.45);
      }
      mesh.material.opacity=opacity;
      mesh.visible=opacity>.025;
    }
  }
  // A single low shelter on the river bank. Keep the exit and night desk in sight.
  box(0,-.05,0,20,.108,24,0xcba56c);
  box(0,-.041,-8.2,66,.098,5.7,0xb28a59);
  for(let i=0;i<29;i++){
    for(const s of [-1,1])box(i*1.81-25,.011,-8.1+s*.96,1.74,.008,.12,0x997552);
    box(0,.008,i*.38-5.6,4.55,.01,.365,i%3?0xb78358:0xc89466);
  }
  for(const x of [-6.6,0,6.6]){
    const z=x===0?3:0;
    for(const s of [-1,1]){
      box(x+s*1.34,3.51,z,2.99,.14,4.85,x?sea:0xb45531).rotation.z=-s*.28;
      for(const side of [-1,1]){
        const a=x+s*2.36,b=z+side*2;
        register(ctx.box(a,1.64,b,.15,3.28,.15,tea),.11,'post');
        wall(a,b,.15,.15,3.3).cameraSoft=true;
        box(a-s*.29,2.91,b,.12,1,.127,oak).rotation.z=s*.81;
      }
      box(x,3.18,z+2*s,5.3,.16,.19,tea);
    }
    box(x,3.96,z,.23,.18,5,tea);
  }
  for(const s of [-1,1]){
    box(s*9.8,.61,0,.09,.14,22,tea);
    for(let i=0;i<12;i++){
      const z=i*1.92-10.6;
      box(9.81*s,.5,z,.16,1,.16,oak);
      if(i%2)tree((12+i%3)*s,z,1.2+i%4*.21,false);
      for(let j=0;j<10;j++){
        const x=(9.93+j*.25)*s,v=z+sin(j);
        box(x,.46,v,.038,.93,.036,0x978e3f).rotation.z=.08;
        rock(x-.054,.93,v,.11,.33,.13,j%2?brass:paper).rotation.z=.18;
      }
    }
  }
  box(0,.004,-15,62,.024,8.5,0x579696);
  for(let i=0;i<54;i++)box(sin(i*23)*17,.019,-15+cos(i*1.9)*3,.36+i%5*.35,.004,.048,0xa3d4ba);
  for(let i=0;i<9;i++)tree((i-4)*4.1,-20.8+sin(i),1.7,false);
  const clerk=npc(0,2.25,0,sea);wall(0,2.25,.55,.42,1.47);
  table(0,3,2.3);wall(0,3,2.3,.86,.7);lamp(-.81,.69,3);
  const ledger=k.page(.08,.691,3.14),leaf=k.page(-.33,.693,3.14);
  sign(0,2.61,5.12,'松湾 · 报到棚',2.98);
  k.van(-4,-8.17);wall(-4,-8.17,5.1,2.4,2.48);sign(-4,2.72,-7.19,'回程车',2.05);
  table(4,-7.25);wall(4,-7.25,2,.86,.7);lamp(3.28,.68,-7.25);k.page(4.19,.69,-7.17);
  table(4,-8,.53,.51,.34);wall(4,-8,.53,.51,.35);
  sign(4,1.95,-7.47,'接班处',1.87);
  const cook=npc(-7.7,0,1.57,0xb36a47);wall(-7.7,0,.63,.63,1.5);
  sign(-6.6,2.43,2.1,'厨房',1.63);
  disc(-6.18,.31,0,1.05,.62,1.05,0x514539);wall(-6.18,0,1.05,1.05,.91);
  disc(-6.18,.68,0,.89,.23,.89,0x282f32);disc(-6.18,.803,0,.8,.018,.8,brass);
  const fire=lamp(-5.72,.09,.26,.92),soup=k.bowl(-5.87,.82,0);
  const steam=Array.from({length:5},()=>rock(-6,1,0,.08,.1,.08,0xeee1bf,ctx.root));
  table(6.24,0,1.2,1.71);wall(6.24,0,1.2,1.71,.7);lamp(6.33,.68,-.55);
  sign(6.6,2.52,2.1,'灯下 · 读信',2.27);
  const letter=k.page(5.97,.692,.06),watch=k.watch(.075,.03,0,letter);
  const medic=npc(7.73,5.75,PI,0xd4c499);wall(7.73,5.75,.57,.56,1.55);
  table(7.72,5,2.1);wall(7.72,5,2.1,.86,.7);sign(7.76,2.16,5,'校舍 · 病房',2.27);
  for(let i=0;i<3;i++){
    const x=5.5+1.42*i;
    table(x,8,1,2.5,.42);wall(x,8,1,2.5,.62);
    box(x,.5,8,1,.16,2.44,paper);box(x,.61,7.61,1.03,.09,1.8,sea);
    rock(x,.64,8.94,.85,.19,.43,paper);
  }
  const prints=[k.group(.075,.009,0,letter),k.group(.075,.009,0,letter)];
  for(let i=0;i<28;i++){
    const a=i*PI/14;
    box(.091*sin(a),0,.091*cos(a),.021,.003,.007,0x8e562e,prints[i<14?0:1]).rotation.y=a;
  }
  const guest=npc(-7.85,-5.3,1.57,0x7c5571),queue=wall(-7.85,-5.3,.54,.54,1.5);
  for(let i=0;i<12;i++)rock(-7+i*.142,.02,-5.44+.16*(i%2),.166,.018,.31,0x845135);
  sign(-7.8,1.98,-5.3,'河堤 · 候车',1.96);
  k.bake();
  function align(a){
    prints[0].position.z=.031*(1-a);prints[1].position.z=-.031*(1-a);
  }
  return {frame,clerk,ledger,leaf,letter,watch,soup,align,update(t){
    for(const [i,a] of [clerk,cook,medic,guest].entries())a.userData.walk(0,0,0,t+i);
    clerk.userData.reach(1,.27,.77,.37);cook.userData.reach(-1,-.12,.88,.34);
    fire.light.intensity=.83+.21*sin(t*7);
    steam.forEach((m,i)=>{
      const u=(t*.48+i*.2)%1;
      m.position.set(-6.2+.13*sin(t+i),.87+u*.89,.12*cos(i));
      m.scale.setScalar(.109*sin(PI*u));
    });
    watch.visible=ctx.s.known.includes('aligned');soup.visible=!ctx.d.soup;
    align(watch.visible?1:0);
    guest.visible=queue.enabled=!ctx.d.returned;
  }};
}

export function buildC5(ctx){
  const {d,hero,point,film,sound,shot,say,tell}=ctx,k=props(ctx),site=station(ctx,k);
  const knows=id=>ctx.s.known.includes(id),aligned=()=>knows('aligned');
  const match=()=>['fold','echo','watch'].every(knows);
  const check=()=>!!d.checked;
  const evidence=knows('kiln')?'小槐送到旧窑。再往后，我没亲眼见。':'老柏在岔口留过话。我没见到他本人。';
  function at(id,x,z,label,when,run,end=false){
    point({id,x,z,r:1.48,label,when,run,confirm:end?label+'？继续后本次旅程结束。':undefined});
  }
  at('register',0,4,'收好枪，在松湾报到',()=>!d.signed,async()=>{
    hero.visible=true;hero.position.set(.04,0,3.65);hero.rotation.y=PI;
    const {clerk,leaf}=site;
    await film({duration:15,frame(t){
      const turn=ease(t,.3,3.7),write=ease(t,4.6,9),press=ease(t,10,11.4);
      leaf.rotation.z=PI*(1-turn);leaf.position.set(.08-.41*turn,.698+.21*sin(turn*PI),3.14);
      clerk.userData.walk(0,0,0,t);
      clerk.userData.reach(-1,-.15,.75+.08*sin(turn*PI),.38+.06*press);
      hero.userData.walk(0,0,0,t);hero.userData.head.rotation.x=.25;
      hero.userData.reach(1,.17-.095*write,.759+.01*sin(39*write),.35+.035*sin(24*write));
      hero.userData.reach(-1,-.26+.12*press,.88-.13*press,.19+.19*press);
      if(t<4)shot([1.72,1.38,4.19-t*.07],[0,.99,2.94],44);
      else if(t<10)shot([-.78,1.54,3.49],[.06,.7,3.14],35);
      else shot([1.55,1.39,2.54],[.02,.95,3.29],43);
      say(t<3?'阿穗　“三连一排，阿穗，归队。”':t<6?'登记员　“这儿记着，你们到了。”':
        t<10?(knows('roster')?'阿穗　“那一回，谁替我签的？”':'阿穗　“我刚到。让我自己写。”'):
        t<12?'笔尖移到了下一行。':'阿穗　“这个，再等一等。”');
    },finish(){leaf.rotation.z=0;leaf.position.set(-.33,.693,3.14)}});
    d.signed=true;tell('自己的名字签好了。再看看待查的那一页。');
  });
  at('verify',0,4,knows('roster')?'摊开抄件，核对三行':'告诉登记员你亲眼见到的事',()=>d.signed&&!check(),()=>{
    sound('paper');d.checked=true;
    tell((knows('receipt')?'邮亭核收了这三行。':'')+evidence+' 〔其余待查〕',7);
  });
  at('soup',-5,0,'添柴，接一碗热汤',()=>check()&&!d.soup,()=>{
    sound('water');d.soup=true;tell('胡萝卜切得真碎。妈总说，切大块才吃得出甜味。');
  });
  at('letter',5,0,'借灯光展开家书',()=>check()&&!d.letter,()=>{
    d.letter=true;sound('paper');tell('“妈，麦子熟的时候，我想喝你做的胡萝卜汤……”',5);
  });
  at('align',5,0,'按敲击的间隔，把怀表压在折痕上',()=>d.letter&&match()&&!aligned(),async()=>{
    let last=-1;
    await film({duration:5,frame(t){
      const a=ease(t,0,2.55);site.align(ease(t,1.9,2.55));
      site.watch.visible=true;site.watch.position.set(.075,.03+.32*(1-a),.16*(1-a));
      for(const mark of [.82,1.18,2.55])if(last<mark&&t>=mark)sound('knock');
      last=t;shot([5.88,1.46-t*.05,.39],[5.99,.71,.06],38);
      say(t<2.55?'表盖抵着两截弧形泥印。':'第三声响起，纸上的轮印合在了一起。');
    },finish(){site.watch.position.set(.075,.03,0)}});
    await ctx.commit('align');tell('还可以收好家书。车在河边，值班桌在车旁。');
  });
  for(const [id,x,z,label] of [['home',-4,-6,'收好信，赶回家的车'],['stay',4,-6,'留下值班，等下一班人'],['turn',5,0,'把家书翻到没写完的那面']])
    at(id,x,z,label,()=>check()&&(id!=='turn'||aligned()),async()=>{await ctx.commit(id)},true);

  // Side errands never stand between a signed page and either ordinary exit.
  at('tickets',-7,-5.3,'沿脚印找到候车人',()=>check()&&!d.tickets,()=>{
    d.tickets=true;tell('“手里四张票，怎么只下来三个人？” 先去东南边的校舍病房问问。',6);
  });
  at('patient',7.7,4,'让第四位乘客亲手画圈',()=>d.tickets&&!d.patient,()=>{
    d.patient=true;sound('paper');tell('“我先叫人抬下来的。给我支笔吧。” 四张票终于能交还了。');
  });
  at('return',-7,-5.3,'把画了圈的票交还家属',()=>d.patient&&!d.returned,()=>{
    d.returned=true;tell('他用指头摸了摸那个圈，往校舍走去。');
  });
  at('ruler',7.7,4,'借纸铺裁尺，裁一叠签收纸',()=>check()&&!d.ruler&&(!d.tickets||d.patient),()=>{
    d.ruler=true;sound('paper');tell('一人一页。还留了一张，给厨房里想写信的人。');
  });
  at('send',-5,0,'给灶边的人一张信纸',()=>d.ruler&&d.soup&&!d.sent,()=>{
    d.sent=true;tell('“开头写什么？”　“写今天吃的什么。家里人想知道。”');
  });
  at('query',0,4,knows('kiln')?'请查旧窑下一班接手人':'请回车核实留言里的岔路',()=>check()&&!d.query,()=>{
    d.query=true;tell(ctx.s.world.contact?'对面复诵了地点。“一有消息，就往松湾报。”':'司机把纸折进衣袋。“下一趟，我替你问。”');
  });
  return {frame:site.frame,bounds:[-9.45,9.45,-10.3,10.2],spawn:[0,9,0],
    objective:()=>!d.signed?'去前方的报到棚，亲口报上名字':!check()?'在报到桌核对待查页':
      '北边河堤，左边回家，右边接班。也可去厨房或灯下读信',
    update(dt,t){site.update(t);if(!check())ctx.mark(0,4,'报到棚');else ctx.mark(null)},
    validate(){
      const deps={signed:null,checked:'signed',soup:'checked',letter:'checked',tickets:'checked',
        patient:'tickets',returned:'patient',query:'checked',ruler:'checked',sent:'ruler'};
      return Object.keys(d).every(id=>Object.hasOwn(deps,id)&&typeof d[id]==='boolean'&&
        (!d[id]||!deps[id]||d[deps[id]]))&&(!d.sent||!!d.soup)&&(!aligned()||!!d.letter);
    }};
}
