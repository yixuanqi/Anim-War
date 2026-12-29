"""Offline release report. All inputs are archived observations and ordinary HTML links."""
from pathlib import Path
import base64, hashlib, json, sys, html
qa=Path(__file__).resolve().parent
q=qa.parent
root=q.parent
gc=root/'GameChecker'/'reports'
ev=q/'evidence'
preview=False
def read(p): return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(p,s): p.write_text(s,encoding='utf-8')
def extract(dest,data):
    raw=base64.b64decode(data.split(',',1)[1],validate=True)
    if dest.is_file(): assert dest.read_bytes()==raw
    else: dest.write_bytes(raw)
def pair(key,name):return [f'evidence/{a}-{key}/{name}' for a in ('R5-W','R5')]
def refs(key,name='checks.json'):return [[p,v+' 数据'] for p,v in zip(pair(key,name),['W','R'])]
def forms(name):return [f'../GameChecker/reports/{a}-proof/{name}' for a in ('R5-W','R5')]
def final_dir(name):return 'R5-'+name
def old_dir(name):
    return 'R5-W-'+{'m4-restore':'pages','m4':'world','m3-w':'map','m6':'explore','view':'av'}[name]
def reports(name):
    tag=final_dir(name)
    old=old_dir(name)
    return [[f'evidence/{old}/'+('checks.json' if name=='view' else old+'/report.html'),'W 对照'],[f'evidence/{tag}/{tag}/report.html','R 报告']]
def raw(name,f):
    old=old_dir(name)
    return [ev/old/(f.replace('-w.json','.json') if name=='view' else old+'/raw/'+f),ev/final_dir(name)/final_dir(name)/'raw'/f]
final=read(q/'R5.json')
r0={'digest':sha(ev/'Q0-wolf/river.html')}
d=sha(root/'D24R/dist/river.html')
assert d=='9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe'
assert sha(root/'D24R/dist/compare.html')=='58a3e6d9905c9c03108397f5d6e7bad682fca7f3e5c7f683c123fc5bbdf0cd0a'
g=[]
def add(i,short,kind,title,text,files,detail,reference,**kw):
    g.append(dict(id=i,short=short,kind=kind,title=title,text=text,files=files,detail=detail,refs=reference,**kw))
