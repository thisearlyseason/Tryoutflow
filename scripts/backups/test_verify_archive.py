import hashlib
import io
import json
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile
import unittest

from verify_archive import BackupError, PROJECT, SCHEMAS, inspect_archive, verify


def archive(extra=(), omit=None, **changes):
    files = {"roles.sql": b"synthetic roles", "database.dump": b"synthetic dump"}
    manifest = dict(format=1, project_ref=PROJECT, schemas=SCHEMAS, storage_objects=0,
                    sha256={k: hashlib.sha256(v).hexdigest() for k, v in files.items()})
    manifest.update(changes)
    files["manifest.json"] = json.dumps(manifest).encode()
    stream = io.BytesIO()
    with tarfile.open(fileobj=stream, mode="w:gz") as tar:
        for name, data in [*files.items(), *extra]:
            if name != omit:
                info = tarfile.TarInfo(name)
                info.size = len(data)
                tar.addfile(info, io.BytesIO(data))
    stream.seek(0)
    return stream


class ArchiveTests(unittest.TestCase):
    def test_scope_and_hashes(self):
        inspect_archive(archive())
        for change in [dict(project_ref="other"), dict(schemas=[]), dict(storage_objects=1),
                       dict(sha256={}), dict(omit="roles.sql"), dict(omit="manifest.json"),
                       dict(extra=[("../outside", b"x")]), dict(extra=[("roles.sql", b"x")])]:
            with self.subTest(change=change), self.assertRaises(BackupError):
                inspect_archive(archive(**change))

    @unittest.skipUnless(shutil.which("age") and shutil.which("age-keygen"), "age required")
    def test_round_trip_and_rejection(self):
        with tempfile.TemporaryDirectory() as folder:
            key = Path(folder) / "identity"
            encrypted = Path(folder) / "encrypted"
            subprocess.run(["age-keygen", "-o", key], check=True, stderr=subprocess.DEVNULL)
            recipient = subprocess.check_output(["age-keygen", "-y", key], text=True).strip()
            subprocess.run(["age", "-r", recipient, "-o", encrypted],
                           input=archive().read(), check=True)
            expected = hashlib.sha256(encrypted.read_bytes()).hexdigest()
            verify(encrypted, key, expected)
            with self.assertRaises(BackupError):
                verify(encrypted, key, "0" * 64)
            encrypted.write_bytes(encrypted.read_bytes()[:-1])
            with self.assertRaises(subprocess.CalledProcessError):
                verify(encrypted, key, hashlib.sha256(encrypted.read_bytes()).hexdigest())
