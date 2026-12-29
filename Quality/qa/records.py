"""Materialise the issue register and independent play log from the sealed runs."""
import csv, json, hashlib, html
from pathlib import Path
q=Path(__file__).resolve().parents[1]
gc=q.parent/'GameChecker'/'reports'
ev=q/'evidence'
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def esc(txt):return html.escape(str(txt)).replace('|','&#124;').replace('\n',' ')
def save(p,s):p.write_text(s.strip()+'\n',encoding='utf-8')
def play():
    runs={'Q0':'原版 W','Q5':'第一次复玩','QX':'第二次复玩','QY':'第三次复玩','QZ':'最终版 R'}
    blocks=[]
    summary=[]
    total=0
    for k,label in runs.items():
        base=ev/(k+'-score/checks.json')
        x=read(base)
        assert len(x['guest'])==3
        assert x['sha256']==sha(ev/'Q0-wolf/river.html' if k=='Q0' else q.parent/'D24R/dist/river.html' if k=='QZ' else ev/(k+'-build/dist/river.html'))
        assert len(x['checks'])==19
        h=x['holdout']
        summary.append(f"| [{label}](evidence/{k}-score/checks.json) | "+' | '.join(f"{u['count']} / {u['exact']}" for u in x['guest'])+f" | {h['exact']} / {h['count']} |")
        blk=[f"## {label} · {k}",f"普通章节 SHA-256 为 `{x['sha256']}`。"]
        for a in x['guest']:
            id=a['id'];folder=gc/(k+'-blind')/id
            ref=folder/'result.json';log=folder/'actions.jsonl'
            assert sha(ref)==a['receiptHash'] and sha(log)==a['logHash']
            rec=read(ref)
            assert rec['empty'] and not rec['errors'] and rec['sha256']==x['sha256']
            rows=rec['rows'];assert len(rows)==a['count'] and len(a['choices'])==3
            assert all(r['seq']==i and sha(folder/r['file'])==r['digest'] for i,r in enumerate(rows))
            total+=len(rows)
            path='../'+folder.relative_to(q.parent).as_posix()
            blk.extend([f"### {k} · {id}",f"[首图]({path}/0000.jpg) · [末图]({path}/{rows[-1]['file']}) · [逐次操作和理由]({path}/result.json)。共 {len(rows)} 张，输入累计 {a['ms']/1000:.3f} 秒。",esc(a['stop']),
              '| 题图 | 预判 | 选择 | 实际画面 |\n|---|---|---|---|\n'+'\n'.join(f"| [第 {v['n']} 题](../GameChecker/reports/{k}-cards/{v['n']}.jpg) | {esc(v['note'])} | {esc(v['input'])} | [结果](../GameChecker/reports/{k}-cards-{id}/{v['n']}.jpg) |" for v in a['choices']),esc(a['after'])])
        blocks.append('\n\n'.join(blk))
    intro=f"""# 《归途》独立试玩与设计评估

[对照页](../D24R/dist/compare.html) · [逐图检查](report.html#players) · [缺陷清单](REPORT.md)

共 17 个空白新档。标准组五轮各三名独立 Agent，15 个新档，共 {total} 张决策原图和 45 条事前预判。各名玩家仅获取游戏画面、操作接口与记录方法，自选目的与路线。没有提前提供已有问题、验收结论或推荐路线。用独立浏览器上下文，每次至多输入 12 秒。可自主停止，上限为第 0054 图，触顶不代表主动离开。输入秒数与墙钟时长、游戏时间均不同。对话和环境音的理解受限于截图和字幕。没有真人样本。

自由局封存后再给三张情境图。分别预判前方通行和代价、原地停六秒的变化、当下互动结果与下一步意愿。先锁定三次选择再执行。此前见过同一场景的人可能记得结局。每轮 A/B/C 只代表三个独立席位，不跨轮配对。

## 设计判断

读取 [最终观察](docs/R5.md) 时应区分自发行为、指令下完成的测试和复盘意见。原始过程以下方记录为准。

- 有人听到砝码线索就改路进屋，也有人死亡后选择直接绕行。拾取与路单给了可核对的回报。第一次复玩 B 开始抄单，重试便改变了原计划。不能据此认定每人都能发现这条支线。
- 第二次复玩 A 走东桥，第三次复玩 A 走浅滩，C 由东转西。三条路线都有真实选择依据。路标以教堂为参照的左右比抽象方位更容易被部分试玩者使用。没有证据支持只保留一条路线或改动难度。
- 初次三人都没从水面画面判定精力变化。第三次复玩三人均能报告 72 到 59 的下降。脱力或出血时数字仍可能被更紧急的状态替代。不能把读懂一个数字直接算成生存体验改善。
- 教堂外的小结能回应路线和资源。有人愿意找林墨、重试不同路线，也有人精力不足且没有折返目标。抵达后是否愿意再开一局需独立回访。未增加剧情。

## 机械重放偏差

前三个席位列为原图数 / 逐字节相同数。最右列是另一次 B 复放，只用前十张选定时相，再核对其余图片，列为相同数 / 留出图数。画面不等可能来自光栅差异，也可能是动作和路线分叉。不以图像重合率推断所有操作的有效性，保留决策原图和复验分支。

| 版本 | A 原图 / 相同 | B 原图 / 相同 | C 原图 / 相同 | B 留出相同 / 总数 |
|---|---|---|---|---|
"""+'\n'.join(summary)
    other=['## 放宽观察次数的自由局','最终三名玩家均触及上限。另请两名独立 Agent 重新从空白档出发，观察上限为 120 张。仍然自由决定是否停下，未告知预计结局或路线。这两局不追加预判，未计入 M7 的 19 个检查。']
    count=0
    other.append('最初追加的 D 与 E 两局因整机重启分别停在第 0036、0033 图，未封存，不计入停点或完成率。保留 [D 的逐项操作](../GameChecker/reports/QZ-open/D/actions.jsonl) 与 [E 的逐项操作](../GameChecker/reports/QZ-open/E/actions.jsonl)。以下 F、G 为重启后的两个独立新档。')
    for id in 'FG':
        folder=gc/'QZ-long'/id;ref=folder/'result.json';rec=read(ref)
        assert rec['driver']==sha(q.parent/'GameChecker/core/play.cjs')
        assert rec['empty'] and not rec['errors'] and rec['sha256']==sha(q.parent/'D24R/dist/river.html')
        rows=rec['rows'];assert 0<len(rows)<=120 and rec['stop']!='timeout'
        assert all(r['seq']==i and sha(folder/r['file'])==r['digest'] for i,r in enumerate(rows))
        assert [json.loads(r) for r in (folder/'actions.jsonl').read_text(encoding='utf8').splitlines()]==rows
        count+=len(rows)
        path='../'+folder.relative_to(q.parent).as_posix()
        other.extend([f"### {id} · 共 {len(rows)} 张 · {rec['ms']/1000:.3f} 秒输入",f"[完整记录]({path}/result.json) · [首图]({path}/0000.jpg) · [末图]({path}/{rows[-1]['file']})",esc(rec['stop'])])
    print('Additional open play',count)
    save(q/'PLAYTEST.md',intro+'\n\n'+'\n\n'.join(other)+'\n\n'+'\n\n'.join(blocks))
    return total

