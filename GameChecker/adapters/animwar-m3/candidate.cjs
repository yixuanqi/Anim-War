'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {fileSha}=require('../../core/model.cjs');

const {builds}=require('./probe.cjs');
function buildCandidate(root,scratch,{full=false,wolf=false,fix=true}={}){
  const base=fs.mkdtempSync(path.join(scratch,'rise-'));
  const baseline=wolf?'W':'TPS';
  const cwd=path.join(base,builds[baseline][0]);
  const parts=full?['game','motion','review','tests','M71','design','qa','make.py','baseline.json']:['game','motion','make.py'];
  for(const item of parts)fs.cpSync(path.join(root,'D24TPS',item),path.join(cwd,item),{recursive:true});
  if(wolf)for(const item of ['game','motion'])fs.cpSync(path.join(root,'D24W',item),path.join(cwd,item),{recursive:true});
  if(full)for(const item of ['D24D','D24C'])fs.cpSync(path.join(root,item),path.join(base,item),{recursive:true});
  const output=path.join(cwd,'dist','river.html');
  function build(){
    const r=spawnSync(process.platform==='win32'?'py':'python3',[...(process.platform==='win32'?['-3']:[]),'-B','-X','utf8','make.py'],
      {cwd,timeout:90000,encoding:'utf8',windowsHide:true});
    if(r.status!==0)throw Error(r.stderr||r.error||'重建失败');
    return fileSha(output);
  }
  const original=build();
  assert.equal(original,builds[baseline][1]);
  if(!fix)return {base,cwd,output,digest:original};
  const target=path.join(cwd,'game','river24.js');
  assert.equal(fileSha(target),'168f5a97edd33a1d6b2433d216b059ec6dc9086348de3dc53ce15cb2b31cde37');
  const source=fs.readFileSync(target,'utf8');
  const changes=fs.readFileSync(path.join(__dirname,'rise-clearance.patch'),'utf8').trimEnd().split(/\r?\n/).slice(3);
  const before=changes.filter(s=>s.startsWith(' ')).map(s=>s.slice(1)).join('\n');
  const after=changes.map(s=>s.slice(1)).join('\n');
  assert.equal(source.split(before).length,2,'补丁与原始源码不匹配');
  fs.writeFileSync(target,source.replace(before,()=>after));
  const digest=build();
  assert.equal(digest,builds[wolf?'WRise':'Rise'][1]);
  return {base,cwd,output,digest};
}
module.exports={buildCandidate};
if(require.main===module){
  const source=process.argv[2];
  if(!['W','TPS'].includes(source))throw Error('请指定 W 或 TPS');
  const root=path.resolve(__dirname,'../../..'),scratch=path.join(root,'.m9-work');
  // This CLI returns a working copy for manual use. Do not register it as disposable.
  require('../../core/storage.cjs').requireSpace(path.resolve(__dirname,'../..'));
  fs.mkdirSync(scratch,{recursive:true});
  console.log(buildCandidate(root,scratch,{full:true,wolf:source==='W'}).cwd);
}
