# Verbiome

<img src="icons/brand/wordmark-original.png" alt="Verbiome" width="380">

**A Personal Language Learning Environment.**

个人语言学习环境：从真实阅读中积累表达，在练习、输出和复习中持续使用。

[English](README.en.md) · [安装与配置](CONFIGURATION.md) · [界面预览](docs/public/REVIEW.html) · [隐私](PRIVACY.md) · [贡献指南](CONTRIBUTING.md)

当前源码版本：**v1.0.42 · 预发布候选版**。Chrome Manifest V3，最低 Chrome 116；设备翻译和语音功能还取决于浏览器与操作系统支持。

## 从阅读到自己的语言资产

- **划词与精读**：在普通网页选择单词、表达或句段，使用离线词典、朗读、按需解释和收藏。
- **文章学习**：保存文章，在原文中查词、批注、挖空练习与复述，保留来源和语境。
- **主动复习**：先回忆，再查看答案；可写造句或复述，保存自己的输出和复习记录。
- **学习空间**：集中管理表达、文章、笔记和学习记录，支持导出、备份与恢复。
- **可选 AI**：使用自己的兼容 API Key，按需请求解释或分析；离线查词与本地学习不依赖 AI。
- **学习语境与语音**：选择学习领域与用途、导入专业词典，使用系统声音或可选本机语音服务。

内置 ECDICT 词库与本地 NLP 资源，运行扩展无需 npm 或自建 Verbiome 服务器。学习数据保存在浏览器本机；用户主动配置的 AI 请求直接发送到所选服务商，详见 [隐私说明](PRIVACY.md)。

## 安装

1. 下载发布安装包并解压；也可以使用 GitHub 的 **Code → Download ZIP** 获取源码并解压。
2. 在桌面 Chrome 打开 `chrome://extensions`，开启开发者模式。
3. 点击“加载已解压的扩展程序”，选择**直接包含 `manifest.json` 的目录**。
4. 刷新已有的 HTTP(S) 文章网页，划选英文文本。点击收藏，或通过扩展图标进入学习侧栏。
5. 打开“学习空间”，查看已保存表达，开始一次主动复习。

源码已包含运行所需的词库、NLP worker 和品牌资源。仅安装使用时，无需执行构建命令。

**升级已有安装**：先导出学习备份，将新版文件覆盖原来的安装目录，再重新加载扩展。保持原路径和扩展 ID，避免先卸载造成数据丢失。

## 配置可选 AI

在侧栏“AI 设置”填入完整 Chat Completions URL、模型 ID 和自己的 API Key，保存候选连接后“测试并启用”。测试会发送一次模型请求，费用由所选服务商计收。

API Key 存于扩展自身的 IndexedDB，不包含在学习备份中。请勿把密钥、私人文章或学习备份提交到仓库或公开 Issue。

## 开发

需要 Node.js 22+、Python 3.12+。

```sh
npm ci --ignore-scripts
npm test
npm run package
```

按改动范围运行构建：

```sh
npm run build:nlp    # 修改 NLP 源码后重新生成 worker
npm run build:brand  # 修改品牌原图后重新生成图标
```

`npm run package` 在 `dist/` 生成安装 ZIP、备用 tar.gz、Chrome Web Store 上传包、公共源码包和 SHA-256 校验文件。打包只写本地文件，不自动上传。

现有测试覆盖生产模块、数据迁移、词典并发、学习记录、UI 合约和凭据隔离，使用模拟浏览器接口与示例数据。设备翻译、音频、自选模型和旧安装升级，按 [验收说明](docs/public/MANUAL_ACCEPTANCE.md) 验证。

## 项目结构

| 路径 | 内容 |
| --- | --- |
| `manifest.json`、`background.js` | 扩展声明与后台服务 |
| `content.js`、`sidepanel.html`、`workspace.html` | 网页划词、学习侧栏与学习空间 |
| `dictionary-packs/`、`nlp-source/` | 离线词库与可重建的 NLP 源码 |
| `tests/`、`tools/` | 自动检查、构建与打包 |
| `docs/public/` | 使用、兼容、语音、翻译与发布说明 |
| `third-party/` | 第三方许可和来源声明 |

## 许可与贡献

项目自有代码采用 [MIT License](LICENSE)，Copyright © 2026 ARSHU（王淑仪）。第三方词库、模型和组件保留各自的许可与版权声明，见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

欢迎提交问题和改进。开发流程见 [CONTRIBUTING.md](CONTRIBUTING.md)，安全问题见 [SECURITY.md](SECURITY.md)。
