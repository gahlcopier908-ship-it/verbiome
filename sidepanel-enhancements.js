(() => {'use strict';
for(const [id,lang,label] of [['attempt','en-US','语音作答'],['note','zh-CN','语音笔记']])VerbiomeVoiceInput.attach(document.getElementById(id),{lang,label});
})();
