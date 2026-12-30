## Why
本机开发时需要检索当前工作树，手动重建索引容易遗漏未提交的修改。
## What Changes
初始化独立 CodeGraph 索引，确保 Git 忽略本地数据，配置登录后自动增量同步。
## Capabilities
### New Capabilities
无。仅本机开发工具配置，按模板跳过产品规格。
### Modified Capabilities
无。
## Impact
仅涉及 Git 忽略规则和本机用户级任务，无运行时依赖。
