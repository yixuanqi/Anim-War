"""Run the source and self-contained release tests without external packages."""
import argparse
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from build3 import build


ROOT = Path(__file__).resolve().parent


def run(args):
    return subprocess.run(
        ['node', *args], cwd=ROOT, stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT, encoding='utf-8', errors='replace'
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--jobs', type=int, default=3)
    parser.add_argument('--source', action='store_true', help='Check sources without building')
    options = parser.parse_args()
    if options.jobs < 1:
        parser.error('--jobs must be positive')
    scripts = sorted(p.name for p in ROOT.glob('*test.cjs'))
    tasks = [[name, '--source', '--mobile', '--fps=8'] for name in scripts]
    tasks += [
        ['p3test.cjs', '--source', '--legacy', '--fps=30'],
        ['field31test.cjs', '--source', '--mobile', '--fps=8', '--surrender'],
        ['escape-test.cjs', '--source', '--fps=60'],
        ['mouse-test.cjs', '--source', '--fps=60']
    ]
    if not options.source:
        build()
        subprocess.run(['node', 'p3-release.cjs', 'dist/index.html'], cwd=ROOT, check=True)
        tasks += [[name, '--release', '--file=dist/index.html', '--fps=15'] for name in scripts]
    failed = []
    with ThreadPoolExecutor(max_workers=options.jobs) as pool:
        jobs = {pool.submit(run, task): task for task in tasks}
        for job in as_completed(jobs):
            result = job.result()
            command = ' '.join(jobs[job])
            if result.returncode:
                failed.append(command)
            print(('FAIL ' if result.returncode else 'OK ') + command, flush=True)
            print(result.stdout.rstrip(), flush=True)
    print('PASS', len(tasks) - len(failed), '/', len(tasks), flush=True)
    if failed:
        raise SystemExit('\n'.join(failed))


if __name__ == '__main__':
    main()