add('04','起身后退','无头渲染 · 半速','从告示牌下起身，能退回来吗？','渡口同一位置，Z 后等待 21 步，Z 与 W 同按 4 步，再按 S。第 26 步出现分歧。',pair('paired','board.mp4'),'修复前，起身时仍可往低处钻，站直后退不出去。修复后，每个移动方向都会检查最终姿势需要的空间。30 Hz 采集，15 fps 播放，共 56 帧。',refs('paired','board.json'),frames=56,hz=15,cols=['观察值','对照 W','修复版 R'],rows=[['第 26 步','身体与牌面重叠','无重叠'],['后退 30 步','0 m','1.561 m']])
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
add('02','写入失败','存储 · 刷新实测','内容写入后，主键却被拒绝','在指定写入处抛出拒写异常，再用原单页真实刷新。A、B 和 C 代表三局，数字为安全记录步号。',[],'若后续步骤失败，反向恢复本次已成功改写的键。只恢复仍然保持本页写值的记录，避免撤回别人刚保存的内容。',reports('m4-restore')+reports('m4'),cols=['对照 W','修复版 R'],rows=rows_for('reload',['reload/'+s for s in ['empty-marker','missing-marker','broken-marker','backup','history-data','history-marker']]))
add('03','损坏回退','存储 · 人工注入','六种异常记录都应回到合法槽位','只改动一个字段，验证没有将非法状态存回另一槽。',[],'同时保留正常章节、取用物资、车队、过河和真实闻声记录。人工注入测的是恢复能力，不能据此推算自然发生率。',reports('m4-restore'),cols=['对照 W','修复版 R'],rows=rows_for('integrity',['integrity:'+s for s in ['water','roll','energy','bank','premature','forgotten']]))
add('08','开箱提示','无头渲染 · 41,216 ms','箱盖已经抬起，旧提示应当撤下','伏姿尝试，蹲起后立即重试。原版进度达到 9% 时仍提示伏得太低。',pair('boxaligned','retry-41216.jpg'),'成功进入互动后只清除相应失败提示。真实按键对照和九次固定相位复测分别留证。',refs('boxaligned','box.json'))
add('08','靠近后重试','复玩 A12 · 第 892 步','已经开始掀盖，旧提示仍在','在距离不够时按 F，前移 1.45 秒再按 F。原版和第一轮修复仍显示距离不足。',pair('tips8','A-12-1.jpg'),'成功互动时取消上次失败的提示。开箱后的搜索、拾取和净纱包扎仍可完成。',refs('tips8')+[['../GameChecker/reports/QX-blind/A/0012.jpg','复玩原图']])
add('08','路单朝向','复玩 A17 · 第 1,360 步','先让玩家知道需要转身','原版会提示可以按 F，按下后才说明要面朝桌面。',pair('tips8','A-17-0.jpg'),'在当前朝向无效时先说明下一步。保持原操作，随后可以把路单抄进家书。',refs('tips8'))
add('05','教堂近景','复玩 B48 · 第 4,057 步','路牌把镜头压到 46 厘米','此时镜头已非常靠近人物，仍保留防穿镜隐藏，并提示转动视角或横移。',pair('tips8','B-48-1.jpg'),'后退后主体恢复，提示消失。第 50 张可在岔路中央互动。极近角度依然无法看到完整身体。',refs('tips8')+[['evidence/R5-church/camera.json','位置与事件']])
add('09','教堂页脚','完整章节 · 结算','同一局，版本名保持一致','原版菜单写着 D2.4-TPS，到教堂外变成 D2.4-D1。修复版两处均为 D2.4-R。',forms('outcome.jpg'),'旧名称是两个独立写死的文案。未发现剧情真的切换到了 D1。两处显示共用版本名，三次原路验证。',[[p,'菜单 '+v] for p,v in zip(forms('title.jpg'),['W','R'])])
add('10','桥下遇袭','相位重建 · C33','直走也可能被木桥北岗看到','桥板会挡住玩家的第三人称镜头。北岗守兵从侧面观察时，三发命中弹线均从桥板下穿过。',pair('sight','C-33.jpg'),'三次弹线分别比桥板下沿低约 1.15、0.99 和 0.85 米。仅说明遇袭原因，未改变敌方发现、瞄准和伤害。',refs('sight','sight.json')+[[p,v+' 遇袭前'] for p,v in zip(pair('sight','C-31.jpg'),['W','R'])])
add('11','涉水精力','实际状态 · 6 秒','停在水里，精力仍在消耗','同一位置不动 180 步，三次均从显示值 72 变为 59。岸边对照恢复精力。',forms('wet.mp4'),'涉水时显示实时精力值，失血与脱力提示优先。没有调整体力消耗或物资收益。',[[p,v+' 记录'] for p,v in zip(forms('proof.json'),['W','R'])])
g[-1].update(hz=10,frames=61)
# Extract exactly the original JPEG and PCM container bytes from the checker.
media=ev/'R5-media'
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
add('07','静音残留','浏览器音频总线 · WAV','静音后，不该再响四次','先让预警发声，随即在手记里静音。分别播放下方录音，可听到修复前的后续声音。',[(media/(v+'-toggle.wav')).relative_to(q).as_posix() for v in 'WR'],'只停止正在播放和已排程的短音效，保留游戏内听觉事件。静音枪响仍能引起敌兵反应。',reports('view'),cols=['对照 W','修复版 R'],rows=[audios])
def wolf(name,label,title,n):
    add('W',label,'60 Hz 采集 · 24 fps 慢放',title,'左侧回看更早的 TPS，右侧为本轮 R。W 已引入狼兵动作修复，下方另附 W 原片。',['evidence/R5-watch/'+v+'-'+name+'.mp4' for v in ['TPS','R']],'沿用原项目的观察机位。没有指定敌人的警戒状态或动作。W 和 R 的模拟步与警戒状态逐帧核对。自然度留给真人对照。',[['evidence/R5-watch/W-'+name+'.mp4','本轮基线 W 原片'],['evidence/R5-watch/clips.json','拍摄记录'],['evidence/R5-wolf/wolf.json','骨骼与事件']],labels=['更早的 TPS','本轮 R'],frames=n,hz=24,group='历史对照与坡地实测' if name=='patrol' else '')
