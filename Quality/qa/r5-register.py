"""Create the defect register from the R1 inventory, R5 receipts and observation notes."""
import csv, json, hashlib
from pathlib import Path
q=Path(__file__).resolve().parents[1]
root=q.parent
def read(path):return json.loads(path.read_text(encoding='utf-8-sig'))
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def fmt(n):return f"{n['passed']:,}/{n['total']:,}"
def save(name,body):(q/name).write_text(body.strip()+'\n',encoding='utf-8')
def url(p,msg):
    file=p.split('#')[0]
    assert (q/file).is_file(),p
    return f'[{msg}]({p})'
data=read(q/'R5.json')
note=read(q/'R5-notes.json')
rows=[]
for line in (q/'docs/R1.md').read_text(encoding='utf-8-sig').splitlines():
    if line.startswith('| AW'):
        scope,steps,reason=[s.strip() for s in line.strip('|').split('|')]
        rows.append([*scope.split(' · '),steps,reason.replace('；','。')])
rows+=[
 ['AW12','P3','北坡续运车','Q5 B52 从东桥看北坡，按原输入重建 B52–54。W 续运车四轮高侧胎缘嵌地 87.15～96.99 mm。','轮毂沿中心纵弧拟合高度，未计算胎缘。按胎宽求支撑，车厢和碰撞随车轮定位。'],
 ['AW13','P1','过秤房视野','QY B16 右移 750 ms、F、等待 800 ms，再等 1,300 ms。B17 完成抄单、B35 死亡读档后全屏棕色。','镜头到达急救袋挂扣内侧。近镜时该帧跳过遮镜小道具，保留道具状态和交互。'],
 ['AW14','P3','文档标题','用新上下文直接加载普通章，零操作。第 0 步菜单显示 D2.4-R，文档标题为「归途 · 归途 · 双溪河两岸 | D2.4-TPS」。3/3 复现。','D24R/make.py 复用 TPS 构建器，D24TPS/make.py 以含游戏名的字符串替换标题后段并写死 TPS。仅影响标签、书签与版本识别。建议在 R 构建时生成唯一标题，版本取自菜单同一来源，并断言加载后标题与菜单一致。']]
modules=['sx-play / sx-input','sx-play','sx-play','river24','sx-view','sx.css','sx-view / sx-input','m6-actions / sx-play / sx-view','sx-view / travel24','travel24','travel24','convoy24','sx-view','D24R/make.py']
proofs=[
 ('paired/earlier.jpg','paired/checks.json','旧页落后、反超和跨局均保留有效记录'),
 ('pages','pages','拒写后刷新、历史槽与续档通过'),
 ('pages','pages','6 种语义损坏回退，合法见闻保留'),
 ('paired/board.mp4','paired/board.mp4','第 26 步无重叠，后退 1.561 m'),
 ('camera/A-21-2.jpg','camera/B-42-3.jpg','桌边、柳滩及草捆通过。极近观测仍会主动隐藏身体'),
 ('fruit','fruit','4 尺寸 40 项通过，手机真机另验'),
 ('toggle','toggle','音频 16 项通过。游戏内听觉保留'),
 ('boxaligned/retry-41216.jpg','boxaligned/retry-41216.jpg','9 次固定相位和原页对照，另测距离重试'),
 ('outcome.jpg','outcome.jpg','3/3 游戏内版本相同，文档标题另列 AW14'),
 ('sight/C-33.jpg','sight/C-33.jpg','遇袭说明覆盖直走和桥侧，未改枪线'),
 ('wet.mp4','wet.mp4','水中静止 6 秒，显示精力 72 → 59'),
 ('east/east.json','east/tyre.json','静止 12 项、离场 5 项通过，完整在图轮次 1,468'),
 ('film/bag.mp4','film/bag.mp4','插桩 6 项、普通章无插桩 2 项通过'),
 ('W-1.png','R-1.png','3 次均有版本错误及名称重复，待修复后复测')]
def proof(v,f):
    tag='R5-W-' if v=='W' else 'R5-'
    if f.startswith(('night/','axle/')):return 'evidence/R5-'+f
    if f=='pages':
        label='R5-W-pages' if v=='W' else 'R5-m4-restore'
        return f'evidence/{label}/{label}/report.html'
    if f in ['fruit','toggle']:return 'evidence/R5-media/'+v+'-'+f+('.wav' if f=='toggle' else '.jpg')
    if f in ['wet.mp4','outcome.jpg']:return '../GameChecker/reports/'+tag+'proof/'+f
    if f.endswith('.png'):return 'evidence/R5-title/'+f
    return 'evidence/'+tag+f
