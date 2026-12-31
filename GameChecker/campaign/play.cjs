'use strict';
// Interactive, headless, screenshot-only controller for a free first play.
// Do not expose level internals, saved state, route fixtures or story hints.
const readline = require('node:readline');
const path = require('node:path');
const {root,candidate,batch,put,launch,open,advance,fileSha}=require('./input.cjs');
const viewport={width:1000,height:640};
const report={driver:fileSha(__filename),inputs:fileSha(require.resolve('./input.cjs')),
  viewport,errors:[],frames:[],virtualMs:0};
const help='click X Y | move X Y | right X Y | w 2500 | Shift+w 900 | ArrowLeft 400 | wait 1000 | f | reload | shot | quit';
async function main() {
  const file=candidate(process.argv[2]);
  const out=batch('play');
  report.candidate=fileSha(file);
  console.log('DIR',path.relative(root,out));
  console.log(help);
  const browser=await launch();
  const start=Date.now();
  try {
    const ctx=await browser.newContext({viewport,serviceWorkers:'block'});
    const p=await open(ctx,file,report);
    const run=async ms=>{
      await advance(p,ms,100);
      report.virtualMs+=ms;
    };
    async function capture(line) {
      const name=String(report.frames.length).padStart(3,'0')+'.jpg';
      const shot=await p.screenshot({type:'jpeg',quality:87});
      const frame={name,line,virtualMs:report.virtualMs,wallMs:Date.now()-start,hash:put(out,name,shot)};
      report.frames.push(frame);
      console.log('FRAME',name,frame.virtualMs/1000+'s');
      if(report.errors.length)throw Error('page error');
    }
    async function input(op) {
      const [cmd,a,b,...rest]=op.trim().split(/\s+/);
      if(!cmd||cmd==='shot')return;
      if(cmd==='reload'){await p.reload();return}
      if(cmd==='help'){console.log(help);return}
      if(['click','move','right'].includes(cmd)) {
        const x=Number(a),y=Number(b);
        if(rest.length||!(x>=0&&x<viewport.width&&y>=0&&y<viewport.height))throw new RangeError('coordinates');
        if(cmd==='move')await p.mouse.move(x,y);
        else await p.mouse.click(x,y,{button:cmd==='right'?'right':'left'});
        return;
      }
      const ms=Number(a??0);
      if(!Number.isSafeInteger(ms)||ms<0||ms>60000||b!==undefined)throw new RangeError('duration 0..60000 ms');
      if(cmd==='wait')return run(ms);
      const keys=cmd.split('+');
      if(!keys.every(k=>/^(?:[0-9a-z]|Arrow(?:Left|Right|Up|Down)|Escape|Enter|Tab|Space|Shift|Control)$/.test(k)))
        throw new RangeError('keys');
      if(!ms)return p.keyboard.press(cmd);
      try{
        for(const key of keys)await p.keyboard.down(key);
        await run(ms);
      }finally{
        for(const key of keys.reverse())await p.keyboard.up(key);
      }
    }
    const reader=readline.createInterface({input:process.stdin,terminal:false});
    try {
      await run(200);
      await capture('start');
      for await (const line of reader) {
        if(line.trim()==='quit')break;
        report.processing=line;
        try{
          for(const op of line.split(';'))await input(op);
        }catch(e){
          if(!(e instanceof RangeError))throw e;
          console.log('INVALID',e.message,help);
        }
        await run(100);
        await capture(line);
        delete report.processing;
      }
    } finally {reader.close()}
    await ctx.close();
    if(report.candidate!==fileSha(file))throw Error('candidate changed during play');
  }catch(e){
    report.errors.push(String(e.stack||e));
  }finally{
    await browser.close();
    report.wallMs=Date.now()-start;
    report.exitCode=report.errors.length?1:0;
    put(out,'play.json',JSON.stringify(report,null,2)+'\n');
    if(report.errors.length)console.error(report.errors);
    console.log('END',report.frames.length,'frames',report.virtualMs/1000+'s',report.exitCode);
    process.exitCode=report.exitCode;
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
