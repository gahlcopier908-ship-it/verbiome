# Arshu Reader V1.0.7 离线词典引擎

- 词典导入位于深度学习侧栏「词典」。支持 ECDICT 标准 CSV（word,phonetic,definition,translation,pos,...）、TSV、JSON，最大 160MB。
- 采用 chrome.storage.local 字母首字符分片索引（而非单个超大对象），扩展有 unlimitedStorage 权限。
- 词库优先级：最近导入 > 早期导入 > 历史 V1 词典 > 内置试验词库。
- 导入中的词条量可能导致短时卡顿；新版本只支持基础英文词形推断，不是完整语言形态分析器。
- 删除导入词典不会删除 `arshu_items` 学习卡片；保留全部历史 AI 配置和历史词库。
- 本 ZIP **未内置完整 FreeDict/ECDICT 数据**：运行环境对二进制/CSV 下载失败；内置基础词库数量仍由侧栏显示。
- ECDICT 数据：https://github.com/skywind3000/ECDICT （请查阅具体数据源许可）；取得 ecdict.csv 后在侧栏导入即可离线使用。
- 词典 lookup 不会替代复杂句子的机器翻译。