wolf('patrol','狼兵巡逻','脚掌支撑与移动节奏',230)
wolf('alert','狼兵警戒','从转头到举枪',158)
add('12','东桥坡地','复玩 B53 · 几何核验','看着像站在横梁上','北坡伤兵在井台后约 12 米。两者在屏幕上重叠，伤兵一脚接地。远处续运车四轮均接地，胎面高侧仍有嵌入。',['evidence/R5-W-east/B-53.jpg','evidence/R5-east/B-53.jpg'],'续运车原先仅沿轮胎中央纵弧校正。修复前高侧胎缘入地 8.72～9.70 厘米。补测内外缘并同步车身和碰撞后，静止四轮离地 0.82～1.66 毫米。沿离场路线另验 1,468 次完整轮胎。',[['../GameChecker/reports/Q5-blind/B/0053.jpg','复玩原图'],['evidence/R5-W-east/east.json','W 顶点'],['evidence/R5-east/east.json','R 顶点'],['evidence/R5-wheel/wheel.json','离场 387 帧']],cols=['四轮胎缘（毫米）','左后','左前','右后','右前'],rows=[[v]+[f"{w['gap']*1000:+.2f}" for w in read(ev/(k+'-east/east.json'))['rows'][-2]['relay']['wheels']] for v,k in [('W','R5-W'),('R','R5')]])
film=[]
for k,expected in [('R5-W',r0['digest']),('R5',d)]:
    motion=read(ev/(k+'-film/result.json'))
    assert motion['sha256']==expected and motion['mp4']==sha(ev/(k+'-film/bag.mp4'))
    assert not motion['errors'] and motion['driver']==sha(qa/'bag-film.cjs')
    assert motion['reference']==sha(gc/'QY-blind/B/result.json') and len(motion['frames'])==123
    film.append([(r['seq'],r['time'],r['status']) for r in motion['frames']])
    plain=read(ev/(k+'-plain2/result.json'))
    assert plain['sha256']==expected and plain['driver']==sha(qa/'bag-release2.cjs')
    assert not plain['errors'] and len(plain['checks'])==2 and all(r['ok']==(k=='R5') for r in plain['checks'])
    for fr in plain['frames']:assert fr['digest']==sha(ev/(k+'-plain2')/fr['file'])
assert film[0]==film[1]
add('13','抄单完成录像','普通章节实拍 · 半速','场景为何变成一片棕色？','从桌旁横移、抄单到放开手记后退。两段画面均取自浏览器中的普通单页，采样间隔 50 毫秒。',pair('film','bag.mp4'),'看第 1,094 步前后的视野变化。按 M 时，原版手记后方仍是棕色。两版的每次输入、每帧时钟、提示和命令文字相符。',refs('film','result.json')+refs('plain2','result.json'),hz=10,frames=123,group='过秤房视野')
for n,txt in [(17,'抄单后'),(35,'死亡读档后')]:
    add('13',txt+'棕屏','盲玩 B'+str(n)+' · 原输入复现',txt+'，急救袋挡住整个场景','过秤房蹲行至桌边，翻抄路单。近处急救袋的挂扣挡住镜头。原版画面中央仅一种颜色。角色坐标与生命值在两次复放中一致。',pair('plain2',f'B-{n}.png'),'道具接触镜头时仅在当前帧不画该道具。中央区域恢复至 124 种量化颜色，中心射线最近可见表面由 8.32 厘米变为 6.52 米。离开后急救袋重新绘制。',refs('pouch')+[[f'../GameChecker/reports/QY-blind/B/{n:04d}.jpg','第三次复玩原图']])
for scene,label,desc,n in [
    ('wall','贴墙扳机','第 18 步查看准星受阻提示，第 22 步观察扣扳机后的弹药与首撞。',52),
    ('wall-shift','组合键开火','斜入墙角，先松开右键。第 25 步和第 30 步的弹药结算需要分开看。',55),
    ('window','撑窗落地','第 57 步留意视角与镜头。对照动作、双手支撑、落地和继续移动。',100)]:
    loc='evidence/R5-W-motion/R5-W-motion/'
    base='evidence/Q0-W-motion/Q0-W-motion/'
    traces=[loc+'tapes/'+scene+'-'+tag+'.json' for tag in ['D1','TPS']]
    tapes=[read(q/v) for v in traces]
    assert all(t['steps']==n and t['fps']==30 for t in tapes)
    assert tapes[1]['sha256']==d and not tapes[1]['issues'] and len(tapes[0]['issues'])>0
    assert tapes[0]['sha256']==sha(root/'D24D/dist/river.html')
    add('D1',label,'历史负例 · 30 fps',label+'，旧版与当前候选',desc,[loc+'movies/'+scene+'-'+v+'.mp4' for v in ['D1','TPS']],'这组问题在对照 W 中已经通过。D1 仅用于验证检查能发现历史异常。文件名中的 TPS 是兼容名称，右侧为本轮 R 普通单页。',[[base+'movies/'+scene+'-TPS.mp4','W 历史参考片（1.0.0）'],[traces[0],'D1 输入与状态'],[traces[1],'R 输入与状态'],[loc+'report.html','动作报告']],hz=30,frames=n,labels=['更早的 D1','本轮 R'],group='鼠标、准星和翻窗' if scene=='wall' else '')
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

