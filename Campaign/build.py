"""Build a self-contained developer preview from source in a fresh, untracked run."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import posixpath
import re
import runpy
import subprocess
import sys
import tempfile
import uuid

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
FROZEN = '4b3b61a22e4340bcdbcceb2f6d662d672ee2bd4c5f3ca5fa9ef009e7d4d5aa9f'
P4 = '9ab544dbd17537a853e9eaa0bda261330a711910c5dd79a54e5df5a109700b67'
R8 = '17d2a7f73ef45abcd5322182500ca6e8f59262cdbf68caf07928e278ce5a2f11'
FEATURES = ('legs', 'arms', 'carry')
R82 = '52727a153dce223566571fec5105c4737ae73cc227b66c6ee56353f2761a89c5'
FEATURES83 = ('stride', 'prone', 'slope')


def read(file):
    return file.read_text(encoding='utf8')


def once(text, before, after):
    if text.count(before) != 1:
        raise ValueError('Source changed at ' + before[:60])
    return text.replace(before, after)


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def encode(data):
    return base64.b64encode(data).decode('ascii')


def destination(label, parent):
    if not re.fullmatch('[a-zA-Z0-9_-]{1,48}', label):
        raise ValueError('Invalid label')
    base = Path(parent) if parent else ROOT / '.m9-work'
    if not base.is_absolute() or '..' in base.parts or base == Path(base.anchor):
        raise ValueError('Expected an absolute work root')
    if base != ROOT / '.m9-work' and (base.is_relative_to(ROOT) or ROOT.is_relative_to(base)):
        raise ValueError('Use the default work root or an independent directory')
    base = base / 'runs'
    for folder in [*reversed(base.parents), base]:
        folder.mkdir(exist_ok=True)
        if (folder.resolve() != folder or folder.is_symlink() or
                getattr(folder.lstat(), 'st_file_attributes', 0) & 1024):
            raise ValueError('Refusing redirected parent ' + str(folder))
    run = base / ('campaign-' + label)
    run.mkdir()
    return run


def configure(game):
    # Extract the input / movement and evidence phases intact. Survival now uses the shared core.
    play = game / 'sx-play.js'
    head, tail = read(play).split('function stepSX(){')
    motion = tail[tail.index(' function key(c)'):tail.index(' p.energy=clamp(')]
    evidence = tail[tail.index(' if(sxWait&&(sx.tick>='):tail.index(' if(D24BANK)riverStep24();')]
    adapter = read(HERE / 'adapters/river-step.js')
    adapter = once(once(adapter, '/* R71_MOTION */', motion), '/* R71_PERCEPTION */', evidence)
    play.write_bytes((head + adapter).encode())
    prefix = 'animwar.shuangxi.d24.r71.'
    for name in ('sx-play.js', 'sx-input.js'):
        src = game / name
        src.write_bytes(once(read(src), prefix, 'animwar.campaign.prologue.').encode())
    view = game / 'sx-view.js'
    view.write_bytes(once(read(view), "sxVersion='D2.4-R7.1'", "sxVersion='归途 · 战役联调'").encode())
    travel = game / 'travel24.js'
    text = once(read(travel), "find('footer').after(nav)", "// Practice entrances stay in the frozen comparison build.")
    text = once(text, "教堂内部尚未开放';", "教堂内部尚未开放';\n  offerHandoff();")
    travel.write_bytes(text.encode())


def cast(game):
    # Reuse the actual R7.1 skinned parts. The free-roam rig owns the pose, not
    # the old demo's wardrobe, renderer, scene or input listeners.
    art = read(game/'rabbit.js').split('const gun=makeRifle(')[0]
    art = once(art, 'green=0x939439', 'green=tint')
    art = once(art, 'red=0xf13c34', 'red=scarfColor')
    return '\n'.join([read(game/'three.js'), 'window.fieldActor=function(tint,scarfColor){',
                      read(game/'toon.js'), read(game/'pack.js'), art,
                      'return {hero,torso,head,ears,eyes,arms,legs,ribbons,gear,steelCap}};'])


def section(src, start, stop, replacement):
    if src.count(start) != 1 or src.count(stop) != 1:
        raise ValueError('Source changed at ' + start)
    return src[:src.index(start)] + replacement + src[src.index(stop, src.index(start)):]


def prepare_r8(game):
    rabbit = game / 'rabbit.js'
    rabbit.write_bytes(section(read(rabbit), 'for(const side of [-1,1]){\n  const upper=oval',
                               'const gun=makeRifle(', read(HERE/'r8/limbs.js')+'\n').encode())
    for name in ('sx-play.js', 'sx-input.js'):
        src = game / name
        src.write_bytes(once(read(src), 'animwar.campaign.prologue.', 'animwar.r8.prologue.').encode())
    view = game / 'sx-view.js'
    source = once(read(view), ' tpsVaultPose(p,dt);', ' tpsVaultPose(p,dt);\n tailorR8(p);')
    view.write_bytes((source+'\n'+read(HERE/'r8/weapon.js')+'\n').encode())


def module_source(key, r8):
    src = read(HERE / key)
    if not r8:
        return src
    if key == 'web/actors.mjs':
        return read(HERE / 'r8/actors.mjs')
    if key == 'core/store.mjs':
        return once(src, 'animwar.campaign.', 'animwar.r8.')
    if key in ('chapters/c1-map.mjs', 'chapters/c2-map.mjs'):
        src = "import {markFloor} from '../web/actors.mjs';\n" + src
    if key == 'chapters/c1-map.mjs':
        src = once(src, '    const g=shapes[name]', "    if(name==='block'&&!rx&&!ry&&!rz)markFloor(root,x,y,z,w,h,d);\n    const g=shapes[name]")
    if key == 'chapters/c2-map.mjs':
        src = once(src, '    if(parent){', '    if(!parent&&shape===cube&&!yaw&&!bank&&!pitch)markFloor(root,x,y,z,w,h,l);\n    if(parent){')
        src = "import {litter} from '../r8/litter.mjs';\nimport {handlers} from '../r8/carry.mjs';\n" + src
        src = section(src, '  for(const child of patient.children)', '  const knot=rock',
                      '  const breathe=litter(ctx,k,bed,patient);\n')
        src = once(src, 'rock(-.23,0,-.26,.13,.143,.13', 'rock(-.27,.035,-.26,.075,.066,.084')
        src = section(src, '  let walkPhase=0,lastX=p.x,lastZ=p.z;', "  point({id:'lift',",
                      '  let lastX=p.x,lastZ=p.z;\n  const {take,step}=handlers(ctx,bed,nurse,knot,note,resting,breathe);\n')
        src = section(src, '    walkPhase+=dt*amount*6.1;', '    lastX=p.x;lastZ=p.z;', '    step(dt,t,amount);\n')
    return src


def module82(key, features, revision=()):
    if 'stride' in revision and key in ('r82/legs.mjs', 'r82/stride.mjs'):
        return read(HERE / 'r83' / Path(key).name)
    src = module_source(key, True)
    if key == 'core/store.mjs':
        return once(src, 'animwar.r8.', 'animwar.r83.' if revision else 'animwar.r82.')
    if key == 'web/actors.mjs':
        src = once(src, 'walk(phase,amount=1,low=0,t=phase)', 'walk(phase,amount=1,low=0,t=phase,info={})')
        if 'legs' in features:
            src = "import {plant} from '../r82/legs.mjs';\n" + src
            src = "import {posture,march} from '../r82/stride.mjs';\n" + src
            src = once(src, '    skin.position.y=floor', '    low=posture(a,low,info);\n    skin.position.y=floor')
            src = once(src, 'w<.5||d<.5', 'min(w,d)<.03||max(w,d)<.5')
            src = once(src, 'function floor(root,{x,z})', 'function floor(root,{x,z},detail=false)')
            src = once(src, 'if(abs(x-o.x)', 'if((detail||min(o.w,o.d)>=.25)&&abs(x-o.x)')
            src = section(src, '    for(const k of legs){', '    for(const k of arms)arm',
                          '    plant({a,root,skin,torso,legs,scale,hip,phase,amount,low,t,info,floor,hinge,span,v});\n')
            src = once(src, '    for(const k of arms)arm',
                       '    if(info.mode)march({a,arms,arm,v,low,amount,info,t,torso,head});\n'
                       '    else for(const k of arms)arm')
    if key == 'web/field.mjs':
        src = once(src, 'heading+wrap(atan2(p.x-ax,p.z-az)-heading)*.42',
                   'heading+clamp(wrap(atan2(p.x-ax,p.z-az)-heading)*.42,-.45,.45)')
        src = once(src, '  function motion(_,b,dt){', "  let gait='rest';\n  function motion(_,b,dt){")
        src = once(src, '    return mode;', '    gait=mode;\n    return mode;')
        src = once(src, '    hero.userData.walk(stride,gesture,low?1:0,step/HZ);',
                   '    hero.userData.pain=body.pain??0;\n'
                   "    if(!carrying())hero.userData.walk(stride,gesture,low?1:0,step/HZ,"
                   "{dt,pain:hero.userData.pain,mode:gait});")
    if key == 'chapters/c2-map.mjs' and 'carry' in features:
        src = once(src, '../r8/carry.mjs', '../r82/carry.mjs')
        src = once(src, '    step(dt,t,amount);',
                   '    step(dt,t,amount,p.x-lastX,p.z-lastZ,hero.userData.pain??0);')
    return src


def prepare82(game, features):
    for name in ('sx-play.js', 'sx-input.js'):
        src = game/name
        src.write_bytes(once(read(src), 'animwar.r8.prologue.', 'animwar.r82.prologue.').encode())
    if 'arms' in features:
        view = game/'sx-view.js'
        view.write_bytes(once(read(view), read(HERE/'r8/weapon.js'), read(HERE/'r82/weapon.js')).encode())


def prepare83(game, revision):
    for name in ('sx-play.js', 'sx-input.js'):
        src = game/name
        src.write_bytes(once(read(src), 'animwar.r82.prologue.', 'animwar.r83.prologue.').encode())
    if 'prone' in revision:
        view = game/'sx-view.js'
        view.write_bytes(once(read(view), read(HERE/'r82/weapon.js'), read(HERE/'r83/weapon.js')).encode())
    if 'slope' in revision:
        runpy.run_path(str(HERE/'r83/camera.py'))['apply'](game)


def pack_modules(r8=False, features=(), revision=()):
    # Native ESM, with a local import map for file://. No runtime CDN, eval or package manager.
    urls = {}
    def bundle(key):
        if key in urls:
            return
        if not re.fullmatch(r'(core|adapters|chapters|web|r8|r82|p55)/[A-Za-z0-9_-]+\.mjs', key):
            raise ValueError('Invalid module path '+key)
        urls[key] = ''
        def rewrite(match):
            child = posixpath.normpath(posixpath.join(posixpath.dirname(key), match[2]))
            bundle(child)
            return match[1]+'aw/'+child+match[3]
        body = module82(key, features, revision) if features else module_source(key, r8)
        source = re.sub(r"""(\bfrom\s*['"])(\.[^'"]+\.mjs)(['"])""", rewrite, body)
        urls[key] = 'data:text/javascript;base64,' + encode(source.encode())
    bundle('web/app.mjs')
    return json.dumps({'imports': {'aw/'+k:v for k,v in urls.items()}}, separators=(',', ':'))


def render(actors, game, r8=False, features=(), revision=()):
    html = once(read(HERE/'web/index.html'), '/*STYLE*/', read(HERE/'web/style.css')+'\n'+read(HERE/'web/field.css'))
    if r8:
        html = once(html, '<html lang="zh-CN">', '<html lang="zh-CN" data-build="r8">')
        html = once(html, '半封家书</title>', '半封家书 · R8</title>')
    if features:
        html = once(html, 'data-build="r8"', 'data-build="r82"')
        html = once(html, ' · R8</title>', ' · R8.2</title>')
    if revision:
        html = once(html, 'data-build="r82"', 'data-build="r83"')
        html = once(html, ' · R8.2</title>', ' · R8.3</title>')
    html = once(html, '/*ACTORS*/', actors)
    return once(once(html, '/*IMPORTS*/', pack_modules(r8, features, revision)), '/*RIVER*/', encode(game))


def comparison(p4, r8):
    source = read(HERE / 'r8/compare.html')
    scene = read(ROOT / 'GameChecker/v22/animwar.mjs').split('function vertices(mesh)')[0]
    for key, data in [('__STAGE__', scene.encode()), ('__P4__', p4), ('__R8__', r8)]:
        source = once(source, key, encode(data))
    return source.encode()


def comparison82(r8, current, modern=False):
    # Share the controls and responsive layout, without changing the old player.
    source = read(HERE/'r8/compare.html')
    source = source.replace('R8', 'R8.2').replace('P4', 'R8')
    for before, after in [
        ('id="r8"', 'id="r82"'), ('id="p4"', 'id="r8"'),
        ('原版', '原版对照'), ('重制版', '动作重构'), ('接过担架', '接过担架 · 一起走'),
        ('max="270" value="222"', 'max="501" value="297"'),
        ('7.40 / 9.00 s', '9.90 / 16.70 s'), (' / 9.00 s', ' / 16.70 s'),
        ('t=7.4,', 't=9.9,'), ('if(t>9)', 'if(t>16.7)'), ('Math.min(270,', 'Math.min(501,'),
        ('<button id="key">回到 7.40 秒', '<button id="key">起步</button><button id="lift">抬起'),
        ("$('#key').onclick=()=>seek(222);",
         "$('#key').onclick=()=>seek(282);\n$('#lift').onclick=()=>seek(156);"),
        ('拖动时间轴逐帧查看，空格键播放或暂停。', '前 9 秒抬起担架，随后横移、斜退、急停和直行。'),
        ('import {tableau}', 'import {tableau,replay}'),
        ('window.show=(t,v)=>{const c=s.pose(t);s.draw(v);return c};', 'window.show=replay(s);')
    ]:
        source = once(source, before, after)
    if modern:
        source = source.replace('id="r82"', 'id="r83"').replace('id="r8"', 'id="r82"')
        source = re.sub(r'\bR8(?:\.2)?\b', lambda m: 'R8.3' if m[0]=='R8.2' else 'R8.2', source)
    scene = read(ROOT/'GameChecker/v23/stage.mjs')
    scene = once(scene, 'const views={', 'const views={...' + read(HERE/'r82/views.json') + ',')
    scene += '\n' + read(HERE/'r82/replay.mjs')
    if modern:
        scene = once(scene, 'const views={', '''const views={
          fore:[[1.44,1.07,-2.19],[0,.86,0],43],detail:[[1.65,.42,-.79],[0,.31,0],31],''')
        scene += '\n' + read(HERE/'r83/solo.mjs')
        source = once(source, '<h2>接过担架 · 一起走</h2>',
                      '<div class="controls" role="group" aria-label="动作">'
                      '<button data-take="0" aria-pressed="true">抬担架</button>'
                      '<button data-take="1" aria-pressed="false">正常步行</button>'
                      '<button data-take="2" aria-pressed="false">受伤步行</button></div>')
        source = once(source, '<footer><span>', '<footer><span id="tip">')
        source = once(source, 'function draw(){', read(HERE/'r83/compare.js')+'\nfunction draw(){')
        source = once(source, 'import {tableau,replay}', 'import {tableau,preview}')
        source = once(source, 'window.show=replay(s);', 'window.show=preview(s);')
        source = once(source, '.show(t,view);', '.show(t,view,take);')
        source = once(source, "t.toFixed(2)+' / 16.70 s'", "t.toFixed(2)+(take?' / 2.00 s':' / 16.70 s')")
        source = once(source, 'if(t>16.7)', 'if(t>(take?2:16.7))')
        source = once(source, 'Math.min(501,', 'Math.min(+$("#time").max,')
    for key, data in [('__STAGE__', scene.encode()), ('__R8__', r8), ('__R8.2__', current)]:
        source = once(source, key, encode(data))
    return source.encode()


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument('--label', default=uuid.uuid4().hex)
    cli.add_argument('--r8', action='store_true', help='Build R8 beside the byte-identical P4 control')
    cli.add_argument('--r82', action='store_true', help='Build R8.2 beside the byte-identical R8 control')
    cli.add_argument('--r83', action='store_true', help='Build R8.3 beside the byte-identical R8.2 control')
    cli.add_argument('--module', action='append', choices=FEATURES+FEATURES83, help='Isolated developer build, no comparison')
    cli.add_argument('--work-root', default=os.environ.get('ANIMWAR_WORK_ROOT'))
    opt = cli.parse_args()
    allowed = FEATURES83 if opt.r83 else FEATURES if opt.r82 else ()
    if sum((opt.r8, opt.r82, opt.r83)) > 1 or not set(opt.module or ()).issubset(allowed):
        cli.error('Choose one edition and only its modules.')
    if sha(ROOT / 'D24R71/dist/river.html') != FROZEN:
        raise ValueError('R7.1 changed')
    run = destination(opt.label, opt.work_root)
    print(run, flush=True)
    with tempfile.TemporaryDirectory(dir=run, prefix='src-') as folder:
        temp = Path(folder)
        runpy.run_path(str(ROOT/'D24R71/make.py'))['overlay'](temp)
        def compile_page():
            subprocess.run([sys.executable, '-I', '-B', '-X', 'utf8', 'make.py'], cwd=temp, check=True)
            return temp/'dist/river.html'
        if sha(compile_page()) != FROZEN:
            raise ValueError('R7.1 source rebuild mismatch')
        configure(temp/'game')
        actors = cast(temp/'game')
        game = compile_page().read_bytes()
        if b'animwar.shuangxi.d24.r71.' in game:
            raise ValueError('Old save namespace in candidate')
        html = render(actors, game)
        if opt.r8 or opt.r82 or opt.r83:
            if hashlib.sha256(html.encode()).hexdigest() != P4:
                raise ValueError('P4 control changed')
            with (run/'P4.html').open('xb') as control:
                control.write(html.encode())
            prepare_r8(temp/'game')
            html = render(cast(temp/'game'), compile_page().read_bytes(), True)
            if hashlib.sha256(html.encode()).hexdigest() != R8:
                raise ValueError('R8 control changed')
            if opt.r82 or opt.r83:
                with (run/'R8.html').open('xb') as control:
                    control.write(html.encode())
                features = FEATURES if opt.r83 else opt.module or FEATURES
                prepare82(temp/'game', features)
                html = render(cast(temp/'game'), compile_page().read_bytes(), True, features)
                if opt.r83:
                    if hashlib.sha256(html.encode()).hexdigest() != R82:
                        raise ValueError('R8.2 control changed')
                    with (run/'R82.html').open('xb') as control:
                        control.write(html.encode())
                    revision = opt.module or FEATURES83
                    prepare83(temp/'game', revision)
                    html = render(cast(temp/'game'), compile_page().read_bytes(), True, FEATURES, revision)
    out = run/'Homeward.html'
    with out.open('xb') as f:
        f.write(html.encode())
    if opt.r8:
        with (run/'compare.html').open('xb') as f:
            f.write(comparison((run/'P4.html').read_bytes(), out.read_bytes()))
    elif opt.r83 and not opt.module:
        with (run/'compare.html').open('xb') as f:
            f.write(comparison82((run/'R82.html').read_bytes(), out.read_bytes(), True))
    elif opt.r82 and not opt.module:
        with (run/'compare.html').open('xb') as f:
            f.write(comparison82((run/'R8.html').read_bytes(), out.read_bytes()))
    print(json.dumps(dict(file=str(out),hash=sha(out),baseline=FROZEN), ensure_ascii=False))


if __name__ == '__main__':
    main()
