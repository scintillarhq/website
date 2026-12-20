import copy
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

from bundle import build
from receiver import deploy, validate, switch, LIMIT

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1] / "apps/inquiry-api/release"


class Delivery(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder = ROOT / "packages" / json.loads((ROOT / "latest.json").read_bytes())["version"]
        cls.raw = build(ROOT, "a" * 40, 4)
        cls.obj = json.loads(cls.raw)

    def test_payload(self):
        commit, run, files = validate(self.raw, self.folder)
        self.assertEqual((commit, run), ("a" * 40, 4))
        self.assertFalse(any(p.endswith((".mp4", ".env", ".sqlite")) for p in files))
        self.assertIn("admin/main.js", files)
        self.assertIn("service/dist/server.js", files)
        self.assertIn("site/privacy/index.html", files)

    def test_reject_before_switch(self):
        for malformed in (b"", self.raw[:-3], b"x" * (LIMIT + 1), b'{"files":1,"files":2}'):
            with self.assertRaises(ValueError):
                validate(malformed, self.folder)
        for path in ("../bad", "site/../../bad", "/bad", "site/.env", "service/dist/side.sh",
                     "site/videos/hero.mp4", "site/unsafe\\name", "service/node_modules/app.js"):
            obj = copy.deepcopy(self.obj)
            obj["files"][path] = obj["files"]["admin/main.js"]
            with self.assertRaisesRegex(ValueError, "path"):
                validate(json.dumps(obj).encode(), self.folder)
        for path, reason in (("service/package-lock.json", "manual"), ("meta/version.json", "mode")):
            obj = copy.deepcopy(self.obj)
            obj["files"][path] = obj["files"]["service/package.json"]
            with self.assertRaises((ValueError, KeyError)):
                validate(json.dumps(obj).encode(), self.folder)
        obj = copy.deepcopy(self.obj)
        obj["files"]["admin/main.js"][0] = "0" * 64
        with self.assertRaisesRegex(ValueError, "digest"):
            validate(json.dumps(obj).encode(), self.folder)

    def test_command_restriction(self):
        for command in ("probe", "id", "", "deliver; echo unexpected", "deliver"):
            proc = subprocess.run([sys.executable, "-I", "-B", str(HERE / "forward.py")],
                                  env={**os.environ, "SSH_ORIGINAL_COMMAND": command},
                                  input=b"", capture_output=True, timeout=6)
            self.assertEqual(proc.returncode, {"probe": 0, "deliver": 65}.get(command, 64))
            self.assertEqual(proc.stdout.strip(), b"restricted-upload-only" if command == "probe" else b"")

    @unittest.skipUnless(os.name == "posix", "Linux directory symlinks")
    def test_switch_rollback(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            current, old, new = (root / name for name in ("current", "old", "new"))
            old.mkdir()
            new.mkdir()
            current.symlink_to(old, target_is_directory=True)
            tries = []

            def activate(dest):
                tries.append(current.resolve())
                if dest == new:
                    raise ValueError("unhealthy")

            with self.assertRaisesRegex(ValueError, "unhealthy"):
                switch(root, new, activate)
            self.assertEqual(tries, [new, old])
            self.assertEqual(current.resolve(), old)

    @unittest.skipUnless(os.name == "posix", "Linux directory symlinks")
    def test_stale_and_idempotent(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            base = root / "base"
            base.mkdir()
            (base / "release").symlink_to(self.folder.resolve(), target_is_directory=True)
            (root / "current").symlink_to(base, target_is_directory=True)
            activated = []
            with patch("receiver.shutil.disk_usage") as disk:
                disk.return_value.free = 12 * 1024**3
                deploy(self.raw, root, base, activated.append)
            with patch("receiver.healthy") as ready:
                deploy(self.raw, root, base, activated.append)
                ready.assert_called_once()
            for number in (3, 4):
                other = dict(self.obj, run=number, commit="b" * 40)
                with self.assertRaisesRegex(ValueError, "stale"):
                    deploy(json.dumps(other).encode(), root, base, activated.append)
            self.assertEqual(activated, [(root / "current").resolve()])
            self.assertEqual((root / "previous").resolve(), base)
