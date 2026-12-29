"""Offline release report. All inputs are archived observations and ordinary HTML links."""
from pathlib import Path
import base64, hashlib, json, sys, html
qa=Path(__file__).resolve().parent
q=qa.parent
root=q.parent
gc=root/'GameChecker'/'reports'
ev=q/'evidence'
preview='--preview' in sys.argv
def read(p): return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(p,s): p.write_text(s,encoding='utf-8')
def extract(dest,data):
    raw=base64.b64decode(data.split(',',1)[1],validate=True)
    if dest.is_file(): assert dest.read_bytes()==raw
    else: dest.write_bytes(raw)
def pair(key,name):return [f'evidence/{a}-{key}/{name}' for a in ('Q0','QZ')]
def refs(key,name='checks.json'):return [[p,v+' 数据'] for p,v in zip(pair(key,name),['W','R'])]
def forms(name):return [f'../GameChecker/reports/{a}-proof/{name}' for a in ('Q0','QZ')]
def final_dir(name):return 'QZ-v2-view' if name=='view' else 'QZ-'+name
def reports(name):
    tag=final_dir(name)
    return [[f'../GameChecker/reports/Q0-{name}/report.html','W 报告'],[f'evidence/{tag}/{tag}/report.html','R 报告']]
def raw(name,f):return [gc/('Q0-'+name)/'raw'/f,ev/final_dir(name)/final_dir(name)/'raw'/f]
r0=read(q/'Q0.json')
d=sha(root/'D24R/dist/river.html')
assert d=='9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe'
assert sha(root/'D24R/dist/compare.html')=='58a3e6d9905c9c03108397f5d6e7bad682fca7f3e5c7f683c123fc5bbdf0cd0a'
g=[]
def add(i,short,kind,title,text,files,detail,reference,**kw):
    g.append(dict(id=i,short=short,kind=kind,title=title,text=text,files=files,detail=detail,refs=reference,**kw))
add('04','起身后退','实机渲染 · 半速','从告示牌下起身，能退回来吗？','渡口同一位置，Z 后等待 21 步，Z 与 W 同按 4 步，再按 S。第 26 步出现分歧。',pair('paired','board.mp4'),'修复前，起身时仍可往低处钻，站直后退不出去。修复后，每个移动方向都会检查最终姿势需要的空间。30 Hz 采集，15 fps 播放，共 56 帧。',refs('paired','board.json'),frames=56,hz=15,cols=['观察值','原版 W','修复版 R'],rows=[['第 26 步','身体与牌面重叠','无重叠'],['后退 30 步','0 m','1.561 m']])
add('05','秤房桌边','同输入重建 · A21','桌边伏姿保留身体','第 1,589 步，桌沿缩短肩位射线，抬镜后已有约 2.47 米空间。',pair('camera','A-21-2.jpg'),'根据相机最终位置和视线纵深判断。砝码下的纸在这个朝向仍处于画外，转向靠近后可取得。',refs('camera','camera.json'))
add('05','柳滩石边','同输入重建 · B42','抬镜后，角色不再消失','第 3,175 步，最初射线仅 1.77 米，抬镜后距离约 2.21 米。',pair('camera','B-42-3.jpg'),'保持姿态 1.5 秒，45 个模拟步中角色被隐藏的步数从 45 降到 0。瞄准、细看和翻窗仍走原有镜头路径。',refs('camera','camera.json'))
add('05','草捆与矮墙','追加复现 · 复玩 C09','更近的肩位仍能看见头盔','Q 后向前爬 4 秒，草捆把镜头压到 1.59 米。修复版在近处逐渐增大视野，画面中的头盔仍偏大。',pair('near','C-9-1.jpg'),'首次复玩暴露的同类边界。两版位置、俯仰、朝向、生命和镜头坐标一致。原地再等 45 步，可见从 0 步变为 45 步。过近仍保留防穿镜保护。',refs('near')+[['../GameChecker/reports/Q5-blind/C/0009.jpg','复玩原图']])
add('01','进度覆盖','两个页面 · 同局','旧页尝试保存，原进度留在哪？','主套件从第 12 步分叉，先保存到 66 步，旧页在第 24 和 36 步暂停。修复前只剩 36 和 24，修复后保留 66 和 12。',pair('paired','earlier.jpg'),'图中为独立补测，两个页面从 18 步分叉。原版存到 72 后被旧页改到 54。修复版保留 72 并告知冲突。旧页进度超过新页、另一局接管也分别复测。',refs('paired')+reports('m4-restore'),group='存档与交互')
def present(c):
    return html.escape(c.get('message',''))