assert final['digest']==d and final['tree']=='c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8'
# The gallery describes specific observations, never publish if a known regression returns.
assert not final['suitesTotals']['failed'] and not final['extrasTotals']['failed']
assert not read(ev/'R5-extra/audit.json')['failed']
titles=read(ev/'R5-title/checks.json')
rr=[r for r in titles['rows'] if r['version']=='R']
assert len(rr)==3 and all(r['duplicate'] and not r['consistent'] for r in rr)
defects.append(['AW14','P3','打开普通章时，标签页重复游戏名且仍标为 TPS。','构建器仍取 TPS 模板。建议用同一版本常量生成标题和菜单。',len(g)])
add('14','浏览器标题','新发现 · 载入第 0 步','菜单已是 R，文档标题仍是 TPS','三个新上下文读到相同的 document.title。截图仅显示页面，文档标题记录在下表。',['evidence/R5-title/W-1.png','evidence/R5-title/R-1.png'],'AW09 的菜单和教堂页脚已统一。本项影响单独打开普通章的识别，未发现切换到旧版逻辑。',[['evidence/R5-title/checks.json','标题与截图散列']],cols=['版本','文档标题','菜单版本'],rows=[[r['version'],r['title'],r['marker']] for r in titles['rows'] if r['round']==1],group='本轮仍可复现')
day=read(ev/'R5-dusk/checks.json')
assert all(c['ok'] for c in day['checks'])
add('昼夜','从断渠等到入夜','正常章 · T 等候','在新档中观察光线、雾与桥损','两图源于同一新档，使用虚拟按键等候。这组截图不进入 20 分钟帧时统计。',['evidence/R5-dusk/'+r['image'] for r in [day['rows'][0],day['rows'][-1]]],'光线和雾随时刻变化。没有观察到独立雨雪事件或完整的昼夜循环。',[['evidence/R5-dusk/checks.json','时间与断桥轨迹']],labels=[day['rows'][0]['time'],day['rows'][-1]['time']],cols=['游戏时刻','雾密度','日光强度','西桥状态'],rows=[[r['time'],f"{r['fog']:.5f}",f"{r['sun']:.3f}",r['phase']] for r in day['rows']])
assert all(read(ev/'R5-wheel/wheel.json')['checks'].values())
sun=read(ev/'R5-night/sun.json')
assert all(c['visible'] for c in sun['cases'])
am,pm=sun['cases'][0]['samples'][0],sun['cases'][0]['samples'][-1]
defects.append(['AW15','P2','午夜仍是蓝天，日轮留在下午的位置。','日光、地面雾与敌军夜间感知已变化，天空着色器使用固定色值与日轮方向。建议同步天色与天体。',len(g)])
add('15','午夜太阳','未插桩 · 从断渠等到午夜','时钟已过零点，日轮仍在旗帜上方','两图是同一局、同一机位。开局包扎后按 T 等候，直到时钟跨日。对照 W 也可复现。',['evidence/R5-night/'+s['file'] for s in (am,pm)],'天空颜色和太阳方向写在 air.js 的片元着色器内。地面光照与雾在变，背景仍是白昼。只比较首末帧字节会漏掉这类差异。',[['evidence/R5-night/checks.json','原始操作与逐图散列'],['evidence/R5-night/sun.json','日轮区域对照'],['evidence/R5-night/'+sun['cases'][1]['samples'][-1]['file'],'W 午夜']],labels=['D24R · '+am['time'],'D24R · '+pm['time']],cols=['样本','时间','天空 RGB','日轮 RGB','与下午轮廓重合'],rows=[[c['version'],r['time'],str(r['sky']),str(r['sun']),f"{r['iou']:.1%}"] for c in sun['cases'] for r in (c['samples'][0],c['samples'][-1])])
axle=read(ev/'R5-axle/checks.json')
assert not axle['checks'][0]['ok']
defects.append(['AW16','P3','北坡井旁两辆车的车身与车轮断开。','轮胎贴地，但没有连接轮毂与车架的结构。补随动悬挂后复测原接地与车底净空。',len(g)])
add('16','车厢与车轮','延长试玩 F · 北坡井旁','车轮贴地，车厢却悬在半空','左图为 F 的自由试玩原图。右图为新档到达交接时刻后，从车尾复核的诊断机位。',['../GameChecker/reports/R5-long/F/0060.jpg','evidence/R5-axle/R.png'],'量测沿车身法向。用每个轮组最高点和全部非轮组网格最低点计算间隙下界。两车均缺少可见的车轴或悬架。右图天空边缘的黑区仅出现在额外诊断机位，不作为玩家画面缺陷。',[['evidence/R5-axle/checks.json','车身与轮胎网格'],['evidence/R5-axle/W.png','W 诊断机位'],['../GameChecker/reports/R5-long/F/0057.jpg','F 首张明确近景']],labels=['原章 · F 0060','D24R · 诊断机位'],cols=['版本','车型','四轮与车身间隙下界 mm'],rows=[[c['version'],v['name'],' / '.join(f"{1000*(v['bodyLow']-s['top']):.1f}" for s in v['samples'])] for c in axle['cases'] for v in c['vehicles']])
assert len(g)==31
for panel in g:
    for p in panel['files']+[r[0] for r in panel['refs']]:assert (q/p).is_file(),p
