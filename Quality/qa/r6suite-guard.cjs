'use strict';
// Re-open the original failed M2 receipt. First run the bound verifier without
// changes. Then log all independent assertion results, including each failing
// assertion, without creating or importing a certificate of any kind.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {fileSha,read,put}=require('../../GameChecker/core/model.cjs');
const {environment}=require('../../GameChecker/core/run.cjs');
const {env}=environment();
const [id,rawID]=process.argv.slice(2);assert.match(id,/^R6-\d{14}-[a-f0-9]{8}-suiteB[A-Za-z0-9_-]+$/);
assert.match(rawID,/^R6-\d{14}-[a-f0-9]{8}-suiteGuardRaw$/);
const j=path.join,root=path.dirname(home),e=j(root,'Quality/evidence'),source=j(e,id),raw=j(e,rawID);
const {base,hash,tree}=read(j(source,'progress.json'));
assert.equal(path.dirname(base),j(root,'.m9-work'));assert.match(path.basename(base),/^s6[0-9a-f]{8}$/);assert.equal(frozen(),tree);
const m=read(j(raw,'manifest.json'));assert.equal(m.id,id);assert.equal(m.hash,hash);assert.equal(m.tree,tree);
assert.match(m.label,/^m2[a-f0-9]{8}-river$/);
const file=j(base,'D24R/dist/river.html');assert.equal(fileSha(file),hash);
const parent=fs.existsSync(j(source,'config.json'))?source:base,g=j(parent,'Quality/evidence/R5-motion/R5-motion/guard-evidence',m.label);
const meta=read(j(g,'summary.json'));assert.equal(meta.sha256,hash);assert.ok(meta.full&&meta.complete&&meta.sourceUnchangedSinceStart);
assert.ok(meta.failures.length>0);assert.equal(meta.plan.length,29);
const out=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suiteGuardReview');
fs.mkdirSync(out);console.log(out);
const temp=fs.mkdtempSync(j(root,'.m9-work','g6')),cwd=j(temp,'D24TPS'),stage=j(temp,'D24-track',m.label);
function copy(f,n){fs.mkdirSync(path.dirname(n),{recursive:true});fs.copyFileSync(f,n,fs.constants.COPYFILE_EXCL)}
for(const [n,r] of Object.entries(m.rows)){
 const f=path.resolve(raw,n);assert.ok(f.startsWith(raw+path.sep));assert.equal(fileSha(f),r.sha256);copy(f,j(stage,n));
}
for(const n of ['dist/river.html'])copy(file,j(cwd,n));
for(const n of ['game/dist/shuangxi.html','game/D.html','dist/Anim-War-Motion-AB.html'])copy(file,j(stage,n));
const evidence=j(cwd,'evidence/protection',m.label);
fs.cpSync(g,evidence,{recursive:true});assert.ok(!fs.existsSync(j(evidence,'verified.json')));
const bound=j(source,'drivers/D24TPS/qa/protect_check.py'),original=j(root,'D24TPS/qa/protect_check.py');
assert.equal(fileSha(original),'dc0bf3050ea4ab611d15ec0da25c92b0de742760774f3dc310ce5a20e1179d7d');
assert.equal(fs.readFileSync(bound,'utf8'),fs.readFileSync(original,'utf8').replace('animwar.shuangxi.d24.tps.banks.chapter.D',meta.expectedKey));
copy(bound,j(cwd,'qa/protect_check.py'));
const invoke=(name,args)=>{
 const r=cp.spawnSync('py',['-3','-I','-B','-X','utf8',...args],{cwd,env,windowsHide:true,encoding:'utf8'});
 if(r.error)throw r.error;
 fs.writeFileSync(j(out,name+'.log'),r.stdout+r.stderr,{flag:'wx'});console.log(name,r.status,r.stderr.slice(-350));
 assert.ok(!fs.existsSync(j(evidence,'verified.json')));return r.status;
};
const status=invoke('original',['qa/protect_check.py',m.label]);assert.equal(status,1);
const script=String.raw`
import sys, pathlib, ast, json
P=pathlib.Path
file=P('qa/protect_check.py').resolve()
text=file.read_text(encoding='utf8')
code,writer=text.split('with (out/"verified.json")')
assert 'assert ' not in writer
lines=code.splitlines()
checks=[]
def note(lineno,ok,detail):
    checks.append(dict(line=lineno,source=lines[lineno-1].strip(),ok=bool(ok),detail=None if ok else str(detail)))
class Observe(ast.NodeTransformer):
    def visit_Assert(self,node):
        # Keep the actual assertion. A failed assertion stays failed and is
        # recorded so unrelated checks can provide evidence as well.
        wrapper=ast.parse("try:\n    assert False\nexcept AssertionError as exc:\n    note(%d,False,exc)\nelse:\n    note(%d,True,None)"%(node.lineno,node.lineno)).body[0]
        wrapper.body[0]=node
        return ast.copy_location(wrapper,node)
root=ast.fix_missing_locations(Observe().visit(ast.parse(code)))
ns={'__file__':str(file),'note':note,'__name__':'__main__'}
sys.argv=[str(file),sys.argv[1]]
exec(compile(root,str(file),'exec'),ns)
failed=[c for c in checks if not c['ok']]
data={'checks':checks,'failed':failed,'diagnosticOnly':True,'metrics':ns['cert']}
P('review.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
raise SystemExit(int(bool(failed)))
`;
fs.writeFileSync(j(out,'observe.py'),script,{flag:'wx'});
const diagnostic=invoke('diagnostic',[j(out,'observe.py'),m.label]);assert.equal(diagnostic,1);
copy(j(cwd,'review.json'),j(out,'review.json'));
const doc=read(j(out,'review.json'));assert.equal(doc.metrics.sha256,hash);assert.ok(doc.failed.length>0);
const result={id,rawID,driver:fileSha(__filename),hash,tree,raw:fileSha(j(raw,'manifest.json')),summary:fileSha(j(g,'summary.json')),verifier:fileSha(bound),status,
 diagnostic,verified:false,executions:doc.metrics.executions,checks:doc.checks.length,failed:doc.failed,rawWorld:Object.fromEntries(Object.entries(read(j(stage,'reports/world.json'))).map(([k,v])=>[k,[v.n,v.bad.length]])),
 matrix:doc.metrics.matrixFrames,worker:doc.metrics.workers,parity:doc.metrics.withinCandidateParity.matchedSamples};
put(j(out,'checks.json'),result);fs.copyFileSync(__filename,j(out,'driver.cjs'));
put(j(out,'manifest.json'),Object.fromEntries(fs.readdirSync(out).map(n=>[n,fileSha(j(out,n))])));
console.log(JSON.stringify(result));process.exitCode=1;

