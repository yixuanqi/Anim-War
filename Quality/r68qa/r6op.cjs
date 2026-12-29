'use strict';
const {env}=require('../../GameChecker/core/run.cjs').environment();
const [label,id,op,intent]=process.argv.slice(2);
const result=require('node:child_process').spawnSync(process.execPath,[require.resolve('../../GameChecker/pad.cjs'),id,op,intent||'',label],{env,stdio:'inherit',windowsHide:true});
if(result.error)throw result.error;
process.exitCode=result.status??1;
