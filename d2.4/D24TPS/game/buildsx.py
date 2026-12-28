"""Build isolated Shuangxi courtyard. Does not run or overwrite either baseline."""
import hashlib
import json
from build3 import ROOT, read, PARTS

MODULES = ['m6-art.js','m6-actions.js','m6-pose.js','sx-look.js','sx-rations.js','sx-breaks.js','sx-fieldnotes.js','sx-land.js','sx-pose.js','sx-duty.js','sx-space.js','sx-senses.js','sx-play.js','sx-view.js','sx-input.js']

def motion_source(review,bank=True):
    def load(path):return (ROOT.parent/path).read_text(encoding='utf8')
    scripts=[load('game/yard24/workers.js' if not bank and name=='workers' else 'motion/'+name+'.js') for name in ['runtime','player','workers']]
    entry=lab=css=''
    if review:
        probe='function measureQA(key,v,limit){'
        checker=load('motion/check.js')
        assert checker.count(probe)==1
        shared='\n'.join(['let liveMetrics={};',load('motion/face.js'),load('motion/catalog.js'),
            checker.replace(probe,probe+'liveMetrics[key]=Math.max(liveMetrics[key]??-Infinity,v);')])
        lab=load('review/app.js')
        assert lab.count('// SHARED CHECKER')==1
        lab=lab.replace('// SHARED CHECKER',shared)
        entry=load('review/entry.js')
        css=load('review/style.css')
    config="const motionReviewSX="+json.dumps(review)+''',motionSavePrefixSX=
       (motionReviewSX?'review.'+(['gate','meds','parts'].find(s=>s===new URLSearchParams(location.search).get('spot'))||'full')+'.':'');'''
    return '\n'.join([config,*scripts]),lab,entry,css

def candidate(group="D",review=False,bank=False,preview=None):
    if group != 'D': raise ValueError('This target is the complete M6 edition only')
    asset = read('art/dist/art.json')
    opts="const SX_LOOK=%s,SX_GOODS=%s,SX_TRIAL='%s'; let sxFocus=false;"%(
        json.dumps(group in 'BD'),json.dumps(group in 'CD'),group)
    opts+='\nconst D24BANK='+json.dumps(bank)+';\nconst M6_ART='+asset+';\n'
    game = '\n'.join(read(f) for f in json.loads(read('sources.json')))
    entry = '\n requestAnimationFrame(()=>requestAnimationFrame(()=>runP1()'
    assert game.count(entry)==1
    runtime,lab,play,css=motion_source(review,bank)
    chunks=[read('yard24/'+f if not bank and (ROOT/'yard24'/f).exists() else f) for f in MODULES]
    if bank:
        chunks.insert(0,read('river24.js')+'\n'+read('banks24.js')+'\n'+read('travel24.js')+'\n'+'\n'.join(read(f) for f in ['convoy24.js','posts24.js','haul24.js','breach24.js','breach-view.js']))
        css+='\n'+read('river24.css')
    if preview is not None:
        assert bank and not review
        # Build the optional sampler from source. Only its menu, namespace and
        # initial saves differ. Do not wrap or patch the shipped game page.
        opts+='\nconst bridgeStarts24='+json.dumps(preview,separators=(',',':')).replace('<','\\u003c')+';'
        def swap(name, before, after):
            i=1+MODULES.index(name)
            assert chunks[i].count(before)==1
            chunks[i]=chunks[i].replace(before, after)
        swap('sx-play.js', 'animwar.shuangxi.d24.tps.', 'animwar.shuangxi.d24.tps.preview.')
        swap('sx-input.js', "if(a==='new')beginSX(freshSX());", "if(a==='new')startBridge24();")
        swap('sx-view.js','if(D24BANK)riverPanel24(which)','previewPanel24(which)')
        chunks.insert(1,(ROOT.parent/'review/bridge-preview.js').read_text(encoding='utf8'))
    if bank:
        chunks.insert(-1, '\n'.join(read(f) for f in ('tps-camera.js','tps-loco.js','tps-vault.js','tps-input.js')))
    assert chunks[-1].count('/* MOTION REVIEW */')==chunks[-1].count('/* MOTION ENTRY */')==1
    chunks[-1]=chunks[-1].replace('/* MOTION REVIEW */',lab).replace('/* MOTION ENTRY */',play)
    game = '\n'.join([game.split(entry)[0],opts,runtime,*chunks])
    html = read('play.html').split('})( (()=>{')[0]
    for key, f in PARTS.items():
        assert html.count(key)==1
        html = html.replace(key, '' if key=='/*SCORE35*/' else read(f))
    html=html.replace('</head>','<script>'+read('gsap.cjs')+'</script></head>',1)
    assert 'GSAP 3.15.1' in html
    theme=read('sx.css')
    if review:
        rule='body>*:not(#field):not(#sx):not(#loading)'
        assert theme.count(rule)==1
        theme=theme.replace(rule,rule+':not(#lab):not(#abPlay)')
    html = html.replace('</style>',theme+'\n'+css+'\n</style>',1)
    html = html.replace('<div id="loading">',read('sx.html')+'\n<div id="loading">')
    html = html.replace('回家的路 P3.5.3','双溪河的第一夜 · 晒谷院').replace('回家的路','双溪河的第一夜').replace('正在铺开麦田与炊烟…','正在进入双溪河谷…').replace('兔兵的乡间小路','晒谷院')
    return html.replace('/*GAME*/',game)+'''})((()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})());
</script></body></html>'''

if __name__=='__main__':
    import argparse
    cli=argparse.ArgumentParser()
    cli.add_argument('--group',default='D',choices=["D"])
    cli.add_argument('--out',type=__import__('pathlib').Path)
    cli.add_argument('--review',action='store_true')
    args=cli.parse_args()
    if args.review and not args.out:cli.error('--review requires --out')
    out=args.out or ROOT/'dist'/('shuangxi.html' if args.group=='D' else args.group+'.html')
    out.parent.mkdir(exist_ok=True)
    payload=candidate(args.group,args.review).encode('utf-8')
    out.write_bytes(payload)
    print(out,len(payload),hashlib.sha256(payload).hexdigest())
