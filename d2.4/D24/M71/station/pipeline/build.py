from pathlib import Path as P
import sys, hashlib, json, base64
from style import readbase
read=lambda f:P(f).read_text(encoding='utf8')
s=readbase()
def swap(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a))
 s=s.replace(a,b)
def after(a,b):swap(a,a+'\n '+b)
pack={'manifest':json.loads(read('assets/manifest.json')),'buffers':{}}
for f,digest in pack['manifest']['inputs'].items():
 assert hashlib.sha256(read(f).encode()).hexdigest()==digest,'Recompile recipes first: '+f
for a in pack['manifest']['summary']:
 b=P('assets/'+a['name']+'.glb').read_bytes()
 assert hashlib.sha256(b).hexdigest()==a['glb']
 assert hashlib.sha256(P('assets/'+a['name']+'.sculta').read_bytes()).hexdigest()==a['src']
 pack['buffers'][a['name']]=base64.b64encode(b).decode()
swap('</head>','<style>'+read('runtime/med.css')+'</style></head>')
swap("window.onerror=(m)=>{","window.onerror=(m,f,l)=>{document.title='ERROR '+l+' '+m;")
swap('<title>'+s.split('<title>',1)[1].split('</title>')[0]+'</title>','<title>归途 · 野战救护站 ｜ 晒谷院 01b · 独立对照</title>')
after('function cell(o){\n  mat.multiplyMatrices(inv,o.matrixWorld);'," if(root.userData.medCompact)return 'station';")
swap("'animwar.shuangxi.yard1b.'+SX_TRIAL","'animwar.lab.fieldcare.01b.v1.'+SX_TRIAL+(new URLSearchParams(location.search).has('check')?'.qa':'')")
swap('<button id="sxBook" class="sxchip" data-act="KeyM">家书　M</button></div>','''</div>
<div class="apTools"><button id="apSwap">版本</button><button id="sxBook" data-act="KeyM">家书</button><button id="apMenu">菜单</button></div>
<div id="apJumps"><button data-stop="0">1 帐前</button><button data-stop="1">2 药箱</button><button data-stop="2">3 担架</button><button data-stop="3">4 煤油灯</button><button data-stop="4">5 院落</button></div>
<div class="sxchip" id="apDir"></div><div id="apMeter"></div><div id="apProgress" hidden><i></i></div>''')
swap('initGoodsSX(d);return d','initGoodsSX(d);d.med=medState(medMain);return d')
swap('return d?.ver===23&&',"""return d?.ver===23&&d.med&&['flap','lid','lamp'].every(k=>[0,1].includes(d.med[k]))&&""")
after('function saveSX(){','if(!sx||sx.med.visit||medJob)return false;')
after('transientSX.length=0;','medVolumes(d);')
after('function senseSX(e,p,dt){','if(sx.med.visit)return;')
after('function noiseSX(p,r,what){','if(sx.med.visit)return;')
after('function shotSX(){',"if(sx.med.visit){noteSX('走访中不交战');return}")
after('function nearActionSX(){','const medAction=medNear();if(medAction)return medAction;')
after('function useSX(){','if(medNear()){medAct();return}')
swap('dynamicSX(sx);\n for(let e of sx.units)senseSX','medTick(dt);dynamicSX(sx);\n for(let e of sx.units)senseSX')
after('function sxRender(dt){','medView();')
after('hand.lerp(local(paw),p);','medMoveArm(hand,side,local,p);')
swap('drawDutySX(sx,dt);','medPose();drawDutySX(sx,dt);')
swap('renderer.render(scene,camera);hudSX(dt)','if(cover)medShot();else medLean(p,anchor,side,dir);renderer.render(scene,camera);hudSX(dt);medHUD()')
swap("sxPanel.className=start?'':'sxPause';","if(start){medFront();return}sxPanel.className='sxPause';")
swap("sxPanel.innerHTML='<section><div class=\"sxOver\">'+sub","""menu+=btn('home','回到对照');
 if(pause&&sx.med.visit){menu=btn('back','继续走访')+btn('visit','重新走访')+btn('mute',sxMute?'开启声音':'静音')+btn('home','回到对照');txt='走访不存档。数字键 1 至 5 切换位置，J 切换院落版本。'}
 sxPanel.innerHTML='<section><div class="sxOver">'+sub""")
swap("'D2.3　·　晒谷院 01b　 /　'+(pause?'安全时自动记录'", "'救护站独立实验　 /　'+(sx.med.visit?'走访不存档':pause?'单独记录潜入进度'")
swap('if(e.repeat){e.preventDefault();return}\n  if(sxPage){','if(e.repeat){e.preventDefault();return}\n  if(medKey(e.code)){e.preventDefault();return}\n  if(sxPage){')
swap('if(el){e.preventDefault();inputSX(el.dataset.act);','if(el&&!el.dataset.act)return; if(el){e.preventDefault();inputSX(el.dataset.act);')
swap("if(a==='new')beginSX(freshSX());","if(medMenu(a))return;\n  if(a==='new')beginSX(freshSX());")
swap("sx=freshSX();setupDutySX(sx);dynamicSX(sx);bindSX();panelSX('start');sxRender(.016);","medAssembly();sx=freshSX();sx.med.flap=1;setupDutySX(sx);dynamicSX(sx);bindSX();medBind();panelSX('start');sxRender(.016);")
swap("<script>\n'use strict';\n// Keep practice modes","<script>"+read('vendor/gsap.cjs')+"\n</script><script>\n'use strict';\n// Keep practice modes")
src='\n'.join(read('runtime/'+f+'.js') for f in ('import','interact','tour'))
swap('function launchSX(){',src.replace('__PACK__',json.dumps(pack,separators=(',',':')))+'\nfunction launchSX(){')
if P('tests/sim.js').exists():swap('/* SX QA SEAM */',read('tests/sim.js').replace('__SCULTA_BOUNDS__',read('tests/bounds.json'))+'\n /* SX QA SEAM */')
out=P('dist/Anim-War-Field-Station.html')
if len(sys.argv)>1:
 swap('/* SX QA SEAM */',read(sys.argv[1]));out=P('dist/proof.html')
out.write_bytes(s.encode())
print(out,len(s.encode()),hashlib.sha256(out.read_bytes()).hexdigest())
