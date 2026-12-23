# Scintillar 官网

官网由 Astro 7 生成静态文件。使用 [CI 固定的 Node.js 版本](../inquiry-api/.nvmrc) 和配套的 npm，以下命令在 `apps/web` 运行。

## 本地开发

```sh
npm ci
npm run dev -- --background
```

打开启动命令打印的本地地址。用 `npm run dev -- status` 查询状态，`npm run dev -- logs` 查看日志，`npm run dev -- stop` 停止服务。

站点有六个路由，分别是 `/`、`/products/`、`/tech/`、`/about/`、`/inquiry/` 和 `/privacy/`。首屏视频单独交付，需要预览时将已授权的片源放在 `public/videos/hero.mp4`，不要提交到 Git。

## 构建和验证

```sh
npm test
npm run build
npm run preview -- --background
```

`npm run build` 输出到 `dist/`，默认使用邮箱联系。预览结束后运行 `npm run preview -- stop`。

设置 `PUBLIC_INQUIRY_MODE=onsite` 可预览站内表单。完整提交需要同源咨询服务。所有 `PUBLIC_` 配置都应视作公开信息，参见[环境变量示例](.env.example)。

按[咨询服务指南](../inquiry-api/README.md)准备三个应用后，在 `apps/inquiry-api` 运行 `npm run sites` 验证站内版和邮箱回退版的六个页面及发布参数检查。运行 `npm run release` 可继续检查浏览器流程、敏感材料和打包结果。演练不会批准正式发布。

## 样式

[构建配置](astro.config.mjs)通过 PostCSS 依次加载 Tailwind 3 和 Autoprefixer。[全局样式](src/styles/global.css)统一引入 Tailwind 三层，[主题配置](tailwind.config.mjs)定义扫描范围、颜色和字体。

## 依赖维护

SVGO 4.1.0 声明的选择器依赖仍会触发 npm 安全公告。[依赖配置](package.json)将两个版本覆盖限定在这个版本的 SVGO 下。`npm test` 通过 Astro 的 SVG 优化器检查选择器匹配和样式内联，发布演练也会运行这项测试。

升级 Astro 或 SVGO 时先尝试移除覆盖，刷新锁文件并重跑 `npm ci`、`npm audit`、`npm test` 和发布演练。上游依赖已修复且验证通过时即可删除覆盖。
