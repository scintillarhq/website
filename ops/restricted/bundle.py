"""Build a data-only transfer from the tested preview. Never transfer the film."""
import base64
import hashlib
import json
import os
from pathlib import Path

from receiver import validate, LIMIT


def build(root, commit, run):
    latest = json.loads((root / "latest.json").read_bytes())
    if latest["production"] is not False:
        raise ValueError("preview only")
    folder = root / "packages" / latest["version"]
    index = (folder / "SHA256SUMS").read_bytes()
    if hashlib.sha256(index).hexdigest() != latest["sha256sums"]:
        raise ValueError("manifest")
    items = {}
    for line in index.decode().splitlines():
        checksum, path = line.split("  ", 1)
        if ".." in path or path.startswith("/") or "\\" in path:
            raise ValueError("path")
        data = (folder / path).read_bytes()
        if hashlib.sha256(data).hexdigest() != checksum:
            raise ValueError("damaged release")
        if path.startswith(("site/", "admin/", "service/dist/")) or path in (
            "service/package.json", "service/package-lock.json", "service/.nvmrc", "meta/version.json"
        ):
            items[path] = [checksum, base64.b64encode(data).decode("ascii")]
    raw = json.dumps({"commit": commit, "run": run, "files": items}, separators=(",", ":")).encode()
    validate(raw, folder)
    if len(raw) > LIMIT:
        raise ValueError("oversized")
    return raw


if __name__ == "__main__":
    data = build(Path("apps/inquiry-api/release"), os.environ["GITHUB_SHA"], int(os.environ["GITHUB_RUN_NUMBER"]))
    with Path("stage.json").open("xb") as dest:
        dest.write(data)
    print("Verified transfer bytes:", len(data))
