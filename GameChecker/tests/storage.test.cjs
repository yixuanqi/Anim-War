'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawnSync} = require('node:child_process');
const {randomUUID} = require('node:crypto');
const {context,maintain,withWorkspace} = require('../core/storage.cjs');

function fixture(t) {
  const base = fs.realpathSync(path.join(__dirname,'..'));
  const parent = path.join(base,'.work');
  fs.mkdirSync(parent,{recursive:true});
  assert.equal(fs.realpathSync(parent),parent);
  const root = fs.mkdtempSync(path.join(parent,'storage-test-'));
  t.after(()=>{
    if (path.dirname(fs.realpathSync(root))===parent && /^storage-test-\w{6}$/.test(path.basename(root)))
      fs.rmSync(root,{recursive:true,maxRetries:2});
  });
  const home = path.join(root,'checker'),temp = path.join(root,'tmp');
  for (const p of [home,temp]) fs.mkdirSync(p);
  return context(home,path.join(root,'.scratch'),temp);
}

const old = new Date(Date.now()-26*3600*1000);
function abandoned(ctx,base,pid,extra={}) {
  fs.mkdirSync(base,{recursive:true});
  const dir=fs.mkdtempSync(path.join(base,ctx.prefix));
  const marker=path.join(dir,'.gc-owner.json');
  fs.writeFileSync(marker,JSON.stringify({version:1,host:os.hostname(),home:ctx.home,dir,
    id:randomUUID(),created:+old,pid,...extra}));
  fs.utimesSync(marker,old,old);
  fs.utimesSync(dir,old,old);
  return dir;
}

test('idle sweep requires a dead owner, old contents and matching registration on both roots',t=>{
  const ctx=fixture(t);
  const child=spawnSync(process.execPath,['-e',''],{windowsHide:true});
  assert.equal(child.status,0);
  const pid=child.pid;
  const stale=[ctx.work,ctx.temp,ctx.local].map(base=>abandoned(ctx,base,pid));
  const recent=abandoned(ctx,ctx.work,pid);
  fs.writeFileSync(path.join(recent,'writing'),'fresh');
  fs.utimesSync(recent,old,old);
  const keep=abandoned(ctx,ctx.temp,pid);
  const pin=path.join(keep,'.keep');
  fs.writeFileSync(pin,''); fs.utimesSync(pin,old,old); fs.utimesSync(keep,old,old);
  const untouched=[recent,keep,abandoned(ctx,ctx.work,process.pid),
    abandoned(ctx,ctx.work,pid,{created:Date.now()}),abandoned(ctx,ctx.temp,pid,{home:'other'}),
    abandoned(ctx,ctx.temp,pid,{dir:ctx.home}),abandoned(ctx,ctx.work,pid,{pid:-1}),
    fs.mkdtempSync(path.join(ctx.work,ctx.prefix)),fs.mkdtempSync(path.join(ctx.work,'wolf-'))];
  const report=path.join(ctx.home,'reports');
  untouched.push(abandoned(ctx,report,pid));
  assert.equal(maintain(ctx).items.filter(i=>i.action==='eligible').length,3);
  for(const p of stale) assert.ok(fs.existsSync(p));
  assert.equal(maintain(ctx,true).items.filter(i=>i.action==='removed').length,3);
  for(const p of stale) assert.ok(!fs.existsSync(p));
  for(const p of untouched) assert.ok(fs.existsSync(p));
  assert.ok(maintain(ctx,true).items.every(i=>i.action==='kept'));
});

test('normal completion, failure and live concurrent workspaces stay isolated',async t=>{
  const ctx=fixture(t);
  const before=os.tmpdir();
  const dirs=[];
  await assert.rejects(withWorkspace(ctx.home,ctx.work,async first=>{
    dirs.push(first,os.tmpdir());
    assert.notEqual(os.tmpdir(),before);
    fs.writeFileSync(path.join(os.tmpdir(),'test.tmp'),'ok');
    await withWorkspace(ctx.home,ctx.work,second=>{
      assert.notEqual(first,second);
      dirs.push(second);
      assert.ok(maintain(ctx,true).items.every(i=>i.action==='kept'));
    });
    assert.ok(fs.existsSync(first));
    throw Error('suite failed');
  },{isolateTemp:true}),/suite failed/);
  assert.equal(os.tmpdir(),before);
  for(const p of dirs) assert.ok(!fs.existsSync(p));
});

test('low project or temp capacity blocks execution before any scratch allocation',async t=>{
  const ctx=fixture(t);
  let low=ctx.home;
  t.mock.method(fs,'statfsSync',p=>({bsize:2**20,bavail:p===low?1:8192}));
  for(low of [ctx.home,fs.realpathSync(os.tmpdir())]) {
    await assert.rejects(withWorkspace(ctx.home,ctx.work,()=>assert.fail('started')),/磁盘空间不足/);
    assert.ok(!fs.existsSync(ctx.work));
  }
});

test('redirected workspace and child junction are never followed',t=>{
  const ctx=fixture(t);
  const pid=spawnSync(process.execPath,['-e',''],{windowsHide:true}).pid;
  const nested=abandoned(ctx,ctx.temp,pid);
  const file=path.join(ctx.home,'source');
  fs.writeFileSync(file,'protected');
  fs.symlinkSync(ctx.home,path.join(nested,'link'),'junction');
  fs.utimesSync(nested,old,old);
  assert.equal(maintain(ctx,true).items[0].action,'kept');
  fs.symlinkSync(ctx.home,ctx.work,'junction');
  assert.throws(()=>maintain(ctx,true),/重定向/);
  assert.equal(fs.readFileSync(file,'utf8'),'protected');
});

test('abrupt CLI exit leaves registered directories, a busy file can be retried later',t=>{
  const ctx=fixture(t);
  const child=spawnSync(process.execPath,['-e',`
    const {withWorkspace}=require(process.argv[1]);
    withWorkspace(process.argv[2],process.argv[3],dir=>{
      require('node:fs').writeFileSync(require('node:path').join(dir,'busy'),'still here');
      process.exit(17);
    },{isolateTemp:true});
  `,require.resolve('../core/storage.cjs'),ctx.home,ctx.work],
  {windowsHide:true,env:{...process.env,TMP:ctx.temp,TEMP:ctx.temp,TMPDIR:ctx.temp}});
  assert.equal(child.status,17);
  const first=maintain(ctx,true).items;
  assert.equal(first.length,2);
  assert.ok(first.every(r=>r.action==='kept'));
  for(const {dir} of first) {
    const file=path.join(dir,'.gc-owner.json');
    const owner=JSON.parse(fs.readFileSync(file));
    assert.equal(owner.pid,child.pid);
    fs.writeFileSync(file,JSON.stringify({...owner,created:+old}));
    for(const name of fs.readdirSync(dir)) fs.utimesSync(path.join(dir,name),old,old);
    fs.utimesSync(dir,old,old);
  }
  const rm=fs.rmSync;
  const lock=t.mock.method(fs,'rmSync',(p,opts)=>{
    if(path.basename(p)==='busy') throw Error('EBUSY');
    return rm(p,opts);
  });
  const result=maintain(ctx,true).items;
  lock.mock.restore();
  assert.equal(result.filter(r=>r.action==='removed').length,1);
  const kept=result.find(r=>r.action==='kept');
  assert.equal(kept.reason,'EBUSY');
  assert.equal(fs.readFileSync(path.join(kept.dir,'busy'),'utf8'),'still here');
  fs.utimesSync(kept.dir,old,old);
  assert.equal(maintain(ctx,true).items[0].action,'removed');
  assert.deepEqual(maintain(ctx,true).items,[]);
});
