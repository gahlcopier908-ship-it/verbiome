# 发布流程

需要 Node.js 22+、Python 3.12+：

```sh
npm ci --ignore-scripts
npm test
npm run package
```

若修改 NLP 或品牌原图，先分别执行 `npm run build:nlp` 或 `npm run build:brand`，再运行测试与打包。安装用户无需执行这些命令。

打包从同一份源码生成安装 ZIP、tar.gz、商店上传包、品牌资源包和公共源码 ZIP，并输出 SHA-256 及逐文件比对回执。依赖、Git 元数据、浏览器配置和测试运行记录不进入源码包。

保持 tag、manifest、package 与发行文件版本一致。当前 v1.0.42 使用 GitHub **Pre-release**，采用 [发布说明](RELEASE_DRAFT.md)，附上安装包与校验文件。

自有代码采用根目录 MIT 许可，第三方许可随包保留。公共提交中不包含真实凭据、私人文章、学习备份或内部对话。

GitHub 源码发布与 Chrome Web Store 上架分别执行。商店提交按 `CHROME_WEB_STORE_SUBMISSION.md` 核对，真实设备验收按 `MANUAL_ACCEPTANCE.md` 记录。
