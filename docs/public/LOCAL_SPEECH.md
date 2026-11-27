# 系统声音与本机AI语音 · V1.0.41

## 状态
系统声音、本地优先/仅本地策略与本机服务适配器已实现并通过模拟与协议检查。Windows/macOS真实声音、Kokoro模型生成与音质未验收。本机AI语音标记为候选实验能力，不宣称开箱即用。

## 系统声音
全局语音设置选择系统/浏览器声音。自动默认优先localService=true的本地声音；明确选择网络声音属于用户选择。仅用本地模式忽略网络声音，缺少本地声音时明确报错，不让浏览器悄悄选网络。支持首次voiceschanged延迟，取消期间不迟到播放。

声音列表由Chrome提供，不能承诺Windows讲述人自然声音或任意第三方安装包都可见。安装系统语言声音后在Chrome列表中确认并试听。中英文仅本地分别按语言选择；当前设备声音选择器仍主要配置英语。

## 可选Kokoro本机服务
安装包tools目录包含自编服务适配器，不包含Kokoro代码、模型权重或Python运行环境。需要用户自行安装可兼容的Python 3.10–3.13、可用ML依赖，并在使用前检查这些依赖/权重/音色的许可。
```bash
python -m venv .venv
# Windows使用 .venv\Scripts\python；macOS使用 .venv/bin/python
python -m pip install -r tools/requirements-local-tts.txt
python tools/local_tts_server.py --extension-id YOUR_32_LETTER_EXTENSION_ID
```
应在所创建虚拟环境中运行上述python。扩展ID见chrome://extensions；不要卸载扩展来重建ID。先下载并准备模型，可能还需准备分词/发音依赖。完全缓存后可用HF_HUB_OFFLINE=1运行；是否彻底离线须在真实设备断网验收。

终端会告知配对令牌文件位置；令牌文件在本机，不在工程目录或备份中。语音设置 → 连接本机AI语音，填写http://127.0.0.1:8765、音色（例如af_heart）与配对令牌，保存并授予地址权限，再检测服务。选择本机AI语音后试听。

适配器当前只支持美式/英式英语。中文请求会报错，不静默生成错误语言。其他模型（例如Piper）可以实现同一协议后使用，尚未附带Piper适配器。浏览器内Kokoro/WASM模型管理未集成，不扩大扩展包与CSP。

## 协议
仅HTTP localhost/127.0.0.1根地址，无远程域名、URL凭据、查询串或重定向。后台使用Bearer配对令牌：
- GET /health → {"protocol":"verbiome.local-tts.v1","engine":"kokoro","ready":true}
- POST /synthesize → {"text":"An English sentence.","voice":"af_heart","rate":0.92}，返回audio/wav音频。

配对令牌只存扩展origin IndexedDB，只有可信设置页可配置/清除/检测；网页只收到生成后的音频，不收到令牌。服务绑定127.0.0.1，检查配对、Origin和Host，不记录文本/令牌。25秒生成超时（低于Chrome worker fetch的30秒限制）；12MB音频上限，最多两个本机请求进入模型队列。

统一播放器控制分句、暂停恢复、重播、停止与跨页播放所有权；停止会取消传输并丢弃迟到音频、释放URL。已开始的本机模型张量计算不能被HTTP取消中断，因此取消播放不等于即时停止GPU计算；这仍是性能优化与实机验收项。

录音回听和语音转写保留原能力。转写与TTS独立，当前浏览器识别可能联网，未接本地离线ASR或自动发音评分。

服务启动时会为默认af_heart和bf_emma生成一个短句作预热，完成后才报告ready；其他音色首次准备仍可能耗时，需要在本机准备后再试听。
