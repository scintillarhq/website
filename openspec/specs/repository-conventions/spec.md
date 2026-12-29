# repository-conventions Specification

## Purpose
让维护者能区分静态站、管理端、咨询服务和运维脚本的职责，按所在目录应用一致的编辑格式，找到相应测试，并理解本地验证和向远端交付的边界。

## Requirements

### Requirement: 网站多应用仓库的贡献入口

项目 SHALL 在仓库根目录提供可直接阅读的贡献说明，明确源码和测试归属、语言风格及复验方式。支持 EditorConfig 的编辑器应按对应语言设置受维护源文件的缩进和行尾。

#### Scenario: 从改动找到复验入口
- **WHEN** 贡献者通过根 README 查找页面导航、管理端 API 或咨询服务的修改方式
- **THEN** 可从贡献说明定位对应目录、测试及执行命令，并了解构建期预览、合成素材、PR 验证与固定部署目录的边界

#### Scenario: 编辑不同语言的源文件
- **WHEN** 编辑器加载适用的仓库设置
- **THEN** 受维护源码采用 UTF-8 和 LF。TypeScript、Astro、React 和 Node 脚本使用两空格，Python 工具使用四空格。配置无需改写锁文件、构建产物或第三方模板
