"""Freeze 01b style anchors. CSS and mesh colors outside the yard are not counted."""
from pathlib import Path
import hashlib,gzip,json,re
def readbase():
 b=gzip.decompress(Path('reference/yard01b.html.gz').read_bytes())
 assert hashlib.sha256(b).hexdigest()=='98444e35386733a66b1ffd710ba14551ed7dcf360b36d09366c06364d16a71c2'
 return b.decode()
if __name__=='__main__':
 s=readbase()
 anchors={'land':('function buildLandSX()',dict(wood='77412b',dark='54392d',oak='b87141',metal='454447',canvas='acac72',shaded='78824d',web='535b42',amber='ffdb82',cream='f1d09a',brick='c65236',dust='e9bc73',paper='f5e8c1',timber='b77b4a',navy='485b62',glass='485b62',steel='666c66',cherry='b33828')),
 'cloth':('function rearBaySX(',dict(twine='93885b',hemp='a59869',strap='563725',plank='976844')),
 'ward':('function makeGoodsSX()',dict(teal='508d8b',enamel='477477',mint='a8cfb3',white='fff7d6',gauze='fff6d9',brass='f0c56d',label='e8c28a',seam='dab480',walnut='75503b',iron='405960',badge='ffe6b7',leather='81472f',sand='c08c52'))}
 colors={};proof={}
 for family,(marker,values) in anchors.items():
  start=s.index(marker)
  for name,h in values.items():
   i=s.index('0x'+h,start)
   assert i-start<30000,(family,name)
   colors[name]=h
   proof[name]={'line':s[:i].count('\n')+1,'marker':marker,'hex':h}
 assert 'const skyAxis=V(33,47,15)' in s and 'color:0x50341f' in s and '0x508d8b' in s
 Path('style/tokens.json').write_text(json.dumps({'source':'Yard 01b','colors':colors,'ink':'50341f','axis':[33,47,15],'evidence':proof},indent=2))
 print('style anchors',len(colors))
