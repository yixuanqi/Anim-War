"""Read-only M9 snapshot check. Git writes only to a disposable index and object store."""
import argparse
import hashlib
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
TOP = "48b2a3456308936613a45a7c006ea2aaad452a471d1d07780ecc15311135f123"
M8 = "dc4d94b2a80d30558c308c28d52dd9ab551ca53918d4ffdfec52749d3e28d88b"
IGNORED = {
    "D24/game/testp3.cjs", "D24/M71/A/testp3.cjs", "D24/M71/game/testp3.cjs",
    "D24/M71/A/dist/shuangxi.html", "D24/M71/game/dist/shuangxi.html",
}


def require(ok, message):
    if not ok:
        raise SystemExit(message)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def manifest(base, count, expected):
    path = base / "SHA256SUMS"
    require(digest(path) == expected, f"Changed manifest: {path}")
    rows = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        sha, name = line.split("  ", 1)
        require(name not in rows and not Path(name).drive and not Path(name).root
                and ".." not in Path(name).parts, f"Bad entry: {name}")
        rows[name] = sha
    require(len(rows) == count, f"Unexpected size: {path}")
    return rows


def check_files(base, rows):
    for name, expected in rows.items():
        path = base / name
        require(path.is_file() and digest(path) == expected, f"Missing or changed: {path}")
    print(f"{base}: {len(rows)} files match SHA-256")


def subset(rows, sub):
    return {k[len(sub)+1:]: v for k, v in rows.items() if k.startswith(sub + "/")}


def git_check(base, names, allowed_ignored, temp):
    gitdir = base / ".git"
    require(gitdir.is_dir(), f"Expected Git metadata at {gitdir}")
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    objects = temp / "objects"
    objects.mkdir(parents=True)
    env.update(GIT_INDEX_FILE=str(temp / "index"), GIT_OBJECT_DIRECTORY=str(objects),
               GIT_OPTIONAL_LOCKS="0")

    def git(*args, data=b"", codes=(0,)):
        process = subprocess.run(["git", "--git-dir=" + str(gitdir), "--work-tree=" + str(base),
                                  "-c", "core.fsmonitor=false", *args],
                                 cwd=base, env=env, input=data, capture_output=True)
        require(process.returncode in codes, process.stderr.decode("utf-8", "replace")[:2000])
        return process.stdout

    def nul(paths):
        return b"".join(p.encode("utf-8") + b"\0" for p in sorted(paths))

    def index():
        entries = {}
        for record in git("ls-files", "--stage", "-z").split(b"\0")[:-1]:
            head, name = record.split(b"\t", 1)
            mode, oid, stage = head.split()
            require(stage == b"0" and mode.startswith(b"100"), f"Unexpected index: {record}")
            entries[name.decode("utf-8")] = (mode, oid)
        require(entries.keys() == names, f"Index mismatch: {entries.keys() ^ names}")
        return entries

    ignored = set(git("check-ignore", "-z", "--no-index", "--stdin", data=nul(names),
                      codes=(0, 1)).decode("utf-8").split("\0")[:-1])
    require(ignored <= allowed_ignored, f"Unexpected ignore: {ignored - allowed_ignored}")
    def add(*options):
        git("read-tree", "--empty")
        for batch, flags in ((names - ignored, []), (ignored, ["-f"])):
            if batch:
                git(*options, "--literal-pathspecs", "add", *flags, "--pathspec-from-file=-",
                    "--pathspec-file-nul", data=nul(batch))

    def different():
        # Inspect actual blob contents, including duplicate paths and binary files.
        entries = index()
        bad = []
        with subprocess.Popen(["git", "--git-dir=" + str(gitdir), "cat-file", "--batch"],
                              cwd=base, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE) as cat:
            for name, (mode, oid) in entries.items():
                cat.stdin.write(oid + b"\n")
                cat.stdin.flush()
                header = cat.stdout.readline().split()
                require(header[:2] == [oid, b"blob"], f"Missing blob: {name}")
                if cat.stdout.read(int(header[2])) != (base / name).read_bytes():
                    bad.append(name)
                require(cat.stdout.read(1) == b"\n", "Malformed Git reply")
            cat.stdin.close()
            require(cat.wait() == 0, "git cat-file failed")
        return bad

    add()
    bad = different()
    print(f"{base.name}: ignored={len(ignored)}, "
          f"ordinary add byte differences={len(bad)}")
    if bad:
        print("WARNING: ordinary add is unsafe. First mismatch:", bad[0])
        # Local-only import alternative for read-only .git/info/attributes.
        # Re-create the entire disposable index, then re-read every Git blob.
        empty = git("hash-object", "-t", "tree", "--stdin").strip().decode("ascii")
        print("Testing initial import with --attr-source=" + empty + " -c core.autocrlf=false")
        add("--attr-source=" + empty, "-c", "core.autocrlf=false")
        require(not different(), "Byte mismatch even with explicit import flags")
    print(f"{base.name}: temporary index {len(names)}/{len(names)} exact blobs")
    return not bad


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--with-m8", action="store_true", help="also check the independent M8 repo")
    parser.add_argument("--index", action="store_true", help="also test Git import without staging")
    parser.add_argument("--strict", action="store_true", help="require ordinary git add to preserve bytes")
    args = parser.parse_args()
    top = manifest(ROOT, 2506, TOP)
    d24 = manifest(ROOT / "D24", 2408, top["D24/SHA256SUMS"])
    m71 = manifest(ROOT / "D24/M71", 1009, d24["M71/SHA256SUMS"])
    require(subset(d24, "M71") == {**m71, "SHA256SUMS": d24["M71/SHA256SUMS"]}, "M71 mismatch")
    require(subset(top, "D24") == {**d24, "SHA256SUMS": top["D24/SHA256SUMS"]}, "D24 mismatch")
    check_files(ROOT, {k: v for k, v in top.items() if not k.startswith("M8/")})
    targets = [(ROOT, {"D24/" + k for k in subset(top, "D24")}, IGNORED)]
    if args.with_m8:
        base = ROOT / "M8"
        rows = manifest(base, 94, M8)
        require(subset(top, "M8") == {**rows, "SHA256SUMS": M8}, "M8 mismatch")
        check_files(base, subset(top, "M8"))
        targets.append((base, set(subset(top, "M8")), set()))
    if args.index or args.strict:
        with TemporaryDirectory(prefix=".m9-check-", dir=ROOT) as scratch:
            statuses = [git_check(base, names, exceptions, Path(scratch) / str(i))
                        for i, (base, names, exceptions) in enumerate(targets)]
        if not all(statuses):
            print("Explicit import verified. Ordinary add still needs local attributes.")
            if args.strict:
                raise SystemExit(1)


if __name__ == "__main__":
    main()
