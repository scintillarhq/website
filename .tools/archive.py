"""Extract the selected subtree of a pinned tool release or a bundled template."""
import io
import shutil
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

TOOLS = {
    "autoreview": ("openclaw/agent-skills", "d8a6b692d34ab413e21eb8e33c87abe7fc7ffcd8", "skills/autoreview"),
    "impeccable": ("pbakaus/impeccable", "4216d6b1d942f86182a098b63badabaff4019138", ".agents/skills/impeccable"),
}


def extract(source, prefix, destination, marker):
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent, prefix=".setup-") as tmp:
        root = Path(tmp) / "payload"
        with zipfile.ZipFile(source) as archive:
            for entry in archive.infolist():
                if entry.is_dir() or not entry.filename.startswith(prefix):
                    continue
                parts = entry.filename[len(prefix):].split("/")
                if any(p in ("", ".", "..", ".git") or "\\" in p or ":" in p for p in parts):
                    raise ValueError(entry.filename)
                target = root.joinpath(*parts)
                target.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(entry) as src, target.open("xb") as out:
                    shutil.copyfileobj(src, out)
                if entry.external_attr >> 16 & 0o111:
                    target.chmod(0o755)
        if not (root / marker).is_file():
            raise ValueError(f"Missing {marker} in {prefix}")
        if destination.exists():
            raise FileExistsError(destination)
        root.rename(destination)


name, dest = sys.argv[1:]
if name in TOOLS:
    repo, rev, folder = TOOLS[name]
    url = f"https://codeload.github.com/{repo}/zip/{rev}"
    with urllib.request.urlopen(url, timeout=90) as response:
        extract(io.BytesIO(response.read()), f"{repo.split('/')[1]}-{rev}/{folder}/", Path(dest), "SKILL.md")
else:
    source = Path(name)
    extract(source, source.stem + "/", Path(dest), "package.json")
