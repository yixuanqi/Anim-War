// Built into the comparison's two practice starts only.
function startTrial24(){
 const d=freshSX(),sill=window.frameElement?.dataset.scene==='sill';
 const yaw=sill?PI/2:PI;
 Object.assign(d.player,{x:sill?-23.35:-8,z:sill?0:12,view:yaw,yaw,pitch:.10,stance:0,prone:0,crouch:0});
 beginSX(d);
 noteSX(sill?'落地后可按 F 原路折返':'V　拔枪　·　X　瞄准　·　空格　射击',3)
}