def rows_for(f,ids):
    lookups=[{c['id']:c for c in read(p)['checks']} for p in raw('m4-restore',f+'-w.json')]
    for i in ids:assert not lookups[0][i]['ok'] and lookups[1][i]['ok']
    return [[present(a[i]) for a in lookups] for i in ids]
add('02','写入失败','存储 · 刷新实测','内容写入后，主键却被拒绝','在指定写入处抛出拒写异常，再用原单页真实刷新。A、B 和 C 代表三局，数字为安全记录步号。',[],'若后续步骤失败，反向恢复本次已成功改写的键。只恢复仍然保持本页写值的记录，避免撤回别人刚保存的内容。',reports('m4-restore')+reports('m4'),cols=['原版 W','修复版 R'],rows=rows_for('reload',['reload/'+s for s in ['empty-marker','missing-marker','broken-marker','backup','history-data','history-marker']]))
add('03','损坏回退','存储 · 人工注入','六种异常记录都应回到合法槽位','只改动一个字段，验证没有将非法状态存回另一槽。',[],'同时保留正常章节、取用物资、车队、过河和真实闻声记录。人工注入测的是恢复能力，不能据此推算自然发生率。',reports('m4-restore'),cols=['原版 W','修复版 R'],rows=rows_for('integrity',['integrity:'+s for s in ['water','roll','energy','bank','premature','forgotten']]))
add('08','开箱提示','实机渲染 · 41,216 ms','箱盖已经抬起，旧提示应当撤下','伏姿尝试，蹲起后立即重试。原版进度达到 9% 时仍提示伏得太低。',pair('boxaligned','retry-41216.jpg'),'成功进入互动后只清除相应失败提示。真实按键对照和九次固定相位复测分别留证。',refs('boxaligned','box.json'))
add('08','靠近后重试','复玩 A12 · 第 892 步','已经开始掀盖，旧提示仍在','在距离不够时按 F，前移 1.45 秒再按 F。原版和第一轮修复仍显示距离不足。',pair('tips8','A-12-1.jpg'),'成功互动时取消上次失败的提示。开箱后的搜索、拾取和净纱包扎仍可完成。',refs('tips8')+[['../GameChecker/reports/QX-blind/A/0012.jpg','复玩原图']])
add('08','路单朝向','复玩 A17 · 第 1,360 步','先让玩家知道需要转身','原版会提示可以按 F，按下后才说明要面朝桌面。',pair('tips8','A-17-0.jpg'),'在当前朝向无效时先说明下一步。保持原操作，随后可以把路单抄进家书。',refs('tips8'))
add('05','教堂近景','复玩 B48 · 第 4,057 步','路牌把镜头压到 46 厘米','此时镜头已非常靠近人物，仍保留防穿镜隐藏，并提示转动视角或横移。',pair('tips8','B-48-1.jpg'),'后退后主体恢复，提示消失。第 50 张可在岔路中央互动。极近角度依然无法看到完整身体。',refs('tips8')+[['evidence/QZ-church/camera.json','位置与事件']])
add('09','教堂页脚','完整章节 · 结算','同一局，版本名保持一致','原版菜单写着 D2.4-TPS，到教堂外变成 D2.4-D1。修复版两处均为 D2.4-R。',forms('outcome.jpg'),'旧名称是两个独立写死的文案。未发现剧情真的切换到了 D1。两处显示共用版本名，三次原路验证。',[[p,'菜单 '+v] for p,v in zip(forms('title.jpg'),['W','R'])])
add('10','桥下遇袭','相位重建 · C33','直走也可能被木桥北岗看到','桥板会挡住玩家的第三人称镜头。北岗守兵从侧面观察时，三发命中弹线均从桥板下穿过。',pair('sight','C-33.jpg'),'三次弹线分别比桥板下沿低约 1.15、0.99 和 0.85 米。仅说明遇袭原因，未改变敌方发现、瞄准和伤害。',refs('sight','sight.json')+[[p,v+' 遇袭前'] for p,v in zip(pair('sight','C-31.jpg'),['W','R'])])
add('11','涉水精力','实际状态 · 6 秒','停在水里，精力仍在消耗','同一位置不动 180 步，三次均从显示值 72 变为 59。岸边对照恢复精力。',forms('wet.mp4'),'涉水时显示实时精力值，失血与脱力提示优先。没有调整体力消耗或物资收益。',[[p,v+' 记录'] for p,v in zip(forms('proof.json'),['W','R'])])
g[-1].update(hz=10,frames=61)
# Extract exactly the original JPEG and PCM container bytes from the checker.
media=ev/('review-preview' if preview else 'review')
media.mkdir(exist_ok=True)
audios=[]
for side,k in enumerate(['W','R']):
    def source_file(t):
        return ev/'R4-av'/(t+'.json') if preview and side else raw('view',t+'-w.json')[side]
    visual=read(source_file('visual'))
    audio=read(source_file('audio'))
    if not preview:assert visual['sha256']==audio['sha256']==[r0['digest'],d][side]
    for scene in ['fruit','warning','release']:
        m=next(m for m in visual['media'] if m['id']=='visual-W-narrow-'+scene)
        extract(media/(k+'-'+scene+'.jpg'),m['image'])
    extract(media/(k+'-toggle.wav'),next(m['audio'] for m in audio['media'] if m['id']=='toggle'))
    audios.append(audio['checks'][-1]['message'])
