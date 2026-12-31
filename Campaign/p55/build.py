"""Generate a separate P5.5 campaign and a byte-identical P5 control."""
import argparse, hashlib, importlib.util, json, uuid
from pathlib import Path
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('campaign5',HERE.parent/'p5/build.py')
p=importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)
b,once=p.b,p.once
CONTROL='f00cfc532fb4343cc63e39eec825c31001afa054dd1c29b5985cc693d813e26c'
def module(key,features=b.FEATURES,revision=b.FEATURES83):
    if key.startswith('p55/'):
        return b.read(HERE.parent/key)
    src=p.module(key,features,revision)
    def swap(a,c):
        nonlocal src
        src=once(src,a,c)
    if key=='core/store.mjs':
        swap('animwar.p5.','animwar.p55.')
    if key=='core/campaign.mjs':
        src="import {expedition} from '../p55/expedition.mjs';\n"+src
        swap('of [c1,c2,c3,c4,c5])','of [c1,c2,c3,c4,c5].map(expedition))')
        swap('hero:{...hero},bag:','hero:{...hero,hits:0},bag:')
        swap('follow(s.hero,s.bag,cost.walk)','follow(s.hero,s.bag,cost.walk,s.world)')
    if key=='core/field.mjs':
        src="import {validArea} from '../p55/expedition.mjs';\n"+src
        swap('follow({...s.hero},{...s.bag},l.walk);',"""requireState(validArea(l.area??{}),'bad area');
  follow({...s.hero},{...s.bag},l.walk,s.world);""")
    if key=='core/march.mjs':
        src="import {instant,moves,supply,pace} from '../p55/expedition.mjs';\n"+src
        swap("['dress','pad'].includes", "instant.includes")
        swap("['rest','walk','run','carry','low'].includes","moves.includes")
        swap('function applyStride(body,bag,kind,n=1){', """function applyStride(body,bag,kind,n=1,wet=false){
  if(instant.includes(kind)&&kind!=='dress'&&kind!=='pad'){
    requireState(n===0,'instant action');
    return supply(body,bag,kind);
  }""")
        swap("wet:false","wet:wet&&!bag.coat")
        swap("if(kind==='carry')body.energy=Math.max(0,initial-(bag.padding?.30:.70)*dt);","pace(body,bag,kind,wet,dt,initial);")
        swap('function follow(body,bag,log){','function follow(body,bag,log,world={}){')
        swap('for(const [kind,n] of log)applyStride(body,bag,kind,n);',"""let damp=world.wet?Math.max(0,world.dryAt-world.tick):0;
  for(const [kind,n] of log){
    const w=Math.min(damp,n);
    if(w>0)applyStride(body,bag,kind,w,true);
    if(w<n||!n)applyStride(body,bag,kind,n-w,false);
    damp-=w;
  }""")
    if key=='chapters/c1-map.mjs':
        swap("id:'readRoster',x:0,z:-5.45,r:1.93","id:'readRoster',x:0,z:-5.98,r:1.93,half:1.65")
    if key=='chapters/c2-map.mjs':
        swap("tell('门开了。回干台接小槐，或者去东边找车印。')",
             "tell(d.ticket?'门开了。带着纸条去旧窑右侧找车夫，或回去接小槐。':d.ruts?'门开了。沿车印往北找蓝线，或回去接小槐。':d.started?'门开了。回干台接小槐，或者去东边找车印。':'门开了。洗衣房在南边，东侧磨盘旁能查车印。')")
        swap('[8.8,3,-3.2]','[8.8,0,-3.2]')
        swap('const openGate=ctx.wall(-8.5,-22.5,.32,5,1.55);',"""const openGate=ctx.wall(-8.5,-22.5,.32,5,1.55);
  ctx.timberGate=gate;
  bar.cameraSoft=openGate.cameraSoft=true;""")
        swap("id:'latch',x:-2,z:-18.5,r:2.16","id:'latch',x:-2,z:-19.55,r:2.65")
        swap("latch:[-2,-18.5,","latch:[-2,-19.55,")
        a='wall(x,3,.32,12,3);box(x,.72,3,.32,1.44,12,0xd4c39c);'
        swap(a,'if(x!==-1){'+a+'}')
    if key=='chapters/c3-map.mjs':
        src="import {bridgePatrol} from '../p55/patrol.mjs';\n"+src
        swap('post(x,-5.4,4.32);wall(x,-5.4,.24,.24,4.32);',"""const timber=ctx.box(x,2.16,-5.4,.16,4.32,.16,wood);
    (ctx.bridgePosts??=[]).push(timber);
    wall(x,-5.4,.24,.24,4.32).cameraSoft=true;""")
        swap('const [x,z]=guide();ctx.mark?.(x,z,', 'const [x,z]=guide();ctx.mark?.(z===-20||z===-17?-7.15:x,z,')
        swap("id:'transmit',x:-6,z:-20,r:1.63","id:'transmit',x:-6.38,z:-20,r:1.84")
        swap("id:'watch',x:-6,z:-17,r:1.68","id:'watch',x:-6.38,z:-17,r:1.84")
        swap('const guard=patrol(ctx)','const guard=bridgePatrol(ctx)')
        swap('守卫正在查看亮处，蹲下通行或等灯转开','哨兵在追灯，快离开红光，或伏在两侧矮墙下')
        swap('避开巡灯，沿两侧矮墙蹲行或等灯转开','沿两侧矮墙蹲行，别在灯下停留')
    if key=='chapters/c4-map.mjs':
        swap('if(abs(z-10)<2.2','if((abs(z+13.8)<1.8&&abs(x)<4.2)||abs(z-10)<2.2')
        swap('rock(0,z,3.25,','if(abs(z+13.8)>4.6)rock(0,z,3.25,')
        swap('if(i%5===0)tree','if(abs(z+13.8)>4.6&&i%5===0)tree')
        swap('wall(0,-10,5.72,27,6.7);','wall(0,-4.35,5.72,15.7,6.7);wall(0,-19.45,5.72,8.1,6.7);')
        a="point({id:'grate',x:-9,z:-3"
        swap(a,'ctx.relayGrate=()=>{d.grate=true};ctx.relayWire=()=>{d.wire=true};\n  '+a)
    if key=='chapters/c5-map.mjs':
        swap('wall(7.73,5.75,.57,.56,1.55);','wall(7.73,5.75,.57,.56,1.55).cameraSoft=true;')
        swap("for(const {mesh,radius,kind} of foreground)","""const mx=medic.position.x-p.x,mz=medic.position.z-p.z;
    const behind=(mx*dx+mz*dz)/length;
    medic.visible=!(eye&&behind>0&&behind<length+.22&&Math.abs(mx*dz-mz*dx)/length<.52);
    for(const {mesh,radius,kind} of foreground)""")
    if key=='web/app.mjs':
        swap('双溪河　·　开战第七天','双溪河　·　开战第七天　 /　P5.5')
        swap('穿过封锁区，翻过北坡，去松湾报到。','进教堂前看看两侧的装备。打开手记可以喝水、包扎。')
    if key=='web/field.mjs':
        src="""import {equip,brief,connect} from '../p55/field.mjs';
import {speedFactor} from '../p55/expedition.mjs';
""" + src
        swap('const sim={tick:s.world.tick+follow(body,bag,walk)',"""let walking='rest',warning='';
  const area=local?.area??{};
  const sim={tick:s.world.tick+follow(body,bag,walk,s.world)""")
        swap('const map=buildMap(api),',"""function effect(kind){applyStride(body,bag,kind,0);walk.push([kind,0])}
  Object.assign(api,{local:area,motion:()=>walking,hits:()=>body.hits,warn:text=>{warning=text||''},
    ticks:()=>step,points,effect,hit:()=>{if(!active&&!cut&&!reading&&!err)effect('hit')}});
  const map=equip(api,buildMap(api)),""")
        swap('if(p.x<xmin||p.x>xmax||p.z<zmin||p.z>zmax||map.validate?.()===false)', 'if(p.x<xmin||p.x>xmax||p.z<zmin||p.z>zmax||map.validate?.()===false||map.validateExtras?.()===false)')
        swap('step,walk,d,...settings()', 'step,walk,d,area,...settings()')
        swap('if(map.validate?.()===false)', 'if(map.validate?.()===false||map.validateExtras?.()===false)')
        swap('Object.assign(body,s.hero)','Object.assign(body,s.hero);Object.assign(bag,s.bag)')
        swap('finish(){hero.rotation.y=yaw;orbit(0)}','finish(){hero.rotation.y=yaw;orbit(0);hud(0)}')
        swap('const facts=[map.objective(),...s.origin.notes.slice(-2)]',
             "hud(0);el('notes').querySelector('p').scrollTop=0;\n    const facts=[map.objective(),...brief(api)]")
        swap('function nearest(){',"""const reach=a=>hypot(max(0,abs(p.x-a.x)-(a.half||0)),p.z-a.z);
  function nearest(){""")
        swap('const h=hypot(p.x-a.x,p.z-a.z);','const h=reach(a);')
        swap("listen(el('dress'),'click',dress);","""listen(el('dress'),'click',dress);
  const meter=connect(api,{listen,el,put,carrying,busy:()=>active||cut||err,reading:()=>reading,
    close:()=>{if(reading)toggleBook()},checkpoint:()=>checkpoint().catch(failed)});""")
        swap('&&b.energy>.35;', '&&b.energy>3&&!(b.hits&&!b.bound&&b.hp<=20);')
        swap('if(!a||cut||active||reading||err)return;',"""if(cut||active||reading||err)return;
    if(!a){
      const gap=v=>reach(v)-v.r;
      const item=nearby().sort((a,b)=>gap(a)-gap(b))[0];
      tell(item&&gap(item)<4?'再靠近约 '+Math.ceil(gap(item)*2)/2+' 米，出现黄色提示后按 F。':'靠近物件或同伴，看到黄色提示后按 F。',2);
      return;
    }""")
        swap("put('mark',value(target.label));","""const dist=hypot(p.x-target.x,p.z-target.z);
          put('mark',value(target.label)+(target.r&&dist>target.r?' · '+Math.ceil(dist)+' 米':''));""")
        swap('const v=carry?1.6:low?1.48:run?5.2:3;', 'const v=(carry?1.6:low?1.48:run?5.2:3)*speedFactor(b);')
        swap("const mode=carry?'carry':dist===0?'rest':", "const mode=dist===0?'rest':carry?'carry':")
        swap('recordStep(walk,kind);applyStride(b,bag,kind)', 'walking=kind;recordStep(walk,kind);applyStride(b,bag,kind,1,api.s.world.wet)')
        swap('map.update(dt,step/HZ);','warning="";map.update(dt,step/HZ);')
        swap("put('stats','生命 '","meter(warning);put('stats','生命 '")
        swap('view:{actorVisible:hero.visible,arm}', 'area,warning,vitals:{...body},inventory:{...bag},view:{actorVisible:hero.visible,arm}')
    return src

