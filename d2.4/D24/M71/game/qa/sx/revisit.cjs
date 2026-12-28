// Replay a recorded free-play input stream on an isolated rebuilt candidate.
// This is a regression run, never another independent player. Set a new destination per run.
const fs=require('fs'),crypto=require('crypto'),{spawn}=require('child_process');
const [label,out,end='999']=process.argv.slice(2);
if(!label||!out||fs.existsSync('qa/sx/plays/'+out))throw Error('Use source and a new destination name');
const keys=fs.readFileSync('qa/sx/plays/'+label+'/keys.txt','utf8').trim().split(/\r?\n/).slice(1,Number(end)+1);
const child=spawn(process.execPath,['qa/sx/free.cjs',out],{stdio:['pipe','pipe','inherit']});
child.stdout.pipe(process.stdout);child.stdin.end(keys.map(s=>s.slice(4)).join('\n')+'\nquit\n');
child.on('exit',code=>{
 const src=fs.readFileSync('dist/shuangxi.html'),dir='qa/sx/plays/'+out;
 if(code||!fs.existsSync(dir+'/'+String(keys.length).padStart(3,'0')+'.jpg')){process.exitCode=1;return}
 fs.writeFileSync(dir+'/build.txt',crypto.createHash('sha256').update(src).digest('hex')+'\n')
})
