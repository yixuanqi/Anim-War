"""Run the P5 module overlay against the real chapter ledger, independent of rendering."""
from pathlib import Path
import runpy, subprocess,tempfile,shutil
here=Path(__file__).parent
cfg=runpy.run_path(str(here/'build.py'))
cfg['module']('web/app.mjs')
cfg['module']('web/field.mjs')
work=here.parents[1]/'.m9-work'
work.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(dir=work) as tmp:
    root=Path(tmp)
    for name in ('core','chapters'):
        shutil.copytree(here.parent/name,root/name)
    for key in ('core/campaign.mjs','core/field.mjs','core/store.mjs'):
        (root/key).write_bytes(cfg['module'](key).encode())
    subprocess.run(['node','--input-type=module','-e',"""
import assert from 'node:assert/strict';
import {newCampaign,act,validate} from './core/campaign.mjs';
import {inField,wrapField,validateField} from './core/field.mjs';
import {registerMaps,exitField} from './core/locations.mjs';
import {openStore} from './core/store.mjs';
const local={x:0,z:0,yaw:0,pitch:0,heading:0,d:{},step:0,walk:[]};
assert.throws(()=>registerMaps({}));
for(const [tail,ending] of [
 ['radio culvert stay','reply'],['dark ridge stay','reply'],['dark culvert stay','vigil'],
 ['radio ridge align turn','truth'],['dark culvert align home','home']
]){
 let s=newCampaign({runId:'demo'});
 const m=new Map(),store=openStore({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},{mode:'fixture',slot:'field',validate:validateField});
 for(const action of ('fold post echo trace watch '+tail).split(' ')){
    assert(inField(s));
    const before=s;
    s=act(s,action,{walk:[['walk',19]]});
    const saved=exitField(before,s)?s:wrapField(s,local);
    store.save(saved);assert.deepEqual(store.load(),saved);
    assert(store.keys.head.startsWith('animwar.p5.'));
 }
 assert.equal(s.ending,ending);assert(!inField(s));assert(validate(s));
 assert.throws(()=>validateField(wrapField(s,local)));
 assert.throws(()=>act(s,'home'));
}
for(const key of ['fold','echo','watch']){
 let s=newCampaign({runId:'omit'});
 for(const a of 'fold alley echo carry watch dark ridge'.split(' ').filter(t=>t!==key))s=act(s,a,{walk:[]});
 for(const action of ['align','turn'])assert.throws(()=>act(s,action,{walk:[]}));
}
console.log('P5 ledger: 5 ending routes, checkpoint round trips, 3 missing-clue cases passed');
"""],cwd=tmp,check=True)

