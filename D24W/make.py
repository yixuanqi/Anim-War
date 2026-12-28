"""Make an isolated, reproducible wolf/terrain candidate over the frozen TPS sources."""
import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
BASE = HERE.parent / 'D24TPS'


def stage(qa=False, root=None):
    work = HERE.parent / '.m9-work'
    work.mkdir(exist_ok=True)
    if root is None:
        root = Path(tempfile.mkdtemp(prefix='wolf-', dir=work))
    dest = root / 'D24W'
    # Use intact base assets and the original build entry. Only these sources differ.
    for folder in ['game', 'motion', 'review'] + (['qa', 'tests', 'design', 'M71'] if qa else []):
        shutil.copytree(BASE / folder, dest / folder, ignore=shutil.ignore_patterns('__pycache__', '*.pyc'))
    for folder in ['game', 'motion']:
        shutil.copytree(HERE / folder, dest / folder, dirs_exist_ok=True)
    for name in ['make.py', 'baseline.json']:
        shutil.copyfile(BASE / name, dest / name)
    if qa:
        for f in ('keys.txt', 'build.txt'):
            p = Path('D24C/evidence/blind/F04') / f
            (root / p).parent.mkdir(exist_ok=True, parents=True)
            shutil.copyfile(HERE.parent / p, root / p)
    subprocess.run([sys.executable, '-B', '-X', 'utf8', 'make.py'], cwd=dest, check=True)
    return dest


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--qa', action='store_true', help='keep an isolated workspace for the original regression suite')
    args = parser.parse_args()
    if args.qa:
        print(stage(True))
    else:
        sys.path.insert(0, str(HERE))
        import compare
        work=HERE.parent / '.m9-work'
        work.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=work) as tmp:
            compare.build(stage(root=Path(tmp)))
