# GitHub借鉴清单与实际采用范围 · 2026-10-13

| 项目 | 借鉴内容 | 本版采用 | 未完成 |
|---|---|---|---|
| https://github.com/translate/translate | 静态术语格式、CSV/TBX与QA的分工 | 自编JSON/CSV/TSV/TBX解析、领域与启停；未拷贝项目源码 | XLIFF/TMX、完整TBX所有变体 |
| https://github.com/WeblateOrg/weblate | 术语管理与译文检查的区别 | 自编词典查看和管理交互 | 未部署Weblate，未引入其运行时 |
| https://github.com/hexgrad/kokoro | 本地英语语音推理 | 可选自编本机HTTP适配器，依赖kokoro==0.9.4由用户安装 | 真模型/音质/平台验收，浏览器内WASM模型管理 |
| https://github.com/OHF-Voice/piper1-gpl | 本地语音引擎与Web服务 | 仅协议设计借鉴 | 未集成Piper代码/权重；当前GPL许可与模型许可需分别核查 |
| https://github.com/Unbabel/COMET | 质量估计和XCOMET错误片段 | 可选离线批量COMET调用工具 | 真实评分、权重许可/语言对校准 |
| https://github.com/google/wmt-mqm-human-evaluation | 错误分类、严重程度、上下文人工评审 | 自编离线评审工作台、错误分类/详细日志 | 独立人工评审与参考草稿验证 |
| https://github.com/google-research/metricx | 参考/无参考评测 | 借鉴交叉评测路线 | 未运行/未集成其模型执行器 |
| https://github.com/mjpost/sacrebleu | chrF/BLEU/TER与版本签名 | 可选批量BLEU/chrF++报告 | 实际引擎译文比较 |

仓库可用不等于本产品已集成或验收。代码许可、模型权重、音色和数据分别核对。本版扩展中没有新增第三方可执行库，已有7份MIT资源与许可保持；自有源码许可仍由权利人选择，未自动变为MIT/Apache。
