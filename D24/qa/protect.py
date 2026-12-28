"""Run the inherited M7.1 checks against a *built*, unchanged D2.4 candidate.

Example from the D24 folder:
    python -B qa/protect.py yard --label rc1
    python -B qa/protect.py river --label rc1 --banks
    python -B qa/protect.py yard --label try1 --only raw suites start art
No rebuild or writes inside M71, game, tests, motion or dist. Disposable copies,
including media, live in ../D24-track. Evidence folders are never overwritten.
"""
import argparse, difflib, hashlib, json, os, pathlib, re, shutil, subprocess, sys, time

if not __debug__:
    raise RuntimeError("Python assertions must stay enabled")
P = pathlib.Path
ROOT = P(__file__).resolve().parents[1]
M = ROOT / "M71"
CASE = "smoke start routes routes-careful pose goods details gaps perch duty lines scene body".split()
FAST = "raw suites inventory art start routes routes-careful core".split()
BANKS = ["raw","suites","art","clearance","core",*CASE,"zones",
         "interaction-0","interaction-1","interaction-2"]
FULL = ["raw", "suites", "inventory", "art", "clearance", "core", *CASE,
        "zones", "inject", "live", "workers", "matrix", "thresholds", "parity",
        "interaction-0", "interaction-1", "interaction-2"]
ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument("kind", choices=["yard","river"])
ap.add_argument("--label", required=True, help="new run name")
ap.add_argument("--only", nargs="+", choices=FULL)
ap.add_argument("--fast", action="store_true", help="smoke pass, no complete certification")
ap.add_argument("--banks", action="store_true", help="D2.4-B inherited mechanisms, no 6-actor assumptions")
args = ap.parse_args()
if not re.fullmatch("[a-zA-Z0-9_-]{1,28}", args.label):
    ap.error("Choose a short alphanumeric label")
if sum(map(bool,[args.only,args.fast,args.banks]))>1 or args.banks and args.kind!="river":
    ap.error("--only, --fast and --banks (river only) are mutually exclusive")
river = args.kind == "river"
plan = args.only or (BANKS if args.banks else FAST if args.fast else FULL)
if river and args.fast:
    plan=[k for k in plan if k!="inventory"]
name = args.label + "-" + args.kind
src = ROOT / "dist" / (args.kind+".html")
stage = ROOT.parent / "D24-track" / name
out = ROOT / "evidence" / "protection" / name
game = stage / "game"
reports = stage / "reports"
sha = lambda b: hashlib.sha256(b).hexdigest()
read = lambda f: json.loads(P(f).read_text(encoding="utf-8-sig"))
write = lambda f,d: P(f).write_text(json.dumps(d, indent=1,ensure_ascii=False), encoding="utf-8")
storage = "animwar.shuangxi.d24." + ("banks.chapter" if river else "yard") + ".D"
other = "animwar.shuangxi.d24." + ("yard" if river else "banks.chapter") + ".D"
candidate = src.read_bytes()
digest = sha(candidate)
if out.exists() or stage.exists():
    raise FileExistsError("Choose a fresh label (existing runs are immutable)")