for i,(scene,title,txt) in enumerate([('fruit','落果','刚进院时，拾取文字的后半段藏在触控按钮下面。'),('release','窗洞','对准窗洞的提示原本被右侧按键遮挡。'),('warning','断桥预警','桥头预警和查看布条的指令需要同时显示。')]):
    add('06',title+'提示','触控模拟 · 320 × 640',title+'，不再被触控按钮遮住',txt,[str((media/(v+'-'+scene+'.jpg')).relative_to(q).as_posix()) for v in 'WR'],'在 320 × 640 和 390 × 844 竖屏上，提示区避开了下方触控按钮。另跑 844 × 390 和 1280 × 720。手机真机、安全区和自定义字号未测。',reports('view'),vertical=True,group='界面与声音' if not i else '')
add('07','静音残留','浏览器音频总线 · WAV','静音后，不该再响四次','先让预警发声，随即在手记里静音。分别播放下方录音，可听到修复前的后续声音。',[(media/(v+'-toggle.wav')).relative_to(q).as_posix() for v in 'WR'],'只停止正在播放和已排程的短音效，保留游戏内听觉事件。静音枪响仍能引起敌兵反应。',reports('view'),cols=['原版 W','修复版 R'],rows=[audios])
def wolf(name,label,title,n):
    add('W',label,'60 Hz 采集 · 24 fps 慢放',title,'左侧回看更早的 TPS，右侧为本轮 R。W 已引入狼兵动作修复，点击下方链接可独立查看 W 原片。',['evidence/QZ-watch/'+v+'-'+name+'.mp4' for v in ['TPS','R']],'沿用原项目的观察机位。没有指定敌人的警戒状态或动作。W 和 R 的模拟步与警戒状态逐帧相符，图像字节仍有微小差异。自然度留给真人对照。',[['evidence/QZ-watch/W-'+name+'.mp4','本轮基线 W 原片'],['evidence/QZ-watch/clips.json','拍摄记录'],['evidence/QZ-wolf/wolf.json','骨骼与事件']],labels=['更早的 TPS','本轮 R'],frames=n,hz=24,group='历史对照与坡地实测' if name=='patrol' else '')
