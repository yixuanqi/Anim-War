"""Compile the local Chinese playtest report with actual captured frames."""
from pathlib import Path
import base64,hashlib,json,os
from html import escape
os.chdir(Path(__file__).resolve().parents[1])
def read(key):return json.loads(Path('evidence/'+key+'.json').read_text(encoding='utf8'))
def img(k,caption):
    b=base64.b64encode(Path('evidence/'+k+'.jpg').read_bytes()).decode()
    return f'<figure><img alt="{escape(caption)}" src="data:image/jpeg;base64,{b}"><figcaption>{escape(caption)}</figcaption></figure>'
def table(head,rows):
    return '<div class="scroll"><table><thead><tr>'+''.join('<th>'+escape(v)+'</th>' for v in head)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+escape(str(v))+'</td>' for v in row)+'</tr>' for row in rows)+'</tbody></table></div>'
a,b=[read('protection/'+tag+'/verified') for tag in ['release-yard','ferry-river']]
g,p,c,d=[read(tag+'/goal' if 'pilot' in tag else 'banks/'+tag)['summary'] for tag in ['goal','pilot/banks','compare','cold']]
labels=['西木桥上层','东侧大桥','西桥下浅滩']
def rows():
    for i,(new,old,bank,wet) in enumerate(zip(g,p,c,d)):
        for v in [old,bank,wet]:
            assert new['route']==v['route'] and new['plan']==v['plan']
        yield ['赶路' if i<3 else '低姿接近',labels[i%3],f"{bank['reached']}/8",f"{old['reached']} → {new['reached']}/8",f"{new['time']:.1f}",f"{new['hp']:.1f}",f"{new['energy']:.1f}",f"{wet['reached']}/8",f"{wet['energy']:.1f}"]
m=read('blind/findings')
assert len(m['visits'])==12
for i,t in enumerate(m['visits'],1):
    path=Path('evidence/blind/R'+str(i))
    assert (path/'build.txt').read_text().startswith('3b0f9099' if i<7 else b['sha256'])
    assert (path/(t[-1].split('/')[0]+'.jpg')).exists(),t
