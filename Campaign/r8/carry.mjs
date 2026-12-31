// The slings, four hands and tilted beam all use the same local coordinates.
const {sin,cos,PI,abs}=Math;
const ease=u=>(u=Math.max(0,Math.min(1,u)),u*u*(3-2*u));
export function handlers(ctx,bed,nurse,knot,note,resting,breathe){
  const {hero,p,d}=ctx;
  let phase=0;
  function hold(person,front,dip,release=0,approach=0){
    for(const side of [-1,1]){
      const z=front?-2.49:-.08,loose=side===1?release:0;
      const height=.059+.126*loose+.113*approach;
      const gripZ=z+.058*loose;
      const y=bed.position.y+height*cos(dip)-gripZ*sin(dip);
      const reach=person.position.z-bed.position.z-height*sin(dip)-gripZ*cos(dip);
      person.userData.reach?.(side,side*(.4+.038*loose),y,reach,true,dip);
    }
  }
  function arrange(x,z,h,amount,t,dip=0,brace=0,turn=0){
    bed.position.set(x,h,z);bed.rotation.x=dip;
    nurse.position.set(x,0,z-2.63);
    nurse.rotation.y=d.carry?PI:0;
    nurse.userData.walk(phase,amount,d.carry?brace:1,t);
    if(turn){
      nurse.userData.torso.rotation.y-=turn*.31;
      nurse.userData.head.rotation.y-=turn*1.11;
      nurse.userData.head.rotation.x+=turn*.19;
    }
    if(d.carry)hold(nurse,true,dip);
    else nurse.position.x+=.66;
    note.visible=resting()&&!d.carry;
    breathe(t);
  }
  function step(dt,t,amount){
    // The fixed foot traverses the support half of a stride in 52% of a cycle.
    phase+=dt*amount*1.6*PI*.52/(.397*.614);
    if(d.carry){
      const dip=.004*sin(phase)*amount;
      hero.userData.walk(phase,amount,0,t);
      arrange(p.x,p.z,.59+.011*abs(sin(phase))*amount,amount,t,dip);
      hold(hero,false,dip);
    }else arrange(-6,resting()?-10:4.5,resting()?.32:.30,0,t);
  }
  async function take(){
    d.started=true;d.carry=true;d.rest=false;
    const x=p.x,z=p.z;
    hero.visible=true;hero.rotation.y=PI;
    await ctx.film({duration:9,frame(t){
      const approach=1-ease((t-.24)/1.74);
      const slip=ease((t-2.16)/.52)*(1-ease((t-4.53)/.94));
      const rise=ease((t-5.13)/2.14),height=.322+.268*rise-.056*slip;
      const dip=Math.asin((.59-height)/2.49);
      const glance=ease((t-2.4)/1.1)*(1-ease((t-5.07)/1.42));
      const strain=ease((t-4.66)/.54)*(1-ease((t-5.28)/1.33));
      arrange(x,z,height,0,t,dip,.24*slip+.42*strain,glance);
      knot.position.x=-.27-.13*ease((t-4.25)/1.18);
      hero.userData.walk(0,0,1-rise+.36*slip+.32*strain,t);
      hold(hero,false,dip,slip,approach);
      if(t<3){
        ctx.shot([x+1.64,1.21,z+.53],[x+.045,.57,z-.27],43);
        ctx.say('左手一滑，横杆沉了下去。');
      }else if(t<6){
        ctx.shot([x+2.25,1.49,z-1.4],[x,1.02,z-2.28],43);
        ctx.say('阿禾  “你说一声，我才放。”');
      }else{
        ctx.shot([x+3.23,1.33,z-.64],[x,.878,z-1.37],50);
        ctx.say('阿穗把绳结推到一旁。“接住了。”');
      }
    },finish(){knot.position.x=-.4;step(0,9,0)}});
    ctx.tell('往北抬。遇到返程车，先在干台放下担架。',5);
  }
  return {step,take};
}
