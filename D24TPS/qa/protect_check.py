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
assert meta["sourceUnchangedSinceStart"] and cert["atVerificationMatchesDist"],"Rerun against current candidate"
assert meta["expectedKey"]==("animwar.shuangxi.d24.tps.banks.chapter.D" if river else "animwar.shuangxi.d24.yard.D")
assert set(cert["executions"])==set(meta["plan"])-{"raw"}
if meta["full"]:assert len(cert["executions"])==28
assert all(meta["results"][key]["exit"]==1 for key in ("raw-art","raw-world"))
world=read("reports/world.json")
raw=read("reports/world-raw.json")
reference=read("reference.json")
assert set(raw)==set(world)==set(reference)
assert all(x["n"]==reference[k]["n"] and x["n"]>0 and not x["bad"] for k,x in world.items())
assert all(raw[k]["n"]==v["n"] for k,v in world.items())
assert raw["m6-core"]["bad"]==[{"name":k,"pass":False} for k in
                              (["save namespace","departed"] if river else ["save namespace"])]
assert "AssertionError [ERR_ASSERTION]: private storage" in (out/"raw-art.log").read_text(encoding="utf8")
exceptions={"m6-core","routes","routes-careful","start"}
if river:
    # M7 removed the vehicle and both riders upon yardExit. Raw failures may
    # only be the eight passenger checks and the three prone vantage points.
    exceptions.update({"duty","perch"})
    policies=("normalSpeed","oneWait","segmented","resume")
    journeys=[s+"/"+p for s in ("normal","delayed","noDriver") for p in policies]
    assert [e["key"] for e in raw["duty"]["bad"]]==[
        j+" vehicle cannot leave early or without driver" for j in journeys[:8]]
    assert raw["perch"]["bad"]==[{"name":spot+" prone through departure","ok":False,"info":[]}
                                  for spot in ("west","middle","east")]
    assert raw["duty"]["data"]["scenarios"]==world["duty"]["data"]["scenarios"]
    for failure in raw["duty"]["bad"]:
        assert [e[2] for e in failure["evidence"] if e[1]=="yardExit"]==[["driver","oak"]]
for k,r in raw.items():
    if k not in exceptions:assert not r["bad"],k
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
scene=report(qa+"scene.json",None)["evidence"][-1]
assert scene["hash"]==digest
if river:
    roster={"guard","driver","man","oak","clerk","patient","west24","east24","check24","receive24","north24","relay24"}
    assert scene["marks"][-1]["tick"]==11340 and scene["marks"][-1]["through"]
    assert scene["marks"][-1]["truck"]=="approach"
    cert["convoy"]={}
    for engine,data in (("node",raw["duty"]["data"]),("chrome",report(qa+"duty.json"))):
        assert [s["id"] for s in data["scenarios"]]==journeys
        for s in data["scenarios"]:
            kind=s["id"].split("/")[0]
            assert (s["departure"],s["gone"])=={
                "normal":(10800,11136),"delayed":(11040,11376),"noDriver":(None,None)}[kind],s["id"]
            assert len(s["same"])==8 and all(s["same"])
            if not s["id"].endswith("/normalSpeed"):continue
            mark=s["summaries"][-1]
            phase,loaded,x,z,_=mark["truck"]
            assert mark["tick"]==11610 and loaded==12 and mark["grain"]["left"]==6
            assert {e[0] for e in mark["team"]}==roster and not any(e[7] for e in mark["team"])
            relay,=[e for e in mark["team"] if e[0]=="relay24"]
            assert relay[6] and relay[3]>0 and (relay[1]-72.5)**2+(relay[2]+79)**2<3.5**2
            riders=[e for e in mark["team"] if e[6] and e[0]!="relay24"]
            if kind=="noDriver":
                assert not riders and phase=="parked"
            else:
                assert phase=="approach" and x>34 and [e[0] for e in riders]==["driver","oak"]
                assert all(e[3]>0 and (x-e[1])**2+(z-e[2])**2<3.5**2 for e in riders)
            cert["convoy"].setdefault(engine,{})[kind]=dict(tick=mark["tick"],phase=phase,x=x,z=z,
                depart=s["departure"],yardExit=s["gone"],riders=[e[0] for e in riders])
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
if river:
    for zone in zones:
        day=zone["day"]
        assert day["through"] and day["frames"][-1][0]==11430
        assert day["frames"][-1][-3:]==[12,"bed","approach"]
        assert day["events"][-2:]==[[10800,"depart"],[11136,"yardExit"]]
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
    if river:
        assert set(b["roles"])==set(b["matrix"])==roster|{"hero"}
        assert set(b["world"])==roster and b["groups"]["world"]["frames"]==12*12125
        assert set(workers["perHz"])=={"20","30","60"}
        assert {"ride","walk","turn","tie","hurt","down","gone"}<=set(b["matrix"]["north24"]["states"])
        for actor in ("driver","man","oak","patient"):
            assert "ride" in b["matrix"][actor]["states"]
        assert {"ledger","stamp","watch","tie"}<=set(b["matrix"]["receive24"]["states"])
        assert set(b["matrix"]["relay24"]["states"])==set(b["matrix"]["driver"]["states"])
        for actor in ("west24","east24","check24"):
            assert {"fire","watch","tie"}<=set(b["matrix"][actor]["states"])
        for hz,row in workers["perHz"].items():
            assert set(row["actors"])==roster and not row["failed"]
            for actor,stats in row["actors"].items():
                n=len(b["matrix"][actor]["states"])
                assert stats==dict(loops=n,edges=n*(n-1),frames=2*round(.7*int(hz))*n*n)
    cert["workers"]={k:workers[k] for k in ("frames","switches","failed")}
    cert["workers"]["liveShots"]=len(workers["liveShots"])
    live=report("reports/live.json","sha")
    cert["live"]={"hz":[v["hz"] for v in live["B"]["results"]],"clips":len(live["B"]["clips"])}
    parity=read("reports/parity.json")
    assert parity["ok"] and parity["firstDifference"] is None
    assert parity["builds"]["B"]["sha256"]==parity["builds"]["AB"]["sha256"]==digest
    assert len(parity["versions"])==5 and len({v["traceSha256"] for v in parity["versions"].values()})==1
    assert {v["namespace"] for v in parity["versions"].values()}=={meta["expectedKey"]}
    cert["withinCandidateParity"]={"matchedSamples":parity["matchedSamples"],"versions":parity["versions"],
        "switches":len(parity["switches"]),"pistol":len(parity["pistol"])}
with (out/"verified.json").open("x",encoding="utf8") as fp:
    json.dump(cert,fp,indent=1,ensure_ascii=False)
print("PASS",run,digest, "node",sum(cert["nodeChecks"].values()),"commands",len(cert["executions"]),
      "orchard",cert["orchard"][-1],"current",cert["atVerificationMatchesDist"])
