"""Build and verify an isolated Git-tree projection, with explicit test bundles.

No working-tree staging, no git clean. export uses a private temporary Git
repository's index and object store with read access to the original blobs.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
from concurrent.futures import ThreadPoolExecutor
import re
import stat
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
BASE = Path('Quality/baselines')
PLAN = Path('tools/delivery.files')
CACHE = ('GameChecker/reports/', 'Quality/logs/', 'Quality/evidence/')
PAYLOAD = ('GameChecker/v2/', 'GameChecker/v21/', *CACHE)

def need(ok, message):
    if not ok:
        raise ValueError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def allowed(name):
    parts=PurePosixPath(name).parts
    return (parts and '/'.join(parts)==name and not name.startswith('/')
            and not any(x in ('.','..') or x.lower() in ('.git','m8') or
                        x.endswith((' ','.')) or any(c in x for c in '\\:\r\n') for x in parts))

def physical(path):
    try: info=path.lstat()
    except FileNotFoundError: return
    need(not stat.S_ISLNK(info.st_mode) and not (getattr(info,'st_file_attributes',0)&1024),f'link: {path}')

def target(root,name):
    need(allowed(name),name)
    p=root
    for part in name.split('/'):
        p=p/part
        physical(p)
    return p

def read(path):
    return json.loads(path.read_bytes())

def git(*args,env=None,data=None):
    return subprocess.check_output(['git','--no-optional-locks','-c','core.longpaths=true',*args],
                                   cwd=ROOT,env=env,input=data)

def paths(*args,env=None):
    return {s.decode() for s in git(args[0],'-z',*args[1:],env=env).split(b'\0') if s}

def intended():
    files={x.strip() for x in (ROOT/PLAN).read_text('utf8').splitlines() if x.strip() and not x.startswith('#')}
    for rel in files:
        need(not rel.startswith((*CACHE,'.artifacts-local/','.m9-work/')),rel)
        need(target(ROOT,rel).is_file(),'missing delivery file: '+rel)
    return files

def catalog(root):
    desc=read(target(root,(BASE/'catalog.json').as_posix()))
    need(desc['format']==1,'catalog version')
    dest=set()
    for item in desc['archives']:
        need(re.fullmatch(r'[a-z0-9-]+\.zip',item['file']),item['file'])
        path=target(root,(BASE/item['file']).as_posix())
        need(sha(path.read_bytes())==item['sha256'],'modified bundle: '+str(path))
        for n,h in item['entries'].items():
            need(allowed(n) and n.startswith(PAYLOAD) and n.casefold() not in dest,n)
            need(re.fullmatch('[0-9a-f]{64}',h),n)
            dest.add(n.casefold())
    return desc

def hydrate(root,check_only=False):
    # Resolve all existing conflicts before creating anything. Never overwrite.
    cat=catalog(root)
    pending=[];existing=[]
    count=0
    for item in cat['archives']:
        for name,h in item['entries'].items():
            dst=target(root,name);count+=1
            if dst.exists():
                need(dst.is_file() and dst.stat().st_nlink==1,'not regular: '+name)
                existing.append((name,dst,h))
            else:
                need(not check_only,'missing: '+name)
                pending.append((item['file'],name,h))
    def compare(item):
        name,dst,h=item
        need(sha(dst.read_bytes())==h,'conflict: '+name)
    def expand(group):
        bundle,entries=group
        with zipfile.ZipFile(root/BASE/bundle) as arc:
            for _,name,h in entries:
                dst=target(root,name)
                data=arc.read(h)
                need(sha(data)==h,'archive content mismatch: '+name)
                dst.parent.mkdir(parents=True,exist_ok=True)
                with dst.open('xb') as f:f.write(data)
    from itertools import groupby
    with ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(compare,existing))
        batches=[(k,list(g)) for k,g in groupby(pending,lambda e:e[0])]
        list(pool.map(expand,batches))
    print('Evidence',count,'verified,',len(pending),'restored',flush=True)
    return count

def gitset():
    tracked=paths('ls-files','--cached')
    untracked=paths('ls-files','--others','--exclude-standard')
    return tracked,untracked

def projection(dest,temporary):
    plan=intended()
    tracked,untracked=gitset()
    unexpected=untracked-plan
    need(not unexpected,'undeclared paths (review before export): '+str(sorted(unexpected)[:8]))
    need(not plan-tracked-untracked,'hidden delivery files: '+str(sorted(plan-tracked-untracked)[:8]))
    head=git('rev-parse','HEAD').decode().strip()
    original=Path(git('rev-parse','--path-format=absolute','--git-path','objects').decode().strip())
    private=temporary/'git'
    env={k:v for k,v in os.environ.items() if not k.startswith('GIT_')}
    git('init','--quiet','--bare',str(private),env=env)
    env.update(GIT_DIR=str(private),GIT_WORK_TREE=str(ROOT),
               GIT_INDEX_FILE=str(temporary/'index'),GIT_OBJECT_DIRECTORY=str(private/'objects'),
               GIT_ALTERNATE_OBJECT_DIRECTORIES=str(original),GIT_LITERAL_PATHSPECS='1',
               GIT_OPTIONAL_LOCKS='0')
    git('read-tree',head,env=env)
    changed=paths('diff','--name-only','--no-renames','HEAD')
    partial=paths('diff','--cached','--name-only','--no-renames') & (paths('diff','--name-only','--no-renames')|untracked)
    need(not partial,'partially staged paths: '+str(sorted(partial)[:8]))
    need(not {x for x in changed if x.startswith(CACHE)},'tracked legacy QA files changed')
    wanted=untracked|changed
    need(not paths('ls-files','--unmerged'),'unmerged entries')
    for rel in wanted:
        need(allowed(rel) and not rel.startswith(('.artifacts-local/','.m9-work/')),rel)
        target(ROOT,rel)
    if wanted:
        git('-c','core.autocrlf=false','-c','core.looseCompression=0','add','--all','--pathspec-from-file=-','--pathspec-file-nul',
            env=env,data=b''.join(os.fsencode(n)+b'\0' for n in sorted(wanted)))
    files=paths('ls-files','--cached',env=env)
    need(plan<=files,'projection missing files')
    need(not files.intersection({p for e in catalog(ROOT)['archives'] for p in e['entries']}),'duplicate loose evidence in git tree')
    tree=git('write-tree',env=env).decode().strip()
    if dest:
        dest.mkdir(parents=True,exist_ok=False)
        print('Export',tree,len(files),'files',flush=True)
        git('-c','checkout.workers=6','checkout-index','--all','--prefix='+dest.as_posix()+'/',env=env)
    info={'head':head,'tree':tree,'gitFiles':len(files),'pending':len(wanted)}
    print(json.dumps(info),flush=True)
    return info

def export(dest):
    if dest:
        need(dest.is_absolute(),'--dest must be absolute')
        dest=Path(os.path.abspath(dest))
        for parent in reversed([dest,*dest.parents]): physical(parent)
        need(not dest.exists(),'use a fresh directory')
        need(ROOT not in dest.parents or ROOT/'.m9-work' in dest.parents,'export only outside project or under .m9-work')
    work=ROOT/'.m9-work';physical(work);work.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=work,prefix='projection-') as tmp:
        info=projection(dest,Path(tmp))
    if dest:
        hydrate(dest)
    return info

def audit():
    tracked,untracked=gitset()
    plan=intended()
    cat=catalog(ROOT)
    generated={n for e in cat['archives'] for n in e['entries']}
    unexpected=untracked-plan
    # An ignored path is not a safety check. Flag dirty runs and hand-written
    # files even when Git status would hide them.
    loose=paths('ls-files','--others','--ignored','--exclude-standard','--',*PAYLOAD)-generated
    print('tracked',len(tracked),'pending',len(untracked),'unexpected',len(unexpected),
          'uncatalogued ignored outputs',len(loose))
    need(not unexpected,'unexpected untracked: '+str(sorted(unexpected)[:12]))
    need(not loose,'inspect outputs: '+str(sorted(loose)[:12]))
    need(not plan-tracked-untracked,'hidden delivery files')
    need(not tracked.intersection(generated),'duplicate tracked output')
    need(not {x for x in paths('diff','--name-only','--no-renames','HEAD') if x.startswith(CACHE)},'tracked legacy QA files changed')
    hydrate(ROOT,True)

def main():
    p=argparse.ArgumentParser()
    p.add_argument('action',choices=['export','tree','hydrate','check'])
    p.add_argument('--dest',type=Path)
    args=p.parse_args()
    if args.action=='export':
        need(args.dest is not None,'--dest required')
        export(args.dest)
    elif args.action=='tree': export(None)
    elif args.action=='hydrate': hydrate(ROOT)
    else:audit()

if __name__=='__main__':main()
