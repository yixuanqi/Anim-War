"""D2.4-C local candidate. Verify this snapshot, not a product-release approval.

Run in D24C with -B. --verify is read only. --seal creates the local manifest
and sibling review-files archive, refusing overwrite. The original B packager
and B game remain in ../D24. No staging, remote access or installation.
"""
import argparse, hashlib, json, math, os, re, sys, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
if not __debug__:
    raise RuntimeError("Assertions are required")
A = '3db5ea35c2ab4b8dfbe685fda21cb38dc368a112a73b0f1f0c6cfc2d35dbc5fc'
B = 'f73ac9ec3ea08632e023293fcf691300446699a95feaa67b6b8c0e82ba434f3d'
C = '410576fd34a5d905e500fb0d0745c167547b35ee81c178ac0b61580141d8bcc4'
def digest(p):
    with Path(p).open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def existing(manifest):
    root = manifest.parent.resolve()
    seen = set()
    for line in manifest.read_text(encoding='utf8').splitlines():
        h, name = line.split('  ',1)
        file = (root/name).resolve()
        assert root in file.parents and name not in seen and digest(file)==h, name
        seen.add(name)
    return seen

def data(stem):
    return json.loads((Path("evidence")/(stem+".json")).read_bytes())

def bound(stem, sha=C):
    r=data(stem)
    assert r.get("sha256",r.get("sha"))==sha and not r.get("errors"), stem
    return r

def clean(stem,sha=C):
    r=bound(stem,sha)
    assert not r.get('failures'), stem
    return r

def prove(runtime=True):
    assert digest('dist/yard.html')==A and digest('dist/river.html')==C
    assert digest('evidence/c0/base/dist/river.html')==B
    assert len(existing(Path('M71/SHA256SUMS')))==1009
    for name,sha in [('cfull01-yard',A),('cbaseb-river',B),('cfull03-river',C)]:
        base='protection/'+name
        existing(Path('evidence')/base/'SHA256SUMS')
        v=clean(base+'/verified',sha)
        assert len(v['executions'])==28 and not any(v['executions'].values())
        assert sum(v['nodeChecks'].values())==297 and v['atVerificationMatchesDist']
        assert not v['workers']['failed'] and len(v['detectedFaults'])==13
        if sha==C:
            assert v['matrixFrames']==273885 and len(v['actors'])==13
        assert bound(base+'/summary',sha)['full']
    for name,sha in [('yard',A),('banks',C)]:
        assert len(clean(name+'/yard24',sha)['tests'])==18
    for stem in ['banks/launch','banks/layers','banks/continuity','candidate/role','banks/issues',
                 'c0/retreat-C','c0/tuck-C','haul/continuation','haul/final','haul/crew',
                 'haul/transport','haul/witness','haul/follow','convoy/release02','posts/release02/posts']:
        clean(stem)
    assert all(ok for _,ok in data('banks/launch')['checks'])
    assert len(data('c0/tuck-C')['rows'])==45 and len(bound('c0/tuck-B',B)['failures'])==37
    assert bound('haul/redB',B)['failures']
    for name,sha in [('nearB',B),('nearfinal',C)]:
        r=clean('c0/'+name+'/history',sha)
        assert len(r['rows'])==25 and len(r['trials'])==5
    transport=data('haul/transport')
    assert len(transport['checks'])==41 and all(r['ok'] for r in transport['checks'])
    assert len(transport['matrix'])==12 and all(not r['unequal'] and r['maxDist']==0 for r in transport['matrix'])
    assert data('haul/crew')['resultQA']['frames']==15150
    assert data('convoy/release02')['summary']['tests']==20
    assert len(data('posts/release02/posts')['checks'])==34
    led=data('haul/final')['ledger']
    assert [a['bag'] for a in led if a['what']=='received']==list(range(12,0,-1))
    assert led[-1]['what']=='southExit' and led[-1]['who']==['driver','north24','man','patient']
    assert sum(e['what']=='toolDown' for e in led)==1
    for key in ['compare','goal','cold','dry']:
        for pref,sha in [('',C),('c0/base/evidence/',B)]:
            r=clean(pref+'banks/'+key,sha)
            assert len(r['outcomes'])==48 and len({(x['route'],x['plan'],x['wait']) for x in r['outcomes']})==48
    # Keep the B itinerary loss visible. A passing C itinerary cannot erase it.
    v=bound('runs/release02/results')
    assert len(v['checks'])==20 and [r['command'] for r in v['checks'] if r['exit']]==[['node','qa/walk.cjs']]
    orig=bound('banks/walk')
    assert orig['failures']==['coat'] and len(orig['summary'])==12
    bad=next(v for v in orig['summary'] if v['name']=='coat')
    assert bad['hp']==0 and not bad['trouble'] and bad['watch']>0
    timed=clean('banks/walk-c')
    assert len(timed['summary'])==12 and timed['afterDrink']==90
    assert [r for r in timed['summary'] if r['name']!='coat']==[r for r in orig['summary'] if r['name']!='coat']
    alternative=bound('posts/release02/wait-coat')['summary']
    assert [v['delay'] for v in alternative]==list(range(0,451,90))
    assert alternative[0]['hp']==0 and all(v['hp']==52 and v['finish'] for v in alternative[1:])
    for stem in ['frames','frames-native']:
        rows=data('banks/'+stem)['rows'][1:]
        assert [r['sha256'] for r in rows]==[A,C,C]
        assert all(r['active'] and len(r['frames'])==140 for r in rows)
    print('A/B/C mechanisms verified. Preserved diagnostic failure: walk/coat. Separate timed control passed.')
    if not runtime:
        print('Partial check only. No claims about long load or blind recruits.')
        return
    film=clean('haul/film/film')
    assert film['frames']==1424 and (Path('evidence/haul/film/D24C-Transport.mp4').stat().st_size>1000000)
    for i in range(1,10):
        label='F%02d'%i
        base=Path('evidence/blind')/label
        assert (base/'build.txt').read_text().strip()==C+' chapter'
        replay=clean('blind/'+label+'/replay')
        lines=(base/'keys.txt').read_text(encoding='utf8').splitlines()
        assert lines[0]=='000 open' and lines[1].startswith('001 start')
        assert len(replay['rows'])==len(lines) and (base/(label+'.mp4')).stat().st_size>10000
        for n,(record,line) in enumerate(zip(replay['rows'],lines)):
            assert line==record['n']+' '+record['line'] and int(record['n'])==n
            assert digest(base/(record['n']+'.jpg'))==record['original']
    media=data('decoded')
    assert len(media)==21 and sum(r['frames'] for r in media)==13963
    for row in media:
        assert digest(row['file'])==row['sha256']
    page=data('banks/review-page')
    assert not page['errors'] and len(page['rows'])==2
    for browser in page['rows']:
        assert browser['width']==browser['scroll'] and all(Path(p).is_file() for p in browser['urls'])
    soak=clean('banks/soak-1200-final')
    assert soak['complete'] and soak['elapsedMs']>=1200000 and soak['environment']['canvas']==[1920,1080]
    assert len(set(r['name'] for r in soak['rows']))==6
    values=sorted(t for r in soak['rows'] for t in r['frames'])
    assert abs(sum(values)-soak['elapsedMs'])<100
    print('9 input sets verified. Desktop 1080p rAF P95',values[math.ceil(len(values)*.95)-1], 'ms.')
    print('No phone or human-play certification. See QA.md for player outcomes.')

