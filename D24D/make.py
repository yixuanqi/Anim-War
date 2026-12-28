"""Rebuild only the D2.4 candidates. No network, installation or change to M71."""
from pathlib import Path
import sys,hashlib
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root/'game'))
import buildsx
dst=root/'dist'
dst.mkdir(exist_ok=True)
for name,bank in [('yard',False),('river',True)]:
    if len(sys.argv)>1 and name not in sys.argv[1:]: continue
    html=buildsx.candidate(bank=bank).replace('双溪河的第一夜 · 晒谷院','归途 · '+('双溪河两岸' if bank else '晒谷院')+' | D2.4-'+('D1' if bank else 'A'))
    data=html.encode('utf8')
    (dst/(name+'.html')).write_bytes(data)
    print(name,len(data),hashlib.sha256(data).hexdigest())
