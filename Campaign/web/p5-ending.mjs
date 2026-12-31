import {props,ease,oak,tea,sea,brass,paper} from '../chapters/home-props.mjs';
import {sound} from './sound.mjs';

function reverse(stage,k,s){
  const {root,T,shot,npc}=stage,{group,box,rock,page,watch,table}=k;
  // Cut on the same crease. Only the old letter, watch and cart cross the cut.
  const author=npc(-.15,10.63,PI,0x969740),letter=page(-.08,.7,10);
  const hero=npc(.05,-.12,0,0x98943c);
  hero.position.y=.344;
  hero.rotation.z=PI/2;
  hero.children[1].visible=false;
  table(0,10,2.06);k.lamp(-.73,.68,10);
  const clock=watch(.097,.03,-.032,letter);
  for(let i=0;i<24;i++){
    const angle=i*PI/12;
    box(.097+.088*sin(angle),.008,-.032+.088*cos(angle),.007,.003,.021,0x96683a,letter).rotation.y=angle;
  }
  const wheel=group(.56,.89,-.614);
  for(const [r,w,c] of [[.81,.102,0x62472d],[.904,.028,0x353e36],[.13,.085,0x8f5b39]]){
    const rim=new T.Mesh(new T.TorusGeometry(r,w,8,32),new T.MeshLambertMaterial({color:c}));
    wheel.add(rim);rim.castShadow=true;
  }
  for(let i=0;i<5;i++)box(0,0,0,1.48,.061,.05,0x865729,wheel).rotation.z=i*PI/5;
  for(let i=0;i<6;i++)box(1.21,.46+i*.187,-1,2.34,.18,.16,i%2?0x956039:0xa56f38).rotation.z=-.54;
  box(-1.49,.275,-.213,.55,.51,.468,0x855137).rotation.z=.2;
  box(-1.32,.42,-.014,.082,.42,.22,tea).rotation.z=.16;
  box(0,-.066,0,16,.15,9,0x867341);
  box(0,.91,-2.96,20,2.02,3.22,0x6f6238).rotation.x=-.39;
  for(let i=0;i<65;i++){
    const x=5*sin(i*1.731);
    rock(x,.17+1.28*(i%7)/7,-1.59-.058*(i%7),.76,.53,.64,i%2?0x76653e:0x776840);
    if(i%2)rock(x,.02,.44+.699*cos(i),.11,.061,.102,i%3?tea:0xb29761);
  }
  const straw=group(.724,.04,.22);
  box(0,.24,0,.024,.51,.018,brass,straw);
  rock(0,.53,0,.083,.189,.084,0xc8954c,straw);
  k.bake();
  return take(stage,34,[[.77,'knock'],[1.14,'knock'],[2.52,s.world.contact?'water':'paper'],[4.31,'gate'],
    [5.21,'knock'],[14.6,'step'],[15.05,'step'],[20.8,'step'],[21.48,'step'],[24.4,'paper'],[26.32,'step'],[27.7,'step']],t=>{
    const before=t<5,breath=sin(PI*ease(t,18,24.2)),carry=s.known.includes('kiln');
    author.userData.walk(0,0,0,t);
    author.userData.reach(1,-.09-(carry?0:.043*sin(t*1.6)),.763,.39);
    letter.position.set(before?-.08:-.384,before?.7:.049+.048*breath,before?10:.393);
    letter.rotation.x=before?0:-.103*breath;
    clock.rotation.y=.05*(1-ease(t,3.54,4.7));
    wheel.rotation.z=.34*sin((t-5)*7)*Math.exp(-Math.max(0,t-5)*1.53);
    straw.rotation.z=1.48-.92*ease(t,26,32);
    const alive=Math.min(t,24);
    hero.userData.walk(0,0,0,alive);
    hero.userData.head.rotation.y=.233+.049*breath;
    hero.userData.reach(1,.135,.464,.278);
    hero.userData.reach(-1,-.285,.638,.394);
    hero.userData.ears[0].rotation.z=.31+.09*sin(alive*4);
    for(const eye of hero.userData.eyes)eye.scale.y=1-.92*ease(t,19,24);
    if(before)shot([-.086,1.34,10.28],[-.07,.695,10],37);
    else if(t<10)shot([-.39+.51*ease(t,5,10),.632+.68*ease(t,5,10),.77+1.37*ease(t,5,10)],[-.384,.045+.33*ease(t,5,10),.385],37);
    else if(t<13.78)shot([-.28,.391,.568],[-.286,.077,.361],34);
    else shot([.06,1.32,2.56],[-.395,.414,-.068],43);
    return t<2.34?(carry?'掌心还留着两道勒痕。':'指腹顺着那道弧线往前走。'):
      t<4.2?(s.world.contact?'〔话筒里，一声吸气〕':'〔衣袖擦过木栅〕'):
      t>=10&&t<13.78?'十四点五十。':t>=13.78&&t<15.9?'“妈，麦子熟的时候，我想喝你做的胡萝卜汤……”':
      t>=15.9&&t<18.5?'堤上　“底下看过了吗？”':t>=22.3&&t<25?'“下一辆！快！”':
      t>=28.64&&t<31.4?'“底下……看过了吗？”':'';
  });
}

