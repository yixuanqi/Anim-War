"""Read-only checks of the North Ridge release. Run after build3.py."""
from collections import Counter
from pathlib import Path
import hashlib
import sys

from verify411 import audit, digest, read, require

RELEASE = '759c6acc888bbd527e834271e9503a8c0acea15e6920fb7bfa12bb6f75b6384d'
ORIGINAL = '11e9db5847f80712a80d0761a23abf9d80a12fff19da21055879bdbc94d47b5b'
CAMPAIGN = '458d78453986ff6280474779d583fdb891634d6dda5b909692cf65e6dd01a0fe'


def main():
    require(not sys.flags.optimize, 'Do not run with -O')
    require(digest('dist/index.html') == RELEASE, 'Release does not match the tested build')
    require(digest('baseline/P3.5.3.html') == CAMPAIGN, 'Campaign reference changed')
    audit()
    for fps in (15, 30):
        report = read(f'qa/41d15/choice-final{fps}.json')
        require(report['sha256'] == RELEASE and report['complete'] and report['fps'] == fps, 'Decision build')
        require(report['scriptSHA256'] == digest('ridge-choice14.cjs'), 'Decision controller')
        require(len(report['pairs']) == 24 and all(not v['problems'] for v in report['pairs']), 'Pairing')
        require(Counter(r['stop'] for r in report['results']) == {None: 88, 'dead': 4, 'rescue-interrupted': 4}, 'Outcomes')
    kit = read('qa/41d15/kit-choice/after.json')
    require(kit['sha256'] == RELEASE and kit['complete'] and len(kit['results']) == 96, 'Kit build')
    require(kit['scriptSHA256'] == digest('ridge-kit15.cjs'), 'Kit controller')
    require(kit['totals'] == dict(won=90, dead=6, rescued=24, picked=51), 'Kit totals')
    # Only the title in the browser tab changed from the fully exercised local build.
    html = Path('dist/index.html').read_bytes()
    title = '<title>归途 · 北坡封锁线 | P4.1-D1.5-L10</title>'.encode()
    old = '<title>归途 · 北坡封锁线 | P4.1-D1.4 · 负伤行军</title>'.encode()
    require(html.count(title) == 1 and hashlib.sha256(html.replace(title, old)).hexdigest() == ORIGINAL, 'Gameplay delta')
    print('PASS 192 decision runs and 96 supply runs. D1-5 remains open.')


if __name__ == '__main__':
    main()
