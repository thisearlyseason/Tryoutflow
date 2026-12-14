"""Synthetic-only recovery exercise. Never accepts an external source or target."""
import contextlib
import hashlib
import os
from pathlib import Path
import shutil
import tarfile
import tempfile
import unittest
from unittest.mock import patch

import backup
import verify_archive


@contextlib.contextmanager
def cluster(root, name, owner):
    directory = root / name
    directory.mkdir(mode=0o700)
    data = directory / "data"
    backup.run(["initdb", "-D", data, "-U", owner, "--auth-local=trust",
                "--auth-host=reject", "--no-locale", "--encoding=UTF8"])
    # No TCP listener. Each private socket directory is unique to this invocation.
    with (data / "postgresql.conf").open("a") as settings:
        settings.write("\nlisten_addresses = ''\nunix_socket_directories = '%s'\n"
                       "unix_socket_permissions = 0700\n" % directory)
    backup.run(["pg_ctl", "-D", data, "-l", directory / "server.log", "-w", "start"])
    try:
        yield dict(host=str(directory), user=owner, database="postgres", port=5432,
                   password="", pg_bin=str(Path(shutil.which("pg_dump")).parent))
    finally:
        backup.run(["pg_ctl", "-D", data, "-m", "fast", "-w", "stop"])


def connection(config):
    return ["-h", config["host"], "-p", "5432", "-U", config["user"], "-d", "postgres"]


def query(config, sql):
    return backup.run(["psql", "-XqAt", "-v", "ON_ERROR_STOP=1", *connection(config),
                       "-c", sql]).strip()


class RecoveryDrill(unittest.TestCase):
    def test_restore(self):
        tools = ("age", "age-keygen", "initdb", "postgres", "pg_ctl", "pg_dump",
                 "pg_dumpall", "pg_restore", "psql")
        missing = [tool for tool in tools if not shutil.which(tool)]
        self.assertFalse(missing, f"Missing recovery tools: {missing}")
        with tempfile.TemporaryDirectory(prefix="tfdr-", dir="/tmp") as temp, \
                patch.dict(os.environ, {"PATH": os.environ["PATH"], "HOME": temp,
                                       "LC_ALL": "C"}, clear=True), \
                patch.object(backup, "PROJECT", "synthetic-recovery-drill"), \
                patch.object(verify_archive, "PROJECT", "synthetic-recovery-drill"):
            self.exercise(Path(temp))

    def exercise(self, root):
        key, encrypted = root / "identity", root / "fixture.age"
        backup.run(["age-keygen", "-o", key])
        recipient = backup.run(["age-keygen", "-y", key]).strip()
        with cluster(root, "source", "drill_owner") as source, \
                tempfile.TemporaryDirectory(dir=root) as staging:
            query(source, """
              create schema private;
              create schema auth;
              create schema storage;
              create schema extensions;
              create schema supabase_migrations;
              create table storage.objects(id int primary key);
              create table supabase_migrations.schema_migrations(version text primary key);
              insert into supabase_migrations.schema_migrations values ('synthetic_001');
              create role drill_member;
              create role drill_other;
              create role drill_anon;
              create table public.organizations(id int primary key, member_name name unique);
              create table public.tryouts(id int primary key, org int not null references public.organizations);
              create index by_organization on public.tryouts(org);
              insert into public.organizations values (1,'drill_member'),(2,'drill_other');
              insert into public.tryouts values (11,1),(22,2);
              alter table public.organizations enable row level security;
              alter table public.tryouts enable row level security;
              grant select on public.organizations, public.tryouts to drill_member,drill_other,drill_anon;
              create policy membership on public.organizations using (member_name=current_user);
              create policy scoped on public.tryouts using (org in (select id from public.organizations));
            """)
            folder = Path(staging)
            original = backup.capture_database(source, folder)
            clear = folder / "fixture.tar.gz"
            with tarfile.open(clear, "w:gz") as archive:
                for name in ("database.dump", "roles.sql", "manifest.json"):
                    archive.add(folder / name, arcname=name)
            backup.run(["age", "-r", recipient, "-o", encrypted, clear])
            digest = hashlib.sha256(encrypted.read_bytes()).hexdigest()

        shutil.rmtree(root / "source")
        # Restore from the encrypted archive after removing the disposable source.
        verify_archive.verify(encrypted, key, digest)
        with cluster(root, "recovery", "drill_restore") as target:
            dump = root / "recovered.tar.gz"
            backup.run(["age", "-d", "-i", key, "-o", dump, encrypted])
            with tarfile.open(dump, "r:gz") as archive:
                for name in ("roles.sql", "database.dump"):
                    with archive.extractfile(name) as stream:
                        (root / name).write_bytes(stream.read())
            backup.run(["psql", "-X", "-v", "ON_ERROR_STOP=1", *connection(target),
                        "-f", root / "roles.sql"])
            # Preserve initdb's public schema and its default USAGE grant.
            # Skip only its CREATE entry, never its ACL or contents.
            listing = backup.run(["pg_restore", "--list", root / "database.dump"])
            entries = listing.splitlines()
            keep = [line for line in entries if line.split()[3:6] != ["SCHEMA", "-", "public"]]
            self.assertEqual(len(entries) - len(keep), 1)
            plan = root / "restore.list"
            plan.write_text("\n".join(keep) + "\n")
            backup.run(["pg_restore", "--exit-on-error", "--single-transaction",
                        "--use-list", plan, *connection(target), root / "database.dump"])
            recovered = backup.capture_database(target, root)
            for name in ("tables", "policies", "latest_migration", "storage_objects"):
                self.assertEqual(original[name], recovered[name], name)
            self.assertEqual(query(target, "select count(*) from pg_constraint where "
                                   "conrelid='public.tryouts'::regclass and contype in ('p','f') "
                                   "and convalidated"), "2")
            self.assertEqual(query(target, "select indisvalid from pg_index where "
                                   "indexrelid='public.by_organization'::regclass"), "t")
            for role, expected in (("drill_member", "11"), ("drill_other", "22"), ("drill_anon", "")):
                self.assertEqual(query(target, f"set role {role}; select id from public.tryouts"), expected)


if __name__ == "__main__":
    unittest.main()
