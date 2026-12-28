"""Build the local two-version comparison. Neither old nor new dist pages are modified."""
from pathlib import Path
import base64,gzip,hashlib,json,subprocess,sys
root=Path(__file__).resolve().parents[1]
old=root.parent/'D24D'
def sha(blob):return hashlib.sha256(blob).hexdigest()
def b64(blob):return base64.b64encode(blob).decode('ascii')
def trial(folder):
    # Each build uses its own modules and assets, imported in a separate interpreter.
    sys.path.insert(0,str(folder/'game'))
    import buildsx
    read=buildsx.read
    def load(name):
        text=read(name)
        if name=='sx-input.js':
            start="if(a==='new')beginSX(freshSX());"
            assert text.count(start)==text.count('/* SX QA SEAM */')==1
            text=text.replace(start,"if(a==='new')startTrial24();")
            source=(root/'review/tps-trial.js').read_text('utf8')
            assert text.count('function launchSX(){')==1
            text=text.replace('function launchSX(){',source+'\nfunction launchSX(){')
            text=text.replace('/* SX QA SEAM */','startTrial24();')
        if name=='sx-play.js':
            key="SX_KEY='animwar.shuangxi.d24."
            assert text.count(key)==1
            text=text.replace(key,key+"trial.'+(window.frameElement?.dataset.scene||'yard')+'.")
        return text
    buildsx.read=load
    sys.stdout.buffer.write(buildsx.candidate(bank=True).encode('utf8'))
if len(sys.argv)>1:
    assert sys.argv[1] in ['d1','tps']
    trial(old if sys.argv[1]=='d1' else root)
    sys.exit()
src=root/'evidence/tps/shots-release'
assert (src/'build.txt').read_text().strip()==sha((root/'dist/river.html').read_bytes())
assert sha((old/'dist/river.html').read_bytes())=='195f25ad2640696049e23cf2e940d991ab3c2b4a5c1d7e5e3c2395e1cd7bd73a'
pages={};hashes={}
for name,folder in [('d1',old),('tps',root)]:
    for mode in ['river','bridge','practice']:
        key=name+'-'+mode
        data=subprocess.check_output([sys.executable,'-I','-B','-X','utf8',__file__,name]) if mode=='practice' else (folder/'dist'/(mode+'.html')).read_bytes()
        hashes[key]=sha(data)
        pages[key]=b64(gzip.compress(data,compresslevel=7,mtime=0))
text=(root/'review/tps-compare.html').read_text('utf8')
text=text.replace('@FIELD@',b64((src/'field.jpg').read_bytes()))
data=text.replace('/*PACKED*/',json.dumps(pages,separators=(',',':'))).encode('utf8')
(root/'dist/compare.html').write_bytes(data)
hashes['compare']=sha(data)
(root/'evidence/tps/packed.json').write_text(json.dumps(hashes,indent=1)+'\n',encoding='utf8')
print('compare',len(data),sha(data))
