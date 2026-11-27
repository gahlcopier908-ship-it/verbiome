# V0.9.1 故障定位

如果 Chrome 提示 UNKNOWN，请先区分：
1. **加载扩展失败**：打开 chrome://extensions，点击扩展的“错误”，复制完整报错（含错误文件与行号）。
2. **扩展加载成功，但 AI 设置或测试失败**：打开 chrome://extensions → Arshu Reader → Service worker → 检查 Console，关注 `[Arshu AI]` 日志。
3. **侧栏加载成功但没有翻译**：查看侧栏顶部 AI 设置，先授权正确的接口域名，再使用“测试连接”。
4. **接口 401 / 403**：检查 API Key 和模型调用权限。**429**：检查额度。**404**：检查 URL、模型 ID。

请不要分享完整 API Key；截图时遮挡 API Key、Authorization 请求头。

本版本改进错误诊断与 Manifest 清理，未改变已有学习 UI，也不保证能修复所有服务商和 Chrome 环境中的问题。
