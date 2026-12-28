"""Build isolated Shuangxi courtyard. Does not run or overwrite either baseline."""
import hashlib
import json
from build3 import ROOT, read, PARTS

MODULES = ['m6-art.js','m6-actions.js','m6-pose.js','sx-look.js','sx-rations.js','sx-breaks.js','sx-fieldnotes.js','sx-land.js','sx-pose.js','sx-duty.js','sx-space.js','sx-senses.js','sx-play.js','sx-view.js','sx-input.js']

def candidate(group="D"):
    if group != 'D': raise ValueError('This target is the complete M6 edition only')
    asset = read('art/dist/art.json')
    opts="const SX_LOOK=%s,SX_GOODS=%s,SX_TRIAL='%s'; let sxFocus=false;"%(
        json.dumps(group in 'BD'),json.dumps(group in 'CD'),group)
    opts+='\nconst M6_ART='+asset+';\n'
    game = '\n'.join(read(f) for f in json.loads(read('sources.json')))
    entry = '\n requestAnimationFrame(()=>requestAnimationFrame(()=>runP1()'
    assert game.count(entry)==1
    game = game.split(entry)[0] + '\n' + opts + '\n' + '\n'.join(read(f) for f in MODULES)
    html = read('play.html').split('})( (()=>{')[0]
    for key, f in PARTS.items():
        assert html.count(key)==1
        html = html.replace(key, '' if key=='/*SCORE35*/' else read(f))
    html=html.replace('</head>','<script>'+read('gsap.cjs')+'</script></head>',1)
    assert 'GSAP 3.15.1' in html
    html = html.replace('</style>',read('sx.css')+'\n</style>',1)
    html = html.replace('<div id="loading">',read('sx.html')+'\n<div id="loading">')
    html = html.replace('回家的路 P3.5.3','双溪河的第一夜 · 晒谷院').replace('回家的路','双溪河的第一夜').replace('正在铺开麦田与炊烟…','正在进入双溪河谷…').replace('兔兵的乡间小路','晒谷院')
    return html.replace('/*GAME*/',game)+'''})((()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})());
</script></body></html>'''

if __name__=='__main__':
    import argparse
    cli=argparse.ArgumentParser()
    cli.add_argument('--group',default='D',choices=["D"])
    cli.add_argument('--out',type=__import__('pathlib').Path)
    args=cli.parse_args()
    out=args.out or ROOT/'dist'/('shuangxi.html' if args.group=='D' else args.group+'.html')
    out.parent.mkdir(exist_ok=True)
    payload=candidate(args.group).encode('utf-8')
    out.write_bytes(payload)
    print(out,len(payload),hashlib.sha256(payload).hexdigest())
