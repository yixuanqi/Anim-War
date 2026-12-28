// Feed a saved blind session back through the same keyboard, mouse, browser clock and screenshot path.
// Use only records generated with qa/play.cjs.
const fs=require('fs'),{spawnSync}=require('child_process');
for(const sid of process.argv.slice(2)){
 if(!/^R[0-9]+$/.test(sid))throw Error(sid);
 const dir='evidence/blind/'+sid+'/';
 const keys=fs.readFileSync(dir+'keys.txt','utf8').trim().split(/\r?\n/).slice(1).map(line=>line.slice(4));
 const mode=fs.readFileSync(dir+'build.txt','utf8').split(' ')[1];
 const task=spawnSync(process.execPath,['qa/play.cjs',(process.env.REPLAY_LABEL||'replay')+sid,mode],{input:[...keys,'quit',''].join('\n'),encoding:'utf-8',timeout:240000});
 console.log(sid,keys.length,task.status,(task.stdout.match(/READY/g)||[]).length);
 if(task.status||!task.stdout.includes('READY')||task.stderr)throw Error(task.stderr)
}
