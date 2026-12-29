# 在 Mac 上清理已合并的 PR 分支

这个任务只管理安装时指定的 website 克隆。每次登录时运行一次，之后约每 5 分钟检查一次。Mac 休眠、离线或 GitHub 认证不可用时，清理会推迟。无需保持 Codex 打开。

## 日常使用

用 `git push -u origin HEAD` 推送功能分支并建立同名跟踪。PR 合并后，在工作区干净时切回 `master`，或切换到下一个开发分支。只要任意工作树还在使用旧分支，任务就会保留它。任务不会自动切换分支、改写本地 master、删除工作树或推送到远端。

脚本只检查跟踪同名 `origin` 分支的本地分支，始终保留 `master`。有候选时用 fetch 刷新并清理 origin 的分支跟踪引用，再核对以下条件。

- 远端源分支已经删除，同名最新 PR 的来源和目标仓库均为本仓库，且已合入 master。
- 本地分支提交与 PR 最后的源提交完全一致，合并结果可从 `origin/master` 到达。支持普通合并和压缩合并。
- 分支未被任何工作树占用。检测到变基或二分查找时整轮延后。删除时 Git 再核对本地提交、当前工作区 HEAD、主线及远端跟踪引用。

## 在临时仓库验证

在网站仓库根目录运行 `python3 -B -m unittest discover -s ops/local -v`。Windows 可将 `python3` 换成 `py -3`。测试需要支持 `symref-verify` 的 Git。所有提交、远端和工作树都在临时目录生成，GitHub 查询使用合成结果，不需要登录或安装任务。

测试会核对 Git 逐行收到 UTF-8 和 LF，压缩合并后的分支可按规则处理。若最后一次检查后发生检出、分支移动或远端跟踪引用重新出现，整笔事务应失败，本地工作仍然保留。

## 安装与核验

需要 macOS 登录会话、支持 `symref-verify` 的 Git（本机验证版本 2.49）、GitHub CLI 已登录且有读取权限、可用的 `/usr/bin/python3`。在合并后的主工作区根目录运行。先核对脚本，安装时复制本地 master 的版本到用户目录，切换开发分支不影响运行代码。

```bash
gh auth status
python3 -B -m unittest discover -s ops/local -v
python3 -I ops/local/cleanup.py
python3 -I ops/local/install.py --install
launchctl print "gui/$(id -u)/cn.scintillar.website.pr-cleanup"
```

默认预览会刷新远端跟踪引用，但会保留所有本地分支。没有符合条件的分支时不输出。安装命令不带 `--install` 时只打印 plist。查看已删除的分支、完整提交号、PR 编号及任务错误，或立即检查一次。

```bash
launchctl kickstart "gui/$(id -u)/cn.scintillar.website.pr-cleanup"
tail "$HOME/Library/Application Support/Scintillar/website-pr-cleanup/cleanup.log"
```

## 恢复和卸载

若需恢复，按日志中的 PR 编号读取 GitHub 保留的源提交。例如恢复 PR #1 到一个独立的新分支，使用 `git fetch origin refs/pull/1/head:refs/heads/recovered/pr-1`。也可以用本地尚存的提交号执行 `git branch recovered/pr-1 <完整提交号>`。

更新脚本或移动克隆时，先按下列步骤卸载，再重新安装。日志保留在用户目录。

```bash
launchctl bootout "gui/$(id -u)/cn.scintillar.website.pr-cleanup"
rm "$HOME/Library/LaunchAgents/cn.scintillar.website.pr-cleanup.plist"
rm "$HOME/Library/Application Support/Scintillar/website-pr-cleanup/cleanup.py"
```
