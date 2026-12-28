"""Assemble original end-of-command images. The separate browser replay can vary by a frame."""
from pathlib import Path
import hashlib, json, os, subprocess, sys
exe=os.environ.get('FFMPEG_PATH','ffmpeg')
for label in sys.argv[1:]:
    assert label in {'F%02d'%i for i in range(1,10)}
    folder=Path('evidence/blind')/label
    n=len((folder/'keys.txt').read_text(encoding='utf8').splitlines())
    h=hashlib.sha256(Path('dist/river.html').read_bytes()).hexdigest()
    assert (folder/'build.txt').read_text().strip()==h+' chapter'
    shots=[folder/('%03d.jpg'%i) for i in range(n)]
    assert all(p.is_file() for p in shots)
    out=folder/'views.mp4'
    subprocess.run([exe,'-loglevel','error','-y','-framerate','1','-start_number','0','-i',str(folder/'%03d.jpg'),
        '-frames:v',str(n),'-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',str(out)],check=True)
    dec=subprocess.run([exe,'-loglevel','error','-i',str(out),'-map','0:v','-f','framehash','-'],capture_output=True,check=True)
    assert len([l for l in dec.stdout.splitlines() if not l.startswith(b'#')])==n
    print(label,n,'original frames, 1s each',flush=True)
