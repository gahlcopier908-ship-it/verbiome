# V1.0.37 诊断压测

Node v24.19.0; filesystem fetch/real ECDICT and bundled NLP; JSDOM and simulated Chrome. Single-run diagnostic, NOT browser/UI/audio latency or performance guarantee.

| 项目 | ms（单次环境观察） |
|---|---:|
| ECDICT cold lookup incl. JSON parse | 35.33 |
| ECDICT 100 warm lookups | 0.8 |
| Bundled NLP cold initialization | 404.5 |
| Real bundled NLP 2-sentence analysis | 66.5 |
| Workspace production modules / JSDOM 1000 records | 1127.4 |
| Workspace production modules / JSDOM 10000 records | 187084.28 |

万条记录场景初始语言资产100条、复习50条、同一来源阅读预览30条，均可继续加载。冷字典读包含本地文件解析，热查词复用缓存；NLP是实际随包模型。数值不是Mac/Chrome实际响应、内存或性能承诺。未取得旧版受控基准，不计算提升百分比。
