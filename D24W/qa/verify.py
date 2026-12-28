"""Check archived observations and rebuild from the frozen TPS base without editing it."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

if not __debug__:
    raise RuntimeError('Assertions required')
here = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(here))
import make
import compare


def read(name):
    return json.loads((here / 'evidence' / (name + '.json')).read_bytes())


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check():
    subprocess.run([sys.executable, '-I', '-B', '-X', 'utf8', 'qa/verify_tps.py'], cwd=make.BASE, check=True)
    work = here.parent / '.m9-work'
    work.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=work) as tmp:
        stage = make.stage(root=Path(tmp))
        new = digest((stage / 'dist/river.html').read_bytes())
        # The bridge demo is a separate build from this run's three saved positions.
        (stage / 'qa').mkdir()
        (stage / 'evidence/bridge').mkdir(parents=True)
        shutil.copyfile(make.BASE / 'qa/preview.py', stage / 'qa/preview.py')
        shutil.copyfile(here / 'evidence/steps.json', stage / 'evidence/bridge/steps.json')
        subprocess.run([sys.executable, '-I', '-B', '-X', 'utf8', 'qa/preview.py'], cwd=stage, check=True)
        bridge = digest((stage / 'dist/bridge.html').read_bytes())
        old = digest((make.BASE / 'dist/river.html').read_bytes())
        page = (here / 'dist/compare.html').read_bytes()
        assert compare.package(stage) == page, 'comparison bytes'
    before, after = read('wolf-before'), read('wolf')
    assert before['driver'] == after['driver'] == digest((here / 'qa/wolf-check.cjs').read_bytes())
    assert before['state'] == after['state'] and before['events'] == after['events']
    assert len(after['checks']) == 27 and all(c['pass'] for c in after['checks'])
    assert sum(not c['pass'] for c in before['checks']) == 17
    for name in ['wolf', 'clearance', 'terrain']:
        ref, result = read(name + '-before'), read(name)
        assert ref['sha256'] == old and result['sha256'] == new
        assert not ref['errors'] and not result['errors']
    assert set(read('clearance-before')['hits']) == {'check24', 'clerk', 'west24'}
    assert read('clearance-before')['patient']['tail']['belowGroundFrames'] == 3600
    assert read('terrain-before')['fail'] and not read('terrain-before')['threshold']['supported']
    assert sum(row['gap'] > .01 for row in read('terrain-before')['measured']) == 30
    assert sum(row['rayHoles'] for row in read('terrain-before')['measured']) == 240
    assert not read('terrain')['fail'] and len(read('terrain')['measured']) == 49
    assert read('terrain')['threshold']['supported']
    assert all(row['gap'] <= .01 and row['rayHoles'] == 0 for row in read('terrain')['measured'])
    assert read('terrain')['solids'] == read('terrain-before')['solids']
    assert read('long')['frames'] == 18980 and read('clearance')['frames'] == 3600
    for name in ['long', 'clearance']:
        result = read(name)
        assert result['wallCount'] == 60 and not result['hits'] and len(result['observed']) == 11
        assert all(n == result['frames'] for n in result['observed'].values())
        assert all(not result['patient'][part]['belowGroundFrames'] for part in ['head', 'tail'])
    for name in ['clearance', 'long', 'tps', 'feedback', 'input', 'launch', 'layers', 'guard',
                 'crew', 'transport', 'retreat', 'tuck', 'continuity', 'posts', 'routes']:
        result = read(name)
        assert result['sha256'] == new and not result.get('failures') and not result.get('errors'), name
    assert read('preview')['sha256'] == bridge
    for name, count in [('preview', 18), ('launch', 30)]:
        result = read(name)
        assert not result['errors'] and not result['external'] and len(result['checks']) == count
        assert all(row[1] is True for row in result['checks'])
    archived = json.loads((make.BASE / 'evidence/routes/release05/routes.json').read_bytes())
    for key in ['routes', 'prefix']:
        assert read('routes')[key] == archived[key]
    proof = read('verified')
    assert proof['sha256'] == new and not proof['failures'] and len(proof['executions']) == 28
    assert not any(proof['executions'].values())
    assert sum(proof['nodeChecks'].values()) == 297 and not proof['workers']['failed']
    test = read('compare')
    assert test['sha256'] == digest(page) and len(test['visits']) == 16
    assert not test['errors'] and not test['external']
    for scene in ('patrol', 'alert', 'pass', 'clerk', 'cot', 'mill', 'yard', 'story'):
        versions = {v['version']: v.get('at') for v in test['visits'] if v['name'] == scene}
        assert versions['old'] == versions['new']
    print('OK. Rebuilt river and comparison. Archived checks only.', digest(page))


if __name__ == '__main__':
    check()