def variant(run,g,render,old):
    if hashlib.sha256(old.encode()).hexdigest()!=CONTROL:
        raise ValueError('P5 control changed')
    (run/'P5.html').write_bytes(old.encode())
    for f in ('sx-play.js','sx-input.js'):
        path=g/f
        path.write_bytes(once(b.read(path),'animwar.p5.prologue.','animwar.p55.prologue.').encode())
    b.module82=module
    try:
        html=render()
    finally:
        b.module82=p.original
    html=once(once(html,'data-build="r83"','data-build="p55"'),' · R8.3</title>',' · P5.5</title>')
    html=once(html,'<button id="notesButton">','<button id="lowPose">蹲下</button><button id="notesButton">')
    html=once(html,'<div id="meter">','<div id="threat" hidden></div><div id="meter"><div id="supplies"></div>')
    html=once(html,'<button id="dress">','<button id="drink">H　喝水</button> <button id="meal">吃干粮</button> <button id="dress">')
    html=once(html,'<button id="backField">','<div class="field-actions"><button id="backField">')
    html=once(html,'包扎左臂</button></section>', '包扎左臂</button></div></section>')
    html=once(html,'</style>',b.read(HERE/'field.css')+'</style>')
    if 'animwar.p5.' in html:raise ValueError('old storage space')
    return html

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--label',default=uuid.uuid4().hex)
    cli.add_argument('--work-root')
    args=cli.parse_args()
    p.build(args.label,args.work_root,variant)

