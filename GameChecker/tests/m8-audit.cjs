'use strict';
// Read-only recheck of transferred evidence. No game, developer build or new input.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {home,frozen,archivedTree}=require('../portable/check.cjs');
const {read,fileSha,verify,slug,evidencePath}=require('../core/model.cjs');
const {environment,replaySources}=require('../core/run.cjs');
const {withWorkspace}=require('../core/storage.cjs');

function report(dir) {
  const html=fs.readFileSync(path.join(dir,'report.html'),'utf8');
  return JSON.parse(html.match(/<script type="application\/json" id="report">(.*?)<\/script>/s)[1]);
}
async function measure([a,b]) {
  async function pixels(src) {
    const image=new Image();
    image.src=src;
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=image.naturalWidth;
    canvas.height=image.naturalHeight;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(image,0,0);
    return [ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height];
  }
  const [x,w,h]=await pixels(a);
  const [y,w2,h2]=a===b?[x,w,h]:await pixels(b);
  if(w!==w2 || h!==h2) throw Error('图像尺寸不符');
  let sum=0,changed=0,strong=0,maxDelta=0,span=0,spanB=0;
  for(let i=0;i<x.length;i+=4) {
    const r=Math.abs(x[i]-y[i]),g=Math.abs(x[i+1]-y[i+1]),blue=Math.abs(x[i+2]-y[i+2]);
    const delta=Math.max(r,g,blue);
    if(delta>0)changed++;
    if(delta>16)strong++;
    sum+=r+g+blue;
    maxDelta=Math.max(maxDelta,delta);
    span=Math.max(span,Math.abs(x[i]-x[0]),Math.abs(x[i+1]-x[1]),Math.abs(x[i+2]-x[2]));
    spanB=Math.max(spanB,Math.abs(y[i]-y[0]),Math.abs(y[i+1]-y[1]),Math.abs(y[i+2]-y[2]));
  }
  return {w,h,span:Math.min(span,spanB),firstPixel:Array.from(x.slice(0,3)),maxDelta,mae:sum/(3*w*h),changed,strong};
}
async function audit(label) {
  const base=path.join(home,'reports'),out=path.join(base,slug(label)+'-transfer');
  const m=read(path.join(out,'manifest.json')),meta=read(path.join(out,'transfer.json'));
  assert.equal(m.format,1);
  const current=frozen();
  assert.equal(meta.tree,label==='M8'?archivedTree():current);
  for(const f of ['transfer.json',meta.distribution.zip])
    assert.equal(fileSha(evidencePath(out,f)),m.files[f]);
  assert.equal(meta.distribution.sha256,m.files[meta.distribution.zip]);
  assert.deepEqual(Object.keys(meta.projects).sort(),['animwar-m8','astra','stars']);
  const {env,chromium}=environment(),browser=await chromium.launch({executablePath:env.CHROME_PATH});
  const all={};
  try {
    const page=await browser.newPage();
    for (const [adapter,p] of Object.entries(meta.projects)) {
      assert.deepEqual(p.permissions,{originalChecker:false,sourceHtml:false,referencePlaywright:false,kitCli:true});
      const entry=adapter==='stars'?path.join(home,'portable','template','index.cjs'):path.join(home,'adapters',adapter,'index.cjs');
      assert.equal(p.adapter.sha256,fileSha(entry));
      const [a,b]=p.checks.map(({label,reportSha256,manifestSha256})=>{
        const dir=path.join(base,slug(label)),data=verify(dir);
        assert.equal(data.adapter,adapter);
        assert.equal(data.status,'pass');
        assert.equal(fileSha(path.join(dir,'report.html')),reportSha256);
        assert.equal(fileSha(path.join(dir,'manifest.json')),manifestSha256);
        const r=report(dir);
        assert.deepEqual(r.results,data.results);
        assert.equal(r.recordings.length,Object.keys(p.pair.hashes).length);
        for(const clip of r.recordings) {
          const file=evidencePath(dir,clip.tape),t=read(file);
          assert.equal(p.pair.hashes[t.id],fileSha(file));
          assert.deepEqual(clip.frames.map(f=>f.state),t.samples.map(s=>s.state));
          assert.deepEqual(p.pair.triggers[t.id],t.issues.map(v=>[v.id,v.step]));
          assert.equal(p.preflight.game,t.sha256);
        }
        return r;
      });
      assert.equal(b.source,a.label);
      const differences=[],flat=[];
      let exact=0,total=0,minRange=255;
      for(const [i,clip] of a.recordings.entries()) {
        const replay=b.recordings[i];
        assert.equal(clip.tape,replay.tape);
        for(const [j,frame] of clip.frames.entries()) {
          const images=[frame.image,replay.frames[j].image];
          for(const value of images) assert.ok(value.startsWith('data:image/jpeg;base64,'));
          const stats=await page.evaluate(measure,images);
          minRange=Math.min(minRange,stats.span);
          if(!stats.span) flat.push([clip.group,clip.version,j+1,stats.firstPixel]);
          total++;
          if(images[0]===images[1])exact++;
          else differences.push({clip:clip.group+'-'+clip.version,step:j+1,...stats});
        }
      }
      assert.equal(total,p.pair.frames);
      all[adapter]={total,exact,minRange,differences,flat};
    }
    for(const check of meta.negative) {
      assert.equal(check.exitCode,2);
      assert.throws(()=>replaySources(path.join(base,slug(check.from)),check.adapter),/适配器不一致/);
    }
  } finally {await browser.close();}
  return all;
}
if(require.main===module)withWorkspace(home,null,()=>audit(process.argv[2]||'M8'),{isolateTemp:true})
  .then(result=>console.log(JSON.stringify(result,null,2))).catch(e=>{console.error(e);process.exitCode=2;});
module.exports={report,audit};
