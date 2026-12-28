"""Install the native Impeccable engine verified against the pinned skill manifest."""
import hashlib
import sys
import tempfile
import urllib.request
from pathlib import Path

binary = Path(sys.argv[1])
scripts = binary.parents[2]
version = (scripts / "VERSION").read_text().strip()
asset = "impeccable-" + binary.parent.name + binary.suffix
rows = (scripts / "engine-checksums.txt").read_text().splitlines()
expected = next((r.split()[2] for r in rows if r.startswith(f"{version} {asset} ")), None)
if not expected:
    raise SystemExit(f"Unsupported engine: {asset}")
url = f"https://github.com/pbakaus/impeccable/releases/download/engine-v{version}/{asset}"
with urllib.request.urlopen(url, timeout=120) as response:
    data = response.read()
if hashlib.sha256(data).hexdigest() != expected:
    raise SystemExit("Engine checksum mismatch")
binary.parent.mkdir(parents=True, exist_ok=True)
with tempfile.NamedTemporaryFile(dir=binary.parent, delete=False) as output:
    output.write(data)
temporary = Path(output.name)
temporary.chmod(0o755)
temporary.replace(binary)