sun=read(q/'evidence/R5-night/sun.json')
night=sun['cases'][0]['samples'][-1]
rows.append(['AW15','P2','夜间视觉','断渠新档，保持初始朝向。B 包扎后连续按 T 等候至次日，第一次跨日观察为 '+night['time']+'。旗帜上方仍见太阳和蓝天，W 同样复现。','air.js 的 heavens 使用固定天空颜色和太阳方向。sx-view 只改变直射光、环境光和雾，sx-senses 已缩短夜间视距。玩家难以从天空判断潜行时机。建议用同一天色参数驱动天空、日轮、地面和感知，补午夜、黎明及读档回归。'])
modules.append('air.js / sx-view / sx-senses')
proofs.append(('night/'+sun['cases'][1]['samples'][-1]['file'],'night/'+night['file'],'同机位午夜仍有白昼日轮。此前未登记，W 和 R 均复现'))
rows.append(['AW16','P3','坡地车辆装配','延长试玩 F 在北坡井旁，0057 按 E 150 ms 后等 700 ms 细看，0060 左转 95 ms 并等 4.4 秒。独立复现从断渠按 B 后连续按 T 六次到 18:43，看两车尾部。','sx-land 的 axle24 分组只有轮组，缺可见车轴或悬挂。坡上车身横倾，轮胎保持直立。建议补轮毂到纵梁的随动支撑，保持两车的胎缘贴地、碰撞和车底通行净空，复测坡道、桥端和平地。'])
modules.append('sx-land / haul24 / convoy24')
proofs.append(('axle/W.png','axle/R.png','两车 8 个轮组均与车身分离，沿车身法向的间隙下界为 97.2–129.5 mm。AW12 仅检查轮胎与道路'))
paths=[]
for row,m,(old,new,summary) in zip(rows,modules,proofs,strict=True):
    status='已修复且回归通过' if row[0] not in ['AW14','AW15','AW16'] else '本轮新增登记，当前仍可复现'
    paths.append([*row,status,summary,m,proof('W',old),proof('R',new),'report.html#'+row[0]])
assert len(paths)==16
with (q/'DEFECTS.csv').open('w',newline='',encoding='utf-8-sig') as out:
    csv.writer(out).writerows([['编号','级别','范围','首个失败与复现','根因与方案','状态','验证与影响','模块','W 证据','R 证据','对照'],*paths])
intro=f"""# 《归途》D24R 全项目缺陷总表

{note['title']}。{note['subtitle']}

[可视化报告](report.html) · [验收记录](docs/R5.md) · [完整表格](DEFECTS.csv) · [独立试玩](PLAYTEST.md) · [原始统计](R5.json)

| 范围 | 通过 / 执行 | 失败 |
|---|---:|---:|
"""
for name,k in [('主检查','suitesTotals'),('原有补测','extrasTotals'),('专项与新增检查','additionalTotals'),('合计','total')]:
    x=data[k];intro+=f'| {name} | {fmt(x)} | {x["failed"]} |\n'
intro+="""
按 D24R 实际执行的检查项计数。M1、M2 等套件交叉覆盖同一输入，M7 含证据完整性检查。原输入重放、M2 内部断言、截图数、回放帧、工具自测、历史负例和其他项目都不再叠加。P0 为进度丢失，P1 为恢复失败或移动、画面阻断，P2 为明显反馈或操作障碍，P3 为局部显示和文案。

## 仍可复现与修复记录

| 编号 | 等级 | 范围 | 状态 | 结果与原始材料 |
|---|---|---|---|---|
"""
detail=[]
for i,lv,scope,steps,why,status,summary,m,w,r,compare in [paths[-2],paths[-1],paths[-3],*paths[:-3]]:
    intro+=f'| {url(compare,i)} | {lv} | {scope} | {status} | {summary}　{url(w,"W")} · {url(r,"R")} |\n'
    detail.append(f'### {i} · {lv} · {scope}\n\n{steps}\n\n{why}\n\n涉及 {m}。{summary}。{url(compare,"对照与复现")} · {url(w,"旧版证据")} · {url(r,"本轮证据")}')
intro+="""
[浏览器文档标题原始值](evidence/R5-title/checks.json)由页面读取。无头截图只含页面，标签栏未入镜。AW02 和 AW03 是故障注入，证据为逐次写入、重载与回退的状态记录。AW16 见 [F 的原图](../GameChecker/reports/R5-long/F/0060.jpg) 与 [两车八轮测量](evidence/R5-axle/checks.json)，W/R 对照为附加诊断机位。AW09 的原定义为游戏内标题页和结算页脚一致。

## 历史与工具问题

- **历史版本**　D1 的待机抖动、翻窗和组合键射击，B、C 的贴边与断桥，以及 TPS 的感知、存档、接地和窄屏等问题按原版与原输入单列。详见 [M2](evidence/R5-W-motion/R5-W-motion/report.html)、[W 地图](evidence/R5-W-map/R5-W-map/report.html) 和 [对照汇总](evidence/R5-extra/audit.json)。
- **检测工具**　旧 QZ 长测及中断试玩没有完整凭据，未纳入。适配器内部的 W、TPS 为兼容名称，归属按摘要复核。长序列逐帧重放的偏差见 [独立试玩记录](PLAYTEST.md)。[虚拟锁鼠跨用例残留](evidence/R5-lock/diagnosis.json) 使初次采集无效，隔离修正后完整重跑。原始记录见 [R5 复核](docs/R5.md)。
"""
intro+='\n## 本轮试玩与未验证项\n\n'+note['play']+'\n\n'+'\n\n'.join('- **'+k+'**　'+v for k,v in note['limits'])
intro+='\n\n## 逐项复现、根因与处理\n\n'+'\n\n'.join(detail)
save('REPORT.md',intro)
