import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

import cleanup


def git(*args):
    return subprocess.run(
        ["git", *args], check=True, capture_output=True, text=True
    ).stdout.strip()


class GitInputTest(unittest.TestCase):
    def test_reference_commands_use_utf8_and_lf(self):
        commands = "symref-verify HEAD refs/heads/主题\nverify refs/remotes/origin/topic\n"
        received = cleanup.run(
            sys.executable, "-I", "-c",
            "import sys; print(sys.stdin.buffer.read().hex())", data=commands,
        )
        self.assertEqual(bytes.fromhex(received), commands.encode("utf-8"))


class CleanupTest(unittest.TestCase):
    topic = "codex/example"

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name).resolve()
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(root)
        self.start_patch(mock.patch.dict(os.environ, {
            "GIT_CONFIG_GLOBAL": os.devnull, "GIT_CONFIG_NOSYSTEM": "1",
            "GIT_ALLOW_PROTOCOL": "file", "GIT_CONFIG_COUNT": "0",
        }))
        remote = str(root / "remote.git")
        git("init", "--bare", "--initial-branch=master", remote)
        git("clone", remote, "clone")
        os.chdir("clone")
        git("config", "user.name", "Local Test")
        git("config", "user.email", "test@example.invalid")
        git("commit", "--allow-empty", "-m", "base")
        git("switch", "-c", self.topic)
        Path("feature").write_text("change")
        git("add", "feature")
        git("commit", "-m", "feature")
        self.tip = git("rev-parse", "HEAD")
        git("push", "-u", "origin", self.topic)
        git("switch", "master")
        git("merge", "--squash", self.topic)
        git("commit", "-m", "squashed (#1)")
        self.master = git("rev-parse", "HEAD")
        git("push", "-u", "origin", "master")
        git("--git-dir", remote, "update-ref", "-d", "refs/heads/" + self.topic)
        self.pr = {
            "number": 1, "merged_at": "2026-12-23T00:00:00Z", "merge_commit_sha": self.master,
            "head": {"ref": self.topic, "repo": {"id": 1430714823}, "sha": self.tip},
            "base": {"ref": "master", "repo": {"id": 1430714823}},
        }
        self.start_patch(mock.patch.object(cleanup, "ORIGINS", {remote}))
        self.lookup = self.start_patch(mock.patch.object(cleanup, "latest_pr", return_value=self.pr))

    def start_patch(self, patcher):
        self.addCleanup(patcher.stop)
        return patcher.start()

    def test_preview_squash_and_repeat(self):
        self.assertNotEqual(git("merge-base", self.tip, self.master), self.tip)
        Path("feature").write_text("local edit")
        with mock.patch("builtins.print") as log:
            cleanup.clean(apply=False)
            self.assertIn(self.topic, log.call_args.args)
        self.assertEqual(git("rev-parse", self.topic), self.tip)
        self.lookup.assert_called()
        for _ in range(2):
            cleanup.clean(apply=True)
            self.assertEqual(git("branch", "--format=%(refname:short)"), "master")
            self.assertEqual(git("rev-parse", "master"), self.master)
            self.assertEqual(Path("feature").read_text(), "local edit")

    def test_active_worktrees(self):
        git("switch", self.topic)
        cleanup.clean(apply=True)
        self.assertEqual(git("symbolic-ref", "--short", "HEAD"), self.topic)
        git("switch", "master")
        git("worktree", "add", "../linked", self.topic)
        cleanup.clean(apply=True)
        self.assertEqual(git("rev-parse", self.topic), self.tip)

    def test_unpublished_commit(self):
        git("switch", self.topic)
        git("commit", "--allow-empty", "-m", "unpublished")
        new = git("rev-parse", "HEAD")
        git("switch", "master")
        cleanup.clean(apply=True)
        self.assertEqual(git("rev-parse", self.topic), new)

    def test_remote_branch_still_exists(self):
        git("push", "origin", self.topic)
        cleanup.clean(apply=True)
        self.assertEqual(git("rev-parse", self.topic), self.tip)

    def test_unverified_pull_request(self):
        for change in (
            {"merged_at": None}, {"merge_commit_sha": self.tip},
            {"head": dict(self.pr["head"], repo={"id": 1})},
            {"head": dict(self.pr["head"], ref="other")},
            {"base": dict(self.pr["base"], ref="other")},
            {"base": dict(self.pr["base"], repo={"id": 1})},
        ):
            with self.subTest(change=change):
                self.lookup.return_value = dict(self.pr, **change)
                cleanup.clean(apply=True)
                self.assertEqual(git("rev-parse", self.topic), self.tip)

    def test_failed_lookup(self):
        self.lookup.side_effect = RuntimeError("offline")
        with self.assertRaises(RuntimeError):
            cleanup.clean(apply=True)
        self.assertEqual(git("rev-parse", self.topic), self.tip)

    def test_tip_moves_after_last_check(self):
        original = cleanup.git

        def moved(*args, **kwargs):
            if args[0] == "update-ref":
                git("branch", "-f", self.topic, self.master)
            return original(*args, **kwargs)

        with mock.patch.object(cleanup, "git", moved), self.assertRaises(subprocess.CalledProcessError):
            cleanup.clean(apply=True)
        self.assertEqual(git("rev-parse", self.topic), self.master)

    def test_tracking_ref_returns_after_last_check(self):
        original = cleanup.git
        tracking = "refs/remotes/origin/" + self.topic

        def restored(*args, **kwargs):
            if args[0] == "update-ref":
                git("update-ref", tracking, self.tip)
            return original(*args, **kwargs)

        with mock.patch.object(cleanup, "git", restored):
            with self.assertRaises(subprocess.CalledProcessError):
                cleanup.clean(apply=True)
        self.assertEqual(git("rev-parse", self.topic), self.tip)
        self.assertEqual(git("rev-parse", "--symbolic-full-name", self.topic + "@{u}"), tracking)

    def test_checkout_after_last_check(self):
        original = cleanup.git

        def switched(*args, **kwargs):
            if args[0] == "update-ref":
                git("switch", self.topic)
            return original(*args, **kwargs)

        with mock.patch.object(cleanup, "git", switched), self.assertRaises(subprocess.CalledProcessError):
            cleanup.clean(apply=True)
        self.assertEqual(git("rev-parse", self.topic), self.tip)