def sources():
    for p in sorted(Path('.').rglob('*')):
        if p==Path('SHA256SUMS') or set(p.parts)&{'.git','__pycache__','node_modules'} or p.suffix=='.pyc':
            continue
        assert not p.is_symlink() and ROOT in p.resolve().parents,p
        if p.is_file():yield p

def pack(name):
    if not re.fullmatch(r'[A-Za-z0-9._-]+\.zip',name): raise ValueError(name)
    out=ROOT.parent/'review-files'
    out.mkdir(exist_ok=True)
    assert out.resolve().parent==ROOT.parent and not (out/name).exists()
    files=list(sources())
    sums={p.as_posix():digest(p) for p in files}
    manifest=Path('SHA256SUMS')
    manifest.write_bytes(''.join(h+'  '+key+'\n' for key,h in sums.items()).encode())
    sums[manifest.name]=digest(manifest)
    with zipfile.ZipFile(out/name,'x',zipfile.ZIP_DEFLATED,compresslevel=4) as z:
        for key in sums:
            z.write(key,'D24C/'+key,compress_type=zipfile.ZIP_STORED if Path(key).suffix.lower() in ('.mp4','.jpg','.png','.zip') else zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(out/name) as z:
        assert len(z.namelist())==len(sums)
        for key,h in sums.items():
            with z.open('D24C/'+key) as d:
                assert hashlib.sha256(d.read()).hexdigest()==h,key
    print(out/name,len(files),'manifest entries, zip read-back',digest(out/name))

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    group=cli.add_mutually_exclusive_group(required=True)
    group.add_argument('--verify',action='store_true')
    group.add_argument('--mechanisms',action='store_true')
    group.add_argument('--seal',metavar='NAME.zip')
    args=cli.parse_args()
    prove(not args.mechanisms)
    if args.verify:
        listed=existing(Path('SHA256SUMS'))
        assert listed=={p.as_posix() for p in sources()},'Missing/extra paths'
        print('Read-back verified',len(listed))
    if args.seal:pack(args.seal)