export function endingScene(stage,s){
  if(!s.ending)throw Error('尚未决定去向');
  const k=props(stage);
  stage.light(0);
  stage.horizon([-14,14,-12,19]);
  if(s.ending==='home')return reunion(stage,k);
  if(s.ending==='reply'||s.ending==='vigil')return keepWatch(stage,k,s);
  if(s.ending==='truth'&&s.history.includes('turn')&&s.known.includes('aligned'))return reverse(stage,k,s);
  throw Error('终幕记录不完整');
}


function keepWatch(stage,k,s){
  const {npc,shot,root}=stage,{box,rock,disc,group,table,van,lamp,page}=k;
  const reply=s.ending==='reply',ridge=s.history.includes('ridge');
  stage.light(90*380);
  const worker=npc(-1.62,.46,1.55,sea),hero=npc(0,-.61,0,0x959a40);
  const bus=van(-3.63,-4.81),lamp1=lamp(.84,.68,.04,2);
  const lamp2=lamp(-2.16,.68,-.68,1.1);
  table(0,0,2.46);table(-2.22,-.67,.7,.63);
  const seat=group(1.4,0,1.11);table(0,0,.55,.48,.35,seat);
  box(0,.58,-.19,.51,.37,.079,oak,seat);
  box(0,.03,-.66,.55,.08,.57,tea);
  for(const x of [-2.52,2.52])box(x,1.63,-1.75,.19,3.26,.19,tea);
  box(0,2.86,-1.75,5.14,.13,.17,oak);
  box(0,.57,-1.75,5,.2,.35,oak);
  for(let i=0;i<8;i++)box(-2.25+i*.64,.337,-1.75,.625,.55,.11,sea);
  for(let i=0;i<3;i++)stage.tree(i*3-4,-8.66,1.35,false);
  const curtain=group(2,2.84,-1.69);
  for(let i=0;i<6;i++)box(i*.15-.44,-1.17,0,.189,2.31,.033,i%2?0xb98a62:0xe0c297,curtain).rotation.y=i%2?.45:-.45;
  const sheet=page(.11,.691,-.13),leaf=page(.11,.706,-.13);
  sheet.rotation.y=reply?0:PI;leaf.rotation.y=PI;
  const weight=rock(.18,.82,-.14,.12,.072,.083,0x766140,root);
  const ruler=box(0,.718,-.02,.4,.015,.037,brass,root);
  const pencil=box(.09,.77,-.13,.012,.167,.012,tea,root);
  const rows=[];
  if(reply){
    for(let i=0;i<5;i++)rows.push(box(.17,.699,-.19+i*.035,.11,.003,.009,tea,root));
    box(-.725,.757,-.06,.481,.152,.37,0x233e38);
    if(ridge){
      box(-.73,.863,-.06,.413,.079,.076,0x233031);
      for(const s of [-1,1])disc(-.73+s*.148,.867,-.06,.112,.1,.112,0x33403b);
      for(let i=0;i<13;i++)box(-.81-i*.138,1.06+i*.114,-.16-i*.129,.036,.036,.269,i===5?brass:tea).rotation.set(.57,.81,0);
    }else{
      box(-.73,.926,-.06,.462,.239,.34,0x405652);
      box(-.72,.925,.117,.346,.102,.025,brass);
      box(-.882,1.27,-.171,.017,.62,.017,tea);
      page(-.564,.69,.26);
    }
  }
  k.bake();
  const cues=reply?[[.02,'gate'],[3.8,'step'],[8,'paper'],[11.7,'knock'],[18.5,'paper'],[20,'paper'],[22.4,'paper']]:
    [[1,'paper'],[5.8,'knock'],[12,'step'],[13.56,'gate'],[16.2,'paper'],[21.91,'gate'],[22.35,'gate']];
  return take(stage,reply?25:24,cues,t=>{
    const sit=ease(t,1.5,6),turn=ease(t,reply?7.8:2,reply?10:5),move=ease(t,10,14);
    const dawn=reply?0:ease(t,15,22),doze=dawn-ease(t,21.89,22.9);
    hero.position.x=-.85*(1-sit);hero.userData.walk(sit*5,.45*sin(sit*PI),.33*sit,t);
    hero.userData.head.rotation.x=.17+.43*doze-.34*ease(t,21.9,23.5);
    worker.position.x=-1.62-3.4*ease(t,10.5,14.5);
    worker.userData.walk(t*6,.8*sin(move*PI),0,t+.74);
    worker.rotation.y=1.55-PI*move;
    bus.position.x=-3.63-13*ease(t,0,6);
    curtain.rotation.x=(.025+.15*dawn)*sin(t*2.3);
    leaf.rotation.z=turn*PI;
    leaf.position.set(.11-turn*(reply?.414:1.39),.704+.207*sin(turn*PI)+(!reply?.1*turn:0),-.13+.22*turn);
    weight.visible=!reply&&t>=4.4;weight.position.y=.736+.196*(1-ease(t,4.4,5.8));
    ruler.visible=reply&&t>=9.8;pencil.visible=reply&&t>=16.5;
    ruler.position.set(.08,.714+.13*(1-ease(t,9.8,11)),.009);
    lamp1.g.position.z=.04-(reply?0:.048*move);
    lamp1.g.position.x=.84+.248*move;
    lamp1.light.intensity=1.9+.06*sin(t*4)-dawn;
    lamp2.light.intensity=1.1*(1-move);
    seat.rotation.y=1.61*move;
    hero.userData.reach(-1,-.2-.23*move,.76+.085*move,.31);
    hero.userData.reach(1,.17,.75+.04*sin(t*2),.382);
    if(reply){
      const write=ease(t,17.4,23.3);
      rows.forEach((m,i)=>{m.scale.x=.11*ease(write,i/5,(i+1)/5)});
      pencil.rotation.z=-.38+.09*sin(t*12);pencil.position.set(.135+.05*sin(t*11),.783,-.19+.14*write);
      if(t<7)shot([1.82-t*.123,1.36,3.58],[0,1,-1.25],41);
      else if(t<13)shot([-.12,1.96,1.32],[-.15,.72,-.064],36);
      else if(t<18)shot([-.86,1.27,.97],[-.21,.966,-.401],37);
      else shot([.082,1.37,.213],[.093,.69,-.115],36);
      return t<3?'回程车沿河堤开走了。':t<7?(ridge?'电话线的接头上还系着他绑的布条。':'旧窑那张抄报纸，压在短波台下。'):
        t<11?'“松湾，册子还有空吗？”':t<13?'':t<18?'阿穗　“有。慢慢报，我一行写一个。”':
        t<21.71?'“陈小满……林长顺……沈五……”':'阿穗　“最后一个，麻烦再念一遍。”';
    }
    if(t>=16){
      root.background.setRGB(.09+.56*dawn,.14+.4*dawn,.25+.19*dawn);
      root.fog.color.copy(root.background);
    }
    if(t<8)shot([1.34,1.72,1.32],[-.26,.793,-.071],44);
    else if(t<16)shot([-2.74,1.33,2.29],[.01,.862,.05],45);
    else shot([1.66,1.19,1.65],[-.1,.968,-.54],39);
    return t<4?'涵洞接来的伤员都已交接。':t<8?(s.known.includes('kiln')?'小槐，旧窑以后待查。':'老柏，留言之后待查。'):
      t<10?'“熄灯吗？”':t<14?'阿穗　“留我这盏。”':t>21.9&&t<23.7?'〔远处的车轮声〕':'';
  });
}


