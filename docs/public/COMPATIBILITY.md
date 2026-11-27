# 兼容与权限

| 能力 | 条件 | 不满足时 |
|---|---|---|
| 扩展与原生侧栏 | manifest最低桌面Chrome116；本版实际设备覆盖待验收 | Chrome内部页/受保护页面无法划词，使用普通文章页 |
| 设备端机翻 | Chrome Translator（官方Chrome138起），设备/语言对检测、首次语言包准备 | 明确说明不支持/不可用/检测失败；重试或继续词典/可选AI |
| 离线词典/NLP | 随包资源完整 | 读取失败可重试，不能冒充暂无词条 |
| AI | 自有Key/额度、授权接口域名、Bearer Chat Completions兼容 | 不影响离线能力，错误与旧有效配置保留 |
| 朗读 | 浏览器可用声音 | 选择其他音色，实际声音由设备决定 |
| 跟读录音 | 麦克风授权和浏览器MediaRecorder | 拒绝/取消后继续阅读或键盘 |
| 语音输入 | SpeechRecognition或webkitSpeechRecognition，可能联网 | 不支持时键盘；确认才插入 |

只注入普通HTTP(S)顶层页面，未宣称跨域iframe/PDF/移动端/Safari/Firefox支持。OS/Chrome版本、字体、色彩、原生弹窗、TTS和Translator需要实际运行验收。最低Chrome版本不是所有可选API的最低版本。

权限用途：storage学习数据与偏好；unlimitedStorage大词典/长期文章及扩展Web存储；activeTab/tabs当前标签与学习空间/原文入口；sidePanel原生侧栏；permissions及可选主机权限用户配置AI域名或本机语音地址。没有新增运行权限。

官方依据：https://developer.chrome.com/docs/ai/translator-api 与 https://developer.chrome.com/docs/extensions/develop/concepts/storage-and-cookies 。具体服务商只提供配置说明，未经实测的模型/套餐不列为已验收。

V1.0.41职业词典和语境为可选本地功能；词典变更依赖扩展同源Web Locks协调，若运行环境不提供该能力则拒绝写入并明确报错，不降级为可能丢数据的无锁写入。本机AI语音需要独立Python 3.10–3.13环境、Kokoro与模型依赖，目前英文限定/待真模型测试。声音策略需要localService标志，仅本地缺失时报错；没有新增主机范围。
