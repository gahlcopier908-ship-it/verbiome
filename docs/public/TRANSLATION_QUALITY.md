# 翻译完整性与质量验收 · V1.0.41

## 目前可以证明什么
已修复普通英译中“简短”提示可能造成概括的问题；译文不再静默截断到600字符，超20000字符或接口finish_reason=length时明确拒绝保存。语境/匹配术语进入AI缓存身份。自动测试证明这些工程行为，不证明模型实际忠实性。

quality/translation-samples.jsonl提供120个中英双向样本（60对），涵盖否定、条件、时态、指代、数字/单位、习语、语域、遗漏、市场/教育/AI术语及反例。都是项目自拟测试句，参考译文是待独立复核的作者草稿，不是WMT标准金标，也没有授权第三方语料替代品的宣称。当前真实输出0，COMET/MetricX/SacreBLEU/MQM评审均未运行。

本机机翻、每个实际AI提供商/模型/提示词版本应分别采集，不用模拟结果代填。补充真实长段落、上下文与用户职业文章后再作上线质量结论。

## 可复现采集
逐条按样本原文操作真实扩展，记录引擎、模型或浏览器版本、时间、选区、局部上下文、领域、是否缓存命中与错误。输出JSONL一行一个记录：
```json
{"id":"v38-001-en-zh","translation":"真实引擎输出","engine":"chrome-translator-or-byok","model":"实际模型或Chrome版本","captured_at":"2026-10-13T06:00:00Z","cache_hit":false}
```
单次文件只比较同一引擎/配置；重复ID和未知ID拒绝。空文件被记为NOT_RUN。
```bash
python tools/translation_quality.py --outputs outputs.jsonl --metric capture
```
脚本对齐ID与完整性，不将CAPTURED/PARTIAL解释为质量通过。

## 人工MQM式评审
用离线quality/Translation_Quality_Workbench.html导入真实输出，按原文、参考草稿、检查要点逐条审阅；标记错译、漏译、增译、术语、流畅度、语域与minor/major/critical。记录错误片段、理由和修订建议，导出后保存。参考草稿先独立复核，测试译文也应独立评审或双人争议复核；本版没有实际独立评审人员的完成记录。

建议核心样本不允许严重事实反转、关键数字/条件错误、严重漏译。指标阈值通过本项目中英任务与人工标签校准，不采用通用“0.8=80%准确率”。一个流畅译文仍可能错译，同一模型自评和回译只能辅助。

## 自动辅助
- Google MQM仓库用于错误分类和上下文评审方法；Marot可分析MQM表。
- COMET/CometKiwi用于参考/无参考质量估计；XCOMET可辅助定位错误。
- MetricX可作为独立交叉评测，当前提供协议建议，未集成执行器。
- SacreBLEU/chrF++用于可复现版本比较，不单独作为语言学习正确性结论。

可选环境自行安装unbabel-comet或sacrebleu，在下载前核对所选模型权重许可：
```bash
python tools/translation_quality.py --outputs outputs.jsonl --metric comet --model Unbabel/wmt22-comet-da
python tools/translation_quality.py --outputs outputs.jsonl --metric sacrebleu
```
这是批量开发验收工具，不在每次划词时额外调用评测模型。脚本未执行真实模型评分，不宣称CPU性能；依赖安装、模型下载及中英语对适配待验收。

## 与V1.0.29标准衔接
每条问题记录原文/上下文、用户操作、译文原样、可观察事实、源码事实、推断、关联前轮、修改范围、验收方法和证据级别。状态区分代码通过、模拟通过、真实引擎待测、人工待审、阻塞；不得把格式/空结果检查当成翻译准确性。

质量样本/命令工具在GitHub源码候选包中；安装包不包含开发评测数据。也可直接使用单独交付的质量工作台HTML，样本已内嵌。
