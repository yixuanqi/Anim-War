"""Private child of qa-run.cjs. No standalone cleanup or resume operation."""
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import sys


if os.name == 'nt':
    import ctypes
    # lstat alone can resolve non-name-surrogate Windows reparse points.
    attributes = ctypes.WinDLL('kernel32', use_last_error=True).GetFileAttributesW
    attributes.argtypes = [ctypes.c_wchar_p]
    attributes.restype = ctypes.c_uint32


def inspect(path):
    if os.name == 'nt':
        flags = attributes('\\\\?\\' + str(path))
        if flags == 0xffffffff:
            raise ctypes.WinError(ctypes.get_last_error())
        if flags & stat.FILE_ATTRIBUTE_REPARSE_POINT:
            raise ValueError(f'reparse point: {path}')
    s = path.lstat()
    if not (stat.S_ISDIR(s.st_mode) or stat.S_ISREG(s.st_mode) and s.st_nlink == 1):
        raise ValueError(f'link or special file: {path}')
    return s


def identity(s):
    return s.st_dev, s.st_ino, getattr(s, 'st_birthtime_ns', None)


def version(s):
    return identity(s), s.st_size, s.st_mtime_ns, s.st_mode, s.st_ctime_ns


def digest(path, expected):
    with path.open('rb') as f:
        # On Windows, path and handle stat disagree on ctime and .exe mode.
        # Compare those fields only between observations of the same kind.
        before = version(os.fstat(f.fileno()))
        if before[:3] != expected[:3]:
            raise ValueError(f'input changed before reading: {path}')
        h = hashlib.sha256()
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
        if version(os.fstat(f.fileno())) != before:
            raise ValueError(f'input changed while reading: {path}')
    return h.digest(), before


def parents(path, dirs):
    # Top down, before following any component. Check that the original
    # directories still own the path, even for a same-name replacement.
    for directory in reversed(path.parents):
        s = inspect(directory)
        if not stat.S_ISDIR(s.st_mode) or dirs.setdefault(directory, identity(s)) != identity(s):
            raise ValueError(f'directory replaced: {directory}')


def inventory(work, dirs, original=None):
    pending, files = [work], {}
    while pending:
        directory = pending.pop()
        parents(directory / '_', dirs)
        for p in directory.iterdir():
            s = inspect(p)
            if stat.S_ISDIR(s.st_mode):
                pending.append(p)
            else:
                v = version(s)
                # New reports and changed inputs must stay. Do not reread
                # potentially large video outputs just to establish that.
                if original is not None and (p not in original or original[p][0] != v):
                    continue
                files[p] = (v, digest(p, v))
    return files


def prune(work, dirs, original, result):
    # Do not start deleting if we encounter a link or changed directory.
    current = inventory(work, dirs, original)
    for path, old in original.items():
        if old != current.get(path):
            continue
        parents(path, dirs)
        if version(inspect(path)) != old[0]:
            continue
        path.unlink()  # Never recurse, glob, or use a list supplied by the QA job.
        result['removedFiles'] += 1
        result['removedBytes'] += old[0][1]


def main(ticket, node, entry, *args):
    # qa-run creates one exclusive ticket under the fresh batch's tmp.
    # No receipt or deletion list on disk can trigger a second cleanup.
    work, ticket = Path.cwd(), Path(ticket)
    base = work.parent
    if (work.name != 'work' or base.parent.name != 'runs' or
            ticket.parent != base / 'tmp' or not ticket.name.startswith('qa-') or
            not Path(entry).is_relative_to(work) or '..' in Path(entry).parts):
        raise ValueError('invalid QA workspace')
    dirs = {}
    parents(work / '_', dirs)
    parents(ticket / '_', dirs)
    if (base / 'run.json').exists():
        raise ValueError('completed QA batch')
    with (ticket / 'claimed').open('x'):
        pass
    print('QA · 核对本批次输入', flush=True)
    original = inventory(work, dirs)
    code = subprocess.run([node, entry, *args], check=False,
                          creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0)).returncode
    result = {'inputFiles': len(original), 'removedFiles': 0, 'removedBytes': 0}
    if code == 0:
        try:
            parents(ticket / '_', dirs)
            print('QA · 逐文件复核并回收未变的副本输入', flush=True)
            prune(work, dirs, original, result)
            print('QA · 回收字节数', result['removedBytes'], flush=True)
        except (OSError, ValueError) as exc:
            result['warning'] = str(exc)
            print('QA cleanup stopped:', exc, file=sys.stderr)
    parents(ticket / '_', dirs)
    with (ticket / 'summary.json').open('x', encoding='utf-8') as f:
        json.dump(result, f)
    return code


if __name__ == '__main__':
    sys.exit(main(*sys.argv[1:]))
