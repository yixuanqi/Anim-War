"""Run the embedded deterministic tests on the packaged file. Prefer an installed browser."""
from pathlib import Path
import json,hashlib,subprocess,sys,os
root=Path(__file__).resolve().parents[1]
pagefile=root/'dist/Anim-War-Field-Station.html'
url=pagefile.as_uri()+'?check=1'
if '--gtk-child' in sys.argv:
 import ctypes as C,time
 P,S,I=C.c_void_p,C.c_char_p,C.c_int
 def api(library,prefix):
  lib=C.CDLL('lib'+library+'.so.0')
  def load(name,result,*args):
   f=getattr(lib,prefix+'_'+name);f.argtypes=args;f.restype=result
   return f
  return load
 g=api('gtk-3','gtk');w=api('webkit2gtk-4.1','webkit')
 g('init',None,P,P)(None,None)
 win=g('window_new',P,I)(0);g('window_set_default_size',None,P,I,I)(win,960,540)
 view=w('web_view_new',P)();settings=w('web_view_get_settings',P,P)(view)
 w('settings_set_enable_webgl',None,P,I)(settings,1)
 w('settings_set_enable_write_console_messages_to_stdout',None,P,I)(settings,1)
 w('settings_set_hardware_acceleration_policy',None,P,I)(settings,1)
 g('container_add',None,P,P)(win,view);g('widget_show_all',None,P)(win)
 title=w('web_view_get_title',S,P);loop=g('main_iteration_do',I,I)
 w('web_view_load_uri',None,P,S)(view,url.encode())
 start=time.monotonic()
 while time.monotonic()-start<160:
  loop(0);time.sleep(.001);s=title(view) or b''
  if s.startswith(b'END'):sys.exit(0)
  if s.startswith(b'ERROR'):raise RuntimeError(s)
 raise TimeoutError(url)
if '--gtk' in sys.argv:
 r=subprocess.run([sys.executable,__file__,'--gtk-child'],capture_output=True,timeout=185)
 combined=(r.stdout+b'\n'+r.stderr).decode('utf8','replace')
 if r.returncode or 'AW_TEST ' not in combined:raise RuntimeError(combined[-840:])
 info=json.loads(combined.split('AW_TEST ',1)[1].splitlines()[0])
 engine='WebKitGTK 4.1'
else:
 from playwright.sync_api import sync_playwright
 with sync_playwright() as pw:
  mode='msedge' if '--edge' in sys.argv else 'chrome' if '--chrome' in sys.argv else None
  browser=pw.chromium.launch(channel=mode,headless=True)
  p=browser.new_page(viewport={'width':960,'height':540})
  errors=[];p.on('pageerror',lambda err:errors.append(str(err)))
  p.goto(url);p.wait_for_function('!!window.stationQA',timeout=160000)
  info=p.evaluate('window.stationQA');engine=(mode or 'Chromium')+' '+browser.version
  browser.close()
  if errors:info['failures']+=errors
info.update(engine=engine,viewport=[960,540],sha256=hashlib.sha256(pagefile.read_bytes()).hexdigest())
(root/'dist/browser.json').write_text(json.dumps(info,ensure_ascii=False,indent=2),encoding='utf8')
print(engine,len(info['passed']),'passed',len(info['failures']),'failed')
if info['failures'] or not info['passed']:raise SystemExit(str(info['failures']))
