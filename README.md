# 零域战姬 · 双星天塔

**Zero Division · Twin Spire 7.0** 是一款中文单人动作肉鸽游戏。8 名战姬可以组成 28 对搭档，轮换主攻、融合装备，登上 30 层天塔。

[**在线游玩**](https://zero-division-twin-spire.vercel.app/) · [下载 7.0 离线版和完整工程](https://github.com/mengchenshi9-boop/zero-division-twin-spire/releases/tag/v7.0.0) · [模拟接口](src/接口.md)

## 快速开始

- 游戏可在桌面或触屏浏览器运行。离线游玩请下载 Release 中的 HTML，在浏览器中打开。
- 打开「双星天塔」，选择 Grok 和千问，输入路线 **468**。第二层按 G 合击，空格冲刺，立即按 F 换人，等合击冷却和充能完成再按 G。触屏依次点合击、冲刺、后援头像和合击。
- 移动用 WASD 或方向键，Q 释放终结技。每两层可选词条，每五层挑战守门人。攒够 12 星可以在登顶后挑战天外王座。

## 存档

游戏将进度保存在当前浏览器的本地存储，天塔可从最近的营地继续。离线文件、不同网站域名、浏览器和设备之间需要手动迁移。先在原版右上角奖杯的「记录」页导出 JSON，再在目标版本的同一位置导入并核对预览。替换前可先备份目标进度。

## 从源码构建

使用 Node.js 22.14+ 或 24，在仓库根目录执行。构建不需要第三方安装包或 API 密钥。

| 命令 | 产物 |
| --- | --- |
| `node build-web.cjs` | 面向网站的 `dist/`，包括入口页面和带内容指纹的静态资源 |
| `node build.cjs` | 上级目录的 `零域战姬-双星天塔.html`，包含游戏与素材 |
| `node tests/all.cjs rules` | 规则与数值测试 |
| `node web-tests/smoke.cjs` | 构建网页版后，用本地临时 HTTP 服务检查资源、换人、终式、续爬和结算 |
| `node web-tests/previews.cjs` | 模拟大图请求失败，检查选人预览、天塔、高清图切换和请求数量 |
| `node web-tests/smoke.cjs https://站点域名/` | 在隔离浏览器中验证已部署版本 |
| `node tests/all.cjs browser` | 构建离线版后，运行原有浏览器测试 |

浏览器测试依赖 Playwright 和 Chrome。可设置 `PLAYWRIGHT` 指定 Playwright 包位置，设置 `CHROME` 指定 Chrome 可执行文件。测试不会使用个人 Chrome 配置。

## 发布

Vercel 从 GitHub 的 `main` 分支构建，项目根目录为仓库根目录。构建和输出目录见 [vercel.json](vercel.json)。只有 `dist/` 中的静态资源对外提供。每次构建会先生成临时离线版，再将相同素材、样式和游戏逻辑拆分为可缓存的文件。首页先显示缩略图，选中的角色和打开的图鉴按需加载高清图。替换立绘、地图或天塔图标后，用安装了 FFmpeg 的电脑运行 `node web/previews.cjs`，将新素材与 `web/previews.json` 一起提交。常规部署无需 FFmpeg。

开发所需的源码、21 张 WebP 和 [Three.js 许可](vendor/THREE-LICENSE.txt) 保存在 Git 仓库。完整工程 ZIP 单独随 Release 提供，含原始立绘、图鉴、手册、实机截图、离线版及原始打包工具。