wolf('patrol','狼兵巡逻','脚掌支撑与移动节奏',230)
wolf('alert','狼兵警戒','从转头到举枪',158)
add('12','东桥坡地','复玩 B53 · 几何核验','看着像站在横梁上','北坡伤兵在井台后约 12 米。两者在屏幕上重叠，伤兵一脚接地。远处续运车四轮均接地，胎面高侧仍有嵌入。',['evidence/Q0-east/B-53.jpg','evidence/QZ-east/B-53.jpg'],'续运车原先仅沿轮胎中央纵弧校正。修复前高侧胎缘入地 8.72～9.70 厘米。补测内外缘并同步车身和碰撞后，静止四轮离地 0.82～1.66 毫米。沿离场路线另验 1,468 次完整轮胎。',[['../GameChecker/reports/Q5-blind/B/0053.jpg','复玩原图'],['evidence/Q0-east/east.json','W 顶点'],['evidence/QZ-east/east.json','R 顶点'],['evidence/wheel-R-full/wheel.json','离场 387 帧']],cols=['四轮胎缘（毫米）','左后','左前','右后','右前'],rows=[[v]+[f"{w['gap']*1000:+.2f}" for w in read(ev/(k+'-east/east.json'))['rows'][-2]['relay']['wheels']] for v,k in [('W','Q0'),('R','QZ')]])
film=[]
for k,expected in [('Q0',r0['digest']),('QZ',d)]:
    motion=read(ev/(k+'-film/result.json'))
    assert motion['sha256']==expected and motion['mp4']==sha(ev/(k+'-film/bag.mp4'))
    assert not motion['errors'] and motion['driver']==sha(qa/'bag-film.cjs')
    assert motion['reference']==sha(gc/'QY-blind/B/result.json') and len(motion['frames'])==123
    film.append([(r['seq'],r['time'],r['status']) for r in motion['frames']])
    plain=read(ev/(k+'-plain2/result.json'))
    assert plain['sha256']==expected and plain['driver']==sha(qa/'bag-release2.cjs')
    assert not plain['errors'] and len(plain['checks'])==2 and all(r['ok']==(k=='QZ') for r in plain['checks'])
    for fr in plain['frames']:assert fr['digest']==sha(ev/(k+'-plain2')/fr['file'])
assert film[0]==film[1]
add('13','抄单完成录像','普通章节实拍 · 半速','场景为何变成一片棕色？','从桌旁横移、抄单到放开手记后退。两段画面均取自浏览器中的普通单页，采样间隔 50 毫秒。',pair('film','bag.mp4'),'看第 1,094 步前后的视野变化。按 M 时，原版手记后方仍是棕色。两版的每次输入、每帧时钟、提示和命令文字相符。',refs('film','result.json')+refs('plain2','result.json'),hz=10,frames=123,group='过秤房视野')
for n,txt in [(17,'抄单后'),(35,'死亡读档后')]:
    add('13',txt+'棕屏','盲玩 B'+str(n)+' · 原输入复现',txt+'，急救袋挡住整个场景','过秤房蹲行至桌边，翻抄路单。近处急救袋的挂扣挡住镜头。原版画面中央仅一种颜色。角色坐标与生命值在两次复放中一致。',pair('plain2',f'B-{n}.png'),'道具接触镜头时仅在当前帧不画该道具。中央区域恢复至 124 种量化颜色，中心射线最近可见表面由 8.32 厘米变为 6.52 米。离开后急救袋重新绘制。',refs('bag')+[[f'../GameChecker/reports/QY-blind/B/{n:04d}.jpg','第三次复玩原图']])
for scene,label,desc,n in [
    ('wall','贴墙扳机','第 18 步查看准星受阻提示，第 22 步观察扣扳机后的弹药与首撞。',52),
    ('wall-shift','组合键开火','斜入墙角，先松开右键。第 25 步和第 30 步的弹药结算需要分开看。',55),
    ('window','撑窗落地','第 57 步留意视角与镜头。对照动作、双手支撑、落地和继续移动。',100)]:
    loc='evidence/QZ-W-motion/QZ-W-motion/'
    base='evidence/Q0-W-motion/Q0-W-motion/'
    traces=[loc+'tapes/'+scene+'-'+tag+'.json' for tag in ['D1','TPS']]
    tapes=[read(q/v) for v in traces]
    assert all(t['steps']==n and t['fps']==30 for t in tapes)
    assert tapes[1]['sha256']==d and not tapes[1]['issues'] and len(tapes[0]['issues'])>0
    assert tapes[0]['sha256']==sha(root/'D24D/dist/river.html')
    add('D1',label,'历史负例 · 30 fps',label+'，旧版与当前候选',desc,[loc+'movies/'+scene+'-'+v+'.mp4' for v in ['D1','TPS']],'这组问题在原版 W 中已经通过。D1 仅用于验证检查能发现历史异常。文件名中的 TPS 是兼容名称，右侧为本轮 R 普通单页。',[[base+'movies/'+scene+'-TPS.mp4','W 原片'],[traces[0],'D1 输入与状态'],[traces[1],'R 输入与状态'],[loc+'report.html','动作报告']],hz=30,frames=n,labels=['更早的 D1','本轮 R'],group='鼠标、准星和翻窗' if scene=='wall' else '')
