'use strict';
// All distances are metres. Votes depend on observable clearance and body
// dimensions only. Contact need not coincide exactly with a polygonal edge.
function classify(s){
 const {intent,progress,visible,radius,restricted,clearance,slope,passageAt,views}=s;
 const body=s.bodyRadius??radius,step=s.step??.08*body;
 const finite=Number.isFinite;
 const metrics={body,step};
 const done=(flag,reason,rule)=>({flag,reason,rules:rule?[rule]:[],metrics});
 if(![intent,progress,radius,body,step,slope].every(finite)||Math.min(intent,radius,body)<=0||step<0||
   (visible!==null&&!finite(visible))||(clearance!==null&&!finite(clearance))||typeof restricted!=='boolean')
  return done(null,'缺少身体或移动测量');
 const extended=Array.isArray(views);
 const usable=(extended?views:[]).filter(x=>x&&finite(x.coverage)&&x.coverage>=.48&&x.coverage<=1&&finite(x.overlap)&&x.overlap>=0&&(x.gap===null||finite(x.gap)));
 const residual=intent-progress, error=Math.max(.04*body,.5*step), narrow=clearance!=null&&clearance<2*body-error;
 const crossed=finite(passageAt)?progress>passageAt+error:!extended&&progress>=intent-error;
 const contact=body+step; // allow one radius for a bevel, side contact or an offset proxy
 const visualPenetration=visible!=null && progress>Math.max(0,visible)+Math.max(.21,.85*radius);
 const deep=usable.filter(x=>x.overlap>Math.max(.06*body,.33*step)).length;
 const close=usable.filter(x=>x.gap!=null&&x.gap<=contact).length;
 Object.assign(metrics,{usable:usable.length,deep,close,residual,narrow});
 if(narrow&&crossed)return done(true,'身体中心已越过净宽不足的开口','route.narrow');
 if(deep>=2||!extended&&visualPenetration)return done(true,extended?'两个机位均观察到躯干穿过实体':'移动超过可见表面和身体前缘容差','route.penetration');
 if(extended&&deep&&usable.length<2)return done(null,'疑似穿越，第二个视角不可用');
 if(residual<=Math.max(2*step,.25*body)+.0002)return done(false,'位移符合目标和步长容差');
 if(restricted||Math.abs(slope)>=38*Math.PI/180)return done(false,'明示限制或陡坡可以解释停步');
 if(narrow&&(!finite(passageAt)||passageAt-progress<2*body+step))return done(false,'前方通道净宽不足');
 const expected=visible==null?Infinity:visible+radius-body-progress;
 if(extended){
  if(close>=2||close&&expected<=contact||Math.abs(expected)<=Math.max(.36*body,step*1.5))return done(false,'可见实体与身体接触范围相符');
  if(usable.length<2||close||deep||expected<0||expected<contact)return done(null,'机位受阻或对接触位置判断不一');
 }else if(expected<=Math.max(.45*body,step))return done(false,'单视角有近距障碍');
 if(!extended&&residual<=Math.max(.22,.6*radius))return done(false,'旧观测余量不足以证实异常');
 return done(true,'未见足以解释提前停止的近距障碍','route.invisible')
}
module.exports={classify};