def register():
    rows=[]
    for line in (q/'docs/R1.md').read_text(encoding='utf-8-sig').splitlines():
        if line.startswith('| AW'):
            scope,steps,why=[x.strip() for x in line.strip('|').split('|')]
            rows.append([*scope.split(' · '),steps,why])
    rows+= [
        ['AW12','P3','北坡续运车','Q5 B52 从东桥观察，W 复现四轮高侧入地 87.15～96.99 mm。','轮毂仅沿中心纵弧拟合高度，缺少两侧胎缘。按全宽求支撑，同步车身与查询盒。'],
        ['AW13','P1','过秤房场景全棕','QY B16 右移 750 ms、F、等 800 ms，再等 1300 ms。B17 抄单后及 B35 死亡读档失去视野。','相机进入急救袋挂扣附近。镜头接触小型道具时暂缓该帧绘制，保持物资和姿势。']]
    assert len(rows)==13
    src=['sx-play sx-input','sx-play','sx-play','river24','sx-view','sx.css','sx-view sx-input','m6-actions sx-play sx-view','sx-view travel24','travel24','travel24','convoy24','sx-view']
    files=['paired/checks.json','m4-restore','m4-restore','paired/board.mp4','camera/camera.json','view','view','boxaligned/box.json','proof/outcome.jpg','sight/sight.json','proof/wet.mp4','east/tyre.json','bag/checks.json']
    def path(tag,f):
        if tag=='QZ' and f=='view':return 'evidence/QZ-v2-view/QZ-v2-view/report.html'
        if f.startswith('proof/'):return '../GameChecker/reports/'+tag+'-'+f
        if '/' in f:return 'evidence/'+tag+'-'+f
        return ('../GameChecker/reports/Q0-'+f if tag=='Q0' else 'evidence/QZ-'+f+'/QZ-'+f)+'/report.html'
    with (q/'DEFECTS.csv').open('w',newline='',encoding='utf-8-sig') as out:
        w=csv.writer(out);w.writerow(['编号','等级','范围','首次异常及复现','根因与回归策略','模块','类别','基线','最终状态','原版证据','候选证据','图像和状态索引'])
        for i,(row,m,f) in enumerate(zip(rows,src,files,strict=True)):
            assert row[0]==f'AW{i+1:02d}'
            refs=[path(t,f) for t in ['Q0','QZ']]
            assert all((q/p).is_file() for p in refs)
            w.writerow(row+[m,'游戏缺陷','R1' if i<11 else 'R5 回测原版','已修复并复测',*refs,'report.html#'+row[0]])
if __name__=='__main__':
    register()
    print('Player screenshots',play())