frames=read('banks/frames')['rows'];native=read('banks/frames-native')['rows']
html="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>归途 · 晒谷院与双溪河｜D2.4 试玩记录</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f4ea;color:#233830;font:16px/1.85 system-ui,'Microsoft Yahei',sans-serif}main,header>div,nav>div{width:min(1140px,92%);margin:auto}header{background:#183d36;color:#fff9e8;padding:48px 0 36px}header>div{display:grid;grid-template-columns:1fr 1.14fr;gap:34px;align-items:center}h1,h2{font-family:'STZhongsong','Songti SC','SimSun',serif;line-height:1.35;letter-spacing:.01em}h1{font-size:clamp(32px,3.9vw,50px);margin:14px 0}h2{font-size:31px;margin:7px 0 20px}h3{margin:22px 0 5px;font-size:19px}p{margin:9px 0 15px;max-width:65em}label{color:#8e502a;font:700 13px/1.45 system-ui;letter-spacing:.13em}header label,header figcaption{color:#e9cea0}nav{background:#e6ebdc}nav>div{display:flex;gap:25px;overflow-x:auto;padding:13px 0}a{color:#164f42;font-weight:650;text-decoration-thickness:1px;text-underline-offset:4px;white-space:nowrap}nav a{text-decoration:none}section{padding:39px 0;border-bottom:1px solid #cad3bf}figure{margin:0}img{display:block;width:100%;border-radius:8px}figcaption,small{font-size:14px;line-height:1.65;color:#52675b;display:block;margin:7px 0 0}.grid,.three,.pair{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:20px 0}.three{grid-template-columns:repeat(3,1fr)}.pair{gap:32px}.scroll{overflow:auto;margin:18px 0 8px}table{border-collapse:collapse;width:100%;font-size:14px;line-height:1.75}th,td{padding:10px 12px;border-bottom:1px solid #ced5c5;text-align:left;vertical-align:top;white-space:nowrap}td{background:#fffef894}tr:nth-child(even) td{background:#e8eddf91}th{background:#2a5046;color:#fff9de}td:first-child{font-weight:650}.wrap td:not(:first-child){min-width:150px;white-space:normal}.wrap td:last-child{min-width:260px}.note{background:#f0e5cd;border-left:4px solid #ba6933;padding:12px 19px;margin-top:19px}.note strong{color:#804122}code{font-size:13px;overflow-wrap:anywhere}details{padding:12px 0}summary{cursor:pointer;font-weight:700}.foot{padding:25px 0 55px;font-size:14px;color:#496053}header p{color:#e1ebd8}b,strong{font-weight:700;color:#154e40}@media(max-width:780px){header>div,.grid,.three,.pair{grid-template-columns:1fr;gap:14px}section{padding:30px 0}h2{font-size:26px}body{font-size:15px}nav>div{gap:18px}}@media print{section{padding:20px 0}header{padding:20px 0}nav{display:none}tr,figure{break-inside:avoid}table{font-size:11px}th,td{padding:5px}.scroll{overflow:visible}*{print-color-adjust:exact}}
</style>
<header><div><div><label>归途　/　第一章　双溪河的第一夜</label><h1>从晒谷院到<br>白石教堂外</h1><p>手枪里有四发子弹。院里有人把水壶递给一名伤兵。河的另一头，两座桥都有人值守。</p><label>D2.4-A ＋ B　·　2026.12.28　·　离线评审</label></div>"""+img('banks/shots/all','风车岭向河谷望去。近处是木桥，红旗在远处的运粮路上。')+"""</div></header>
<nav><div><a href="#start">开始试玩</a><a href="#yard">晒谷院</a><a href="#river">两岸</a><a href="#play">独立试玩</a><a href="#matrix">路线对照</a><a href="#verify">回归与边界</a></div></nav><main>
<section id="start"><label>01　/　先玩再读</label><h2>最后的口令只有一句，过河，到白石教堂。</h2>
<p>在本地用 Chrome 或 Edge 打开 B。第一次建议从断渠出发。想只看两座桥就选「仅走两岸」，在同一旧渡口换路。想看西桥损坏后能否折返就选「断桥试走」。按 M 切换入口，三个入口分开存档。A 单独保留只到横路的晒谷院。旧版可在工程 M71 目录下打开动画对照页，选修复版 B。</p>
<p>WASD 行走，拖动转头，Z 伏下或起身，C 蹲行，Q 急卧。E 不拔枪细看，F 互动，T 等候或中断，M 看手记，B 包扎，R 压伤。教堂外岔路按 F 后仍能折返。</p>
<div class="note"><strong>阶段结论</strong>　"""+escape(m['verdict'])+""" 本报告含路线剧透。暂不推进后续时刻表和教堂剧情。</div></section>
<section id="yard"><label>02　/　D2.4-A</label><h2>同一扇蓝门，后来成了担架</h2>
<p>低姿从断渠往前爬约五秒到断栏，略向左对着伤员细看。在合适的时刻能看见有人喂水，然后去拆门、抬人。靠近看过伤员的布条，自己没在出血、视线畅通且还有绷带时，可以在手记里给绒生留一卷。库存真的少一卷。没有道德分、通关奖励或强制停留。B 过河后只有目击过递水的人才可能想起这件事。</p>
<div class="three">"""+img('banks/drink','递水 · 定点视线样本，第 942 步')+img('banks/hinge','拆蓝门 · 第 5,874 步')+img('banks/litter','抬人 · 第 6,090 步')+"""</div>
<p>从手记补回口令，区分听到引擎、看到起步、亲眼看清转向与纸上计划。没有看清时不提前写出目的地。重开与死亡恢复按局隔离，历史记录要主动选。重新安排过秤房的门口提示和危险提示，允许受威胁时收回观察。射击同时校准准星所见和实际枪口净空。</p>
<div class="wrap">"""+table(['同一问题','M7.1 对照','D2.4 复测'],[
['新增院落断言','15 项中有 11 项失败','两版本均通过 18 项，含写入失败、旧键保护与本局重试。'],
['果树间镜头','163 点中角色绘制 44 点，镜头进枝叶 18 点','角色绘制 145 点，进枝叶 0 点。仍有 18 点收近后隐藏角色，绘制标志不能证明全身可见。'],
['近距肩射','同一侧视目标，站、蹲、趴三枪均落在后景','B 的 4 种支撑面 × 3 种姿态无遮挡时命中 12/12。另两例遮挡时目标均未受伤。'],
['医疗与记忆','可观察照料，缺少跨河段','单独检查身份、库存、重复赠送、目击与绕行。后半段记忆为状态夹具，未计为连续徒步。']])+"""</div></section>
<section id="river"><label>03　/　D2.4-B</label><h2>一座桥看尽头，一座桥先看脚边</h2>
<div class="grid">"""+img('banks/shots/west','07 西木桥。北端岗亭正对来路，侧板挡住部分低姿视线，桥旁布结标出浅水入口。')+img('banks/shots/east','09 双溪大桥。查验兵在近岸，货箱能遮挡射线，也会堵住慌乱中的退路。')+img('banks/shots/ford','07 下层。沿浅色水面折入桥底。水中不能靠停步恢复，上岸前要给自己留体力。')+img('banks/shots/gap','07 损坏样本。上层缺口不可跨越，浅水和东桥保留。自然定时损坏留到后续。')+"""</div>
<p>02 风车岭可辨认尖塔和桥头，08 旧渡口只剩缆桩和空泊位。南岸可以从一座桥进去、退出来换另一座，北岸可借柳滩、坡背、井台和石墙走回环。10 井台已封，能看车辙。路单不是通行证，两桥旗色只用于认路。</p>
<p>支撑面分开处理桥板、桥底和岸坡，镜头、脚底、贴地、子弹和视线共同核对。东桥用卡车八段实际碰撞体双向扫过，最窄侧余量 0.325 米。西桥担架用 1.6 × 4.2 米保守包围盒，正中走会压入侧板 0.53 米，路径要向东偏 0.8 米，余量 0.27 米。桥下拒绝车和担架。这里只验证通道，尚未执行完整车队与救援任务。</p></section>
<section id="play"><label>04　/　观察与取舍</label><h2>把走法和理由分开记录</h2>
<p>两轮各 6 名独立 Agent，从空档只看画面并操作。没有给地图、敌军时刻或指定桥。第一轮 3 人从渡口、3 人从断渠。第二轮 2 人从渡口、4 人从断渠，其中 R9、R11 带保干意图，R12 先了解周围。每次之间暂停读图，无音频判断，允许重试。意图、起点与输入预算不同，不能把比例差异归因于某一处修改。</p>
<div class="wrap">"""+table(['编号','开局与意图','结果','行为和理由 · 原图号'],[[f'R{i}',t[0],t[1],t[2]+'　'+t[3]] for i,t in enumerate(m['visits'],1)])+"""</div>
<p><b>初版 3b0f9099</b>　2 人走东桥、3 人走西桥下、1 人停在木桥口。5 人抵达，其中 4 人首次即到。6 人均未开枪。没有人主动看完院里完整照料过程。</p>
<p><b>交付版 f73ac9ec</b>　"""+escape(m['final'])+"""</p>
<div class="note"><strong>角色体验</strong>　"""+escape(m['care'])+"""</div>
<div class="three">"""+img('blind/R12/015','R12 · 窗外看见狼兵递水，角度仍偏左，画面有字幕辅助。')+img('blind/R11/026','R11 · 西木桥上层。守卫转向岗亭时，从右侧低姿经过。')+img('blind/R12/038','R12 · 手记保留了对喂水、路单和司机计划的不同记录。')+"""</div><h3>同一组输入的修前与修后画面</h3><div class="grid">"""
for i,n,txt in [('2','024','桥底拐弯'),('1','031','树边细看'),('4','017','过秤房退路')]:
    html+=img('blind/R'+i+'/'+n,'R'+i+' · '+n+'　'+txt+'，首次试玩')+img('blind/endR'+i+'/'+n,'相同按键复放 · '+txt+'，交付版')
html+="""</div><small>复放校验修复，不计入新玩家。另将渡口牌和货箱错开，站走、蹲返、匍匐均可从空泊位贴岸通过。桥头受阻不再原地跑空体力，调整了水中脱力和伤亡地点提示。</small></section>
<section id="matrix"><label>05　/　Q08</label><h2>登上北岸和活着走到岔口，结果差很多</h2>
<p>同一旧渡口、相同起始伤势和四发子弹。三路各用两套移动节奏，起步延迟 0 至 21 秒，每隔 3 秒一组。普通开局 48 套输入分别测上岸与到岔口。普通开局衣服略潮，寒冷值 0.29。再各做 48 套湿冷开局和干外套开局，前者寒冷值 0.79、衣物已湿，后者 0.10、穿外套。这两组是受控初值。低姿组只规定接近方式，过桥及撤离按各自地形行动。</p>"""
html+=table(['节奏','通道','普通上岸','普通到达 初→终','用时 s','余血','余力','湿冷到达','湿冷余力'],rows())
html+="""<small>到达指活着到教堂外并成功按 F。秒数扣除起步延迟，均值只算成功样本。上岸与到达是同一组输入的两个终点。样本重复使用固定路线，不代表真人胜率。</small>
<p><b>赶时间。</b>普通快走东桥 8/8 到达，西桥上层虽然 8/8 上岸，只有 3/8 到岔口，较初次 4/8 退步。成功的三次平均只剩 18 点生命。西桥北端脱身是当前最大风险。</p>
<p><b>保干。</b>湿冷低姿出发，木桥和浅滩都能到 7 次。走木桥的 7 次到达时都已退出涉水湿衣状态，仍有余寒，余力均值 31.3，浅滩的 7 次全部仍湿，余力均值 0.3。东桥成功时余力最多，但有两个窗口没有抵达。普通低姿延迟 3 秒出发，西桥能到东桥失败。延迟 15 秒出发，结果反过来。桥头视线有时间差，当前缺少足够清楚的提前信号。</p>
<p><b>进屋有没有回报。</b>有干外套时，快走东桥依然 8/8 到达，平均 53.2 秒。外套对涉水的收益尤其大，低姿接近后涉水 7/8 抵达，平均余力 83，普通开局仅 11.9。低姿走两座桥面时，有外套的成功样本余力均到 100。这个差距可能让外套过强，仍要复核拿取风险与恢复速度。</p><p>另从断渠用连续操作实走 6 条终点路线与 4 条往返回路，全程保留四发。含两种上桥后折返换桥、两方向跨桥回环、从西桥桥面与浅滩互相绕回、翻窗取外套再涉水。额外两次突进只记风险，不纳入十条。试走记录见 walk.json；对照记录见 compare、goal、dry、cold。时刻表尚未进入此版，不能声称测过错过车队或接班造成的机会损失。</p></section>
<section id="verify"><label>06　/　回归、性能与保留项</label><h2>哪些结果可以复核</h2>"""
html+='<div class="wrap">'+table(['范围','结果','证据与限制'],[
['历史对照','M7.1 31/31，P3.5.3 72/72','M7.1 的 1,009 项清单已校验。北坡重跑 640 项含既有对照，20 份结果逐项相同，旧版浏览器入口 9/9。未重复可选模型二次外部导出。'],
['A、B 各自','28/28 执行项，297 条 Node 断言','含 13 组院落浏览器测试，20 项资产检查、615 条射线、61 条核心检查、201 条交互。各项有重叠，不累计。原样 raw-world、raw-art 的旧存档名及旧终点等断言仍失败，未计入通过。适配差异和原始日志均保留。'],
['动画矩阵','A 159,807 帧，B 196,153 帧','B 含主角和 8 名 NPC，2,206 次切换，134 次自循环，记录超限 0。另查工友 221,760 帧。13 类注入均检出。55 场景五条执行路径比对 24,325 个采样点，74 次切换。'],
['河岸专项','120/120','07 状态 12、通行 12、净空 10、分层 19、实体墙 6、存档及错层 16、枪口 9、动画 22 组共 1,560 帧、准星 14。12 项桥损组合含双向、有无人、开通预警损坏。'],
['同伴与守卫','4 例身份交叉，14 项连续性','10 米正面样本第 5 步察觉、第 29 步确认，警卫第 55 步射击，搬运者不射击。另测跨夜读档、赠药、重复重开、视线与记忆。未覆盖正式换岗或全组协同。'],
['浏览器与故障','30/30 入口，10/10 复现修复','桌面与横屏触控模拟，三入口、静音、失焦、重载，无外部请求。10 次重开检查资源计数。1,200 模拟秒只抽帧渲染，不等同于 20 分钟真实连续负载。']])+'</div>'
html+='<h3>浏览器实测 · RTX 5060 / Chrome 159 / ANGLE D3D11</h3>'+table(['场景','默认画布','P95 ms','强制原生画布','P95 ms','原生帧率'],[[n,' × '.join(map(str,r['canvas'])),r['p95'],' × '.join(map(str,q['canvas'])),q['p95'],q['fps']] for n,r,q in zip(['M7.1','A 院落','B 断渠','B 旧渡口'],frames,native)])
html+="""<small>每场景预热 35 帧，再采集 140 次浏览器帧间隔。1920 × 1080 视口，DPR 1。默认内部降采样，原生测试只在临时内存副本强制渲染尺寸。静止开局达到桌面 20 ms 目标。未测手机真机、实际听辨、全程交火帧率及长时间显存稳定性。</small>
<h3>保留问题与下一步</h3><p>"""+escape(m['risk'])+"""</p><p>两名岗哨仅用于白盒验证，教堂止于室外岔口。完整运粮与返程、四岗交接、夜间避寒、异常烟火和剧情后果都留在本阶段之外。保留空渡口与绕行，不靠加锁、任务箭头或奖励击杀拉动进院。</p>"""
html+=f"""<details><summary>基线与交付摘要</summary><p>M7.1 · <code>7eea0b8d1696fe922c11d67ccc2b891f61566f1a</code><br>A · <code>{a['sha256']}</code><br>B · <code>{b['sha256']}</code></p><p>全量回归位于 evidence/protection 的 release-yard 和 ferry-river，输入与画面位于 evidence/blind。README 说明重建与复跑。未改动线上内容。</p></details></section><div class="foot">归途　/　双溪河的第一夜　·　独立离线候选　·　仅用于开发与试玩评审</div></main></html>"""
Path('QA.html').write_text(html,encoding='utf8')
print('QA',len(html),hashlib.sha256(Path('QA.html').read_bytes()).hexdigest())
