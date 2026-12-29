'use strict';
const path = require('node:path');
const {parseArgs} = require('node:util');
const {slug, verify} = require('./core/model.cjs');
const {run} = require('./core/run.cjs');

async function main() {
  const {positionals,values} = parseArgs({allowPositionals:true,options:{
    label:{type:'string'},from:{type:'string'},help:{type:'boolean'},clean:{type:'boolean'}
  }});
  const [action,adapter] = positionals;
  if (values.help || !action) {
    console.log('node GameChecker/cli.cjs run <adapter> [--label <id>]\n' +
      'node GameChecker/cli.cjs replay <adapter> --from <id> [--label <new-id>]\n' +
      'node GameChecker/cli.cjs verify --from <id>\n' +
      'node GameChecker/cli.cjs storage [adapter] [--clean]');
    return;
  }
  if (action==='storage' && positionals.length<=2 && values.label===undefined && values.from===undefined) {
    const {context,maintain} = require('./core/storage.cjs');
    const plugin = adapter ? require('./adapters/'+slug(adapter)+'/index.cjs') : {};
    const ctx = context(__dirname,plugin.workParent?.(path.dirname(__dirname)));
    const result = maintain(ctx,values.clean);
    console.log(JSON.stringify(result,null,2));
    process.exitCode = result.ok ? 0 : 3;
    return;
  }
  if (values.clean || !['run','replay','verify'].includes(action) || (action==='run') === !!values.from ||
      (action==='verify' ? positionals.length!==1 || values.label : positionals.length!==2)) {
    throw Error('命令或参数不匹配，使用 --help 查看用法');
  }
  const from = values.from ? path.join(__dirname,'reports',slug(values.from)) : null;
  const label = values.label || action+'-'+Date.now();
  const data = action==='verify' ? verify(from) : await run({home:__dirname,adapter,label,from,isolateTemp:true});
  if (action==='verify') console.log('仅核验已有文件，未运行游戏');
  console.log(data.status,JSON.stringify(data.breakdown),path.join(__dirname,'reports',data.label,'report.html'));
  for (const msg of [...data.errors,...data.results.flatMap(r=>r.errors)]) console.error(msg);
  process.exitCode = {pass:0,fail:1,error:2}[data.status];
}
main().catch(e => {console.error(e.message);process.exitCode=2;});
