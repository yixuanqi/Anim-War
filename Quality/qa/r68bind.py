"""Derive a version-bound R6.8 harness without changing frozen checks or their evidence.
Run from the repository root, after setting the full Game Checker environment.
"""
import hashlib
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[2]
qa = root/'Quality/qa'
dest = root/'Quality/r68qa'
adapter = root/'GameChecker/adapters/animwar-r6'
output = adapter.with_name('animwar-r68')
edits = {}
manifest = dest/'bindings.json'
known = json.loads(manifest.read_text(encoding='utf8')) if manifest.exists() else {}
def emit(src, path, data):
    path.parent.mkdir(exist_ok=True)
    original = src.read_bytes()
    blob = data.encode('utf-8')
    if path.exists() and path.read_bytes() != blob:
        old = known.get(str(path.relative_to(root)))
        if not old or hashlib.sha256(path.read_bytes()).hexdigest()!=old[1]:
            raise FileExistsError(path)
        path.write_bytes(blob)
    if not path.exists():
        path.write_bytes(blob)
    edits[str(path.relative_to(root))] = [hashlib.sha256(x).hexdigest() for x in (original,blob)]

def namespace(s):
    return (s.replace('d24.r6.', 'd24.r68.').replace("'.r6.'", "'.r68.'")
             .replace(r'd24\\.r6\\.',r'd24\\.r68\\.').replace(r'd24\\\\.r6\\\\.',r'd24\\\\.r68\\\\.')
             .replace('"r6.banks.chapter"', '"r68.banks.chapter"'))

for name in ('sample.js','driver.cjs','check.cjs'):
    src = adapter/name
    s = src.read_bytes().decode()
    if name=='driver.cjs':
        s = namespace(s).replace('return path.join(root,target);',"return path.join(root,target==='D24R6'?'D24R68':target);")
    emit(src,output/name,s)
for src in sorted(qa.glob('r6*')):
    if not src.is_file() or src.name.startswith('r68') or src.suffix not in ('.html','.cjs'):
        continue
    s = namespace(src.read_bytes().decode())
    s = s.replace('/animwar-r6/', '/animwar-r68/').replace('D24R6/', 'D24R68/')
    if src.name=='r6suite-adapt.cjs':
        mark="  // M2. Check the original guard signatures"
        assert s.count(mark)==1
        s=s.replace(mark,"""  // This private Node fixture stores inserted markup in the same innerHTML
  // property as its normal setters. Real Chromium still owns the native DOM.
  // Retain the fixture's existing line numbers and all original assertions.
  const fixture='D24TPS/M71/game/p3test.cjs';
  assert.equal(fileSha(path.join(base,fixture)),'eca9faf92683912ef8254d56ba6af16c56f8b0657966595348037c0634d3003e');
  const insert="insertAdjacentHTML(where,value){if(where!=='beforeend'&&where!=='afterbegin')throw new Error('Unsupported DOM position '+where);this.innerHTML=where==='beforeend'?this.innerHTML+String(value):String(value)+this.innerHTML},";
  binding(fixture,s=>once(s,'return {hidden:false,style:','return {hidden:false,'+insert+'style:'));
"""+mark)
    if src.name=='r6suite.cjs':
        s = s.replace('j(root,target||', "j(root,B?'D24R68':target||").replace('j(root,target),n','j(root,B?"D24R68":target),n')
    if src.name=='r6suite-adapt.cjs':
        s = s.replace("'r6.','r6.preview.'","'r6.','r6.preview.','r68.','r68.preview.'").replace('legacyCount!==112','legacyCount!==136')
    if src.name in ('r6settings.cjs','r6rates.cjs','r6pad.cjs','r6suite-soak.cjs'):
        s = s.replace("root,target,'dist/", "root,target==='D24R6'?'D24R68':target,'dist/")
    if src.name in ('r6report.cjs','r6report-test.cjs','r6report.template.html'):
        s=s.replace('R6-report.html','R6.8-report.html').replace('R6-acceptance.md','R6.8-acceptance.md')
    if src.name=='r6report.template.html':
        s=s.replace('R6 镜头检验室','R6.8 镜头检验室').replace('FIELD NOTES　06','FIELD NOTES　06.8')
        s=s.replace('单独打开 R6</a>', '单独打开 R6.8</a><a style="color:white" href="../D24R68/dist/classic.html">R ↔ R6.8</a>').replace('进入同局对照　↗','R6.5 ↔ R6.8　↗').replace('B 为 R6。','B 为 R6.8。')
        s=s.replace('<nav><a href="#trajectory">','<nav><a href="R6.8-focus.html">本轮变化　↗</a><a href="#trajectory">')
    if src.name=='r6report.cjs':
        s=s.replace("build=require('../../D24R68/build.json')", "build=process.argv[4]==='round2'?require('../evidence/R6-20261229-42dc4336-archive/build.json'):require('../../D24R68/build.json')")
        s=s.replace("path.join(root,'R6.8-report.html')", "path.join(root,process.argv[4]==='round2'?'R6.8-round2.html':'R6.8-report.html')")
        s=s.replace("const payload={series", """if(meta.normal){
 assert.match(meta.normal,/^R6-[a-zA-Z0-9-]+$/);
 longFrames.push(...require('../qa/r68normaltrace.cjs')(path.join(e,meta.normal),build.hash));
}
const payload={series""")
    if src.name=='r6report-test.cjs':
        s=s.replace("path.resolve(__dirname,'../R6.8-report.html')","path.resolve(__dirname,process.argv[3]==='round2'?'../R6.8-round2.html':'../R6.8-report.html')")
    if src.name=='r6report.template.html':
        s=s.replace("const names={inspection:", "const names={chapter:'断渠普通章',inspection:").replace("const keys={ArrowRight:","const keys={KeyB:'包扎',KeyX:'举放',KeyE:'细看',ArrowRight:")
        s=s.replace('时间含快照切换开销，位移和方向变化只在同一片段内计算。','普通章取相邻游戏回调，按键标注到主机最近的采样边界。六场景对照含快照切换成本，只在同一片段内计算位移与方向。')
    if src.name=='r6film.cjs':
        s=s.replace("?'tps':'r6'","?'tps':'r68'")
    if src.name=='r6fire.cjs':
        s=s.replace("d.root,target,'dist/river.html'","d.root,target==='D24R6'?'D24R68':target,'dist/river.html'")
    emit(src,dest/src.name,s)
summary = json.dumps(edits,ensure_ascii=False,indent=2).encode()
manifest = dest/'bindings.json'
if manifest.exists() and set(known)-set(edits): raise FileExistsError(manifest)
if not manifest.exists() or manifest.read_bytes()!=summary: manifest.write_bytes(summary)
print(len(edits), hashlib.sha256(summary).hexdigest())