stage.mkdir(parents=True)
out.mkdir(parents=True)
reports.mkdir()
print(name, digest, flush=True)
for folder in ("game", "tests", "motion"):
    shutil.copytree((ROOT if folder=="motion" else M)/folder, stage/folder,
                    ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
for f in ["A/dist/shuangxi.html", "baseline.json"]:
    (stage/f).parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(M/f,stage/f)
# Both historical tools use fixed filenames. All copies are the same standalone build.
aliases = ["game/dist/shuangxi.html","game/D.html","dist/Anim-War-Motion-AB.html"]
for f in aliases:
    (stage/f).parent.mkdir(parents=True, exist_ok=True)
    (stage/f).write_bytes(candidate)
runlog = {"label":name, "file":"dist/"+src.name, "sha256":digest,
          "node":subprocess.check_output(["node","--version"],text=True).strip(),
          "python":sys.version.split()[0], "expectedKey":storage,
          "full":plan==FULL, "banks":args.banks, "plan":plan, "results":{}, "complete":False}
def log():
    write(out/"summary.json",runlog)

def command(key, cmd, cwd=stage, env=None, diagnostic=False):
    info = {"cwd":cwd.relative_to(stage).as_posix(), "cmd":[str(x).replace(str(stage),"<stage>") for x in cmd]}
    t = time.perf_counter()
    try:
        p = subprocess.run(cmd,cwd=cwd,env=env,capture_output=True,timeout=600)
        data = p.stdout+p.stderr
        rc = p.returncode
    except subprocess.TimeoutExpired as e:
        data = (e.output or b"")+(e.stderr or b"")+b"\nTIMEOUT >600s\n"
        rc = 124
    info.update(seconds=round(time.perf_counter()-t,2),exit=rc)
    if diagnostic:
        info["diagnosticOnly"]=True
    runlog["results"][key]=info
    log()
    (out/(key+".log")).write_bytes(data)
    print(key,rc,info["seconds"],data.decode("utf-8","replace")[:600] if rc else "",flush=True)
    return rc

dompatch=[]
if river:
    # M7's node-only fake document lacks Element.after. Keep the insertions
    # inspectable in the fake document. Real Chrome runs with its native DOM.
    file="game/p3test.cjs"
    f=stage/file
    t=f.read_text(encoding="utf-8")
    n=t.replace("replaceChildren(...a){this.children=a},",
                "after(...a){this.insertedAfter=a},replaceChildren(...a){this.children=a},")
    assert n!=t
    f.write_text(n,encoding="utf-8")
    dompatch.extend(difflib.unified_diff(t.splitlines(True),n.splitlines(True),
                                          fromfile="M71/"+file,tofile="fixture/"+file))
if "raw" in plan:
    # Run untouched M7 fixtures first. Record failures; they do not count as a pass.
    command("raw-world",["node","tests/suites.cjs"],diagnostic=True)
    if (reports/"world.json").exists():
        r=read(reports/"world.json")
        runlog["raw-world"]={k:{"n":v["n"],"bad":v["bad"]} for k,v in r.items()}
        write(out/"raw-world.json",runlog["raw-world"])
        (reports/"world.json").rename(reports/"world-raw.json")
    command("raw-art",["node","audit.cjs","../dist/shuangxi.html","../../reports/raw-art.json"],game/"art",diagnostic=True)

# Change only version contracts in **disposable** fixtures. Emit a complete reviewable diff.
patch = dompatch
def adapt(file,pairs):
    f=stage/file
    text=f.read_text(encoding="utf-8")
    before=text
    for a,b in pairs:
        if a not in text:
            raise ValueError(f"Unrecognized M7 fixture {file}: {a}")
        text=text.replace(a,b)
    if text!=before:
        f.write_text(text,encoding="utf-8")
        patch.extend(difflib.unified_diff(before.splitlines(True),text.splitlines(True),
                                          fromfile="M71/"+file,tofile="fixture/"+file))

extra_keys=[k+s for k in ["animwar.m6.sculta.motion71.D", "animwar.m6.sculta.motion71.review.full.D",
                         "animwar.shuangxi.d24.banks.shore.D","animwar.shuangxi.d24.banks.ford.D",other]
            for s in ["",".0",".1"]]
advance="!t.page&&t.path.at(-1)[2]<-12"
adapt("game/qa/sx/start.cjs",[
    ("const keyList=[","const keyList=["+json.dumps(extra_keys)[1:-1]+","),
    (r"animwar\.m6\.sculta\.motion71\.D",re.escape(storage)),
]+([
    ("nearActionSX()?.[0]==='out'","nearActionSX()?.[0]!=='out'"),
    ("'end with no kill',sxPage==='end'","'continue with no kill',!sxPage"),
] if river else []))
adapt("game/qa/sx/m6-core.cjs",[
    ("SX_KEY.indexOf('yard1b')<0&&SX_KEY.includes('m6')",f"SX_KEY==='{storage}'")
])
adapt("game/art/audit.cjs",[
    ("s.includes(\"SX_KEY='animwar.m6.sculta.\")",
     "s.includes('animwar.shuangxi.d24.')&&!s.includes(\"SX_KEY='animwar.m6.sculta.\")")
])
if river:
    for item in ["routes","routes-careful"]:
        adapt(f"game/qa/sx/{item}.cjs",[("t.page==='end'",advance)])
    adapt("game/art/zones.cjs",[("q.page==='end'",advance.replace("t.page","q.page").replace("t.path","q.path"))])
# Freeze the specific D2.4-A changes; assert everything else in the route
# object, including exact paths, narrative timestamps and all witness events.
reference=read(M/"reports/world.json")
for k in ("routes","routes-careful"):
    for route in reference[k]["data"]:
        if route["name"]=="ditch":
            assert route["at"]=="18:14" and route["path"][-1][2]==13930
            route["at"]="18:11"
            route["path"][-1][2]=13594  # the distant yardExit no longer wakes the ditch
            # Only log after the stabilized camera and world sightline both agree.
            for tick,event,observed in [(5832,"hinge",5910),(6090,"litter",6126)]:
                i=route["history"].index([tick,"witness",event])
                route["history"][i][0]=observed
            i=route["history"].index([10800,"witness","truck"])
            route["history"][i]=[10824,"witness","departure"]  # motion, not an unseen turn
        elif river:
            assert route["page"]=="end" and route["path"][-1][0]=="out"
            route["page"]=""
            route["path"][-1][0]="none"
write(stage/"reference.json",reference)
adapt("tests/suites.cjs",[
    ("t.page==='end'",advance) if river else ("t.page==='end'","t.page==='end'"),
    ("const a=execute(name,baseline);","const a=JSON.parse(read('reference.json'))[name].data;"),
    ("JSON.stringify(signature(a))!==JSON.stringify(signature(r))",
     "JSON.stringify(a)!==JSON.stringify(r)"),
])
if river:
    adapt("tests/gate.py",[
        ("req=read('motion/required.json')","req=read('motion/required.json')\n    for id in ['west24','east24']: req['roles'][id]=['idle','walk','run','turn','watch','fire','notice','contact','search','hurt','down','gone']"),
        ("==6*12125","==8*12125")
    ])
    adapt("tests/inventory.cjs", [
        ("JSON.stringify(required.roles)", "JSON.stringify(k==='B'?{...required.roles,...Object.fromEntries(['east24','west24'].map(id=>[id,['idle','walk','run','turn','watch','fire','notice','contact','search','hurt','down','gone']]))}:required.roles)"),
        ("assert.deepEqual(manifest.raw,manifest.B);", """const {west24,east24,...old}=manifest.B.bindings;
assert.ok(west24>0 && east24===west24);
assert.deepEqual(manifest.raw,{...manifest.B,bindings:old});""")
    ])
adapt("tests/parity.cjs",[
    ("const paths={raw:'raw'", "const paths={raw:'B'"),
    ("const d = freshSX();","const d = freshSX(); d.run24='fixture-'+title;"),
    ("assert.notEqual(original.namespace,completed['AB-A'].namespace,'review must use isolated saves');",
     "assert.equal(original.namespace,'"+storage+"');"),
    ("assert.notEqual(original.namespace,completed.B.namespace,'standalone must use isolated saves');",
     "assert.ok(Object.values(completed).every(v=>v.namespace===original.namespace));"),
]+([("sxPage==='end' && sx.bag.road,'evacuated with road sheet'",
     "!sxPage && sx.bag.road,'continued with road sheet'")] if river else []))
(out/"fixtures.diff").write_text("".join(patch),encoding="utf-8")

for key in plan:
    if key=="raw":
        continue
    if key in CASE:
        a=["node",f"qa/sx/{key}.cjs"]
        if key.startswith("routes"):
            a.append("D")
        if key=="scene":
            a.append(str(stage/"A/dist/shuangxi.html"))
        command(key,a,game)
    elif key=="core":
        command(key,["node","qa/sx/m6-core.cjs","dist/shuangxi.html","../reports/core.json"],game)
    elif key.startswith("interaction-"):
        command(key,["node","qa/sx/m6-motion.cjs","dist/shuangxi.html","--stance="+key[-1],"--video"],
                game,dict(os.environ,MOTION_OUTPUT=str(reports/"interaction")))
    elif key=="art":
        command(key,["node","audit.cjs","../dist/shuangxi.html","../../reports/art.json"],game/"art")
    elif key=="zones":
        command(key,["node","zones.cjs","../dist/shuangxi.html","../../reports/zones"],game/"art")
    elif key=="clearance":
        command(key,["node","clearance.cjs","dist","../../reports/geometry.json"],game/"art")
    elif key=="matrix":
        command(key,["node","tests/run.cjs","B"])
    elif key=="thresholds":
        command(key,[sys.executable,"-B","-c","import sys;sys.path.insert(0,'tests');import gate;r=gate.validate('B');print(r['frames']);assert r['sha256']=='"+digest+"'"])
    else:
        command(key,["node",f"tests/{key}.cjs"])
for f in aliases:
    assert sha((stage/f).read_bytes())==digest,f
runlog["sourceUnchangedSinceStart"]=sha(src.read_bytes())==digest
runlog["complete"]=True
runlog["failures"]=[k for k,v in runlog["results"].items() if v["exit"] and not v.get("diagnosticOnly")]
log()
print("Failures on candidate contracts:",runlog["failures"],flush=True)
sys.exit(int(bool(runlog["failures"])))
