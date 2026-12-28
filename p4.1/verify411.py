"""Rebuild and test P4.1-D1.5 in place. Run in a disposable working copy.
Python 3.9+ and Node 20+. --check only checks evidence already on disk.
"""
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
Q = ROOT / "qa" / "411"
Q.mkdir(parents=True, exist_ok=True)
REFERENCE = "8e9d89d1b196c00ab1c69a40d66c5d61d3e6a7d6db504fa7d7bf7e03560dfdfe"
WORKERS = os.getenv("RIDGE_WORKERS", "6")

def require(condition, description):
    if not condition:
        raise RuntimeError(description)

def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def read(path):
    return json.loads(Path(path).read_text(encoding="utf8"))

def execute(*cmd):
    print(">", *cmd, flush=True)
    subprocess.run(list(cmd), check=True)

def refresh():
    flags = ["--release", "--file=dist/index.html"]
    execute(sys.executable, "-B", "build3.py")
    execute(sys.executable, "-B", "verify41.py")
    execute("node", "ridge-keys.cjs")
    execute("node", "ridge-wound.cjs", *flags)
    execute("node", "ridge-wound.cjs", *flags, "--mobile", "--fps=30")
    execute("node", "ridge-aid.cjs")
    execute("node", "ridge-aidroute.cjs", *flags)
    execute("node", "ridge-holdout.cjs", "--old=baseline/P4.1-C.html", "--workers="+WORKERS)
    for label, extra in (("pace", []), ("pace-shelf", ["--phases=0", "--shelf=0,4,8,12,16,20,24"])):
        execute("node", "ridge-matrix.cjs", *flags, "--modes=C", "--hp=34", "--pace",
                "--workers="+WORKERS, "--out=qa/411/"+label+".json", *extra)

def audit():
    sha = digest("dist/index.html")
    require(read("dist/ridge-build.json")["sha256"] == sha, "HTML and build manifest disagree")
    require(digest("baseline/P4.1-C.html") == REFERENCE, "Released baseline changed")
    suite = {}
    cases = {"41": {"ridge-matrix":216, "ridge-six-rifles":72, "ridge-matrix-detour":72,
                    "ridge-matrix-shelf":14, "ridge-dress":12, "ridge-matrix-left":24,
                    "ridge-keys":18, "ridge-guards":4},
             "411": {"aid":4, "wound":4, "aidroute":18, "holdout":144, "pace":36, "pace-shelf":14}}
    for folder, entries in cases.items():
        for key, size in entries.items():
            r = read(Path("qa") / folder / (key+".json"))
            expect = {"C":REFERENCE, "D1.5":sha} if key=="holdout" else sha
            require(r["sha256"] == expect and len(r["results"])==size, key+" count or build mismatch")
            if isinstance(r.get("summary"), dict):
                require(not r["summary"]["divergentOutcomes"], key+" FPS-dependent outcome")
                require(all(x["status"] in ("won","captured","dead") for x in r["results"]),key+" incomplete")
                require(all(not x["otherAbruptLoss"] for x in r["results"]),key+" unexplained HP loss")
            suite[key] = r
    geo, spot = read("qa/41/ridge-geometry.json"), read("qa/41/ridge-overlook.json")
    require(not geo["errors"] and geo["gameSourceSha256"] == spot["gameSourceSha256"]
            and spot["htmlSha256"] == sha, "geometry or sight evidence mismatch")
    require(all(x["fpsDifferences"]==0 for x in suite["holdout"]["summary"]), "holdout changed with FPS")
    require(all(x["end"]["status"]=="won" for x in suite["aidroute"]["results"]), "no extraction")
    for case in suite["wound"]["results"]:
        require(5.95<=case["warning"]<=6.2 and 9.95<=case["bleed"]<=10.2, "sprint warning window")
    c = [r for r in suite["ridge-matrix"]["results"] if r["mode"]=="C"]
    require(len(c)==72 and all(any(x["status"]=="won" and x["route"]==way and x["hp"]==hp
            for x in c) for way in ("road","west","drain") for hp in (34,72)), "route is blocked")
    print("PASS mechanics and evidence", sha)
    print("640 route runs include 72 old-build controls. Balance, performance and player value need separate review.")

if __name__ == "__main__":
    require(sys.flags.optimize == 0, "Do not run QA with Python optimization")
    require(sys.argv[1:] in ([], ["--check"]), "Usage: python verify411.py [--check]")
    require(digest("baseline/P4.1-C.html")==REFERENCE, "Reference missing or unexpected")
    if not sys.argv[1:]:
        refresh()
    audit()
