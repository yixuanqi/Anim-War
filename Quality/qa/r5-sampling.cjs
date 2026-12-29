'use strict';
// Only the disposable M5 adapter is instrumented. Keep the original scenes,
// sampling clock, frame list, duration, analysis and all verdicts.
module.exports=function(bind,dir){
 const file='animwar-m5/soak.cjs';
 bind(file,';window.setupM5=', ';window.readR5=()=>({time:sx.time,clock:timeSX(),fog:scene.fog?.density,sun:sun.intensity,x:sx.player.x,z:sx.player.z,hp:sx.player.hp,heap:performance.memory?.usedJSHeapSize,guards:sx.units.map(u=>[u.id,u.x,u.z,u.mode]),events:sxLog.slice(-5)});window.setupM5=');
 bind(file,'let last=first;',`let last=first;
    const before=window.readR5(), moving=name==='bed' && seconds===1200;
    let down=false,up=false;`);
 bind(file,'last=window.recordScene();',`last=window.recordScene();
      if(moving&&!down&&now-from>=650){down=true;await window.r5Walk(true)}
      if(moving&&!up&&now-from>=2850){up=true;await window.r5Walk(false)}`);
 bind(file,'window.m5Row({name,first,last,frames,',`if(down&&!up)await window.r5Walk(false);
    window.m5Row({name,before,after:window.readR5(),moving,first,last,frames,`);
 bind(file,"await page.exposeFunction('m5Row',row=>{",`const persist=(name,r)=>fs.appendFileSync(path.join(${JSON.stringify(dir)},name),JSON.stringify(r)+'\\n');
    page.on('crash',()=>{data.errors.push('crash');persist('events.jsonl',{crash:true,time:Date.now()})});
    page.on('pageerror',e=>persist('events.jsonl',{error:e.message,time:Date.now()}));
    await page.exposeFunction('r5Walk',async down=>{
       await page.keyboard[down?'down':'up']('KeyW');
       persist('keys.jsonl',{time:Date.now(),key:'KeyW',down});
    });
    await page.exposeFunction('m5Row',row=>{`);
 bind(file,'data.rows.push(row);',"data.rows.push(row);fs.appendFileSync("+JSON.stringify(require('node:path').join(dir,'segments.jsonl'))+",JSON.stringify(row)+'\\n');");
};