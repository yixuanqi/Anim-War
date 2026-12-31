"""Build P5 in a temporary source overlay, with the byte-identical R8.3 at its side."""
import argparse, hashlib, importlib.util, json, runpy, subprocess, sys, tempfile, uuid
from pathlib import Path
HERE = Path(__file__).resolve().parent
C = HERE.parent
ROOT = C.parent
spec = importlib.util.spec_from_file_location('campaign_build', C/'build.py')
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
R83 = '600ecfece4c01a48acab280a75d8e770cf3af423d9de1679ff9640f39a4fd0d6'
original = b.module82
once = b.once
def module(key, features=b.FEATURES, revision=b.FEATURES83):
    src = original(key,features,revision)
    def swap(a,c):
        nonlocal src
        src=once(src,a,c)
    if key=='core/store.mjs':
        swap('animwar.r83.', 'animwar.p5.')
    elif key=='core/campaign.mjs':
        src="import {playable} from './locations.mjs';\n"+src
        swap("['c1','c2'].includes(s.chapter)", 'playable(s)')
    elif key=='core/field.mjs':
        swap("export const inField=s=>['c1','c2'].includes(s.chapter);",
             "import {playable as inField} from './locations.mjs';export {inField};")
    elif key=='chapters/c2-map.mjs':
        swap('把老柏的留言转交给接应站？这里没有小槐的签收条，之后由别人接手。','把老柏的留言转交给接应站？洗衣房里还有个伤员叫小槐，他的担架将由别人接手。')
    elif key=='web/field.mjs':
        src="""import {locations,registerMaps,exitField} from '../core/locations.mjs';
import {buildC3} from '../chapters/c3-map.mjs';
import {buildC4} from '../chapters/c4-map.mjs';
import {buildC5} from '../chapters/c5-map.mjs';
import {endingScene} from './p5-ending.mjs';
const buildMap=registerMaps({c1:buildC1,c2:buildC2,c3:buildC3,c4:buildC4,c5:buildC5});
""" +src
        swap('started,preferences','started,preferences,finale')
        swap('film(opening(stage))','film(finale?endingScene(stage,finale):opening(stage))')
        swap('const map=(s.chapter===\'c1\'?buildC1:buildC2)(api);',
             'const map=buildMap(api), ground=(x,z)=>map.ground?.(x,z)??0;')
        swap('d,p,hero,tell,sound','d,p,hero,isLow:()=>low,settings:()=>settings(),tell,sound')
        swap('const leaving=after.chapter!==s.chapter;', 'const leaving=exitField(s,after);')
        swap('if(api.s.chapter!==s.chapter)', 'if(exitField(s,api.s))')
        swap('hero.position.set(p.x,0,p.z);','hero.position.set(p.x,ground(p.x,p.z),p.z);')
        swap('const targetY=low?.95:1.32;', 'const targetY=ground(p.x,p.z)+(low?.95:1.32);')
        swap('if(walls.some(a=>a.enabled&&a.height>targetY+t*slope-.17&&',
             'if(ground(x,z)>targetY+t*slope-.17||walls.some(a=>a.enabled&&!a.cameraSoft&&a.height>targetY+t*slope-.17&&')
        swap('new T.Vector3(target.x,1.66,target.z)','new T.Vector3(target.x,ground(target.x,target.z)+1.66,target.z)')
        swap("s.chapter==='c1'?'第一章　白石教堂':'第二章　北村'","locations[s.chapter]")
        swap("echo:'轮子停下了，第三声还在。'","echo:'轮子停下了，第三声还在。',watch:'报时已经变了。怀表停在十四点五十。',answer:'接应员已回话。',escort:'在涵洞完成交接。'")
        swap('cos(a),.9,.24,2.25','cos(a),ground(p.x,p.z)+.9,.24,2.25')
        swap('radius,.9+radius*.24','radius,ground(p.x,p.z)+.9+radius*.24')
        swap('[p.x,.9,p.z],48','[p.x,ground(p.x,p.z)+.9,p.z],48')
        swap("listen(el('dress'),'click',dress);", """listen(el('dress'),'click',dress);
  listen(el('lowPose'),'click',()=>{
    if(!active&&!cut&&!reading&&!err&&!carrying()){low=!low;checkpoint().catch(failed)}
  });""")
        swap('const a=nearest();\n    timer-',"""const a=nearest();
    put('lowPose',low?'站起':'蹲下');el('lowPose').hidden=reading||carrying();
    timer-""")
        swap('release();host.classList.add(\'cinema\');', "if(s)map.frame?.(null);release();host.classList.add('cinema');")
        swap('camera.aspect<1?71:56);','camera.aspect<1?71:56);map.frame?.(camera.position);')
        swap('paused:active||reading||err,tick:sim.tick','view:{actorVisible:hero.visible,arm},paused:active||reading||err,tick:sim.tick')
        swap('if(!s&&cut&&','if(!s&&!finale&&cut&&')
    elif key=='web/app.mjs':
        swap("button(nav,'desk','从教堂外推演五章',()=>enter(newCampaign({mode:'fixture',runId:crypto.randomUUID()})));","")
        swap("抵达旧窑后可推演余下三章。","穿过封锁区，翻过北坡，去松湾报到。")
        swap("第一章　双溪河的第一夜　 /　第二章　消失的伤员","断渠　·　白石教堂　·　北村　·　旧窑　·　北坡　·　松湾")
        swap('function showField(store,record,preferences){',"""function epilogue(){
  reset();el('book').hidden=true;
  visit({finale:state,started:render});
}
function showField(store,record,preferences){""")
        swap('slot=store;state=s;film();return','slot=store;state=s;epilogue();return')
        swap("button(content,'replay','重看分镜',()=>film(),'primary');","button(content,'replay','重看终幕',epilogue,'primary');")
    return src

