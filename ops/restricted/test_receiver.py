import base64
import hashlib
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
from receiver import deploy, validate, switch, get, healthy, DISCOVERY, LIMIT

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
        for path in DISCOVERY:
            self.assertIn("site/" + path, files)

    def test_discovery(self):
        for path in DISCOVERY:
            obj = copy.deepcopy(self.obj)
            del obj["files"]["site/" + path]
            with self.assertRaisesRegex(ValueError, "files"):
                validate(json.dumps(obj).encode(), self.folder)
        with patch("receiver.http.client.HTTPConnection") as connection:
            response = connection.return_value.getresponse.return_value
            response.status = 200
            response.getheader.return_value = "application/json"
            with self.assertRaisesRegex(ValueError, "content type"):
                get(14177, "/.well-known/api-catalog", content_type="application/linkset+json")

    def test_discovery_health_and_previous_release(self):
        seen = {}

        def read(port, path, status=200, headers=None, content_type=None):
            if path == "/ready":
                return b'{"ok": true}'
            if status == 206:
                return b"x" * 128
            if status != 200:
                return b""
            if path == "/admin/main.js":
                return (self.folder / "admin/main.js").read_bytes()
            if content_type:
                seen[path[1:]] = content_type
                return (self.folder / "site" / path[1:]).read_bytes()
            return (self.folder / "site" / path[1:] / "index.html").read_bytes()

        with patch("receiver.get", side_effect=read):
            healthy(self.folder)
            self.assertEqual(seen, DISCOVERY)
            seen.clear()
            with patch.object(Path, "exists", return_value=False):
                healthy(self.folder)
            self.assertFalse(seen)

    def test_reject_before_switch(self):
        for malformed in (b"", self.raw[:-3], b"x" * (LIMIT + 1), b'{"files":1,"files":2}'):
            with self.assertRaises(ValueError):
                validate(malformed, self.folder)
        for path in ("../bad", "site/../../bad", "/bad", "site/.env", "service/dist/side.sh",
                     "site/.well-known/other", "site/anything.json", "site/llms.txt.bak",
                     "site/videos/hero.mp4", "site/unsafe\\name", "service/node_modules/app.js"):
            obj = copy.deepcopy(self.obj)
            obj["files"][path] = obj["files"]["admin/main.js"]
            with self.assertRaisesRegex(ValueError, "path"):
                validate(json.dumps(obj).encode(), self.folder)
        for path, reason in (("service/package-lock.json", "manual"), ("service/dist/sales-schema.js", "manual"), ("service/dist/store.js", "manual"), ("meta/version.json", "mode")):
            obj = copy.deepcopy(self.obj)
            obj["files"][path] = obj["files"]["service/package.json"]
            with self.assertRaises((ValueError, KeyError)):
                validate(json.dumps(obj).encode(), self.folder)
        obj = copy.deepcopy(self.obj)
        obj["files"]["admin/main.js"][0] = "0" * 64
        with self.assertRaisesRegex(ValueError, "digest"):
            validate(json.dumps(obj).encode(), self.folder)

    def test_host_boundary_and_schema(self):
        # A new package offered to an older, pre-migration baseline must fail before switching.
        with tempfile.TemporaryDirectory() as tmp:
            baseline = Path(tmp)
            for name in ('service/package.json', 'service/package-lock.json', 'service/.nvmrc',
                         'service/dist/store.js', 'service/dist/slots.js', 'service/dist/sales-schema.js'):
                path = baseline / name
                path.parent.mkdir(exist_ok=True, parents=True)
                path.write_bytes((self.folder / name).read_bytes())
            for name in ('store.js', 'slots.js', 'sales-schema.js'):
                path = baseline / 'service/dist' / name
                previous = path.read_bytes()
                path.write_bytes(b'previous')
                with self.assertRaisesRegex(ValueError, 'manual'):
                    validate(self.raw, baseline)
                path.write_bytes(previous)
        old = copy.deepcopy(self.obj)
        meta = json.loads((self.folder / 'meta/version.json').read_bytes())
        meta['schema'] = 3
        data = json.dumps(meta).encode()
        old['files']['meta/version.json'] = [hashlib.sha256(data).hexdigest(),
                                             base64.b64encode(data).decode()]
        with self.assertRaisesRegex(ValueError, 'mode'):
            validate(json.dumps(old).encode(), self.folder)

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
