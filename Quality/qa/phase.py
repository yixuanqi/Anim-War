"""Append this stage's result. Preserve all existing bytes, including local notes."""
from pathlib import Path
import sys, datetime, hashlib
root=Path(__file__).resolve().parents[2]
stage, title, summary, follow=sys.argv[1:]
assert stage in ['R'+str(i) for i in range(6)]
marker='<!-- AnimWar-20261229-Quality-'+stage+' -->'
doc='Quality/docs/'+stage+'.md'
assert (root / doc).is_file()
page='Quality/evidence/Q0-wolf/river.html' if stage in ('R0','R1') else 'D24R/dist/river.html'
digest=hashlib.sha256((root/page).read_bytes()).hexdigest()
time=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime('%Y-%m-%d %H:%M')
for name in ['PROGRESS.md','ROADMAP.md']:
    f=root/name
    if marker in f.read_text(encoding='utf-8'):
        raise RuntimeError('Already logged '+stage+' in '+name)
    txt=f'\n\n{marker}\n## {time} · [统一复扫 {stage} · {title}]({doc})\n\n{summary}\n\n'
    if name=='PROGRESS.md':
        txt+=f'本地 main e34da5c。{page} SHA-256 `{digest}`。原样保存历史工程、原有未提交内容及证据。恢复见专项记录。未测真人与手机真机。未暂存、提交、推送或部署。\n\n'
    txt+=follow+' D2 继续暂停。\n'
    with f.open('ab') as out:out.write(txt.encode('utf-8'))
