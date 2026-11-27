# Contributing / 参与开发

欢迎改进 Verbiome。提交到本项目的原创贡献采用与项目相同的 MIT 许可；请保留第三方代码和数据的来源与许可声明。

需要 Node.js 22+、Python 3.12+：

```sh
npm ci --ignore-scripts
npm test
npm run package
```

NLP 修改后执行 `npm run build:nlp`；品牌原图修改后执行 `npm run build:brand`。

提交说明包括触发条件、改动后的行为和验证方法。数据迁移需说明对已有学习记录的影响；界面改动请检查主题、字号、键盘操作与窄侧栏。

保留扩展升级路径、历史存储键和用户学习数据；AI 使用由用户主动决定。测试使用假密钥、模拟接口与示例语料。

Issue 请提供扩展和 Chrome 版本、系统、复现步骤、预期与实际结果及脱敏截图。不要提交 API Key、浏览器配置、私人文章或个人学习备份；安全问题参见 [SECURITY.md](SECURITY.md)。
