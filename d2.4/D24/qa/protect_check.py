"""Independently verify protection outputs; only write a certificate after all pass.
Usage: python -B qa/protect_check.py final-yard
"""
import sys,json,pathlib,hashlib,re
P=pathlib.Path
root=P(__file__).resolve().parents[1]
if not __debug__:raise RuntimeError("Python assertions must stay enabled")
if len(sys.argv)!=2 or not re.fullmatch(r'[\w-]+-(yard|river)',sys.argv[1]):
    raise SystemExit("Expected run folder name, e.g. final-yard")
run=sys.argv[1]
out=root/"evidence"/"protection"/run
stage=root.parent/"D24-track"/run
river=run.endswith("-river")
source=root/"dist"/("river.html" if river else "yard.html")
def read(p):
    return json.loads((stage/p).read_bytes())
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
meta=read(out/"summary.json")
digest=meta["sha256"]
assert meta["complete"] and not meta["failures"],meta.get("failures")
assert meta["full"] or river and meta.get("banks"),"Requires a complete protection run"
for p in ["game/dist/shuangxi.html","game/D.html","dist/Anim-War-Motion-AB.html"]:
    assert sha(stage/p)==digest
def report(path,key="sha256"):
    v=read(path)
    if key:assert v[key]==digest,path
    for field in ("errors","pageErrors","failures"):
        assert not v.get(field),(path,field,v.get(field))
    return v
cert={"candidate":meta["file"],"sha256":digest,"scope":"banks" if river else "yard",
      "atVerificationMatchesDist":sha(source)==digest,
      "executions":{k:v["exit"] for k,v in meta["results"].items() if not v.get("diagnosticOnly")}}
assert not any(cert["executions"].values())
world=read("reports/world.json")
raw=read("reports/world-raw.json")
reference=read("reference.json")
assert set(raw)==set(world)==set(reference)
assert all(x["n"]==reference[k]["n"] and x["n"]>0 and not x["bad"] for k,x in world.items())
assert raw["m6-core"]["bad"]==[{"name":"save namespace","pass":False}]
assert "AssertionError [ERR_ASSERTION]: private storage" in (out/"raw-art.log").read_text(encoding="utf8")
for k,r in raw.items():
    if k not in ["m6-core","routes","routes-careful","start"]:assert not r["bad"],k
assert raw["start"]["bad"]==(["west road all the way to fence","east edge","end with no kill"] if river else [])
for k in ["routes","routes-careful"]:
    assert raw[k]["bad"]==(["ending","route trace changed"] if river else ["route trace changed"])
cert["nodeChecks"]={k:v["n"] for k,v in world.items()}
cert["orchard"]=next(v["data"] for v in world["details"]["data"] if v["key"].startswith("orchard spring arm"))
assert .1<cert["orchard"][-1]<4.9
for k,file in (("routes","routes-D.json"),("routes-careful","careful-D.json")):
    v=report("game/"+file,"sha")
    assert len(v["trials"])==5
    assert v["trials"]==raw[k]["data"]==world[k]["data"]==reference[k]["data"],k
    assert all(not p["trouble"] and p["hp"]==52 and p["ammo"]==4 for p in v["trials"])
cert["routes"]={k:world[k]["data"] for k in ("routes","routes-careful")}
qa="game/qa/sx/"
start=report(qa+"start.json")
assert len(start["tests"])>=26 and all(start["tests"].values())
for path in ("pose","lines","duty"):report(qa+path+".json")
assert len(report(qa+"details.json","sha")["checks"])==21
assert len(report("supply/goods-D.json")["tests"])==23
assert len(report("perch/perch.json","sha")["checks"])==23
assert len(report("gaps/gaps.json")["cases"])==6
assert report(qa+"scene.json",None)["evidence"][-1]["hash"]==digest
body=report(qa+"body/key.json","candidate")
assert {c["name"] for c in body["clips"]}=={"stable","cold","pain","fatigue","motion"}
for c in body["clips"]:
    assert sha(stage/qa/"body"/(c["key"]+".mp4"))==c["sha256"]
cert.update(browser=body["browser"],startChecks=len(start["tests"]),
            coreChecks=len(report("reports/core.json","sha")["checks"]),
            bodyFrames=sum(c["frames"] for c in body["clips"]))
assert cert["coreChecks"]==61 and cert["bodyFrames"]==612
art=read("reports/art.json")
assert art["page"]["sha256"]==digest and len(art["ok"])==20
geometry=report("reports/geometry.json",None)
assert geometry["count"]==len(geometry["cases"])==615
zones=read("reports/zones/zones.json")
assert len(zones)==5 and all(not z["errors"] and z["sha"]==digest for z in zones)
cert.update(art=art["ok"],geometryRays=geometry["count"],zones=[z["name"] for z in zones])
cert["interactions"]=[]
for i,f in enumerate(("","crouch","prone")):
    path=P("reports/interaction")/f
    m=report(path/"motion.json","html")
    assert m["stance"]==i and m["video"] and (stage/path/"motions.mp4").stat().st_size>0
    assert len(m["trials"])==9 and all(all(t["checks"].values()) for t in m["trials"])
    cert["interactions"].append({"stance":i,"checks":sum(len(t["checks"]) for t in m["trials"]),
        "frames":sum(len(t.get("frames",[])) for t in m["trials"])})
if meta["full"]:
    b=report("reports/B.json")
    cert.update(matrixFrames=b["frames"],groups=b["groups"],actors=b["roles"],failures=b["failed"],
                transitions=sum(x["ordered"] for x in b["matrix"].values()),
                loops=sum(x["loops"] for x in b["matrix"].values()),
                motionAsserts=sum(len(v) for v in b["checks"].values()))
    assert b["frames"]>=159807 and not b["failed"] and not b["faults"]
    inject=read("reports/injections.json")
    assert inject["seen"]==inject["expected"] and len(set(inject["seen"]))>=13
    cert["detectedFaults"]=inject["seen"]
    workers=report("reports/workers.json")
    assert workers["frames"]>=177408 and not workers["failed"] and not workers["faults"]
    cert["workers"]={k:workers[k] for k in ("frames","switches","failed")}
    cert["workers"]["liveShots"]=len(workers["liveShots"])
    live=report("reports/live.json","sha")
    cert["live"]={"hz":[v["hz"] for v in live["B"]["results"]],"clips":len(live["B"]["clips"])}
    parity=read("reports/parity.json")
    assert parity["ok"] and parity["firstDifference"] is None
    assert parity["builds"]["B"]["sha256"]==parity["builds"]["AB"]["sha256"]==digest
    assert len(parity["versions"])==5 and len({v["traceSha256"] for v in parity["versions"].values()})==1
    cert["withinCandidateParity"]={"matchedSamples":parity["matchedSamples"],"versions":parity["versions"],
        "switches":len(parity["switches"]),"pistol":len(parity["pistol"])}
with (out/"verified.json").open("x",encoding="utf8") as fp:
    json.dump(cert,fp,indent=1,ensure_ascii=False)
print("PASS",run,digest, "node",sum(cert["nodeChecks"].values()),"commands",len(cert["executions"]),
      "orchard",cert["orchard"][-1],"current",cert["atVerificationMatchesDist"])
