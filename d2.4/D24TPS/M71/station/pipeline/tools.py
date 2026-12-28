"""Verify the pinned modelling engine before any Node module is loaded."""
from pathlib import Path
import hashlib, urllib.request
ROOT='https://raw.githubusercontent.com/wrong-nebula/sculta/6b63c235f32a2a57ebeb0b914f04cd6b4e669208/'
FILES={
 'lib/edge.mjs':'e0cb1523e63b132c67ea8aef970b1503c94714060780b6fcc742036b2e98266d',
 'wasm/sculta.wasm':'277de6b599761a1ac1ed0e110f77b8cc6a0ab2bb4eb0b4e1b3e53f8556512c1e'
}
def verify(directory,download=False):
 for name,digest in FILES.items():
  path=directory/Path(name).name
  if path.exists():
   data=path.read_bytes()
  elif download:
   with urllib.request.urlopen(ROOT+name, timeout=90) as stream:
    data=stream.read()
  else:
   raise SystemExit('Missing '+str(path)+' . Supply --tools PATH or use --fetch-tools to install Sculta.')
  if hashlib.sha256(data).hexdigest()!=digest:
   raise SystemExit('Sculta SHA-256 mismatch: '+str(path))
  if not path.exists():
   directory.mkdir(exist_ok=True,parents=True)
   with path.open('xb') as f:f.write(data)
  print('verified',path.name,flush=True)