notes=read(q/'R5-notes.json')
limits=notes['limits']
sessions=[]
guest={p['id']:p for p in read(ev/'R5-score/checks.json')['guest']}
for tag,label,ids in [('blind','独立试玩','ABC'),('long','延长试玩','FG')]:
    people=[]
    for pid in ids:
        base=gc/('R5-'+tag)/pid
        r=read(base/'result.json')
        assert r['empty'] and not r['errors'] and r['sha256']==d and r['stop'] not in ('timeout','error')
        assert sha(base/'result.json')==next(a['digest'] for a in final['guests'] if a['id']==pid)
        rows=[{k:o.get(k) for k in ('seq','input','reason','file','ms')} for o in r['rows']]
        people.append({**guest.get(pid,dict(id=pid,choices=[],stop=r['stop'],ms=r['ms'])),'rows':rows,'base':'../'+base.relative_to(root).as_posix()+'/'})
    sessions.append({'title':label,'people':people})
hashes=[['Game Checker 1.1.0',final['tree']],['W',r0['digest']],['D24R',d],['D24TPS',sha(root/'D24TPS/dist/river.html')],['D24D',sha(root/'D24D/dist/river.html')]]
names={'axle':'车架与轮组连接','night':'昼夜像素变化','sun':'午夜日轮与蓝天','m1':'M1　基本动作与输入','m2':'M2　连续动作与完整保护','m3-w':'M3　地图与感知','m4':'M4　剧情与物资','m4-restore':'M4　异常恢复','view':'M5　画面、声音与性能','m6':'M6　探索与注入','score':'M7　现场记录与对照','m8':'M8　短序列录放','paired':'跨页冲突与起身','experience':'视野、涉水与死因','wolf':'狼兵移动与骨骼','sight-probe':'北岗视线与弹道','near-check':'草捆旁伏姿','access3':'距离与互动提示','tyre':'坡地轮胎全宽','wheel':'强制离场与接地','ledger-fix':'过秤房遮镜','bag-release2':'普通章棕屏','title':'文档标题一致性','dusk':'新档等候与桥损'}
def score(x):
    assert sha(root/x['report'])==x['hash']
    return ['../'+x['report'],f"{x['passed']:,} / {x['total']:,}"]
tables={}
for key,title in [('suites','主检查'),('extras','原有补测'),('additional','追加检查'),('baseline','W 对照 · 不计入 R')]:
    tables[title]=[[names.get(x['job'],x['job']),*score(x),x['failed']] for x in final[key]]
summary=[[t,f"{x['passed']:,} / {x['total']:,}"] for t,x in [('当前版本合计',final['total']),('主检查',final['suitesTotals']),('原有补测',final['extrasTotals']),('追加检查',final['additionalTotals'])]]
payload=dict(summary=summary,tables=tables,perf=final['perf'],hashes=hashes,defects=defects,limits=limits,sessions=sessions,gallery=g,notes=notes,transfer=final['transfer'])
template=(qa/'r5.html.in').read_text(encoding='utf-8-sig')
page=template.replace('__PAYLOAD__',json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'))
save(q/'report.html',page)
print('Evidence',len(g),'cases',len(defects),'participants',sum(len(s['people']) for s in sessions),'check totals',summary)
