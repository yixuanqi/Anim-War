import {props} from './supplies.mjs';
export function build(k,config){
 const {asset,at,b,drum:c,beam,piece,put,solid,target,badge,frame}=k;
 const signs=[-1,1];
 asset('deck',()=>{
  for(let i=0;i<18;i++){
   b(i%3===1?'oak':'plank',-3.91+i*.46,.031,0,.453,.06,6.28,.002);
   for(let j of signs)c('dark',-3.91+i*.46,.065,2.974*j,.021,.014,'y',6,0)
  }
  for(let i of signs){
   b('dark',i*1.12,.069,.31,.053,.012,5.512,0);
   b('cream',i*1.01,.09,.31,.035,.011,5.509,0)
  }
  b('web',0,.077,.31,2.19,.019,5.52,0);
  for(let t of [-1.91,0,1.91])b('twine',0,.091,.31+t,.396,.009,.396,0,0,0,0,45)
  for(let j=0;j<4;j++)b(j%2?'oak':'plank',0,.042,3.29+j*.311,3.74,.075,.302,.007,.013)
 });
 put('deck');
 asset('truss',()=>{
  for(let s of signs){
   for(let z of [-3.03,0,3.03]){
    const x=s*4.06;
    b('wood',x,1.776,z,.164,3.552,.164,.014);
    for(let y of [.32,2.8,3.26])b('strap',x,y,z,.211,.153,.225,.007);
    b('metal',x,.195,z,.226,.39,.226,.012);
    beam('timber',x,2.54,x-s*.96,3.756,z,.115,.123);
    beam('wood',0,4.915,x,3.437,z,.129,.166,.012);
    if(z)b('wood',s*1.967,1.76,z,.134,3.52,.158,.009)
   }
   b('wood',s*4.063,3.438,0,.201,.183,6.963,.012);
   b('wood',0,3.502,s*3.049,8.273,.162,.153,.01);
   b('wood',0,4.213,s*3.079,.139,1.496,.162,.009);
   for(let i of signs)b('sand',i*1.967,3.2,s*3.041,.171,.073,.188)
  }
  b('dark',0,4.984,0,.244,.182,7.43,.012,.03)
 });
 put('truss');
 asset('flysheet',()=>{
  const count=config.roofPanels,L=7.25/count;
  for(let s of signs){
   for(let i=0;i<count;i++){
    let z=(i-(count-1)*.5)*L;
    const curve=[[0,5.123],[1.97*s,4.229],[3.943*s,3.648],[4.543*s,3.431]];
    for(let j=0;j<3;j++){
     const [x,y]=curve[j],[x1,y1]=curve[j+1];
     beam(i%3===0?'canvas':config.body,x,y,x1,y1,z,.137,L+.008,.004);
     if(i%2===0)beam('twine',x,y+.071,x1,y1+.071,z+L*.463,.033,.051,.001)
    }
    b(i%2?'shaded':'web',4.537*s,3.327,z,.076,.214,L+.006,.005)
   }
   for(let t of signs){
    beam('web',0,5.126,s*1.96,4.229,t*3.653,.171,.099,.008);
    beam('web',s*1.96,4.229,s*4.536,3.442,t*3.653,.175,.099,.008);
    beam('twine',s*4.50,3.41,s*4.685,.227,t*2.934,.042,.042,.002);
    c('dark',s*4.68,.191,t*2.934,.068,.383,'y',8,.009)
   }
   piece('extrude2d([(-4.22,0),(4.22,0),(3.91,.271),(1.96,.842),(0,1.71),(-1.96,.842),(-3.91,.271)],-.052,.052,plane="xz")','cream',0,3.367,s*3.235,.008);
   b('web',0,3.443,s*3.315,8.247,.147,.108);
   for(let i of [-1,1]){
    beam('hemp',i*.67,4.65,i*3.89,3.435,s*3.298,.067,.042,.003);
    for(let n=0;n<4;n++)b('wood',i*(1.16+n*.202),3.836,s*3.318,.068,.392-.045*n,.031,.003)
   }
  }
  c('web',0,5.149,0,.119,7.495,'z',10,.009)
 });
 put('flysheet');
 asset('linen_walls',()=>{
  for(let s of signs){
   // Both flanks have a low sill and a real open slot.
   for(let i=0;i<10;i++){
    let z=(i-4.5)*.602, hi=i<2||i>7?3.375:1.092;
    b(i%2?'cream':'label',s*4.073,hi/2,z,.092,hi,.605,.002);
   }
   b('shaded',4.102*s,.353,0,.096,.572,6.03);
   b('hemp',4.07*s,3.046,0,.109,.827,6.04);
   c('canvas',4.13*s,2.702,0,.127,3.84,'z',10);
   for(let z of [-1.575,0,1.575])c('leather',4.13*s,2.702,z,.144,.098,'z',10);
   b('wood',4.065*s,1.111,0,.201,.113,3.706);
   for(let t of signs){
    const x=s*3.017,z=t*3.045;
    for(let i=0;i<6;i++){
     let v=x+(i-2.5)*.334;
     b(i%2?'label':'cream',v,1.749,z+.028*Math.cos(i*3),.342,3.399,.092,.004);
     b('shaded',v,.417,z+.071*t,.337,.722,.056,.002)
    }
    for(let off of [-.816,.816])b('hemp',x+off,1.794,z+t*.098,.056,3.199,.041,.004);
    b('wood',x,.787,z+t*.103,2.01,.061,.036,.004);
    b('web',x,3.164,z+t*.073,2.096,.39,.094);
    for(let i=-3;i<=3;i++)c('brass',x+i*.287,3.141,z+t*.135,.026,.032,'z',7,.001);
    if(t===1){
     b('canvas',x,2.01,3.211,1.362,1.172,.066);
     frame('web',x,2.014,3.254,1.427,1.21,.083,.042);
     for(let j of [-1,0,1])b('shaded',x,2.014+.264*j,3.278,1.31,.038,.031,.002)
    }
   }
  }
 });
 put('linen_walls');
 for(let s of signs){
  solid('sill',4.074*s,.559,0,.181,1.122,6.112);solid('lintel',4.074*s,3.09,0,.231,.96,6.112);
  solid('post',4.07*s,1.89,0,.188,1.58,.146);
  for(let t of signs){
   solid('flank',4.07*s,1.732,2.441*t,.168,3.47,1.314);
   solid('panel',3.01*s,1.731,t*3.071,2.226,3.46,.26);
  }
  solid('header',0,3.992,3.1*s,3.81,1.39,.252)
 }
 for(let i=-4;i<=4;i++)solid('roof',i,4.924-.362*Math.abs(i),0,1.014,.39,7.32);
 asset('entrance',()=>{
  b('wood',0,3.338,3.242,4.376,.17,.161);
  c('canvas',0,3.257,3.426,.129,4.287,'x',12);
  for(let x of [-1.885,-.694,.694,1.885])c('leather',x,3.257,3.426,.139,.097,'x',12);
  for(let i of [-1,1]){
   b('wood',1.03*i,3.684,3.501,.092,.643,.091);
   c('brass',1.011*i,3.597,3.718,.035,.04,'z',8);
   b('walnut',1.93*i,2.28,3.273,.114,2.148,.107);
  }
  b('walnut',0,3.677,3.57,2.612,.693,.142,.015,.041);
  b('enamel',0,3.677,3.654,2.486,.581,.055,.007);
  b('dark',0,4.336,3.341,1.136,.938,.149,.013,.047);
  b('label',0,4.336,3.427,1.024,.843,.067,.006,.02);
  badge(0,4.336,3.478,.864)
 });
 put('entrance');
 asset('curtain',()=>{
  // Each leaf folds horizontally about its outside seam.
  for(let i of signs){
   at(i===1?'curtain_r':'curtain_l',1.876*i,3.22,3.186,()=>{
    for(let j=0;j<9;j++){
     const x=i*(j+.5)*.209, z=3.18+.057*Math.cos(j*Math.PI);
     b(j%2?'hemp':'canvas',x,1.621,z,.213,3.076,.143,.005);
     b('shaded',x,.218,z+.072,.213,.235,.04,.001);
     b('strap',x,.334,z+.092,.213,.039,.026,.001)
    }
    b('dark',.027*i,1.55,3.257,.057,2.987,.044,.003);
    for(let j=0;j<3;j++)c('brass',i*.116,1.42+j*.18,3.342,.044,.05,'z',8,.003)
   })
  }
 });
 put('curtain');target('curtain',0,1.48,3.21,2.11);
 props(k,config)
}
