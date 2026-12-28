"""Build the frozen original page, independent upgraded game and a source-level A/B viewer."""
import json,sys,hashlib,subprocess
from pathlib import Path as P
BASE=P(__file__).resolve().parent
dist=BASE/'dist'
def sha(b):return hashlib.sha256(b).hexdigest()
def data(p):return (BASE/p).read_text(encoding='utf8')
def edition(key):
    # Isolated imports let both original builders keep their own ROOT and resource table.
    sys.path.insert(0,str(BASE/key))
    for name in ('build3','buildsx'):sys.modules.pop(name,None)
    import buildsx as gen
    code=gen.candidate().encode('utf8')
    if key=='A':
        assert sha(code)=='98444e35386733a66b1ffd710ba14551ed7dcf360b36d09366c06364d16a71c2'
    else:
        (BASE/key/'dist').mkdir(exist_ok=True)
        (BASE/key/'dist/shuangxi.html').write_bytes(code)
    (dist/f'Anim-War-M6-{key}.html').write_bytes(code)
    read=gen.read
    def adapt(f):
        s=read(f)
        def apply(old,new):
            nonlocal s
            if s.count(old)!=1:raise ValueError((f,old))
            s=s.replace(old,new)
        if f=='sx.css':
            s+='\n#sx #sxListen:not(.atAim),#sx #sxSense{top:max(12%,63px)} body[data-walk="yes"] #sx #sxListen:not(.atAim){top:max(17%,96px)} @media(max-width:640px){#sx #sxListen:not(.atAim),#sx #sxSense{top:23%} body[data-walk="yes"] #sx #sxListen:not(.atAim){top:27%}}'
        if f=='sx-input.js':
            apply('function frameSX(t){','function frameSX(t){\n if(deckOff||deckMode==="menu"){requestAnimationFrame(frameSX);return}')
            apply("  if(e.code==='Tab')return;","  if(deckHot(e))return;\n  if(e.code==='Tab')return;")
            apply("if(e.target!==window)return;if(!sxPage)panelSX('pause')","if(e.target!==window||deckOff)return;if(!sxPage&&document.hidden)panelSX('pause')")
            apply("if(document.hidden&&!sxPage)panelSX('pause');sxLast=0","if(!deckOff&&document.hidden&&!sxPage)panelSX('pause');sxLast=0")
            apply('if(!sxPage)saveSX()','if(!deckOff&&!sxPage)saveSX()')
            apply('if(!a)return;\n  audioStartSX();',"if(!a)return;\n  if(deckMode==='tour'&&a==='new'){deckPlay('tour');return}\n  audioStartSX();")
            apply('/* SX QA SEAM */','deckMount();')
            s=data('ui/bridge.js').replace('__ISB__','true' if key=='B' else 'false')+'\n'+s
        if f=='sx-view.js':
            apply('renderer.render(scene,camera);hudSX(dt)',"if(deckMode==='menu')deckCam(deckLens);\n renderer.render(scene,camera);hudSX(dt)")
            apply('let p=sx.player,b=sx.bag,rec=readSX()', "let p=sx.player,b=sx.bag,rec=deckMode==='tour'?null:readSX()")
            apply("pause?'安全时自动记录'", "pause?deckMode==='tour'?'走访不保存':'安全时自动记录'")
        if f=='sx-play.js':
            apply('function saveSX(){',"function saveSX(){\n if(deckOff||deckMode!=='normal')return false;")
            apply(' for(let e of sx.units)senseSX(e,p,dt);'," if(deckMode!=='tour')for(let e of sx.units)senseSX(e,p,dt);")
            apply('function actionSX(code){',"function actionSX(code){\n if(deckMode==='tour'&&code==='Space'){noteSX('走访期间不开火');return}")
            apply("SX_KEY='animwar.", "SX_KEY='yard.m6.ab."+key+".")
        if f=='sx-senses.js':
            apply('function noiseSX(p,r,what){',"function noiseSX(p,r,what){\n if(deckMode==='tour')return;")
        return s
    gen.read=adapt
    page=gen.candidate()
    sys.path.pop(0)
    return page
if __name__=='__main__':
    dist.mkdir(exist_ok=True)
    pages=[edition(k) for k in 'AB']
    html=data('ui/desk.html').replace('/*M6_DESK*/',data('ui/desk.js')).replace('/*M6_PAGES*/',json.dumps(pages,ensure_ascii=False).replace('<',r'\u003c'))
    (dist/'Anim-War-M6-AB.html').write_bytes(html.encode('utf8'))
    for p in dist.glob('*.html'):print(p.name,p.stat().st_size,sha(p.read_bytes()))

