"""Frozen failures are prerequisites. The candidate must pass all gates."""
import hashlib,json,pathlib
P=pathlib.Path
def read(name):
    return json.loads(P(name).read_text(encoding='utf8'))
def sha(file):
    return hashlib.sha256(P(file).read_bytes()).hexdigest()
def validate(mode):
    req=read('motion/required.json')
    r=read('reports/'+mode+'.json')
    assert set(r['matrix'])==set(req['roles'])==set(r['roles'])
    assert set(r['world'])==set(req['roles'])-{'hero'}
    assert r['lastTick']==12125
    assert r['frames']==sum(m['frames'] for m in r['groups'].values())==sum(r['roles'].values())
    assert r['frames']>=159807 and r['groups']['world']['frames']==6*12125
    for who,states in req['roles'].items():
        actual=r['matrix'][who]['states']
        assert set(actual)>=set(states) and len(actual)==len(set(actual))
        for start in actual:
            for end in actual:
                key=who+'/'+start+' → '+end
                assert r['cases']['matrix'][key]['frames']>=(32 if who=='hero' else 42),key
        for tick,state in r['world'].get(who,[]):
            m,p,_=state.split('.')
            assert (m=='duty' or m in actual) and (p=='idle' or p in actual),(who,tick,state)
    for group,clips in req['clips'].items():
        for clip in clips:
            assert r['cases'][group][clip]['frames']>0
    assert set(r['checks'])>=set(req['actions'])
    for tag,checks in r['checks'].items():
        assert checks and all(checks.values()),(tag,checks)
    assert sum(map(len,r['checks'].values()))>=220
    assert {'run','crouch','prone','aim','armed','press','wrap','bound','dive','vault','recoil','focus'}<=set(sum(r['inputs'].values(),[]))
    if mode!='B' and r['sha256']==read('baseline.json')['calibration']:
        assert set(r['faults'])>=set(req['mustCatch'])
        assert r['faults']['neck.gap']['worst']['value']>.2
        assert r['cases']['terrain']['hero/迎坡爬行']['failed']>0
    if mode=='B':
        assert not r['faults'] and not r['failed']
    return r
if __name__=='__main__':
    if not __debug__:raise SystemExit('Assertions disabled')
    raw,a,b=map(validate,['raw','A','B'])
    for k in raw:
        if k!='sha256':assert a[k]==raw[k],k
    for k in ['frames','world','roles','matrix','inputs','checks']:
        assert a[k]==b[k],k
    assert set(a['cases'])==set(b['cases'])
    for k,v in a['cases'].items():
        assert v.keys()==b['cases'][k].keys()
        assert all(m['frames']==b['cases'][k][c]['frames'] for c,m in v.items())
    art=read('reports/art.json')
    assert a['sha256']==b['sha256']==sha('dist/Anim-War-Motion-AB.html')==art['page']['sha256']
    assert len(art['ok'])==20 and raw['sha256']==sha('A/dist/shuangxi.html')
    injected=read('reports/injections.json')
    assert injected['expected']==injected['seen'] and len(set(injected['seen']))>=13
    world=read('reports/world.json')
    assert len(world)==11 and all(x['n'] and not x['bad'] for x in world.values())
    report={'status':'PASS','old':raw['sha256'],'build':b['sha256'],
       'framesPerVersion':b['frames'],'orderedTransitions':sum(x['ordered'] for x in b['matrix'].values()),
       'selfTransitions':sum(x['loops'] for x in b['matrix'].values()),
       'A':a['groups'],'B':b['groups'],'world':{k:d['n'] for k,d in world.items()},
       'gsapAssertions':sum(map(len,b['checks'].values())),'injections':len(injected['seen']),
       'station':read('station/dist/check.json')['models'],'yard':art['metrics']['art']}
    from finalize import finish
    finish(report)
    P('reports/summary.json').write_text(json.dumps(report,indent=2),encoding='utf8')
    print('PASS full pipeline',a['failed'],'->',b['failed'],'/',b['frames'])
