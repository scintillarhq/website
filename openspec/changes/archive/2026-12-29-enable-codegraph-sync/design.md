## Context
本机已安装 CodeGraph 1.6.0，多个工作树需要分别刷新。
## Goals / Non-Goals
覆盖未提交的源码保存，不修改共享 Git 钩子、应用或部署。
## Decisions
优先复用现有 .codegraph/.gitignore，缺失时在根 .gitignore 排除 /.codegraph/。运行 codegraph init -y。仅为本次指定的当前工作树安装独立用户 LaunchAgent，登录和每隔 60 秒在仓库根目录执行 codegraph sync -q，使用固定 CLI 路径。任务标识使用工作树绝对路径的 SHA256 前 16 位，工作目录使用相同绝对路径，其他克隆和未来工作树不自动注册。任务文件留在用户 Library 下。
## Risks / Trade-offs
休眠期间延迟刷新，登录后恢复。通过临时源码新增、未暂存符号改名、恢复与删除检查同步，再检查 Git 忽略情况。回退时卸载对应用户任务，保留本地索引。
等待各轮定时同步，直接查询索引，验证改名前后仅当前符号存在，删除后均不存在。
