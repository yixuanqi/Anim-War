'use strict';
// Bind the expected save namespace at the source boundary (the verified file
// digest and controller slot determine it). Never take the expected key from SX_KEY.
const path=require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const old='animwar.shuangxi.d24.tps.banks.chapter.D',fresh=old.replace('.tps.','.r68.');
module.exports=({base,out,meta,binding,qa})=>{
  const {env}=environment();
  const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)};
  const adapter=(n,f)=>binding('GameChecker/adapters/animwar-'+n+'.cjs',f);
  const qaTps=(n,f)=>binding('D24TPS/qa/'+n,f);
  const slots="(version==='W'?'"+fresh+"':'"+old+"')";
  const keysByHash="(sha256==='"+meta.hash+"'?'"+fresh+"':'"+old+"')";
  const dual=(s,x,rule=slots)=>once(s,x+'.toString()',x+".toString().replaceAll('"+old+"',"+rule+")");
  const make=path.resolve(__dirname,'../../D24R68/make.py');
  const cmd=['-3','-I','-B','-X','utf8','-c','from pathlib import Path; import sys,runpy; runpy.run_path(sys.argv[1])["overlay"](Path("D24R"),candidate=True)',make];
  const prebuilt=meta.privateRoot&&fs.existsSync(path.join(meta.privateRoot,'game/play.html'));
  if(prebuilt){
    // Pre-composed private source only. The trusted TPS builder must reproduce
    // exactly the supplied page. Never execute arbitrary private build tools.
    fs.copyFileSync(path.join(base,'D24TPS/make.py'),path.join(base,'D24R/make.py'));
    assert.ok(fs.existsSync(path.join(base,'D24R/game/play.html')));
  }else{
    if(meta.privateRoot){
      cmd[6]='from pathlib import Path; import sys,runpy; overlay=runpy.run_path(sys.argv[1])["overlay"]; overlay.__globals__["HERE"]=Path(sys.argv[2]); overlay(Path("D24R"),candidate=True)';
      cmd.push(meta.privateRoot);
      const copy=path.join(out,'drivers','candidate');fs.mkdirSync(copy,{recursive:true});
      for(const n of ['game','motion'])if(fs.existsSync(path.join(meta.privateRoot,n)))fs.cpSync(path.join(meta.privateRoot,n),path.join(copy,n),{recursive:true});
      fs.copyFileSync(make,path.join(copy,'make.py'));
    }
    const build=spawnSync('py',cmd,{cwd:base,env,windowsHide:true,encoding:'utf8'});
    assert.equal(build.status,0,build.stderr);
  }
  const rebuilt=spawnSync('py',['-3','-B','-X','utf8','make.py'],{cwd:path.join(base,'D24R'),env,windowsHide:true,encoding:'utf8'});
  assert.equal(rebuilt.status,0,rebuilt.stderr);
  assert.equal(fileSha(path.join(base,'D24R/dist/river.html')),meta.hash,'Rebuilt overlay differs');
  meta.overlay={source:fileSha(prebuilt?path.join(base,'D24R/make.py'):make),cmd:prebuilt?['precomposed',meta.privateRoot]:cmd,key:fresh};
  // This private Node fixture stores inserted markup in the same innerHTML
  // property as its normal setters. Real Chromium still owns the native DOM.
  // Retain the fixture's existing line numbers and all original assertions.
  const fixture='D24TPS/M71/game/p3test.cjs';
  assert.equal(fileSha(path.join(base,fixture)),'eca9faf92683912ef8254d56ba6af16c56f8b0657966595348037c0634d3003e');
  const insert="insertAdjacentHTML(where,value){if(where!=='beforeend'&&where!=='afterbegin')throw new Error('Unsupported DOM position '+where);this.innerHTML=where==='beforeend'?this.innerHTML+String(value):String(value)+this.innerHTML},";
  binding(fixture,s=>once(s,'return {hidden:false,style:','return {hidden:false,'+insert+'style:'));
  // M2. Check the original guard signatures before rebinding the namespace.
  // Existing neighbour sentinels are untouched. M4 also guards all TPS save slots.
  const dep=['protect.py','protect_check.py'].map((name,i)=>{
   const full=path.join(base,'D24TPS/qa',name),before=fileSha(full);
   qaTps(name,s=>i?once(s,old,fresh):once(once(s,'"tps.banks.chapter"','"r68.banks.chapter"'),
      'prefix="animwar.shuangxi.d24.tps."','prefix="animwar.shuangxi.d24.r68."'));
   return [before,fileSha(full)];
  });
  adapter('m2/protect',s=>{
   for(const [before,after] of dep)s=once(s,before,after);
   s=once(s,old,fresh);
   // Require a real R6 fixture patch first, then normalize only the rebinding
   // for comparison to the exact original, frozen fixture signature.
   s=once(s,"fixtureSha256:sha(normalize(text('fixtures.diff'))),",
    "fixtureSha256:sha(normalize(text('fixtures.diff')).replaceAll('d24.r68.','d24.tps.').replaceAll('d24\\\\.r68\\\\.','d24\\\\.tps\\\\.')),\n"+
    "    boundFixtureSha256:sha(normalize(text('fixtures.diff'))),");
   return once(s,'inspect(bundle);\n  return bundle;'.replaceAll('\n',s.includes('\r\n')?'\r\n':'\n'),
    "assert.ok(text('fixtures.diff').includes(namespace));\n  inspect(bundle);\n  return bundle;");
  });
  // M4 normal route probes are W-only. Other suites use W and original TPS in one run.
  // Preserve all 88 legacy sentinels and add both R6 banks x 3 areas x 4 slots.
  // The active chapter remains the sole excluded key family.
  adapter('m4/saves',s=>once(once(once(s,old,fresh),
   "'tps.','tps.preview.'","'tps.','tps.preview.','r6.','r6.preview.','r68.','r68.preview.'"),
   'legacyCount!==88','legacyCount!==136'));
  adapter('m3/probe',s=>dual(s,'experiment.run'));
  // Diagnostic continuation. Keep the required injected signature exactly as
  // frozen and fail the run on any discrepancy. Save independent product rows.
  adapter('m3/index',s=>{
    const assertion="assert.deepEqual(c.checks.filter(r=>!r.ok).map(r=>r.id),[wanted],'注入故障签名变化 '+c.id);";
    s=once(s,assertion,"try{"+assertion+"}catch(e){(raw.calibrationErrors??=[]).push(e.message)}");
    return once(s,"const checks=evaluate(name,raw);",
      "const checks=evaluate(name,raw);\n"+
      "          if(raw.calibrationErrors?.length)rows.push({id:'failed-calibration-'+name,kind:'current',suite:'calibration',version,title:titles[name],checks:[],errors:raw.calibrationErrors,evidence:'raw/'+name+'.json',command:'QA · '+name,sha256:builds[version][1],checkerSha256:fingerprint,exitCode:2});");
  });
  adapter('m4-restore/reload',s=>dual(s,'install'));
  adapter('m4-restore/pages',s=>once(once(once(s,'state=async page=>page.evaluate(()=>{','state=async page=>page.evaluate(expected=>{'),
   "key='"+old+"'","key=expected"),"  });"+(s.includes('\r\n')?'\r\n':'\n')+"  try{","  },"+keysByHash+");\n  try{"));
  for(const n of ['m5/visual','m5/audio'])adapter(n,s=>once(s,old,fresh));
  for(const n of ['engine','confirm','faults','focus'])adapter('m6/'+n,s=>dual(s,'install'));
  adapter('m6/hazards',s=>dual(once(once(s,'trial(browser,source,plan,jobs){','trial(browser,source,plan,jobs,version){'),
   'await trial(browser,source,plan,jobs)','await trial(browser,source,plan,jobs,version)'),'observe'));
  // M7 proof is reused on the older W negative control as well.
  adapter('m7/proof',s=>once(s,"const key='"+old+"'","const key="+keysByHash.replace('sha256','srv.digest')));
  // The M8 portable auditor verifies the original adapter before deriving it.
  // Only the in-process M8 job uses the pre-bound adapter.
  qa('run',s=>once(s,"if(job==='m8')copy(file,path.join(base,'game/index.html'));",
   "if(job==='m8'){bind('animwar-m8/index.cjs','"+old+"','"+fresh+"');copy(file,path.join(base,'game/index.html'))}"));
  qa('r5-portable',s=>once(s,"text=>only(only(text,w,r),","text=>only(only(only(text,'"+old+"','"+fresh+"'),w,r),"));
  qa('paired',s=>once(once(once(s,'read=async p=>p.evaluate(()=>{','read=async p=>p.evaluate(expected=>{'),
   "const k='"+old+"'","const k=expected"),"  });"+(s.includes('\r\n  async function advance')?'\r\n':'\n')+"  async function advance",
   "  },"+keysByHash.replace("sha256","sha(source)")+");\n  async function advance"));
  for(const name of ['launch.cjs','d-preview.cjs'])qaTps(name,s=>once(s,'.d24.tps.','.d24.r68.'));
  // Persist observations before the inherited visibility precondition can exit.
  // Keep its assertions, native exit and missing receipt visible independently.
  qa('access3',s=>once(s,' const prev=at(0,11),box=at(0,12),board=at(1,48);',
    " fs.writeFileSync(path.join(out,'observed.json'),JSON.stringify({sha256:sha(source),driver:fileSha(__filename),results}),{flag:'wx'});\n"+
    " const prev=at(0,11),box=at(0,12),board=at(1,48);"));
  // Observe the B rig after camera submission. Older W controls still use the
  // original hook. The old fixed-coordinate near-check itself stays untouched.
  for(const name of ['near','camera-probe','church-probe'])qa(name,s=>{
    const probe=`if(tpsRig?.anchor){
      anchor=tpsRig.anchor.clone();lift=round(camera.position.distanceTo(anchor));
      const solid=traceSX(anchor,camera.position,camera.near);
      arm={id:tpsRig.hit||'',box:null,ray:lift,clear:!solid.id||solid.f>=1};
    }`;
    s=once(s,'function state(){','function state(){'+probe);
    s=once(s,'visible:hero.visible,arm,lift,distance:',
     'subject:hero.position.clone().add(V(0,.48,0)).project(camera).toArray().map(round),visible:hero.visible,arm,lift,distance:');
    return once(s,'frameSX(1000+i*16);','frameSX(1000+i*16);'+probe);
  });
  qa('r5-extra',s=>once(s,'if(selected.includes(run.lane))runOne(run,env);',
     "if(selected.includes(run.lane)){try{runOne(run,env)}catch(e){console.error(run.id,e.stack);process.exitCode=2}}"));
  // Preserve all original motion failure artifacts even when a verifier exits early.
  adapter('m2/protect',s=>once(s,"if(p.status!==0) {",
   "if(args[0]==='qa/protect.py'&&fs.existsSync(path.join(cwd,'evidence/protection')))fs.cpSync(path.join(cwd,'evidence/protection'),path.join(out,'guard-evidence'),{recursive:true});\n    if(p.status!==0) {"));
  // A failed certificate stays invalid. It must not discard the raw M1 rows
  // or prevent the separate continuous-motion tests from running.
  adapter('m2/index',s=>once(once(s,"rows.push(...(imported ?","try{rows.push(...(imported ?"),
    'await protection(options)));',
    "await protection(options)))}catch(e){rows.push({id:'protection-interrupted',title:'完整保护证书缺失',suite:'protection',kind:'current',version:'TPS',sha256:'"+meta.hash+"',checks:[],errors:[e.message],command:'protect',exitCode:2})}"));
  fs.copyFileSync(__filename,path.join(out,'drivers/r6suite-adapt.cjs'));
};

