import {actor} from './actors.mjs';
import {sound} from './sound.mjs';
export function opening(ctx){
  const {T,root,box,tree,shot,say}=ctx;
  ctx.horizon([-11,11,-13,13]);
  const person=actor(root,0x939439,true);
  person.position.set(-.6,0,.27);person.rotation.y=.72;
  box(0,.005,0,6,.014,23,0xa08a4e);
  for(const side of [-1,1]){
    box(3.9*side,.42,0,4,1.5,25,0x748644).rotation.z=side*.46;
    for(let i=0;i<10;i++)tree(side*(4.3+(i%3)),i*2-11,.82+(i%4)*.18);
  }
  const cart=new T.Group();root.add(cart);
  cart.position.set(1.6,.87,-.9);cart.rotation.z=-.8;
  for(let i=0;i<6;i++)box(0,i*.19-.49,-.3,2.1,.18,.11,i%2?0xaf753e:0x916336,0,cart);
  box(0,-.48,-1,2.1,.12,1.43,0x63432e,0,cart);
  const wheel=new T.Group();cart.add(wheel);wheel.position.set(-.6,-.18,.08);
  for(const [r,w,c] of [[.81,.102,0x62472d],[.904,.028,0x353e36],[.13,.085,0x8f5b39]]){
    wheel.add(new T.Mesh(new T.TorusGeometry(r,w,8,32),new T.MeshLambertMaterial({color:c})));
  }
  for(let i=0;i<5;i++)box(0,0,0,1.48,.061,.05,0x865729,0,wheel).rotation.z=i*Math.PI/5;
  box(-.2,.10,.89,.53,.2,.38,0x845533,.24);
  const page=box(-.23,.22,.92,.31,.015,.22,0xffe8bb,.24);
  for(let i=0;i<24;i++){
    const a=i*1.33;box(Math.sin(a)*1.6,.02,-1.8+Math.cos(a),.08,.1,.58,0xb59a57,a);
  }
  let last=-1;
  return {duration:6,frame(t){
    const rise=Math.max(0,Math.min(1,(t-1.6)/2.8)),ease=rise*rise*(3-2*rise);
    person.userData.walk(.4,0,1,t);
    person.userData.reach(-1,-.21,.39,.32);
    person.userData.reach(1,.08,.40+.14*ease,.39);
    person.rotation.x=(1-ease)*.97;
    person.rotation.z=(.17-ease*.17);
    wheel.rotation.z=.15*Math.sin(Math.min(2,t)*7)*Math.exp(-t*1.8);
    page.rotation.x=Math.sin(t*5)*.032;
    for(const [i,at] of [.06,.39,1.42].entries())if(last<at&&t>=at)sound(i===2?'gate':'knock');
    last=t;
    shot([.57+ease*.59,1.13+ease*.46,3.74+ease*.38],[-.18-ease*.31,.63+ease*.23,.12],47);
    say(t<1.65?'车轴撞了两下。又一下。':t<3.55?'左臂的布条已经湿透。':'“过河，到白石教堂。”');
  }};
}
