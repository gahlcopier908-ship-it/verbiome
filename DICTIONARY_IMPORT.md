# Arshu Reader V1.0.6 · 离线词典导入

侧栏顶部「📖 词典」→选择 JSON/CSV/TSV →导入。支持 JSON `{ "entries": {"hello": "你好"} }` 或 `[{"word":"hello","translation":"你好"}]`，CSV/TSV 列 `word,translation`。

- 内置 188 条基础示例，不代表完整英汉词典。
- 每份文件 12 MB、最多 8 份；有重复词条时较晚导入的词典优先。
- 词典独立存储于 `arshu_user_dictionaries_v1`，不触碰 `arshu_items` 或 `arshu_ai_settings`。
- 导入仅支持静态数据文件，不执行脚本；未实现 EPUB/MDX/StarDict/DSL 的直接解析。
- 词典查询是基础释义而非完整句子翻译。无 AI 时可打开侧栏和收藏。
- 导入第三方词典前请核对其许可证。
- FreeDict 2025.11.23 源数据在当前容器因外网 DNS 无法下载，因此本包未声称内置完整 FreeDict。
