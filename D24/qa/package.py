"""Prepare local review bundle. Never write into M71 or publish."""
from pathlib import Path
import hashlib,zipfile,sys,shutil,os,re,tempfile,subprocess,json
root=Path(__file__).resolve().parents[1]
os.chdir(root)
def sha(d):return hashlib.sha256(d).hexdigest()
def verify():
    lines=Path("M71/SHA256SUMS").read_text(encoding="utf-8").splitlines()
    assert len(lines)==1009
    for l in lines:
        h,f=l.split('  ',1)
        assert sha((Path('M71')/f).read_bytes())==h,f
    dist={n:sha((Path('dist')/(n+'.html')).read_bytes()) for n in ['yard','river']}
    def read(key):return json.loads((Path('evidence')/(key+'.json')).read_text(encoding='utf8'))
    for n,k,o in [('river','ferry-river','banks'),('yard','release-yard','yard')]:
        t=read('protection/'+k+'/verified')
        assert t['sha256']==dist[n] and len(t['executions'])==28 and not any(t['executions'].values())
        s=read(o+'/yard24')
        assert s['sha']==dist[n] and not s['failures'] and not s['errors'] and len(s['tests'])==18
    for key in 'banks/layers banks/walk banks/launch banks/goal banks/compare banks/dry banks/cold banks/issues banks/continuity candidate/role'.split():
        v=read(key)
        assert v['sha256']==dist['river'] and not v['errors'] and not v.get('failures'),key
    for f in ['frames','frames-native']:
        v=read('banks/'+f)
        assert all(r['active'] and len(r['frames'])==140 and r['sha256']==dist['river' if r['name']=='shore' else r['name']] for r in v['rows'][1:])
    return dist
def choose(p):
    name=p.as_posix()
    if '__pycache__' in p.parts or 'node_modules' in p.parts or '.git' in p.parts or p.suffix=='.pyc':return False
    if name in ['game/dist/shuangxi.html','qa/pilot.txt','SHA256SUMS']:return False
    if name.startswith('evidence/protection/'):
        return p.parts[2] in ('release-yard','ferry-river','final3-river','gold-yard') or name=='evidence/protection/first-yard/details.log'
    if name.startswith('evidence/blind/'):
        return bool(re.fullmatch(r'(end)?R\d+',p.parts[2])) and p.name!='last.jpg'
    return p.parts[0] in ['game','M71','motion','review','tests','design','qa','dist','evidence','README.md','QA.html','baseline.json','compose.py','make.py']
def archive():
    dist=verify()
    print('Verified M71 and both candidates',dist,flush=True)
    if '--verify' in sys.argv:return
    out=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root.parent/'review-files'
    out.mkdir(exist_ok=True,parents=True)
    assert out!=root and root not in out.parents
    name='Anim-War-D24-'
    for f,g in [('A','dist/yard.html'),('B','dist/river.html'),('QA','QA.html')]:
        shutil.copyfile(g,out/(name+f+'.html'))
    z=out/(name+'Source.zip')
    files={p.as_posix():p for p in Path('.').rglob('*') if p.is_file() and choose(p)}
    for t in ['release-yard','ferry-river']:
        src=root.parent/'D24-track'/t/'reports'
        if src.is_dir():
            for p in src.rglob('*.json'):files['evidence/details/'+t+'/'+p.relative_to(src).as_posix()]=p
    lines=[]
    with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as a:
        for key,p in sorted(files.items()):
            d=p.read_bytes()
            if key.startswith('evidence/') and p.suffix in ['.diff','.json','.log','.txt']:
                for path in [root.parent,Path.home()]:
                    for tok in [str(path),str(path).replace('\\','\\\\'),path.as_posix()]:
                        d=d.replace(tok.encode(),b'{LOCAL}')
            a.writestr('D24/'+key,d)
            lines.append(sha(d)+'  '+key+'\n')
        a.writestr('D24/SHA256SUMS',''.join(lines))
    with zipfile.ZipFile(z) as a, tempfile.TemporaryDirectory(dir=root.parent,prefix='verifyD24-') as stage:
        assert a.testzip() is None
        a.extractall(stage)
        top=Path(stage)/'D24'
        for l in lines:
            h,p=l.rstrip().split('  ',1)
            assert sha((top/p).read_bytes())==h,p
        for k in dist:(top/'dist'/(k+'.html')).unlink()
        subprocess.run([sys.executable,'-B','make.py'],cwd=top,check=True)
        for k,h in dist.items():assert sha((top/'dist'/(k+'.html')).read_bytes())==h
        subprocess.run([sys.executable,'-B','qa/package.py','--verify'],cwd=top,check=True)
        print('OK',len(lines),'hashes, unpack, clean rebuild, verification',z.stat().st_size,'bytes')
if __name__=='__main__':archive()
