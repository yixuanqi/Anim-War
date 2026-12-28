"""Optional Sculta compiler bootstrap. Game, bake and test do not download tools."""
import hashlib
import os
import pathlib
import urllib.request

revision = '6b63c235f32a2a57ebeb0b914f04cd6b4e669208'
base = 'https://raw.githubusercontent.com/wrong-nebula/sculta/' + revision + '/'
assets = {
    'lib/edge.mjs': 'e0cb1523e63b132c67ea8aef970b1503c94714060780b6fcc742036b2e98266d',
    'wasm/sculta.wasm': '277de6b599761a1ac1ed0e110f77b8cc6a0ab2bb4eb0b4e1b3e53f8556512c1e',
}


def main():
    root = pathlib.Path(os.getenv('SCULTA_HOME', 'tools'))
    root.mkdir(parents=True, exist_ok=True)
    for path, expected in assets.items():
        target = root / pathlib.Path(path).name
        if target.exists():
            data = target.read_bytes()
        else:
            with urllib.request.urlopen(base + path, timeout=90) as stream:
                data = stream.read()
        actual = hashlib.sha256(data).hexdigest()
        if actual != expected:
            raise RuntimeError(f'{target} expected {expected} and got {actual}')
        if not target.exists():
            with target.open('xb') as out:
                out.write(data)
        print(target.name, actual)


if __name__ == '__main__':
    main()
