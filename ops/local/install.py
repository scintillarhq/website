"""Install the reviewed website cleanup script as a per-user macOS job."""

import argparse
import os
from pathlib import Path
import plistlib
import subprocess
import sys

LABEL = "cn.scintillar.website.pr-cleanup"
ROOT = Path(__file__).resolve().parents[2]
SUPPORT = Path.home() / "Library/Application Support/Scintillar/website-pr-cleanup"
SCRIPT = SUPPORT / "cleanup.py"
PLIST = Path.home() / "Library/LaunchAgents" / (LABEL + ".plist")


def configuration():
    return {
        "Label": LABEL,
        "WorkingDirectory": str(ROOT),
        "ProgramArguments": ["/usr/bin/python3", "-I", "-B", str(SCRIPT), "--apply"],
        "EnvironmentVariables": {"PATH": "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"},
        "RunAtLoad": True,
        "StartInterval": 300,
        "StandardOutPath": str(SUPPORT / "cleanup.log"),
        "StandardErrorPath": str(SUPPORT / "cleanup.log"),
    }


def install():
    if sys.platform != "darwin" or os.getuid() == 0:
        sys.exit("Install as the logged-in macOS user.")
    if PLIST.exists() or SCRIPT.exists():
        sys.exit("Already installed. Uninstall the previous job before replacing it.")

    # Use the merged version, independent of worktree edits and future branch switches.
    source = subprocess.check_output(
        ["git", "show", "refs/heads/master:ops/local/cleanup.py"], cwd=ROOT
    )
    if source != Path(__file__).with_name("cleanup.py").read_bytes():
        sys.exit("Install from a clean, up-to-date master.")
    os.umask(0o077)
    SUPPORT.mkdir(parents=True, exist_ok=True)
    PLIST.parent.mkdir(parents=True, exist_ok=True)
    with SCRIPT.open("xb") as stream:
        stream.write(source)
    with PLIST.open("xb") as stream:
        plistlib.dump(configuration(), stream)
    subprocess.run(["launchctl", "bootstrap", f"gui/{os.getuid()}", str(PLIST)], check=True)
    print("Installed", PLIST)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--install", action="store_true", help="install and start the user job")
    if parser.parse_args().install:
        install()
    else:
        sys.stdout.buffer.write(plistlib.dumps(configuration()))
