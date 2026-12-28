// Every garment lives in one place. The three scarf tints share one item.
// A packed garment occupies space only when it is not being worn.
const sizes34={coat0:3,coat1:5,coat2:3,hat0:2,hat1:2,scarf0:1,bag0:0,bag1:0};
const bare34={coat:3,scarf:3,hat:2,bag:2};
function item34(k,i){
 return i===bare34[k]?null:k+(k==='scarf'?0:i)
}
function titleKit34(id){
 return id==='scarf0'?'围巾':wardrobe[id.slice(0,-1)].labels[+id.slice(-1)]
}
function confirmedLook34(){return {...wearing}}
function capacity34(look=wearing){return [26,16,8][look.bag]}
function kit34(){
 if(life.kit34)return life.kit34;
 const state=life.kit34={wet:[0,0,0,0],stock:{},searched:{}};
 for(const k in bare34){
  const id=item34(k,wearing[k]);
  if(id)state.stock[id]='pack'
 }
 // Older journeys hid hats and backpacks while disarmed. Move the hidden
 // equipment to its real destination before allowing a replacement outfit.
 const f=life.field31;
 if(f?.disarmed&&f.cache?.kit)captureKit34(f.cache);
 return state
}
function supplyTrial34(){
 const stock=kit34().stock;
 for(const id in sizes34)stock[id]??='pack'
}
function locker34(room){
 const stock=kit34().stock;
 return Object.keys(stock).filter(id=>stock[id]===room).map(titleKit34)
}
function carriedCoats34(){
 const stock=kit34().stock;
 return [0,1,2,3].filter(i=>i===3||stock['coat'+i]==='pack')
}
function spareLoad34(look=wearing,stock=kit34().stock){
 let n=0;
 for(const id in stock){
  const k=id.slice(0,-1);
  if(stock[id]==='pack'&&id!==item34(k,look[k]))n+=sizes34[id]
 }
 return n
}
function captureKit34(box){
 const {stock}=kit34();
 box.clothes??=[];
 box.worn34??={};
 for(const k of ['hat','bag']){
  if(item34(k,wearing[k]))box.worn34[k]??=wearing[k];
  wearing[k]=bare34[k]
 }
 for(const id in stock){
  if(stock[id]!=='pack'||id===item34('coat',wearing.coat)||id===item34('scarf',wearing.scarf))continue;
  stock[id]='cache';if(!box.clothes.includes(id))box.clothes.push(id)
 }
 applyLook()
}
function recoverKit34(box,got=[]){
 const {stock}=kit34();
 if(!box.clothes?.length)return;
 // Bring back the larger bag first. Never push current supplies or replacement
 // clothes out of an overfull pack when the original items are reclaimed.
 for(const k of ['bag','hat']){
  const i=box.worn34?.[k];
  if(i==null||stock[item34(k,i)]!=='cache')continue;
  if(k==='hat'?wearing.hat===bare34.hat:capacity34({bag:i})>capacity34())wearing[k]=i
 }
 applyLook();
 box.clothes=box.clothes.filter(id=>{
  if(stock[id]!=='cache')return false;
  const k=id.slice(0,-1),worn=item34(k,wearing[k])===id;
  if(!worn&&sizes34[id]>0&&loadOf()+sizes34[id]>capacity34())return true;
  stock[id]='pack';got.push(titleKit34(id));return false
 });
 delete box.worn34;
 if(!box.clothes.length)delete box.clothes
}
function searchLocker34(){
 const state=kit34();
 if(!indoors()||life.field31?.captive||state.searched[life.room])return null;
 const id=['coat2','coat1','bag1','hat1','coat0','hat0','scarf0','bag0'].find(id=>state.stock[id]===undefined);
 state.searched[life.room]=true;
 if(id)state.stock[id]=life.room;
 remember();return id||null
}
function dryingKit34(id){return !!id?.startsWith('coat')&&drying34(+id.slice(-1))}
function locationKit34(id){
 if(!id)return '随时可用';
 const loc=kit34().stock[id];
 const k=id.slice(0,-1);
 if(loc==='cache')return '营地装备箱';
 if(loc==='pack'){
  if(dryingKit34(id))return '烘干中';
  if(id===item34(k,wearing[k]))return '穿着中';
  return sizes34[id]?'包内 · '+sizes34[id]+' 格':'已折叠'
 }
 if(loc===undefined)return '待寻找';
 return loc===life.room?'本屋衣柜':houseNames[loc]
}
// Build a proposed transfer without changing the stored outfit. This also
// handles a full bag when exchanging a coat directly at a cottage wardrobe.
function planKit34(k,i,action='wear'){
 const state=kit34(),stock={...state.stock},look=confirmedLook34();
 const id=item34(k,i),old=item34(k,look[k]),loc=stock[id];
 const plan={stock,look,k,i,action};
 const fail=msg=>({...plan,error:msg});
 if(combat.range||isDead32()||life.field31?.captive)return fail('现在无法换装');
 if(dryingKit34(id)||dryingKit34(old))return fail('这件外套还在烘干，请先去火边收回。');
 if(action==='wear'){
  if(look[k]===i)return fail('已穿戴');
  if(id&&loc!=='pack'&&!(indoors()&&loc===life.room)){
   return fail(loc===undefined?'进入农舍，打开试衣间翻找衣柜。':loc==='cache'?'衣物被扣在看守营的装备箱里。':'留在'+houseNames[loc]+'，回去后可以取回。')
  }
  if(id)stock[id]='pack';
  look[k]=i
 }else if(action==='store'){
  if(!indoors()||!id||loc!=='pack')return fail('请在农舍寄存随身衣物。');
  stock[id]=life.room;
  if(id===old)look[k]=bare34[k]
 }else if(action==='take'){
  if(!indoors()||!id||loc!==life.room)return fail('这件衣物不在这里。');
  stock[id]='pack'
 }else return fail('不能这样整理衣物。');
 const occupied=loadOf()-spareLoad34();
 plan.load=occupied+spareLoad34(look,stock);
 plan.capacity=capacity34(look);
 // When the old coat won't fit, show the player where it will be kept.
 if(plan.load>plan.capacity&&action==='wear'&&old&&old!==id&&indoors()&&sizes34[old]){
  stock[old]=life.room;
  plan.store=titleKit34(old);
  plan.load=occupied+spareLoad34(look,stock)
 }
 if(plan.load>plan.capacity&&!(plan.load<=loadOf()&&plan.capacity>=capacity34())){
  return fail('还需腾出 '+(plan.load-plan.capacity)+' 格，先整理背包。')
 }
 plan.changed=look[k]!==wearing[k];
 return plan
}
function commitKit34(plan){
 if(plan.error)return;
 const {k,i,action}=plan,owner=life;
 function finish(){
  if(life!==owner||isDead32()||life.field31?.captive)return;
  const p=planKit34(k,i,action);
  if(p.error){say(p.error);return}
  kit34().stock=p.stock;
  Object.assign(wearing,p.look);applyLook();
  say(action==='store'?'已寄存到'+houseNames[life.room]:action==='take'?'已放入背包':p.store?p.store+'已留在本屋衣柜':'已换好 · '+wardrobe[k].labels[i]);
  remember()
 }
 if(plan.changed)taskStart('change34',1.6,'整理衣物',null,null,finish,{newLook:plan.look,part:k});
 else finish()
}