def build(label,work_root=None,variant=None):
    run=b.destination(label,work_root)
    print(run,flush=True)
    with tempfile.TemporaryDirectory(dir=run,prefix='work-') as folder:
        temp=Path(folder)
        runpy.run_path(str(ROOT/'D24R71/make.py'))['overlay'](temp)
        g=temp/'game'
        def compile_game():
            subprocess.run([sys.executable,'-I','-B','-X','utf8','make.py'],cwd=temp,check=True)
            return (temp/'dist/river.html').read_bytes()
        if hashlib.sha256(compile_game()).hexdigest()!=b.FROZEN: raise ValueError('R7.1 source changed')
        b.configure(g)
        b.prepare_r8(g)
        b.prepare82(g,b.FEATURES)
        b.prepare83(g,b.FEATURES83)
        def render():
            return b.render(b.cast(g),compile_game(),True,b.FEATURES,b.FEATURES83)
        old=render().encode()
        if hashlib.sha256(old).hexdigest()!=R83: raise ValueError('R8.3 control changed')
        (run/'R83.html').write_bytes(old)
        for name in ['sx-play.js','sx-input.js']:
            p=g/name
            src=once(b.read(p),'animwar.r83.prologue.','animwar.p5.prologue.')
            if name=='sx-play.js':
                src=once(src,"['rehearse','仅看文字推演'],",'')
            p.write_bytes(src.encode())
        camera=g/'tps-camera.js'
        camera.write_bytes(once(b.read(camera),b.read(C/'r83/camera.js'),b.read(HERE/'camera.js')).encode())
        b.module82=module
        try:
            html=render()
        finally:
            b.module82=original
        html=once(once(html,'data-build="r83"','data-build="p5"'),' · R8.3</title>',' · 五章</title>')
        html=once(html,'<button id="notesButton">','<button id="lowPose">蹲下</button><button id="notesButton">')
        html=once(html,'</style>', '#lowPose{right:18px;bottom:112px}@media(max-width:860px),(pointer:coarse){#lowPose{bottom:58px}}#notice:empty{display:none}@media(min-width:751px) and (max-height:740px){#book:has(#ending) article{padding:14px 4vw;gap:10px}#ending p{margin:7px 0;line-height:1.55}#book:has(#ending) h2{margin:4px 0 7px}#ending .actions{margin:8px 0}}</style>')
        if 'animwar.r83.' in html: raise ValueError('old storage space')
        if variant is not None:
            html=variant(run,g,render,html)
        out=run/'Homeward.html'
        out.write_bytes(html.encode())
        print(json.dumps(dict(file=str(out),sha=b.sha(out),control=R83)))
        return out

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--label',default=uuid.uuid4().hex)
    parser.add_argument('--work-root')
    args=parser.parse_args()
    build(args.label,args.work_root)

