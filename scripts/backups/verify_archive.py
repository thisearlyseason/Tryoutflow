"""Offline integrity check only. Never extract files or execute SQL."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile

from backup import BackupError, CONFIG, PROJECT, SCHEMAS, private_file


def digest(stream):
    value = hashlib.sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
        value.update(chunk)
    return value.hexdigest()


def unique_keys(items):
    result = dict(items)
    if len(result) != len(items):
        raise BackupError("Duplicate manifest key")
    return result


def inspect_archive(stream):
    remaining = {"database.dump", "roles.sql", "manifest.json"}
    hashes = {}
    with tarfile.open(fileobj=stream, mode="r|gz") as archive:
        for member in archive:
            if (member.name not in remaining or member.size <= 0
                    or member.type not in (tarfile.REGTYPE, tarfile.AREGTYPE)
                    or member.sparse is not None):
                raise BackupError("Unexpected archive member")
            remaining.remove(member.name)
            with archive.extractfile(member) as data:
                if member.name == "manifest.json":
                    if member.size > 16 * 1024 * 1024:
                        raise BackupError("Oversized manifest")
                    manifest = json.load(data, object_pairs_hook=unique_keys)
                else:
                    hashes[member.name] = digest(data)
    if remaining:
        raise BackupError("Incomplete archive")
    if (not isinstance(manifest, dict) or manifest.get("format") != 1
            or manifest.get("project_ref") != PROJECT
            or manifest.get("schemas") != list(SCHEMAS)
            or manifest.get("storage_objects") != 0
            or manifest.get("sha256") != hashes):
        raise BackupError("Manifest mismatch")


def verify(path, identity, expected):
    private_file(identity)
    with path.open("rb") as source, tempfile.TemporaryFile() as clear:
        if digest(source) != expected:
            raise BackupError("Encrypted digest mismatch")
        source.seek(0)
        subprocess.run(["age", "--decrypt", "--identity", str(identity)],
                       stdin=source, stdout=clear, stderr=subprocess.DEVNULL,
                       timeout=600, check=True)
        clear.seek(0)
        inspect_archive(clear)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--identity", type=Path, default=CONFIG / "recovery.agekey")
    parser.add_argument("--sha256", required=True, help="Trusted capture digest")
    args = parser.parse_args()
    try:
        verify(args.archive, args.identity, args.sha256)
    except Exception:
        sys.exit("Archive verification failed. Check digest, age, recovery key and archive integrity.")
    print(json.dumps({"sha256": args.sha256, "integrity_verified": True, "restore_verified": False}))
