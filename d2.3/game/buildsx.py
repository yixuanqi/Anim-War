"""Build isolated Shuangxi courtyard. Does not run or overwrite either baseline."""
import hashlib
import json
from build3 import ROOT, read, PARTS

MODULES = ['sx-land.js','sx-pose.js','sx-duty.js','sx-space.js','sx-senses.js','sx-play.js','sx-view.js','sx-input.js']

def candidate():
    game = '\n'.join(read(f) for f in json.loads(read('sources.json')))
    entry = '\n requestAnimationFrame(()=>requestAnimationFrame(()=>runP1()'
    assert game.count(entry)==1
    game = game.split(entry)[0] + '\n' + '\n'.join(read(f) for f in MODULES)
    html = read('play.html').split('})( (()=>{')[0]
    for key, f in PARTS.items():
        assert html.count(key)==1
        html = html.replace(key, '' if key=='/*SCORE35*/' else read(f))
    html = html.replace('</style>',read('sx.css')+'\n</style>',1)
    html = html.replace('<div id="loading">',read('sx.html')+'\n<div id="loading">')
    html = html.replace('回家的路 P3.5.3','双溪河的第一夜 · D2.3').replace('回家的路','双溪河的第一夜').replace('正在铺开麦田与炊烟…','正在进入双溪河谷…').replace('兔兵的乡间小路','晒谷院')
    return html.replace('/*GAME*/',game)+'''})((()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})());
</script></body></html>'''

if __name__=='__main__':
    out=ROOT/'dist'/'shuangxi.html'
    out.parent.mkdir(exist_ok=True)
    payload=candidate().encode('utf-8')
    out.write_bytes(payload)
    print(out,len(payload),hashlib.sha256(payload).hexdigest())
