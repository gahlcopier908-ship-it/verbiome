# Verbiome V1.0.42 · 本机验收入口

使用完整Engineering Handoff工程包，解压后进入含`package.json`的目录。需要Node.js 22或以上版本；安装扩展的普通用户不需要Node.js。

## macOS

在终端执行：

```sh
bash Run_Acceptance_Mac.command
```

## Windows

在PowerShell中进入工程目录执行：

```powershell
.\Run_Acceptance_Windows.ps1
```

如设备策略禁止脚本执行，不修改策略；直接执行以下等价命令：

```sh
npm ci --ignore-scripts
npm run acceptance -- --install-browser
```

## 验收行为

入口使用锁定依赖、下载Playwright对应Chromium，并创建一次性全新浏览器配置。只写入自拟示例学习内容；不读取日常Chrome配置，不需要API Key，不调用AI或语音模型。

结果保存到`test-results/browser/smoke-results.json`；环境摘要保存到`test-results/acceptance-environment.json`。退出码0表示本次自动流程通过，1表示浏览器启动后流程失败，2表示浏览器启动阻塞。Chromium安装命令失败也会提前退出，不能当成验收通过。

已安装过浏览器后可直接执行`npm run acceptance`。CI或无显示服务器环境可执行`npm run acceptance -- --headless`。只有实际跑过的流程才能记为通过。

可用`VERBIOME_EXTENSION_PATH`指定已解压的候选安装包目录，从工程测试同一发布包，而非只测工程工作区；目录必须包含`manifest.json`。`VERBIOME_CHROMIUM_PATH`仅适合具备扩展旁加载支持的Chromium构建；普通Chrome或精简headless-shell可能不支持这些启动参数。

本流程覆盖网页收藏、原生侧栏打开请求、学习空间记录、空凭据设置页、领域/用途保存、双页面词典导入、设置界面部分字段写入和删除后备份恢复。它不能替代Windows/macOS视觉、真实声音、真实AI/Translator以及旧目录升级人工验收；这些项继续填写`MANUAL_ACCEPTANCE.md`。

官方测试方式：https://playwright.dev/docs/chrome-extensions 。