const {sin,cos,PI}=Math;
function take(stage,duration,cues,pose){
  let last=-1;
  return {duration,frame(t){
    for(const [at,effect] of cues)if(at>last&&at<=t)sound(effect);
    last=t;
    stage.say(pose(t)||'');
  }};
}

function reunion(stage,k){
  const {shot,npc,tree}=stage,{box,rock,table,lamp,group,page,bowl}=k;
  const hero=npc(0,3.53,PI,0x969740),mother=npc(.06,2.35,0,0xbe613f),
    elder=npc(-1.13,-.48,1.29,sea),young=npc(.36,-1.48,0,0xe8ad45);
  young.scale.setScalar(.79);
  const clerk=npc(0,15,0,sea);
  table(0,15.65);lamp(-.76,.68,15.64);
  const file=page(.04,.692,15.54);page(-.37,.69,15.74);
  for(let i=0;i<3;i++){
    const x=i*2-2;
    box(x,1.66,13.72,.16,3.33,.16,tea);
    tree(-4+3*i,11,1.2,false);
  }
  // Travelling window, stubble in the foreground and slower parallax beyond.
  const window=group(20,1.32,0);
  for(const s of [-1,1]){
    box(0,s*.71,0,6,.29,.12,sea,window);
    box(s*1.24,0,0,.12,1.4,.14,tea,window);
  }
  box(20,.005,-5,30,.03,10,0xd6a342);
  for(let i=0;i<450;i++){
    const x=10+21*(i%90)/90,z=-.36-(i%5)*.6+sin(i)*.123,h=.88+.24*sin(i*3.51);
    box(x,h/2,z,.036,h,.036,0xbc8935).rotation.z=.1;
    rock(x-.07,h,z,.106,.35,.111,i%3?0xffce56:paper).rotation.z=.29;
  }
  for(let i=0;i<9;i++)tree(8+i*3,-8+sin(i),1.3,false);
  // The house opens inward. There is already a meal on the table.
  for(let i=0;i<19;i++)box(0,-.049,i*.42-3.9,8,.1,.415,i%2?0xbf8655:0xb47a49);
  box(0,1.73,-3.54,8,3.48,.22,0xe5c68e);
  for(const s of [-1,1]){
    box(2.48*s,1.74,3,3.17,3.48,.22,0xe5c68e);
    box(3.89*s,1.75,0,.22,3.5,6.21,0xecce98);
    box(.91*s,1.47,3,.14,2.94,.32,tea);
    box(s*1.72,1.67,-3.38,2.16,1.98,.12,tea);
    box(s*1.72,1.67,-3.29,2,1.82,.1,0xffd56c);
    for(let i=-1;i<2;i++)box(s*1.72+i*.47,1.67,-3.19,.048,1.86,.06,oak);
    box(s*1.72,1.67,-3.18,2,.065,.06,oak);
    box(0,3.16,2.58*s,8,.26,.24,tea);
    lamp(s*1.74,2.12,-1.44,1.95);
    box(1.74*s,2.92,-1.44,.02,1,.02,tea);
  }
  box(0,3.02,3,2.05,.33,.31,tea);
  const door=group(-.84,0,3);
  for(let i=0;i<8;i++)box(.104+i*.21,1.41,0,.205,2.82,.093,i%2?sea:0x28696d,door);
  for(const h of [.39,2.37])box(.84,h,.047,1.64,.138,.042,tea,door);
  rock(1.45,1,.106,.161,.16,.16,brass,door);
  const supper=group(0,0,-.61);
  table(0,0,1.59,1.13,.57,supper);
  for(const [x,z] of [[-.54,.02],[.28,-.31],[-.13,0]]){
    const dish=bowl(x,.574,z,true);supper.add(dish);
  }
  const soup=bowl(.22,.85,1.39,true),note=page(-.2,.58,.16);
  const luggage=group(-.64,0,1.68);
  box(0,.19,0,.45,.38,.24,oak,luggage);box(0,.38,0,.19,.09,.081,tea,luggage);
  for(const x of [-.14,.14])box(x,.2,0,.035,.41,.254,tea,luggage);
  box(-.96,1.95,.88,2.54,.04,.046,oak);
  const sheets=[];
  for(let i=0;i<5;i++)sheets.push(box(-1.94+i*.485,1.688,.88,.439,.517,.018,paper,stage.root));
  const sticks=[-.018,.018].map(x=>box(.64+x,.8,.15,.012,.31,.012,tea,stage.root));
  k.bake();
  return take(stage,38,[[.7,'paper'],[2.9,'gate'],[7.24,'knock'],[7.68,'knock'],[8.48,'gate'],
    [12.6,'step'],[14,'step'],[19.65,'gate'],[22,'water'],[26.4,'paper'],[29.8,'paper'],
    [31.4,'knock'],[35.9,'water'],[37.18,'knock']],t=>{
    const move=ease(t,10.5,15.9),eat=ease(t,23.4,28.9),pass=ease(t,20.1,22.2),place=ease(t,22.8,25.6);
    const give=ease(t,29,31.25),smile=sin(7*t)*(ease(t,25.8,26.8)-ease(t,28,29));
    clerk.userData.walk(0,0,0,t);clerk.userData.reach(1,.18+.21*ease(t,0,2.6),.79,.23);
    file.position.set(.17+.49*ease(t,0,2.5),.697+.16*sin(PI*ease(t,0,2.5)),15.52);
    window.position.x=13+12*(1-(1-ease(t,2.4,6))**2);
    door.rotation.y=1.51*ease(t,8.45,10.47);
    supper.position.z=-.68+.32*move;
    hero.visible=t<2.6||t>=6;
    hero.position.set(t<6?0:-.15*move-.09*eat,0,t<6?16.29:3.48-2.33*move-.56*eat);
    hero.rotation.y=PI-.53*move+.11*eat;
    hero.userData.walk(15*move+3.5*eat,.92*sin(PI*move)+.48*sin(PI*eat),eat*.43,t);
    hero.userData.head.rotation.x=.2*place+.09*smile+.05*sin(t*4);
    if(t<9){
      const knock=Math.exp(-((t-7.24)**2)*117)+Math.exp(-((t-7.68)**2)*117);
      hero.userData.reach(1,.15,1.03,.255+.152*knock);
    }
    mother.position.set(.04+.89*ease(t,9.9,12.32),0,2.38-1.72*move-.77*eat);
    mother.rotation.y=-move*1.07-.12*eat;
    mother.userData.walk(12*move+5*eat,.85*sin(PI*move)+.53*sin(PI*eat),.26*eat,t+.7);
    mother.userData.head.rotation.z=.15*sin(t*2.6)+.12*smile;
    elder.userData.walk(0,0,.34,t+1.4);young.position.z=-1.48+.23*move;
    young.userData.walk(0,0,0,t+.9);
    elder.userData.head.rotation.x=.17*smile+.11*sin(3*t);
    young.userData.head.rotation.z=.17*smile+.11*sin(2*t);
    elder.userData.reach(1,.15,.72+.18*ease(t,34,37),.38);
    young.userData.reach(-1,-.13,.89+.11*sin(t*3),.35);
    // Constrain both palms to the rim while the bowl changes hands.
    soup.position.set(mother.position.x+.04-.49*move-.21*pass-.36*place,
      .87+.024*sin(t*3)*(1-place)-.293*place,2.67-1.91*move+.135*pass-.849*place);
    function grip(actor,side,amount){
      const a=actor.rotation.y,dx=soup.position.x-actor.position.x-side*.121,dz=soup.position.z-actor.position.z;
      const x=cos(a)*dx-sin(a)*dz,z=sin(a)*dx+cos(a)*dz;
      actor.userData.reach(-1,-.23*(1-amount)+x*amount,.52*(1-amount)+(soup.position.y+.043)*amount,.105*(1-amount)+z*amount);
    }
    if(t<22.7)grip(mother,-1,1-ease(t,21.38,22.7));
    if(t>18.4)grip(hero,1,ease(t,18.4,21)-ease(t,25.6,26.63));
    luggage.visible=t>10;luggage.position.set(-.42-.26*move,.41*(1-ease(t,18,19.7)),3.56-1.93*move);
    note.visible=t>=29;note.position.set(-.22+.52*give,.76-.18*give,.32-.31*give);
    if(t>=29)hero.userData.reach(1,.13-.28*give,.79-.12*give,.2+.14*give);
    sheets.forEach((m,i)=>{m.rotation.x=.055*sin(t*3+i)+.55*smile*(i===4?1:0)});
    const tap=sin(PI*ease(t,31.1,31.7));
    if(t>=30)mother.userData.reach(-1,-.17,.918-.122*tap,.266);
    const palm=mother.userData.arms.find(a=>a.side===-1).paw;
    sticks.forEach((m,i)=>{
      m.visible=t>=30;
      if(!m.visible)return;
      // Anchor the grip end to the animated paw, with the tips over the table.
      palm.getWorldPosition(m.position);m.rotation.z=-.52+i*.14;
      m.position.x+=.08*sin(m.rotation.z)+(i-.5)*.023;
      m.position.y-=.08*cos(m.rotation.z);
    });
    if(t<2.6)shot([1.88,1.59,16.74],[0,.96,15.69],39);
    else if(t<6)shot([window.position.x,1.34,1.36],[window.position.x,1.29,-3],48);
    else if(t<10.8)shot([.85,1.34,5.47-t*.045],[0,1.07,2.96],43);
    else if(t<16)shot([1.63,1.38,-.47],[.16,.95,2.2-1.04*move],46);
    else if(t<22.6)shot([-.47,1.13,-.39],[.37,.99,1],46);
    else if(t<25.7)shot([.52,1.47,.29],[.04,.64,soup.position.z],36);
    else if(t<29)shot([.42,1.15,-.862],[-.21,1,.52],47);
    else if(t<32.5)shot([.21,1.43,-.34],[.055,.59,.04],42);
    else shot([-1.38-.24*ease(t,32,38),2.37,-2.88-.34*ease(t,32,38)],[0,.92,-.32],48);
    return t<2.6?'登记员　“有回话的，交给下一班。待查的，留在这儿。”':
      t<6?'停战后，麦收那天':t<9?'':t<12?'母亲　“听这两下，准是他！”':
      t<16?'母亲　“来，桌子再往外挪挪。”':t<18.6?'阿穗　“妈，我回来了。”':
      t<22.6?'母亲　“听见啦。腾只手，接碗。”':t<25.7?'阿穗　“还是这么大块！”':
      t<29?'“你留在纸铺那只矮凳，坐得下吗？”':t<30.2?'':t<32.5?'母亲　“还有半面呢。”':
      t<36?'阿穗　“这半面我说给你听。”':'';
  });
}