defects=[
['AW01','P0','同局 66 步被旧页 24、36 步覆盖。','按本页保存来源拒绝过期写入，保留坏主槽后的有效恢复。',4],
['AW02','P1','第一次保存的主键被拒写后仍能续档。','拒写时撤回当前操作，逐项验证刷新和三局历史。',5],
['AW03','P1','注入负水量等异常后可污染备用槽。','校验物资、精力、过河和听闻，六类坏值均回退。',6],
['AW04','P1','渡口起身钻入牌下，按 S 退不出。','每轴检查目标姿势，原操作可退 1.561 米。',0],
['AW05','P2','秤房、柳滩和草捆处伏姿身体消失。','按抬镜后的距离与纵深恢复角色。三段复现均可见。',1],
['AW06','P2','320 × 640 触控按钮盖住三个提示。','在按键上方分层排版，四尺寸复测。',9],
['AW07','P2','按下静音，西桥警报还在播放。','停止当前和延迟声源，后续四段降到零。',12],
['AW08','P2','开箱仍提示伏得太低。','成功交互后撤掉旧提示，三组各三次。',7],
['AW09','P3','抵达教堂时版本名变化。','两处使用同一版本标记，完整剧情复核三次。',8],
['AW10','P3','桥下直走中枪，说明只提转弯。','补充桥侧可视性。三次弹道实测从桥板下通过。',8+1],
['AW11','P2','看不出涉水静止也消耗精力。','水中持续显示精力，六秒降幅可以直接读出。',10],
['AW12','P3','北坡续运车胎缘入地近 10 厘米。','补测两侧胎沿支撑，同步车厢和碰撞。',0],
['AW13','P1','过秤房抄单后画面全棕，读档仍遮挡。','仅在渲染时避开贴近镜头的随身物资。首次完成及读档均恢复。',0]]
for rec in defects:
    rec[-1]=next(i for i,a in enumerate(g) if a['id']==rec[0][-2:])
limits=[
['存档恢复','跨页保护能识别先后保存造成的冲突。localStorage 无法保证两个进程同一瞬间写入、浏览器在提交中崩溃或回滚被拒绝时的原子性。未覆盖任意篡改或全量字段组合。'],
['近景与草木','草捆近景可见头盔，画面仍紧。极近贴墙、细看和举枪保留防穿镜保护。草秆遮准星、急转时身体遮挡和动物表演自然度需真人持鼠连续确认。'],
['坡面与车轮','续运车强制离场的 387 帧中，另有 34 个轮次部分越出地形和 46 个已完全越出。只对这 80 个轮次核对逻辑高度，未假设界外存在可见地面。第一辆车过桥仍按原支撑和保护验收。'],
['设备与性能','桌面 Chrome、虚拟触屏和浏览器总线录音不覆盖手机真机、不同驱动、物理声卡及系统休眠。长测存在并发负载，偶发慢帧仍需独占环境定位。'],
['独立试玩','每轮三名 Agent 从空档按原图分步决策，未使用真人，也没有连续实时听觉。例数少、输入节奏与路线不同，抵达率不能用于比较难度。长输入回放会漂移。'],
['后续建议','优先在真机观察东桥远景、草捆近镜、外套拾取和按压反馈。保留追兵脱离提示及浅滩选择的观察样本。本轮未更改玩法、难度或剧情。']]
sessions=[]
for tag,label in [('QZ','最终 R'),('QY','第三次复玩'),('QX','第二次复玩'),('Q5','首轮复玩'),('Q0','原版 W')]:
    if preview and not (ev/(tag+'-score/checks.json')).is_file():continue
    a=read(ev/(tag+'-score/checks.json'))
    if tag=='QZ':assert a['sha256']==d
    people=[]
    for entry in a['guest']:
        base=gc/(tag+'-blind')/entry['id']
        assert sha(base/'result.json')==entry['receiptHash']
        r=read(base/'result.json')
        assert r['empty'] and not r['errors']
        rows=[{k:o.get(k) for k in ('seq','input','reason','file')} for o in r['rows']]
        people.append({**entry,'rows':rows,'base':'../'+base.relative_to(root).as_posix()+'/'})
    sessions.append({'title':label,'people':people})
