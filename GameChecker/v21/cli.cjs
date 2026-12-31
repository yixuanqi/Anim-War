'use strict';
const arc=require('./core/archive.cjs'),field=require('./core/field.cjs'),{read}=require('../v2/core/integrity.cjs');
async function main([mode,...args]){
 switch(mode){
 case 'lock':return arc.lock(...args);
 case 'predict':return arc.predict();
 case 'batch':return field.batch();
 case 'score':return arc.score();
 case 'audit':return arc.score(true);
 case 'dev':return field.dev(args[0],args[1],args.length>2?args.slice(2):['route','support','tempo']);
 case 'classify':{
  const {judge}=require('./core/judge.cjs');console.log(JSON.stringify(read(args[0]).map(s=>judge(s)),null,2));break
 }
 case 'transfer':return require('./core/transfer.cjs').predict(...args);
 case 'transfer-score':return require('./core/transfer.cjs').score();
 case 'transfer-audit':return require('./core/transfer.cjs').score(true);
 case 'panel':return require('./core/panel.cjs').run();
 default:throw Error('Use audit | dev <calibration|regression|north|south> <unique-name> [route support tempo] | classify <json> | lock, predict, batch, panel, score')
 }
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e.stack);process.exitCode=1});
