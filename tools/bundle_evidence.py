"""Deterministic release bundles from explicit, reviewed path lists. New destination only."""
import argparse
import json
from pathlib import Path
import sys
import zipfile

sys.path.insert(0,str(Path(__file__).resolve().parent))
from git_delivery import ROOT, PAYLOAD, allowed, need, target, sha, paths

LIMIT=45*1024*1024
def build(groups,dest):
    need(not dest.exists(),'new bundle directory required')
    dest.mkdir(parents=True)
    tracked=paths('ls-files','--cached')
    used=set()
    catalog=[]
    for kind,group in groups.items():
        archive=None
        try:
            for name in sorted(group):
                need(allowed(name) and name.startswith(PAYLOAD) and name not in tracked,name)
                need(name.casefold() not in used,'duplicate: '+name)
                used.add(name.casefold())
                data=target(ROOT,name).read_bytes()
                h=sha(data)
                if not archive or (h not in seen and archive.fp.tell()+len(data)>LIMIT):
                    if archive:archive.close()
                    bundle=kind+'-'+str(len(catalog)+1).zfill(2)+'.zip'
                    archive=zipfile.ZipFile(dest/bundle,'x')
                    seen=set()
                    record={'file':bundle,'entries':{}}
                    catalog.append(record)
                if h not in seen:
                    obj=zipfile.ZipInfo(h,(1980,1,1,0,0,0))
                    obj.create_system=0
                    raw=name.endswith(('.mp4','.jpg','.gz','.png','.zip'))
                    archive.writestr(obj,data,compress_type=zipfile.ZIP_STORED if raw else zipfile.ZIP_DEFLATED,compresslevel=1)
                    seen.add(h)
                record['entries'][name]=h
        finally:
            if archive: archive.close()
    for item in catalog:
        pack=dest/item['file']
        item['sha256']=sha(pack.read_bytes())
        with zipfile.ZipFile(pack) as z:
            for h in set(item['entries'].values()):
                need(sha(z.read(h))==h,h)
        print(pack.name,len(item['entries']),pack.stat().st_size,flush=True)
    with (dest/'catalog.json').open('x',encoding='utf8',newline='\n') as f:
        json.dump({'format':1,'archives':catalog},f,ensure_ascii=False,indent=1)
        f.write('\n')

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--legacy-list',type=Path,required=True)
    p.add_argument('--dest',type=Path,required=True)
    args=p.parse_args()
    groups={}
    for release in ['v2','v21']:
        top='GameChecker/'+release+'/'
        inventory=json.loads((ROOT/top/'results/delivery.json').read_bytes())
        names=set(inventory['files'])
        visible=paths('ls-files','--cached','--others','--exclude-standard','--',top)
        for n,h in inventory['files'].items():
            need(n.startswith(top) and sha(target(ROOT,n).read_bytes())==h,n)
        # Do not hide source files behind an ignore pattern or binary archive.
        groups[release]=names-visible
        need(not any(n.endswith(('.cjs','.md','.js','.py')) for n in groups[release]),'ignored checker source')
    groups['legacy']={s for s in args.legacy_list.read_text('utf-8-sig').splitlines() if s.strip()}
    need(groups['legacy'] and all(s.startswith(PAYLOAD[2:]) for s in groups['legacy']),'legacy path set')
    build(groups,args.dest)

if __name__=='__main__': main()