if not preview:
    extended=[]
    for id in ['F','G']:
        base=gc/'QZ-long'/id
        r=read(base/'result.json')
        assert r['empty'] and not r['errors'] and r['sha256']==d and r['stop']!='timeout'
        rows=[{k:o.get(k) for k in ('seq','input','reason','file')} for o in r['rows']]
        extended.append(dict(id=id,rows=rows,base='../'+base.relative_to(root).as_posix()+'/',choices=[],stop=r['stop'],ms=r['ms']))
    sessions.insert(1,dict(title='最终 R · 长局',people=extended))
tests=[];times=[];summary=[];perf=''
hashes=[['Game Checker 1.0.0',r0['tree']],['W',r0['digest']],['R',d],['同局试玩',sha(root/'D24R/dist/compare.html')]]
if not preview:
    final=read(q/'QZ.json')
    assert final['digest']==d and final['tree']==r0['tree']
    assert not final['suitesTotals']['failed'] and not final['extrasTotals']['failed']
    assert read(ev/'QZ-watch/clips.json')['clips'][-1]['sha256']==d
    for k,expected in [('Q0',r0['digest']),('QZ',d)]:
        east=read(ev/(k+'-east')/'east.json')
        assert east['sha256']==expected and not east['errors']
        assert east['driver']==sha(qa/'east-depth.cjs')
        assert east['reference']==sha(gc/'Q5-blind/B/result.json')
        assert [t['seq'] for t in east['rows'][-3:]]==[52,53,54]
        for t in east['rows'][-3:]:
            assert 11<t['behindWell']<13
            assert len(t['relay']['wheels'])==4
            assert all(-0.098<w['gap']<-0.087 if k=='Q0' else abs(w['gap'])<.012 for w in t['relay']['wheels'])
        for stem,filename,driver,n,bad in [('east','tyre.json','tyre.cjs',12,12),('bag','checks.json','ledger-fix.cjs',6,2)]:
            v=read(ev/(k+'-'+stem)/filename)
            assert v['sha256']==expected and v['driver']==sha(qa/driver)
            assert len(v['checks'])==n and sum(not t['ok'] for t in v['checks'])==(bad if k=='Q0' else 0)
            if stem=='bag':
                assert v['phase']==4 and not v['errors'] and v['reference']==sha(gc/'QY-blind/B/result.json')
                if k=='Q0':orig=v
                assert [(t['x'],t['z'],t['tick'],t['road'],t['hp'],t['yaw'],t['pitch']) for t in v['log']]==[(t['x'],t['z'],t['tick'],t['road'],t['hp'],t['yaw'],t['pitch']) for t in orig['log']]
                for r in v['log']:
                    if 'image' in r: assert sha(ev/(k+'-bag')/r['image'])==r['sha']
    tread=read(ev/'wheel-R-full/wheel.json')
    assert tread['sha256']==d and tread['driver']==sha(qa/'wheel-candidate.cjs') and not tread['errors']
    assert len(tread['checks'])==5 and all(tread['checks'].values())
    for key in ('Q0','QZ'):
        result=read(ev/(key+'-near')/'checks.json')
        assert len(result['checks'])==2 and all(x['ok']==(key=='QZ') for x in result['checks'])
        assert result['sha256']==(d if key=='QZ' else r0['digest'])
    descriptions=[
     ('M1　基本动作与操作','4 组录放，新档、输入、剧情、层级及旧版负例。'),
     ('M2　动作与保护','28 项完整保护，297 条旧断言，273,885 帧矩阵和 328,944 帧工作线程。'),
     ('M3　通路与感知','告示牌、侧移、接近、射界、声音、传令与自主返回。'),
     ('M4　剧情与物资','桥梁和车队时序、伤员、见闻、资源与读档。'),
     ('M4　异常恢复','跨页、跨局、拒写、备用槽与人工损坏。'),
     ('M5　实机采集','4 个视口、浏览器音频输出、六个场景及长测。'),
     ('M6　组合与注入','新探索不再产生命中项，少一次按发现动态生成的检查，另逐条重放原输入。'),
     ('M8　外部接入','正常章、丢槽负例和独立录放。'),
     ('M7　独立试玩','空档操作、封存选择、情境复核和开箱分组。'),
     ('补测　双页与卡墙','旧页落后、反超、跨局和告示牌。'),
     ('补测　体验复现','两处可见性、门边、桥侧和涉水。')]
    def metric(t):return f"{t['passed']:,}/{t['total']:,}"
    def score(t):return ['../'+t['report'],metric(t)]
    for (title,desc),b,a in zip(descriptions,r0['suites']+r0['extras'],final['suites']+final['extras'],strict=True):
        assert b['job']==a['job']
        assert sha(root/a['report'])==a['hash'] and sha(root/b['report'])==b['hash']
        tests.append([title,score(b),score(a),desc])
    tests.append(['R5　草捆追加',[pair('near','checks.json')[0],'0/2'],[pair('near','checks.json')[1],'2/2'],'回测 W，固定 45 步等待后恢复原路径。'])
    extra=read(ev/'QZ-tips8/checks.json')
    assert extra['sha256']==d and len(extra['checks'])==3 and all(c['ok'] for c in extra['checks'])
    assert not any(c['ok'] for c in read(ev/'Q0-tips8/checks.json')['checks'])
    tests.append(['R5　提示追加',[pair('tips8','checks.json')[0],'0/3'],[pair('tips8','checks.json')[1],'3/3'],'距离重试、路单朝向和防穿镜提示。'])
    tests.append(['R5　轮胎全宽',['evidence/Q0-east/tyre.json','0/12'],['evidence/QZ-east/tyre.json','12/12'],'三次观察各四个车轮。强制离场的五项几何检查单列。'])
    tests.append(['R5　贴镜道具',[pair('bag','checks.json')[0],'4/6'],[pair('bag','checks.json')[1],'6/6'],'同一段抄单、离开、死亡、恢复与横移输入。'])
    tests.append(['普通单页　棕屏',[pair('plain2','result.json')[0],'0/2'],[pair('plain2','result.json')[1],'2/2'],'不插桩实测，不计入上面 6 条。'])
    summary=[['修复前主检查',metric(r0['suitesTotals'])],['修复后主检查',metric(final['suitesTotals'])],['补测与追加复现','9 + 23 通过'],['原输入重放','2,756 条']]
    for key,label,p in [('Q0','原版 W',raw('view','soak-w.json')[0]),('QZ','最终 R',raw('view','soak-w.json')[1])]:
        r=read(p)
        assert r['sha256']==(d if key=='QZ' else r0['digest']) and r['elapsedMs']>=1200000 and not r['errors']
        t=r['total']
        times.append(['../'+p.relative_to(root).as_posix(),label,round(r['elapsedMs']/1000,1),f"{t['n']:,}",str(t['p95'])+' ms',str(t['max'])+' ms',str(t['count'])])
        short=(gc/'Q0-quiet' if key=='Q0' else ev/'QZ-quiet/QZ-quiet')/'soak.json'
        s=read(short)
        assert s['sha256']==r['sha256'] and s['elapsedMs']>=90000 and not s['errors']
        a=sorted(v for row in s['rows'] for v in row['frames'])
        times.append(['../'+short.relative_to(root).as_posix(),label+' · 短测',round(s['elapsedMs']/1000,1),f"{len(a):,}",str(a[(95*len(a)-1)//100])+' ms',str(a[-1])+' ms',str(sum(v>=80 for v in a))])
    perf='单位为秒。长帧按 80 毫秒统计，原始时间和每帧间隔见各行的记录。复测未降低分辨率，未以短测推算性能改善。'
payload=dict(summary=summary,tests=tests,times=times,perf=perf,hashes=hashes,defects=defects,limits=limits,sessions=sessions,gallery=g)
template=(qa/'report.html.in').read_text(encoding='utf-8-sig')
page=template.replace('__PAYLOAD__',json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'))
if preview:page=page.replace('<header>','<header>内部预览 · 部分素材为 R4 专项复测')
save(q/('preview-z.html' if preview else 'report.html'),page)
print('Evidence panels',len(g),'participant records',sum(len(s['people']) for s in sessions),'tests',len(tests))
