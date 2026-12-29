'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createHash,randomUUID} = require('node:crypto');

const GiB = 2 ** 30;
const grace = 24 * 3600 * 1000;
const marker = '.gc-owner.json';

function checkSpace(home, temp = os.tmpdir()) {
  const volumes = [['project',home,5],['temp',temp,3]].map(([role,dir,minimumGiB]) => {
    const {bavail,bsize} = fs.statfsSync(dir);
    const freeBytes = bavail * bsize;
    if (!Number.isFinite(freeBytes)) throw Error('无法读取磁盘空间 '+dir);
    return {role,dir,freeBytes,minimumGiB,ok:freeBytes >= minimumGiB * GiB};
  });
  return {volumes,ok:volumes.every(v => v.ok)};
}

function requireSpace(home) {
  const {volumes,ok} = checkSpace(home);
  if (!ok) throw Error('磁盘空间不足，暂停新测试 · '+volumes.filter(v => !v.ok)
    .map(v => v.dir+' 剩余 '+(v.freeBytes/GiB).toFixed(2)+' GiB，需要 '+v.minimumGiB+' GiB').join(' · '));
}

function context(home, workParent, temp = os.tmpdir()) {
  home = fs.realpathSync(home);
  const prefix = 'gc-'+createHash('sha256').update(home).digest('hex').slice(0,16)+'-';
  const local = path.join(home,'.work');
  const work = path.resolve(workParent || local);
  if (![home,path.dirname(home)].includes(path.dirname(work)) || !path.basename(work).startsWith('.')) {
    throw Error('临时工作区必须是工具或仓根的隐藏子目录');
  }
  return {home,prefix,work,local,temp:fs.realpathSync(temp)};
}

function checkRoot(base) {
  if (!fs.lstatSync(base).isDirectory() || fs.realpathSync(base)!==base) {
    throw Error('拒绝重定向的工作区 '+base);
  }
}

function create(ctx,base) {
  fs.mkdirSync(base,{recursive:true});
  checkRoot(base);
  const dir = fs.mkdtempSync(path.join(base,ctx.prefix));
  const owner = {version:1,home:ctx.home,dir,host:os.hostname(),pid:process.pid,
    created:Date.now(),id:randomUUID()};
  fs.writeFileSync(path.join(dir,marker),JSON.stringify(owner),{flag:'wx'});
  return owner;
}

// A failed process lookup is not evidence of death unless the OS reports ESRCH.
function dead(pid) {
  try { process.kill(pid,0); return false; }
  catch (e) { return e.code==='ESRCH'; }
}

function inspect(dir,cutoff) {
  let bytes = 0;
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(dir,name);
    const s = fs.lstatSync(file);
    if (['.keep','.git'].includes(name.toLowerCase()) || s.mtimeMs>cutoff ||
        (!s.isFile() && !s.isDirectory())) throw Error('保留标志、近期变动或特殊文件');
    bytes += s.isDirectory() ? inspect(file,cutoff) : s.size;
  }
  return bytes;
}

function reclaim(ctx,base,name,clean,current) {
  const dir = path.join(base,name);
  const result = {dir,action:'kept'};
  try {
    checkRoot(base);
    if (path.dirname(dir)!==base || !name.startsWith(ctx.prefix) ||
        !/^[a-zA-Z0-9]{6}$/.test(name.slice(ctx.prefix.length))) throw Error('目录名不匹配');
    checkRoot(dir);
    const file = path.join(dir,marker);
    const s = fs.lstatSync(file);
    if (!s.isFile() || s.size>4096 || s.nlink!==1) throw Error('无效登记文件');
    const raw = fs.readFileSync(file,'utf8');
    const o = JSON.parse(raw);
    if (o.version!==1 || o.dir!==dir || o.home!==ctx.home || o.host!==os.hostname() ||
        !Number.isInteger(o.pid) || o.pid<=0 || o.pid>0x7fffffff ||
        !Number.isSafeInteger(o.created) || o.created<=0 || typeof o.id!=='string' ||
        !/^[0-9a-f-]{36}$/.test(o.id)) throw Error('登记信息不匹配');
    const cutoff = current ? Infinity : Date.now()-grace;
    if (current) {
      if (o.pid!==process.pid || current.id!==o.id) throw Error('不是本次任务');
    } else if (o.created>cutoff || fs.statSync(dir).mtimeMs>cutoff || !dead(o.pid)) {
      return {...result,reason:'运行中或未满 24 小时'};
    }
    result.bytes = inspect(dir,cutoff);
    if (!clean) return {...result,action:'eligible'};
    if (fs.readFileSync(file,'utf8')!==raw || (!current && !dead(o.pid))) throw Error('登记状态变化');
    // Claim the exact checked directory before removing it. A second sweeper loses the rename.
    const claimed = path.join(base,ctx.prefix+'disposing-'+randomUUID());
    fs.renameSync(dir,claimed);
    try {
      checkRoot(claimed);
      if (fs.readFileSync(path.join(claimed,marker),'utf8')!==raw) throw Error('目录已替换');
      // Keep registration until the last file is gone so a sharing violation can be retried.
      for (const child of fs.readdirSync(claimed)) {
        if (child!==marker) fs.rmSync(path.join(claimed,child),{recursive:true,maxRetries:2});
      }
      fs.unlinkSync(path.join(claimed,marker));
      fs.rmdirSync(claimed);
    } catch (e) {
      if (!fs.existsSync(dir)) fs.renameSync(claimed,dir);
      throw e;
    }
    result.action = 'removed';
  } catch (e) { result.reason = e.message; }
  return result;
}

function maintain(ctx,clean=false) {
  const items = [];
  for (const base of new Set([ctx.work,ctx.local,ctx.temp])) {
    if (!fs.existsSync(base)) continue;
    checkRoot(base);
    for (const name of fs.readdirSync(base)) {
      if (name.startsWith(ctx.prefix)) items.push(reclaim(ctx,base,name,clean));
    }
  }
  return {items,...checkSpace(ctx.home,ctx.temp)};
}

async function withWorkspace(home,workParent,fn,{isolateTemp=false}={}) {
  const ctx = context(home,workParent);
  maintain(ctx,true);
  requireSpace(ctx.home);
  const owned = [], previous = {};
  try {
    const work = create(ctx,ctx.work);
    owned.push(work);
    // Only standalone CLI processes opt in. Never change the parent shell or concurrent API callers.
    if (isolateTemp) {
      const tmp = create(ctx,ctx.temp);
      owned.push(tmp);
      for (const key of ['TEMP','TMP','TMPDIR']) {
        previous[key] = process.env[key];
        process.env[key] = tmp.dir;
      }
    }
    return await fn(work.dir);
  } finally {
    for (const [key,value] of Object.entries(previous)) {
      if (value===undefined) delete process.env[key];
      else process.env[key]=value;
    }
    for (const owner of owned.reverse()) {
      const r = reclaim(ctx,path.dirname(owner.dir),path.basename(owner.dir),true,owner);
      if (r.action!=='removed') console.warn('保留工作区',r.dir,r.reason);
    }
  }
}
module.exports = {context,maintain,requireSpace,withWorkspace};
