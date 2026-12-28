// Reuse the shipped in-memory DOM & r128 renderer adapter. Game and matrices come from the build.
const fs=require('node:fs'),path=require('node:path');
process.argv.push('--source');
const {context}=require('../game/p3test.cjs');
process.argv.pop();
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
function run(html,extra,opt={}){
 const api=context();
 class Storage{constructor(){this.items=new Map()}getItem(k){return this.items.get(k)??null}setItem(k,v){this.items.set(k,String(v))}removeItem(k){this.items.delete(k)}}
 api.Storage=Storage;api.localStorage=new Storage();
 Object.assign(api,{URLSearchParams,location:{search:''},gsap:require('../game/gsap.cjs').gsap,report:opt.report||console.log});
 Object.assign(api.window,{gsap:api.gsap,location:api.location,localStorage:api.localStorage});
 api.document.addEventListener=()=>{};
 for(const tag of ['#field','#sxPage','#sxHud','#sxTouch','#sxFocus']){
  const el=api.document.querySelector(tag);el.remove=()=>{};el.toDataURL=()=>'';
 }
 const a=html.indexOf('(function(localStorage){')+'(function(localStorage){'.length,b=html.indexOf('})((()=>{const m=new Map();',a);
 if(a<30||b<0)throw Error('unknown M6 entry');
 const code=html.slice(a,b).replace('/* SX QA SEAM */',()=>'{\n'+extra+'\n}\nreturn;');
 try{Function(...Object.keys(api),code)(...Object.values(api))}finally{api.gsap.ticker.sleep()}
}
module.exports={read,run};
if(require.main===module){
 try{run(read('game/dist/shuangxi.html'),"console.log('active',sx.units.length,dutyActorsSX.size,typeof gsap)") }catch(e){console.error(e.stack?.slice(0,700));process.exitCode=1}
}
