# Verbiome · 第三方来源与许可

自有代码采用根目录 LICENSE 中的 MIT 许可；本表描述保留的第三方组件。以下7份MIT许可证原文完整随包保留。

| 组件 | 版本/快照 | 用途 | 原文 |
|---|---|---|---|
| ECDICT | 提供数据标记2025-03-28；759,561转换词条 | 预装英汉词库 | dictionary-packs/ECDICT_LICENSE.txt |
| Compromise |14.18.0|本地短语候选|third-party/compromise-LICENSE.txt|
| wink-nlp |2.4.0|分词/词性/lemma|third-party/wink-nlp-LICENSE.txt|
| wink-eng-lite-web-model |1.8.1|英文模型|third-party/wink-eng-lite-web-model-LICENSE.txt|
| efrt |2.9.0|Compromise依赖|third-party/efrt-LICENSE.txt|
| grad-school |0.0.9|Compromise依赖|third-party/grad-school-LICENSE.txt|
| suffix-thumb |6.0.0|Compromise依赖|third-party/suffix-thumb-LICENSE.txt|

ECDICT来源https://github.com/skywind3000/ECDICT；当前转换数据保持原安装基线的字节/归属说明，未冒充取得新上游commit。完整转换前输入与commit的可重复获取仍列为来源补充项。NLP源码在nlp-source，输入有固定版本/锁文件；worker可重建并核对相同SHA。模型原始审计JSON保留在third-party/wink-model-source。详见第三方目录README_NLP.md。

开发测试依赖jsdom/fake-indexeddb/Playwright、品牌尺寸导出sharp和构建esbuild仅用于开发流程，不在运行时从CDN加载。锁文件记录各自版本、来源与完整性；公开复制构建产物时保留原许可证。用户提供的两张品牌原图按原始字节保留；SVG交付内嵌原PNG，不宣称新增矢量设计或取得外部商标授权。

UI布局参考Apple HIG/WWDC与开源示例中的设计原则；未引入新的Liquid Glass库、SwiftUI框架或第三方图标运行库。当前应用材质是CSS实现，不声称原生苹果光学效果等价。

## V1.0.38可选工具与研究参考
新增扩展代码为项目自编，未新增第三方运行时或模型权重。tools/requirements-local-tts.txt的kokoro依赖仅供用户在独立环境安装；其代码/权重/音色与传递依赖的许可需按实际下载版本分别核查。COMET/SacreBLEU为外部可选验收工具，未打包模型。GitHub参考与未完成事项见docs/public/GITHUB_REFERENCES.md。
