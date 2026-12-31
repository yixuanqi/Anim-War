"""Local snapshots of pending files and uncatalogued legacy QA outputs.

This tool never deletes inputs. Restore into a new recovery directory only.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import stat
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
TYPES = ("Quality/evidence/", "Quality/logs/", "GameChecker/reports/")
def require(ok, why):
    if not ok: raise RuntimeError(why)
def git(*args):
    return subprocess.check_output(["git","--no-optional-locks",*args],cwd=ROOT)
def paths(*args):
    return {x.decode() for x in git(args[0],"-z",*args[1:]).split(b"\0") if x}
def sha(data): return hashlib.sha256(data).hexdigest()
def safe(base, rel):
    parts=PurePosixPath(rel).parts
    require(parts and "/".join(parts)==rel and not PurePosixPath(rel).is_absolute() and
            all(x.casefold() not in ("..",".",".git","m8") and not x.endswith((" ",".")) and
                ":" not in x and "\\" not in x for x in parts),rel)
    p=base
    for item in parts:
        p=p/item
        try: info=p.lstat()
        except FileNotFoundError: continue
        require(not stat.S_ISLNK(info.st_mode) and not (getattr(info,"st_file_attributes",0)&1024), "link "+str(p))
    return p
def write(p,obj):
    with p.open("x",encoding="utf8",newline="\n") as f:
        json.dump(obj,f,ensure_ascii=False,separators=(",",":"))
        f.write("\n")
def snapshot(base):
    require(not git("diff","--cached","--name-only"),"staged changes")
    modified=paths("diff","--name-only","--no-renames")
    names=paths("ls-files","--others","--exclude-standard")
    ignored=paths("ls-files","--others","--ignored","--exclude-standard","--",*TYPES,"GameChecker/v2/","GameChecker/v21/")
    pending=sorted(names|modified|ignored)
    require(pending,"nothing to snapshot")
    require(all(safe(ROOT,n).is_file() for n in pending),"missing or non-file input")
    base.mkdir(parents=True,exist_ok=False)
    raw=base/"store.zip"
    write(base/"before.json",{"head":git("rev-parse","HEAD").decode().strip(),"untracked":sorted(names),"tracked":sorted(modified),"ignored":sorted(ignored)})
    index={}; seen=set()
    with zipfile.ZipFile(raw,"x",allowZip64=True,compression=zipfile.ZIP_DEFLATED,compresslevel=1) as z:
        for i,rel in enumerate(pending):
            p=safe(ROOT,rel); data=p.read_bytes(); h=sha(data)
            if h not in seen:
                already=p.suffix.lower() in {".mp4",".jpg",".png",".zip",".gz",".webp"}
                z.writestr(h,data,compress_type=zipfile.ZIP_STORED if already else zipfile.ZIP_DEFLATED)
                seen.add(h)
            index[rel]=[h,len(data)]
            if i%5000==0: print("archive",i,len(seen),flush=True)
    write(base/"index.json",index)
    verify(base,index)
    write(base/"receipt.json",{"index":sha((base/"index.json").read_bytes()),"original":sum(v[1] for v in index.values()),"files":len(index),"objects":len(seen),"stored":raw.stat().st_size})
    print((base/"receipt.json").read_text())
def read(base):
    data=(base/"index.json").read_bytes()
    require(sha(data)==json.loads((base/"receipt.json").read_bytes())["index"],"index changed")
    return json.loads(data)
def verify(base,index):
    objects={v[0]:v[1] for v in index.values()}
    with zipfile.ZipFile(base/"store.zip") as z:
        require(len(z.infolist())==len(objects) and set(z.namelist())==objects.keys(),"invalid object set")
        for i,(h,size) in enumerate(objects.items()):
            data=z.read(h)
            require(len(data)==size and sha(data)==h,h)
            if i%5000==0: print("verify",i,flush=True)
def restore(base,index,match,dest):
    require(match and ".." not in match,"specify relative path prefix")
    match=match.rstrip("/")
    require(match and not match.startswith("/"),"empty or absolute prefix")
    chosen=[n for n in index if n==match or n.startswith(match+"/")]
    require(chosen,"no matching entry")
    dest=Path(os.path.abspath(dest))
    require(ROOT not in dest.parents or ROOT/".m9-work" in dest.parents,"recover outside project or under .m9-work")
    for p in reversed([dest,*dest.parents]):
        require(not p.is_symlink() and (not p.exists() or not (getattr(p.lstat(),"st_file_attributes",0)&1024)),str(p))
    require(not dest.exists(),"use a fresh recovery directory")
    dest.mkdir(parents=True)
    with zipfile.ZipFile(base/"store.zip") as z:
        for n in chosen:
            p=safe(dest,n);data=z.read(index[n][0]);require(sha(data)==index[n][0],n)
            p.parent.mkdir(parents=True,exist_ok=True)
            with p.open("xb") as f: f.write(data)
    print("recovered",len(chosen))
def main():
    a=argparse.ArgumentParser()
    a.add_argument("command",choices=["snapshot","verify","restore"])
    a.add_argument("--label",default="git0-59a3e55")
    a.add_argument("--prefix"); a.add_argument("--dest",type=Path)
    opts=a.parse_args()
    require(re.fullmatch("[A-Za-z0-9_-]+",opts.label),"invalid label")
    base=safe(ROOT,".artifacts-local/archives/"+opts.label)
    if opts.command=="snapshot":
        require(opts.label!="git0-59a3e55","specify a fresh --label for this snapshot")
        snapshot(base)
    elif opts.command=="verify":verify(base,read(base))
    else:
        require(opts.dest is not None,"missing --dest")
        restore(base,read(base),opts.prefix,opts.dest)
if __name__=="__main__":main()
