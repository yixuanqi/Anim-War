'use strict';
// A failed browser launch produces no measurements. A fresh run always uses
// a distinct ID. Never substitute a retry for a completed failing measurement.
const fs=require('fs'),path=require('path'),{folder}=require('./r6.cjs');
function receipt(prefix,key){
 const plain=prefix+'-'+key;
 for(const id of [plain,plain+'-retry',plain+'-retry2',plain+'-retry3']){
  const f=path.join(folder(id),'manifest.json');
  if(fs.existsSync(f)&&JSON.parse(fs.readFileSync(f)).complete)return id
 }
 return plain
}
module.exports=receipt;
