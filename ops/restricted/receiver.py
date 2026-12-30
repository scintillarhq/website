"""Pinned host-side installer. No paths, configuration or commands from SSH arguments."""
import base64
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time

BASE = Path("/opt/scintillar-stage/20261220-8affddff")
ROOT = BASE.parent / "auto"
LIMIT = 6 * 1024 * 1024
PAGES = ("", "about/", "tech/", "products/", "inquiry/", "privacy/")
DISCOVERY = {"llms.txt": "text/plain", "openapi.json": "application/json",
             ".well-known/api-catalog": "application/linkset+json"}
FIXED = {"service/package.json", "service/package-lock.json", "service/.nvmrc",
         "service/dist/store.js", "service/dist/sales-schema.js", "service/dist/slots.js"}
REQUIRED = FIXED | {"site/" + p + "index.html" for p in PAGES} | {
    "admin/index.html", "admin/main.js", "admin/main.css", "service/dist/server.js",
    "service/dist/ops.js", "meta/version.json"} | {"site/" + p for p in DISCOVERY}
EXTRA = re.compile(r"(?:service/dist/[A-Za-z0-9_-]+\.js|site/(?:_astro/[A-Za-z0-9_.-]+\.(?:css|woff2|js)|"
                   r"content-(?:modules|assets)\.mjs|favicon\.(?:ico|svg)|images/hero-atmosphere\.svg|"
                   r"(?:images|videos)/LICENSE\.md))")


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def unique(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs), "duplicate")
    return result


def validate(raw, baseline):
    require(0 < len(raw) <= LIMIT, "size")
    obj = json.loads(raw, object_pairs_hook=unique)
    require(set(obj) == {"commit", "run", "files"}, "envelope")
    commit, run, items = obj["commit"], obj["run"], obj["files"]
    require(re.fullmatch("[a-f0-9]{40}", commit), "commit")
    require(type(run) is int and 0 < run < 10**10, "sequence")
    require(isinstance(items, dict) and REQUIRED <= items.keys() and len(items) <= 256, "files")
    files = {}
    for name, pair in items.items():
        require(len(name) <= 180 and (name in REQUIRED or EXTRA.fullmatch(name)), "path")
        digest, text = pair
        data = base64.b64decode(text, validate=True)
        require(hashlib.sha256(data).hexdigest() == digest, "digest")
        if name in FIXED:
            require(data.replace(b"\r\n", b"\n") == (baseline / name).read_bytes().replace(b"\r\n", b"\n"),
                    "manual dependency/schema/media review needed")
        files[name] = data
    meta = json.loads(files["meta/version.json"], object_pairs_hook=unique)
    require(meta["production"] is False and re.fullmatch("rehearsal-[a-f0-9]{16}", meta["version"])
            and meta["node"] == files["service/.nvmrc"].decode().strip()
            and meta["schema"] == 4 and meta["slots"] == 11, "mode")
    require(b'/inquiry/?from=home' in files["site/index.html"]
            and b'action="/api/inquiries"' in files["site/inquiry/index.html"], "inquiry")
    api = json.loads(files["site/openapi.json"], object_pairs_hook=unique)
    directory = json.loads(files["site/.well-known/api-catalog"], object_pairs_hook=unique)
    require(files["site/llms.txt"].startswith(b"# ") and api.get("openapi")
            and "post" in api["paths"]["/api/inquiries"]
            and all("get" in api["paths"]["/" + path] for path in DISCOVERY)
            and directory["linkset"], "discovery")
    return commit, run, files


def get(port, path, status=200, headers=None, content_type=None):
    client = http.client.HTTPConnection("127.0.0.1", port, timeout=3)
    try:
        client.request("GET", path, headers={"Host": "localhost:" + str(port), **(headers or {})})
        response = client.getresponse()
        require(response.status == status, "http")
        if content_type:
            require(response.getheader("Content-Type", "").split(";")[0].strip() == content_type,
                    "content type")
        return response.read(LIMIT)
    finally:
        client.close()


def healthy(release):
    require(json.loads(get(14175, "/ready"))["ok"] is True, "ready")
    for page in PAGES:
        require(get(14177, "/" + page) == (release / "site" / page / "index.html").read_bytes(), "site")
    # A pre-discovery baseline must remain eligible for rollback.
    if any((release / "site" / path).exists() for path in DISCOVERY):
        for path, mime in DISCOVERY.items():
            require(get(14177, "/" + path, content_type=mime) ==
                    (release / "site" / path).read_bytes(), "discovery")
    require(get(14176, "/admin/main.js") == (release / "admin/main.js").read_bytes(), "admin")
    get(14177, "/admin/", 404)
    get(14177, "/api/admin/me", 404)
    get(14176, "/api/admin/me", 401)
    require(len(get(14177, "/media/videos/hero.mp4", 206, {"Range": "bytes=0-127"})) == 128, "video")


def restart(target):
    subprocess.run(["/usr/bin/systemctl", "restart", "scin-stage", "scin-proxy"],
                   check=True, timeout=45, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
    for attempt in range(12):
        try:
            healthy(target / "release")
            return
        except (OSError, ValueError, http.client.HTTPException):
            if attempt == 11:
                raise
            time.sleep(0.6)


def point(link, target):
    tmp = link.with_suffix(".next")
    tmp.unlink(missing_ok=True)
    tmp.symlink_to(target, target_is_directory=True)
    os.replace(tmp, link)


def switch(root, dest, activate):
    link = root / "current"
    old = link.resolve(strict=True)
    point(root / "previous", old)
    point(link, dest)
    try:
        activate(dest)
    except Exception:
        point(link, old)
        activate(old)
        raise


def deploy(raw, root=ROOT, base=BASE, activate=restart):
    commit, run, files = validate(raw, base / "release")
    active = (root / "current").resolve(strict=True)
    require(active == base or active.parent == root, "unknown release")
    if active != base:
        last = json.loads((active / "receipt.json").read_bytes())
        if last["run"] == run and last["commit"] == commit:
            healthy(active / "release")
            return commit
        require(run > last["run"], "stale")
    require(shutil.disk_usage(root).free > 6 * 1024**3, "space")
    dest = Path(tempfile.mkdtemp(prefix=f"run-{run}-{commit[:10]}-", dir=root))
    dest.chmod(0o755)
    release = dest / "release"
    for name, data in files.items():
        path = release / name
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as out:
            out.write(data)
    for item in ("service/node_modules", "legacy"):
        (release / item).symlink_to(base / "release" / item, target_is_directory=True)
    (dest / "receipt.json").write_text(json.dumps({"commit": commit, "run": run,
                                                  "sha256": hashlib.sha256(raw).hexdigest()}) + "\n")
    switch(root, dest, activate)
    return commit


if __name__ == "__main__":
    # systemd socket accepts one delivery at a time. Only the local publisher can connect.
    os.umask(0o022)
    try:
        result = deploy(sys.stdin.buffer.read(LIMIT + 1))
        print("ready", result, flush=True)
    except Exception as exc:
        print("rejected", type(exc).__name__, file=sys.stderr)
        sys.exit(1)
