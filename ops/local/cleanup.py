"""Clean verified local PR branches in the website clone. Preview by default."""

import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import subprocess
import sys

REPO = "scintillarhq/website"
REPO_ID = 1430714823
ORIGINS = {f"https://github.com/{REPO}", f"https://github.com/{REPO}.git",
           f"git@github.com:{REPO}.git", f"ssh://git@github.com/{REPO}.git"}
MASTER = "refs/remotes/origin/master"


def run(*args, data=None):
    # Text mode converts LF to CRLF on Windows. Git's update-ref rejects the CR.
    stdin = data.encode("utf-8") if data is not None else None
    result = subprocess.run(
        args, input=stdin, capture_output=True, check=True, timeout=45,
        env={**os.environ, "GIT_TERMINAL_PROMPT": "0", "GH_PROMPT_DISABLED": "1",
             "GIT_NO_REPLACE_OBJECTS": "1"},
    )
    return result.stdout.decode("utf-8").replace("\r\n", "\n").rstrip("\n")


def git(*args, **kwargs):
    return run("git", *args, **kwargs)


def latest_pr(name):
    # Include open and closed PRs so an old merge cannot authorize a reused branch.
    result = run("gh", "api", "--hostname", "github.com", "--method", "GET",
                 f"repos/{REPO}/pulls", "-f", f"head={REPO.split('/')[0]}:{name}",
                 "-f", "state=all", "-f", "sort=created", "-f", "direction=desc",
                 "-f", "per_page=1")
    pulls = json.loads(result)
    return pulls[0] if pulls else None


def eligible(pr, name, tip, master):
    if not pr or not pr.get("merged_at"):
        return False
    head, base = pr["head"], pr["base"]
    merge = pr["merge_commit_sha"]
    if not (head.get("repo") and head["repo"]["id"] == base["repo"]["id"] == REPO_ID
            and base["ref"] == "master" and head["ref"] == name and head["sha"] == tip
            and re.fullmatch("[a-f0-9]{40}", merge)):
        return False
    try:
        git("merge-base", "--is-ancestor", merge, master)
    except subprocess.CalledProcessError:
        return False
    return True


def idle_branches():
    # Rebase and bisect can temporarily detach HEAD in any linked worktree.
    common = Path(git("rev-parse", "--git-common-dir"))
    for directory in [common, *(common / "worktrees").glob("*")]:
        if any((directory / marker).exists() for marker in
               ("rebase-merge", "rebase-apply", "BISECT_START", "HEAD.lock")):
            return {}
    fields = "%(refname)%09%(objectname)%09%(upstream)%09%(symref)%09%(if)%(worktreepath)%(then)busy%(end)"
    result = {}
    for row in git("for-each-ref", "--format=" + fields, "refs/heads").splitlines():
        ref, tip, upstream, symbolic, busy = row.split("\t")
        name = ref[len("refs/heads/"):]
        if not busy and not symbolic and name != "master" and upstream == f"refs/remotes/origin/{name}":
            result[name] = tip
    return result


def head_guard():
    # Bind the transaction to this checkout, even if the user switches to a
    # different branch at the very same commit during the GitHub request.
    try:
        return "symref-verify HEAD " + git("symbolic-ref", "-q", "HEAD") + "\n"
    except subprocess.CalledProcessError as error:
        if error.returncode != 1:
            raise
        return "verify HEAD " + git("rev-parse", "--verify", "HEAD") + "\n"


def clean(apply=False):
    if git("remote", "get-url", "origin") not in ORIGINS:
        raise RuntimeError("Unexpected origin")
    candidates = idle_branches()
    if not candidates:
        return
    # Prune only origin's branch tracking refs, never tags or local heads.
    git("fetch", "--atomic", "--prune", "--no-prune-tags", "--no-tags", "--no-recurse-submodules",
        "--no-write-fetch-head", "--refmap=", "origin", "+refs/heads/*:refs/remotes/origin/*")
    master = git("rev-parse", "--verify", MASTER)
    remote = set(git("for-each-ref", "--format=%(refname)", "refs/remotes/origin").splitlines())
    for name, tip in candidates.items():
        tracking = f"refs/remotes/origin/{name}"
        if tracking in remote:
            continue
        guard = head_guard()
        pr = latest_pr(name)
        if not eligible(pr, name, tip, master) or idle_branches().get(name) != tip:
            continue
        if apply:
            # Fail the whole transaction if a fetch or commit changed the decision.
            git("update-ref", "--no-deref", "--stdin", data=guard + (
                f"verify {MASTER} {master}\nverify {tracking}\ndelete refs/heads/{name} {tip}\n"
            ))
        action = "deleted" if apply else "would delete"
        print(datetime.now(timezone.utc).isoformat(), action, name, tip, "PR", pr["number"], flush=True)
        if apply:
            git("config", "--local", "--remove-section", f"branch.{name}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--apply", action="store_true", help="remove eligible local branches")
    try:
        clean(parser.parse_args().apply)
    except (OSError, RuntimeError, subprocess.SubprocessError, ValueError, KeyError, TypeError) as error:
        # Do not write authentication output, URLs or API responses to the agent log.
        print(datetime.now(timezone.utc).isoformat(), "cleanup stopped:", type(error).__name__, file=sys.stderr)
        sys.exit(1)
