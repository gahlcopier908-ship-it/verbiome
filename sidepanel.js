const $=id=>document.getElementById(id);
const exampleData={
'make sense of':{zh:'理解；弄清楚复杂信息的意义',usage:'动词短语 make sense of + 名词 / 代词，强调将复杂、零散或难以理解的信息整理为有意义的认识。',example:'We need to make sense of the data before making a decision.',transfer:'请试着用 make sense of 解释你最近研究的一项产品数据。',task:'不用参考中文，先用英语解释 make sense of 的含义，并写一句与你工作或生活有关的话。',hint:'检查是否接 make sense of + 名词，以及语境是否体现“从复杂信息中理清意义”。'},
'far-reaching implications':{zh:'深远的影响',usage:'常用 have far-reaching implications for ...，突出某事长期、广泛的后果；适用于技术、政策与商业分析。',example:'This shift has far-reaching implications for education.',transfer:'请用 have far-reaching implications for ... 描述一项技术变化。',task:'用 far-reaching implications 造一句适合在正式会议中使用的英文句子。',hint:'可参考 have far-reaching implications for + 领域或群体；注意 implications 通常为复数。'},
'artificial intelligence':{zh:'人工智能',usage:'常缩写为 AI，是不可数名词短语；在专业讨论中可与 deployment、adoption、governance 等词搭配。',example:'Artificial intelligence is changing how people learn.',transfer:'用一句英语描述 AI 在一个实际工作场景中的作用。',task:'请用英文向不熟悉这个概念的人解释 artificial intelligence。',hint:'不要只用 AI 来解释 AI；尝试说明其能力、使用情境与局限。'}
};
let current=null;
let currentAnalysis=null;
let analysisFor=null;
const storage=chrome.storage.local;
const normal=s=>(s||'').toLowerCase().trim().replace(/\s+/g,' ');
const key=d=>normal(d?.text)+'|'+(d?.source||'');
const setStatus=s=>VerbiomeUI.notice($('status'),s);
const info=()=>exampleData[normal(current?.text)];
// V1.0.17: result channels are complementary data, but only the primary useful channel is expanded.
const isLexicalSelection=d=>!!d?.text && ['word','phrase'].includes(VerbiomeUI.selectionKind(d.text));
let dictionaryHit=false;
function arrangeResultChannels(){
 const dict=$('dictionary-caption'), definition=$('definition'), ds=$('local-dictionary-status');
 const showDict=isLexicalSelection(current)||VerbiomeUI.selectionKind(current?.text)==='sentence';
 for(const el of [dict,definition,ds]) if(el)el.hidden=!showDict;
 const ai=$('ai-result'), mt=$('mt-result');
 const aiReady=!ai.hidden && !ai.classList.contains('module-disabled') && !!$('ai-definition').textContent.trim() && $('ai-definition').textContent!=='AI 未提供语境译文';
 const hasMT=!!$('mt-text').dataset.translated;
 // Keep machine translation accessible behind an expandable details panel when AI is ready.
 mt.hidden=aiReady && !hasMT && $('mt-start').hidden;
 mt.classList.toggle('secondary-translation',aiReady && hasMT);
 if(mt.dataset.manualOpen!=='yes')mt.open=!aiReady;
 $('refresh-analysis').hidden=ai.classList.contains('module-disabled');const actionParent=aiReady?ai.querySelector('.result-actions'):document.querySelector('.cache-row');if($('refresh-analysis').parentElement!==actionParent)actionParent.append($('refresh-analysis'));$('refresh-analysis').dataset.primary=String(!aiReady);
 $('refresh-analysis').textContent=aiReady?'刷新分析 ↻':'AI 深度分析';
 mt.classList.toggle('primary-translation',!aiReady);
 ai.classList.toggle('primary-translation',aiReady);
 if(aiReady){$('meaning-notice').hidden=true;}else $('meaning-notice').hidden=!!hasMT;
}

function getSelectType(t){const v=(t||'').trim();if(/[\u4e00-\u9fff]/.test(v)&&!/[a-zA-Z]{3}/.test(v))return v.length>36||/[。！？!?]$/.test(v)?'中文句子':'中文短语';if(v.length>280||v.split(/\s+/).length>35)return '段落';if(/[.!?。！？]$/.test(v)||v.split(/\s+/).length>12)return '句子';if(v.includes(' '))return '词组';return '单词'}
const isChinese=t=>/[\u3400-\u9fff]/.test(t||'');
const phraseNorm=t=>(t||'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
function phraseSense(x){return phraseNorm(x.meaning||x.translation||'');}
function phraseCapture(x,sel=current){const r=makeSavedPhrase(x,sel);r.origin=(sel.context||sel.text||'').includes(x.text)&&x.origin!=='ai_suggested'?'source_text':'ai_suggested';r.occurrences[0].origin=r.origin;r.aiAnalysis.origin=r.origin;return r;}
function savedPhraseMatches(item,phrase){if(!current)return false;const incoming=phraseCapture(phrase,current);return VerbiomeLanguage.matches(item,incoming)&&VerbiomeLanguage.sameOccurrence(item,incoming);}
function syncPhraseButtons(items){for(const button of document.querySelectorAll('.add-phrase[data-phrase-text]')){const text=button.dataset.phraseText,meaning=button.dataset.phraseMeaning;const saved=items.some(item=>savedPhraseMatches(item,{text,meaning}));VerbiomeUI.setBookmark(button,saved,text)}}
function phraseAnalysis(x){return {translation:x.meaning||'',meaning:x.meaning||'',usage:x.pattern||'',pattern:x.pattern||'',example:x.example||'',examples:x.example?[x.example]:[],collocations:Array.isArray(x.collocations)?x.collocations:[],origin:x.origin||'ai_suggested'};}
function makeSavedPhrase(x,sel=current){if(!sel)throw Error('缺少当前选区');const now=Date.now();const occasion={source:sel.source,title:sel.title,context:sel.context||sel.text,selectedText:sel.text,at:now};return {id:crypto.randomUUID(),text:x.text,kind:x.text.trim().includes(' ')?'词组':'单词',language:'en',translation:x.meaning||'',meaning:x.meaning||'',pattern:x.pattern||'',source:sel.source,title:sel.title,context:sel.context||sel.text,origin:x.origin||'ai_suggested',createdAt:now,dueAt:now+86400000,step:0,occurrences:[occasion],aiAnalysis:phraseAnalysis(x)};}
async function saveSinglePhrase(x,sel=current){if(!sel)return;const result=await VerbiomeAssets.command('capture',{item:phraseCapture(x,sel),mode:'save'});return result.linked?'已关联本次语境':'已加入词句库';}
async function renderLearningPhrases(v){
 const box=$('extracted-phrases');box.replaceChildren();const structured=Array.isArray(v?.learning_phrases)?v.learning_phrases:[];
 const raw=structured.filter(x=>x.meaning?.trim()&&(x.example?.trim()||x.pattern?.trim()));
 const seen=new Set(), xs=raw.filter(x=>{const k=phraseNorm(x.text);if(!k||seen.has(k))return false;seen.add(k);return true});
 if(!xs.length){box.textContent='当前尚未识别到适合积累的表达。';return;}
 const sel={...current};const d=await storage.get('arshu_items').catch(()=>({}));const saved=Array.isArray(d.arshu_items)?d.arshu_items:[];
 if(key(current)!==key(sel))return;
 const source=[],extended=[];
 for(const x of xs){const ctx=(sel.context||sel.text||'');const isInSource=x.origin!=='ai_suggested'&&ctx.includes(x.text);(isInSource?source:extended).push(x);}
 function group(items,container){for(const x of items){const node=document.createElement('article');node.className='learning-phrase';const heading=document.createElement('div');heading.className='learning-phrase-head';const words=document.createElement('div');words.className='learning-phrase-words';const title=document.createElement('strong');title.textContent=x.text;const meaning=document.createElement('p');meaning.textContent=x.meaning||'正在补充释义…';if(!x.meaning&&typeof ArshuLocalDictionary!=='undefined')ArshuLocalDictionary.lookup(x.text).then(hit=>{if(meaning.isConnected&&!x.meaning)meaning.textContent=hit?.translation||'待结合语境解释';}).catch(()=>{if(meaning.isConnected&&!x.meaning)meaning.textContent='词典读取失败，请重试';});const titleRow=document.createElement('div');titleRow.className='phrase-title-row';titleRow.append(title);words.append(titleRow,meaning);const button=document.createElement('button');button.type='button';button.className='add-phrase';button.dataset.phraseText=x.text;button.dataset.phraseMeaning=x.meaning||'';const exists=saved.some(i=>savedPhraseMatches(i,x));VerbiomeUI.setBookmark(button,exists,x.text);button.onclick=async()=>{button.disabled=true;try{const isSaved=await toggleSinglePhrase(x,sel);VerbiomeUI.setBookmark(button,isSaved,x.text);$('phrase-feedback').textContent='';}catch(e){$('phrase-feedback').textContent='操作失败：'+e.message}finally{button.disabled=false}};heading.append(words);node.append(heading);const actions=document.createElement('div');actions.className='phrase-actions';actions.append(phraseSpeaker(x.text),button);node.append(actions);if(x.pattern||x.example||x.collocations?.length){const extra=document.createElement('details');const summary=document.createElement('summary');summary.textContent='搭配与例句';extra.append(summary);if(x.pattern)extra.append(Object.assign(document.createElement('p'),{textContent:'结构：'+x.pattern}));for(const c of x.collocations||[]){const row=document.createElement('p');row.className='phrase-extra-row';row.append(document.createTextNode('搭配：'+c),phraseSpeaker(c));extra.append(row)}if(x.example)extra.append(Object.assign(document.createElement('p'),{textContent:'例句：'+x.example}));node.append(extra)}container.append(node)}}
 if(source.length){const heading=document.createElement('h3');heading.className='phrase-group-title';heading.textContent='原文中出现 · '+source.length+' 条';box.append(heading);group(source,box)}
 if(extended.length){const details=document.createElement('details');details.className='ai-extended-group';const summary=document.createElement('summary');summary.textContent='延展表达 · '+extended.length;details.append(summary);const sub=document.createElement('div');sub.className='ai-extended-list';group(extended,sub);details.append(sub);box.append(details)}
}
async function toggleSinglePhrase(x,sel=current){const result=await VerbiomeAssets.command('capture',{item:phraseCapture(x,sel),mode:'toggle'});return result.saved;}
function phraseSpeaker(text){return VerbiomeUI.player({getText:()=>text,target:'phrase:'+text,onStatus:setStatus,compact:true,record:false}).element;}
function putPills(id,items){const el=$(id);el.replaceChildren();(items||[]).filter(Boolean).slice(0,8).forEach(t=>{const span=document.createElement('span');span.className='phrase-pill';span.append(document.createTextNode(t),phraseSpeaker(t));el.append(span)});if(!el.childNodes.length)el.textContent='可展开深度学习后查看相关搭配'}
function putExamples(items){const el=$('more-examples');el.replaceChildren();(items||[]).filter(Boolean).slice(0,3).forEach(t=>{const p=document.createElement('div');p.className='example-row';p.textContent=t;el.append(p)})}

const selectionDrafts=new Map();let draftIdentity='';
function safeSource(url){try{return new URL(url).hostname}catch{return ''}}
function saveSelectionDrafts(){if(draftIdentity)selectionDrafts.set(draftIdentity,{attempt:$('attempt').value,note:$('note').value});}
function restoreSelectionDrafts(d){draftIdentity=key(d)+'|'+(d.context||'');const old=selectionDrafts.get(draftIdentity)||{};$('attempt').value=old.attempt||'';$('note').value=old.note||'';}
function renderTransfer(v){const out=$('transfer');out.replaceChildren();const refs=Array.isArray(v.transfer_examples)?v.transfer_examples:[];for(const r of refs){if(!r.text)continue;const box=document.createElement('div');box.className='transfer-reference';const label=document.createElement('strong');label.textContent=r.context||'自然表达';const sentence=document.createElement('p');sentence.textContent=r.text;box.append(label,sentence);if(r.note)box.append(Object.assign(document.createElement('p'),{textContent:r.note,className:'notice'}));box.append(phraseSpeaker(r.text));out.append(box);}if(!refs.length&&v.examples?.length){for(const text of v.examples)out.append(Object.assign(document.createElement('p'),{textContent:text}));}const task=document.createElement('details');const summary=document.createElement('summary');summary.textContent='试着迁移';task.append(summary,Object.assign(document.createElement('p'),{textContent:v.transfer||'用自己的英文写一条不同场景的表达。'}));out.append(task);}
document.addEventListener('verbiome-display-change',()=>arrangeResultChannels());
$('mt-result').addEventListener('click',e=>{if(e.target.closest('summary'))$('mt-result').dataset.manualOpen='yes';});
function render(d){if(!d?.text)return;document.body.classList.remove('no-selection');void renderMachineTranslation(d);currentAnalysis=null;analysisFor=null;$('cache-indicator').textContent='';$('refresh-analysis').textContent='AI 深度分析';const changed=key(d)!==key(current)||phraseNorm(d.context)!==phraseNorm(current?.context);if(changed)analysisSequence++;current=d;if(changed){hideAiProgress();ArshuSpeech.stop()}dictionaryHit=false;const known=info();$('term').textContent=d.text;$('source').textContent=d.title||safeSource(d.source);$('source').title=d.source||'';$('context').textContent=d.context||d.text;$('tag').textContent='';$('tag').dataset.selectionType=getSelectType(d.text);$('learning-meta').textContent=isChinese(d.text)?'中译英 · 优先自然表达、语域与可迁移的英语搭配':'从原文语境理解这个'+getSelectType(d.text);$('definition').textContent=isChinese(d.text)?'ECDICT 是英汉词典；中文句子请在下方查看 AI 英译。':known?known.zh:'正在查询本地词典…';$('local-dictionary-status').textContent='';$('ai-result').hidden=true;if($('translation-alternatives')){$('translation-alternatives').hidden=true;$('translation-alternatives').replaceChildren()}$('ai-definition').textContent='';$('ai-meaning').textContent='';$('meaning-notice').textContent='先读懂原文，需要时再深入分析';$('usage').textContent=known?known.usage:'试着找出主干、修饰关系和常见搭配；需要时可使用 AI 深入解析。';$('example').textContent=known?known.example:(d.context||'请参考选区所在的原文上下文。');$('transfer').textContent=known?known.transfer:'将这段话的核心观点换一种说法，或者联系自己的工作、生活举一个例子。';putPills('collocations',[]);$('collocations').hidden=true;renderLearningPhrases(null);putExamples([]);renderSentenceLab();$('nuance').textContent='选择合适语境，比较相近表达的侧重点。';$('task-title').textContent=known?'表达迁移练习':'理解与复述练习';$('task-prompt').textContent=isChinese(d.text)?'请先独立翻译为英文，再与自然译文及不同语域的表达对照，并尝试口头复述。':known?known.task:'先不看原文，用自己的话概括选区含义；如果选中英文，尝试用英语复述或举例。';$('feedback').classList.add('hide');saveSelectionDrafts();restoreSelectionDrafts(d);$('live').style.color='var(--accent)';setStatus('');if(changed){$('mt-result').dataset.manualOpen='';} arrangeResultChannels();refresh();VerbiomeUI.dictionaryView({text:d.text,title:$('term'),meaning:$('definition'),entry:$('selection-lexical'),isActive:()=>current===d,onResult:({hit})=>{dictionaryHit=Boolean(hit?.translation);$('local-dictionary-status').textContent='';arrangeResultChannels();}});loadSavedAnalysis(d);}

async function loadSavedAnalysis(selection){
 const stamp=key(selection);
 try{
  const r=await storage.get('arshu_items');
  const existing=(r.arshu_items||[]).find(x=>key(x)===stamp&&phraseNorm(x.context)===phraseNorm(selection.context)&&x.aiAnalysis);
  if(key(current)!==stamp || phraseNorm(current?.context)!==phraseNorm(selection.context))return;
  if(existing&&globalThis.VerbiomeLearningContext){const expected=await VerbiomeLearningContext.prepare(selection);const actual=existing.aiAnalysis._provenance?.learningContext;if(!actual?expected.domain!=='general':JSON.stringify(actual)!==JSON.stringify(expected))return;if(current!==selection)return;}if(existing){applyAnalysis(existing.aiAnalysis,true);setStatus('');return;}
 }catch(e){console.warn('[Arshu learning card]',e)}
 $('meaning-notice').textContent='';
}
async function enrichSavedItem(selection,v){try{await VerbiomeAssets.command('enrich',{selection,analysis:v});}catch(e){setStatus('分析已显示，但收藏更新失败：'+e.message);}}
function applyAnalysis(v,fromLocal=false){
 if(!v||!current)return;
 currentAnalysis=v;analysisFor=key(current);$('analysis-model').textContent=v._provenance?.model?'模型：'+v._provenance.model:'';$('analysis-time').textContent=v._generatedAt?'生成时间：'+new Date(v._generatedAt).toLocaleString('zh-CN'):'生成时间未记录';
 $('ai-result').hidden=false;
 $('ai-definition').textContent=v.translation||'AI 未提供语境译文';
 $('ai-meaning').textContent=v.meaning||'';
 const alternates=$('translation-alternatives');if(alternates){alternates.replaceChildren();alternates.hidden=!isChinese(current.text)||!v.alternatives?.length;alternates.style.display=alternates.hidden?'none':'grid';if(!alternates.hidden){for(const a of v.alternatives){const row=document.createElement('div');row.className='example-row';const name=document.createElement('strong');name.textContent=a.text+' · '+a.register;const desc=document.createElement('div');desc.textContent=a.note||'';const add=document.createElement('button');add.type='button';add.className='add-phrase';const suggestion={text:a.text,meaning:current.text,pattern:a.note||'',origin:'ai_suggested'};add.dataset.phraseText=suggestion.text;add.dataset.phraseMeaning=suggestion.meaning||'';const selection={...current};const updateSaved=saved=>{VerbiomeUI.setBookmark(add,saved,a.text)};updateSaved(false);storage.get('arshu_items').then(d=>{if(add.isConnected)updateSaved((d.arshu_items||[]).some(i=>savedPhraseMatches(i,suggestion)))}).catch(()=>{});add.onclick=async()=>{add.disabled=true;try{const saved=await toggleSinglePhrase(suggestion,selection);updateSaved(saved);$('phrase-feedback').textContent=''}catch(e){$('phrase-feedback').textContent='操作失败：'+e.message}finally{add.disabled=false}};row.append(name,desc,add);alternates.append(row)}}}

 $('usage').textContent=v.usage||'暂无结构说明';
 $('example').textContent=v.example||current.context||current.text;
 renderTransfer(v);
 putPills('collocations',[]);const pills=$('collocations');pills.hidden=true;void renderLearningPhrases(v);putExamples([...new Set((v.examples||[]).filter(t=>t && t!==v.example))]);
 $('nuance').textContent=v.nuance||'暂无辨析';renderSentenceLab(v);
 $('ai-notice').textContent=fromLocal?'本地收藏的历史分析 · 可手动刷新':'AI 根据当前选区生成 · 请核对术语与事实';
 $('cache-indicator').textContent=fromLocal?(v._provenance?.promptVersion==='2026-10-13.1'?'已从词句库读取 · 已存分析':'历史保存分析 · 可手动重新生成'):(v._cacheHit?'本地缓存命中':'AI 新生成');$('refresh-analysis').textContent='重新生成 AI 分析 ↻';arrangeResultChannels();
}

let syntaxRenderSequence=0;
function renderSentenceLab(){
 const target=$('sentence-lab-body'),selection=current?{...current}:null;if(!target||!selection)return;
 const serial=++syntaxRenderSequence;target.replaceChildren();const text=selection.text.trim();
 const lexical=getSelectType(text);$('sentence-lab').classList.toggle('not-applicable',!['句子','段落'].includes(lexical));
 const create=(tag,value,cls)=>{const e=document.createElement(tag);if(value)e.textContent=value;if(cls)e.className=cls;return e;};
 const local=create('div','正在读取本地词性与词形…','syntax-local');
 target.append(create('p','基础线索来自本地模型；主从句关系由你主动请求 AI 后解释。','notice'),local);
 ArshuLocalNLP.analyze(text).then(data=>{
  if(serial!==syntaxRenderSequence||!local.isConnected)return;
  local.replaceChildren();const chips=create('div',null,'syntax-token-list');
  for(const t of (data.sentences||[]).flatMap(s=>s.tokens||[]).filter(t=>t.pos!=='PUNCT').slice(0,60)){
   chips.append(create('span',t.text+' · '+t.pos+(t.lemma&&t.lemma!==t.text.toLowerCase()?' → '+t.lemma:''),'syntax-token'));
  }
  local.append(chips,create('small','词性和基础短语不等于完整句法依存分析。'));
 }).catch(e=>{if(local.isConnected)local.textContent='本地线索不可用：'+e.message;});
 const button=create('button','AI 句法拆解','syntax-ai-trigger'),result=create('div',null,'syntax-result');button.type='button';
 button.onclick=async()=>{
  button.disabled=true;result.replaceChildren(create('p','正在请求句法拆解 · 可以继续阅读和划词','notice'));
  try{
   const response=await chrome.runtime.sendMessage({type:'ARSHU_AI_REQUEST',kind:'syntax',selection});
   if(serial!==syntaxRenderSequence||!result.isConnected)return;
   if(!response?.ok)throw Error(response?.error||'请求未完成');
   result.replaceChildren();const value=response.data||{};
   if(value.translation)result.append(create('p',value.translation));
   const roles={main_clause:'主句',subordinate_clause:'从句',relative_clause:'定语从句',participial_phrase:'分词结构',prepositional_phrase:'介词短语',connector:'连接词',other:'其他成分'};
   const segments=(value.segments||[]).filter(s=>typeof s.text==='string'&&s.text&&text.includes(s.text));
   for(const segment of segments){const row=create('div',null,'syntax-segment');row.append(create('small',roles[segment.role]||'句子成分'),create('strong',segment.text),create('p',segment.explanation||''));result.append(row);}
   if(!segments.length)result.append(create('p','未返回可核对的原文成分，无法显示结构拆解。','notice'));
   for(const p of value.pitfalls||[])result.append(create('p','注意：'+p));
   result.append(create('small','AI 结构说明 · 已校验引用是否出现在原文，句法判断仍需核对。'));
  }catch(e){if(serial===syntaxRenderSequence&&result.isConnected)result.replaceChildren(create('p','句法拆解失败：'+e.message+'。本地线索仍可使用。','notice'));}
  finally{if(button.isConnected)button.disabled=false;}
 };
 target.append(button,result);
}
async function refresh(){if(!current)return;try{const d=await storage.get(['arshu_items','arshu_attempts','arshu_notes']);const bookmarked=(d.arshu_items||[]).some(x=>VerbiomeLanguage.matches(x,current)&&VerbiomeLanguage.sameOccurrence(x,current));VerbiomeUI.setBookmark($('bookmark'),bookmarked,'当前选区');const arr=(d.arshu_attempts||[]).filter(x=>key(x.selection)===key(current));$('attempt-list').replaceChildren();if(!arr.length)$('attempt-list').textContent='暂无练习';arr.slice(0,6).forEach(x=>historyItem('attempt-list',x.answer,x.at));const notes=(d.arshu_notes||[]).filter(x=>key(x.selection)===key(current));$('note-list').replaceChildren();if(!notes.length)$('note-list').textContent='暂无笔记';notes.slice(0,6).forEach(x=>historyItem('note-list',x.value,x.at));}catch(e){setStatus('数据读取失败：'+e.message)}}
function historyItem(parent,value,when){const node=document.createElement('div');node.className='history-item';const tm=document.createElement('small');tm.textContent=new Date(when).toLocaleString();const content=document.createElement('div');content.textContent=value;node.append(tm,content);$(parent).append(node)}
const selectionPlayer=VerbiomeUI.player({getText:()=>current?.text||'',getTarget:()=> 'selection:'+current?.text,onStatus:setStatus});$('selection-player').append(selectionPlayer.element);
const speechDialog=$('speech-dialog');
function showVoices(){const selected=ArshuSpeech.settings;const list=ArshuSpeech.voices().filter(v=>/^en([-_]|$)/i.test(v.lang));const menu=$('speech-voice');menu.replaceChildren();menu.add(new Option('自动选择较佳英语声音',''));list.forEach(v=>menu.add(new Option(`${v.name} (${v.lang})${v.localService?' · 本地':' · 网络／浏览器服务'}`,v.voiceURI)));menu.value=list.some(v=>v.voiceURI===selected.voiceURI)?selected.voiceURI:'';}
$('speech-settings').onclick=async()=>{await ArshuSpeech.load();const v=ArshuSpeech.settings;$('speech-accent').value=v.accent;$('speech-rate').value=v.rate;$('speech-rate-label').textContent=v.rate;showVoices();VerbiomeUI.nativeDialog(speechDialog)};
const saveSpeech=v=>ArshuSpeech.save(v).catch(e=>{$('speech-status').textContent='保存失败：'+e.message;setStatus('语音设置未保存');return ArshuSpeech.settings});
$('speech-accent').onchange=e=>saveSpeech({accent:e.target.value,voiceURI:''}).then(showVoices);
$('speech-voice').onchange=e=>saveSpeech({voiceURI:e.target.value});
$('speech-rate').oninput=e=>{$('speech-rate-label').textContent=e.target.value;saveSpeech({rate:Number(e.target.value)})};
$('speech-preview').onclick=()=>ArshuSpeech.speak('Learning a language takes patience, practice, and curiosity.',s=>$('speech-status').textContent=s);
$('speech-close').onclick=()=>speechDialog.close();
if(typeof speechSynthesis!=='undefined')speechSynthesis.addEventListener?.('voiceschanged',()=>{if(speechDialog.open)showVoices()});
ArshuSpeech.load();
$('bookmark').onclick=async()=>{if(!current)return;const b=$('bookmark');b.disabled=true;try{const incoming={...current,kind:getSelectType(current.text),aiAnalysis:analysisFor===key(current)?currentAnalysis:null,translation:analysisFor===key(current)?currentAnalysis?.translation||'':''};const result=await VerbiomeAssets.command('capture',{item:incoming,mode:'toggle'});setStatus('');refresh()}catch(e){setStatus('收藏失败：'+e.message)}finally{b.disabled=false}};
$('copy').onclick=()=>{if(!current){setStatus('请先选择网页文字');return;}$('agent-export-status').textContent='';VerbiomeUI.nativeDialog($('agent-dialog'))};
$('agent-close').onclick=$('agent-cancel').onclick=()=>$('agent-dialog').close();
$('agent-copy').onclick=async()=>{
 if(!current)return;const selection={...current};const keys=['arshu_items','arshu_notes','arshu_attempts'];
 try{
 const data=await storage.get(keys);
 const same=x=>phraseNorm(x?.selection?.text||x?.text)===phraseNorm(selection.text) && (!selection.source||((x?.selection?.source||x?.source)===selection.source));
 const payload={schema:'arshu.reader.agent.context',version:'1.0',exported_at:new Date().toISOString(),selection:{text:selection.text,context:selection.context||'',source:selection.source||'',title:selection.title||'',kind:getSelectType(selection.text)},task:'请根据我的原文与学习记录帮助理解、复述和迁移；不要将查询次数当作掌握程度。'};
 if(globalThis.VerbiomeLearningContext)payload.learning_context=await VerbiomeLearningContext.prepare(selection);
 if($('agent-include-analysis').checked)payload.analysis={ai:analysisFor===key(selection)?currentAnalysis:null,machine_translation:$('mt-text').dataset.translated?$('mt-text').textContent:null};
 if($('agent-include-notes').checked){payload.notes=(data.arshu_notes||[]).filter(same).map(x=>({text:x.value||'',created_at:x.at||x.createdAt||null}));payload.attempts=(data.arshu_attempts||[]).filter(same).map(x=>({answer:x.answer||'',created_at:x.at||null}));}
 if($('agent-include-saved').checked)payload.saved_items=(data.arshu_items||[]).filter(x=>phraseNorm(x.text)===phraseNorm(selection.text)).map(x=>({text:x.text,translation:x.translation||'',meaning:x.meaning||'',kind:x.kind||'',occurrences:x.occurrences||[],createdAt:x.createdAt||null}));
 await navigator.clipboard.writeText(JSON.stringify(payload,null,2));$('agent-export-status').textContent='已复制结构化 JSON，可粘贴到其他 Agent；未发生自动同步。';setStatus('当前选区资料已复制');
 }catch(e){$('agent-export-status').textContent='复制失败：'+(e.message||e)}
};
$('reveal').onclick=()=>{if(!current)return;$('feedback').textContent=info()?.hint||'自检时重点关注：是否能不看原文准确复述、是否保留了关键含义、是否能够举出一个新的应用场景。这里不是 AI 自动评测。';$('feedback').classList.remove('hide')};
$('save-attempt').onclick=async()=>{const answer=$('attempt').value.trim();if(!current||!answer){setStatus('请先完成回答');return}try{await VerbiomeAssets.command('production',{attempt:{selection:{...current},answer,inputMode:$('attempt').dataset.inputMode||'keyboard'}});$('attempt').value='';setStatus('练习已保存；尚未自动评分');refresh()}catch(e){setStatus('练习保存失败：'+e.message)}};
$('save-note').onclick=async()=>{const value=$('note').value.trim();if(!current||!value){setStatus('先输入笔记');return}try{const d=await storage.get('arshu_notes');await storage.set({arshu_notes:[{id:crypto.randomUUID(),selection:{...current},value,at:Date.now()},...(d.arshu_notes||[])].slice(0,500)});$('note').value='';setStatus('笔记已保存');refresh()}catch(e){setStatus('笔记保存失败：'+e.message)}};
storage.get('arshu_current_selection').then(r=>{if(r.arshu_current_selection)render(r.arshu_current_selection)}).catch(e=>setStatus('无法读取选区：'+e.message));
chrome.storage.onChanged.addListener((ch,area)=>{if(area!=='local')return;if(ch.arshu_current_selection?.newValue)render(ch.arshu_current_selection.newValue);else if(ch.arshu_items||ch.arshu_notes||ch.arshu_attempts){refresh();if(ch.arshu_items)syncPhraseButtons(ch.arshu_items.newValue||[])}});

// Direct toolbar open: provide page context even when the user has not selected text.
async function initPageContext(){
  try{
    const tabs=await chrome.tabs.query({active:true,currentWindow:true});
    const tab=tabs[0];
    const value=await storage.get('arshu_current_selection');
    const last=value.arshu_current_selection;
    if(last?.text && (!tab||tab.url===last.source)){ render(last); return; }
    saveSelectionDrafts();current=null;currentAnalysis=null;analysisFor=null;analysisSequence++;ArshuSpeech.stop();$('ai-result').hidden=true;document.body.classList.add('no-selection');$('term').textContent='选取文字，开始学习';
    $('source').textContent=tab?.title||'';
    $('context').textContent='在当前网页选中单词、句子或段落，并点击浮层的「深学」，即可带入完整上下文。';
    $('definition').textContent='阅读时可随时打开这个侧栏。选区分析、笔记和练习会在你主动选择内容后启用。';
    $('meaning-notice').textContent='尚未连接在线 AI；不会假装提供自动全文分析。';
    $('live').style.color='#94a3b8';
    setStatus('');
  }catch(e){setStatus('读取网页信息失败：'+e.message)}
}
$('learning-center').addEventListener('click',()=>chrome.tabs.create({url:chrome.runtime.getURL('workspace.html')}));
initPageContext();


// AI responses are derived data; never display model-supplied HTML.
let analysisSequence=0;
function showAiProgress(selection){const overlay=$('ai-progress');overlay.hidden=false;overlay.classList.remove('received');$('ai-progress-title').textContent='AI 正在深度分析';$('ai-progress-detail').textContent='等待模型返回 · 可以继续阅读、划词和收藏';overlay.setAttribute('aria-label','AI 正在深度分析：'+selection.text.slice(0,50));}
function markAiReceived(){const overlay=$('ai-progress');overlay.classList.add('received');$('ai-progress-title').textContent='已收到模型结果';$('ai-progress-detail').textContent='正在整理当前选区的分析';}
function hideAiProgress(){const overlay=$('ai-progress');overlay.hidden=true;overlay.classList.remove('received');}

async function requestDeep(selection){
 const n=++analysisSequence;
 try{
  const connection=await connectionCommand('status');const cfg=connection.active||{};
  if(!cfg.endpoint||!cfg.model||!cfg.hasKey){
   if(n===analysisSequence){$('ai-result').hidden=true;$('meaning-notice').textContent='本地词典模式 · 可查词、收藏、做笔记与复习；AI 语境分析为可选能力。';$('ai-notice').textContent='当前未连接 AI，未产生 AI 解析结果。';arrangeResultChannels();}
   return;
  }
  if(n===analysisSequence){showAiProgress(selection);$('cache-indicator').textContent='';setStatus('AI 分析中 · 可以继续阅读');}
  const r=await chrome.runtime.sendMessage({type:'ARSHU_AI_REQUEST',kind:'analysis',selection});
  if(n!==analysisSequence||key(current)!==key(selection)||phraseNorm(current?.context)!==phraseNorm(selection.context))return;
  if(r?.ok)markAiReceived();else hideAiProgress();
  $('cache-indicator').textContent=r?.ok?'分析已完成 · 结果已缓存':'AI 请求未完成';
  if(!r?.ok){$('meaning-notice').textContent='AI 未接通（本地释义不受影响）：'+(r?.error||'后台没有返回有效响应。请打开 chrome://extensions → Verbiome → Service worker → 检查错误日志')+'。可点击顶部「AI 设置」配置。';$('ai-notice').textContent='以下语言观察如有内容，来自离线演示，而非实时 AI 分析。';return}
  const v=r.data;
  $('cache-indicator').textContent=v._cacheHit?'已命中分析缓存':'分析完成';
  applyAnalysis(v,false);
  hideAiProgress();
  void enrichSavedItem(selection,v);
  setStatus('');
 }catch(e){if(n===analysisSequence){hideAiProgress();$('cache-indicator').textContent='分析失败 · 可重试';$('meaning-notice').textContent='AI 连接失败：'+e.message;setStatus('请求未完成')}}
}
const cfgDialog=$('config-dialog');
const PROVIDERS={
 volc_coding:{label:'火山 Coding Plan',endpoint:'https://ark.cn-beijing.volces.com/api/coding/v3/chat/completions',help:'Coding Plan 与普通推理使用不同路径。请核对套餐控制台的请求地址与模型 ID。',modelHelp:'复制套餐支持的模型 ID；不要填展示名称。',docs:'https://docs.volcengine.com/docs/ark/coding-plan-personal-ai-opencode'},
 volc:{label:'火山方舟 · 在线推理',endpoint:'https://ark.cn-beijing.volces.com/api/v3/chat/completions',help:'从火山方舟控制台复制 Model ID 或推理接入点 ID；沿用已有火山配置时无需重填。',modelHelp:'这里不是模型的展示名称，请复制实际可调用的 Model ID / Endpoint ID。',docs:'https://docs.volcengine.com/docs/ark/chat-api'},
 deepseek:{label:'DeepSeek',endpoint:'https://api.deepseek.com/chat/completions',models:['deepseek-flash','deepseek-v4-pro'],help:'使用 DeepSeek 开放平台的 API Key；模型以控制台当前可用列表为准。',modelHelp:'可选下方建议，或填入控制台显示的模型 ID。',docs:'https://api-docs.deepseek.com/quick_start/pricing/'},
 qwen:{label:'阿里云百炼',endpoint:'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',models:['qwen-plus'],help:'API Key 与地域必须对应。业务空间专属域名可在高级设置中替换。',modelHelp:'可使用已开通的千问模型名称，具体以控制台为准。',docs:'https://help.aliyun.com/zh/model-studio/base-url'},
 kimi:{label:'Kimi 开放平台',endpoint:'https://api.moonshot.cn/v1/chat/completions',help:'请使用 Kimi 开放平台的 API Key，聊天会员账号不能直接作为 API Key。',modelHelp:'复制开放平台中已开通的模型 ID。',docs:'https://platform.kimi.com/blog/posts/kimi-api-quick-start-guide'},
 openai:{label:'OpenAI API',endpoint:'https://api.openai.com/v1/chat/completions',help:'使用 OpenAI API 项目的密钥与支持 Chat Completions 的模型。',modelHelp:'复制 API 项目中可用的模型 ID。',docs:'https://platform.openai.com/docs/api-reference/chat/create'},
 custom:{label:'其他兼容服务',endpoint:'',help:'需要服务商提供 Bearer API Key、OpenAI 兼容的 Chat Completions 接口和模型 ID。',modelHelp:'从该服务的 API 文档复制准确模型 ID。',docs:''}
};
$('api-provider').add(new Option('火山 Coding Plan','volc_coding'));
const QWEN_REGIONS={beijing:'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',singapore:'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',us:'https://dashscope-us.aliyuncs.com/compatible-mode/v1/chat/completions',hongkong:'https://cn-hongkong.dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'};
let savedConfig={},candidateRevision=null;
async function connectionCommand(action,input){const r=await chrome.runtime.sendMessage({type:'VERBIOME_AI_CONNECTION',action,input,resumeRevision:candidateRevision});if(!r?.ok)throw Error(r?.error||'连接存储未响应');return r.data;}

function providerOf(cfg){if(PROVIDERS[cfg.provider])return cfg.provider;try{const host=new URL(cfg.endpoint).hostname;if(host==='ark.cn-beijing.volces.com')return new URL(cfg.endpoint).pathname.includes('/coding/')?'volc_coding':'volc';if(host==='api.deepseek.com')return 'deepseek';if(host.endsWith('.aliyuncs.com'))return 'qwen';if(host==='api.moonshot.cn'||host==='api.moonshot.ai')return 'kimi';if(host==='api.openai.com')return 'openai'}catch{}return 'custom'}
function endpointOrigin(value){return VerbiomeAIConfig.scope(value)}
function finalAddress(){const endpoint=$('api-endpoint').value.trim();$('api-final-address').textContent='实际服务：'+(endpoint.includes('/api/coding/')?'火山 Coding Plan':endpoint.includes('volces.com/api/v3/')?'火山在线推理':'兼容接口')+' · 候选地址：'+(endpoint||'未填写')+' · 模型：'+($('api-model').value.trim()||'未填写');}
function renderProvider({reset=false}={}){const key=$('api-provider').value,preset=PROVIDERS[key];$('api-provider-help').textContent=preset.help;$('api-model-help').textContent=preset.modelHelp;const doc=$('api-provider-doc');doc.hidden=!preset.docs;if(preset.docs)doc.href=preset.docs;
 $('api-region-wrap').hidden=key!=='qwen';$('api-advanced').open=key==='custom'||key==='volc'||key==='volc_coding';if(reset){if($('api-use-preset').checked){$('api-endpoint').value=key==='qwen'?QWEN_REGIONS[$('api-region').value]:preset.endpoint;$('api-model').value=preset.models?.[0]||'';}const sameOrigin=endpointOrigin(savedConfig.endpoint)===endpointOrigin($('api-endpoint').value);if(!sameOrigin){$('api-key').value='';$('api-key').placeholder='实际服务地址已变化，请填入新密钥';}$('api-setting-status').textContent=$('api-use-preset').checked?'已应用默认地址，请核对服务类型与模型':'已保留当前地址与模型；服务商选项只更新配置说明';}
 const list=$('api-model-options');list.replaceChildren();for(const model of preset.models||[])list.append(new Option(model,model));$('api-endpoint').placeholder=key==='custom'?'https://your-provider.example/v1/chat/completions':preset.endpoint}
$('ai-settings').addEventListener('click',async()=>{try{const connection=await connectionCommand('status');savedConfig=connection.active||{};const provider=providerOf(savedConfig);$('api-provider').value=provider;$('api-region').value=savedConfig.region||'beijing';renderProvider();$('api-json-mode').value=savedConfig.jsonMode||'auto';$('api-use-preset').checked=false;$('api-endpoint').value=savedConfig.endpoint||PROVIDERS[provider].endpoint;$('api-model').value=savedConfig.model||'';$('api-key').value='';$('api-key').type='password';$('api-toggle-key').textContent='显示';$('api-toggle-key').setAttribute('aria-pressed','false');$('api-key').placeholder=savedConfig.hasKey?'已有密钥；相同服务地址可留空沿用':'从服务商控制台复制 API Key';$('api-setting-status').textContent=savedConfig.hasKey?`当前连接：${PROVIDERS[provider].label} · ${savedConfig.model||'未选择模型'}${savedConfig.verifiedAt?' · 已测试':' · 未测试'}`:'尚未连接 AI。离线阅读功能照常可用。';const candidate=connection.candidate;candidateRevision=candidate?.revision||null;if(candidate){$('api-provider').value=candidate.provider||'custom';$('api-region').value=candidate.region||'beijing';renderProvider();$('api-endpoint').value=candidate.endpoint;$('api-model').value=candidate.model;$('api-json-mode').value=candidate.jsonMode||'auto';$('api-key').value='';$('api-key').placeholder='已保存候选密钥；相同服务地址可留空沿用';$('api-setting-status').textContent='已恢复未启用候选；原有效连接继续使用。';}finalAddress();VerbiomeUI.nativeDialog(cfgDialog,{initialFocus:$('ai-setup-title')});}catch(e){setStatus('AI 连接存储暂不可用：'+e.message)}});
$('api-provider').addEventListener('change',()=>renderProvider({reset:true}));$('api-use-preset').onchange=()=>{if($('api-use-preset').checked)renderProvider({reset:true});};
$('api-region').addEventListener('change',()=>{if($('api-provider').value==='qwen'){$('api-endpoint').value=QWEN_REGIONS[$('api-region').value];$('api-key').value='';$('api-key').placeholder='地域已变化；请输入对应地域的 API Key'}});
$('api-toggle-key').addEventListener('click',()=>{const visible=$('api-key').type==='password';$('api-key').type=visible?'text':'password';$('api-toggle-key').textContent=visible?'隐藏':'显示';$('api-toggle-key').setAttribute('aria-pressed',String(visible))});
$('api-close').addEventListener('click',()=>cfgDialog.close());
async function saveConfig(){
 const input={endpoint:$('api-endpoint').value.trim(),model:$('api-model').value.trim(),key:$('api-key').value.trim(),provider:$('api-provider').value,jsonMode:$('api-json-mode').value,region:$('api-region').value};
 let url;try{url=new URL(input.endpoint)}catch{throw Error('请填写完整接口地址')}
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.hash||url.protocol==='http:'&&!['localhost','127.0.0.1'].includes(url.hostname)||!url.pathname.endsWith('/chat/completions'))throw Error('请填写有效的 Chat Completions 地址，远程接口必须使用 HTTPS');
 if(!input.model)throw Error('请填写模型 ID');
 // Permission request stays inside the button gesture, before background messaging.
 if(!await chrome.permissions.request({origins:[url.origin+'/*']}))throw Error('浏览器未授权访问这个服务商的域名');
 const candidate=await connectionCommand('save',input);candidateRevision=candidate.revision;
 $('api-key').value='';$('api-key').type='password';$('api-toggle-key').setAttribute('aria-pressed','false');$('api-toggle-key').textContent='显示';$('api-key').placeholder='候选密钥已保存；相同服务地址可留空沿用';return candidate;
}
async function runSetup(test){const status=$('api-setting-status'),save=$('api-save'),check=$('api-test');save.disabled=check.disabled=true;finalAddress();try{const config=await saveConfig();if(!test){status.textContent='候选已保存，原有效连接继续使用；点击测试并启用。';return;}status.textContent='正在测试候选连接，原连接保持有效…';const r=await chrome.runtime.sendMessage({type:'ARSHU_AI_TEST',revision:config.revision});if(!r?.ok)throw Error(r?.error||'模型没有返回有效响应');savedConfig=r.active;candidateRevision=null;status.textContent='已启用 '+PROVIDERS[config.provider].label+' · '+config.model+'；测试译文：'+r.data.translation;}catch(e){status.textContent=(test?'连接测试未通过，原有效配置已保留：':'候选保存失败：')+(e?.message||String(e));}finally{save.disabled=check.disabled=false;}}
for(const id of ['api-endpoint','api-model','api-provider','api-region','api-use-preset'])$(id).addEventListener('input',finalAddress);
$('api-save').addEventListener('click',()=>void runSetup(false));$('api-test').addEventListener('click',()=>void runSetup(true));
$('api-clear').addEventListener('click',async()=>{try{await connectionCommand('clear');savedConfig={};candidateRevision=null;$('api-key').value='';$('api-setting-status').textContent='本机 AI 连接与密钥已清除；离线阅读功能照常可用'}catch(e){$('api-setting-status').textContent='清除未完成：'+e.message}});
$('refresh-analysis').addEventListener('click',()=>{if(!current)return;const force=analysisFor===key(current)&&Boolean(currentAnalysis);$('cache-indicator').textContent=force?'正在重新生成':'正在请求';requestDeep({...current,forceRefresh:force});});

$('copy-context').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(current?.context||current?.text||'');setStatus('原文已复制')}catch(e){setStatus('无法复制：'+e.message)}});

document.addEventListener('verbiome-learning-context-changed',()=>{analysisSequence++;if(current)render({...current});});
chrome.storage.onChanged.addListener((c,a)=>{if(a==='local'&&(c.verbiome_learning_context_v1||c.arshu_dictionary_packs_v2)&&current){analysisSequence++;render({...current});}});
// Dictionary management is fully local and does not require an AI subscription.
const dictDialog=$('dictionary-dialog');
const DICTIONARY_TYPES={'en-zh':'英汉 · 英文查中文','en-en':'英英 · 英文释义',other:'其他 / 双语'};
function dictionaryEntry(pack,{builtin=false}={}){
 const row=document.createElement('div');row.className='dictionary-entry';
 const heading=document.createElement('div');heading.className='dictionary-entry-head';
 const title=document.createElement('strong');title.textContent=pack.name;
 const type=document.createElement('span');type.className='dictionary-type';type.textContent=builtin?(pack.id==='ecdict'?'英汉 · 预装':'内置'):DICTIONARY_TYPES[pack.dictionaryType]||'旧词典 · 类型未记录';if(!builtin&&pack.domain&&pack.domain!=='general')type.textContent+=' · '+(globalThis.VerbiomeLearningContext?.domains[pack.domain]||pack.domain);if(pack.enabled===false)type.textContent+=' · 已停用';
 heading.append(title,type);row.append(heading);
 const meta=document.createElement('small');const format=builtin?'离线内置':pack.fileFormat||(/\.(json|csv|tsv)$/i.exec(pack.name||'')?.[1]||'旧版').toUpperCase();meta.textContent=`${pack.count.toLocaleString()} 条词条 · ${format}${builtin?' · 固定保留':' · 本机导入'}`;row.append(meta);
 if(!builtin){const remove=document.createElement('button');remove.type='button';remove.textContent='删除这份词典';remove.addEventListener('click',async()=>{if(!confirm('删除这份导入词典？已收藏的词句不会被删除。'))return;await ArshuLocalDictionary.remove(pack.id);await updateDictionaryPanel();if(current)render(current)});row.append(remove)}
 return row;
}
async function updateDictionaryPanel(){
 const summary=$('dict-summary'),list=$('dict-list');
 try{const s=await ArshuLocalDictionary.stats();summary.textContent=`内置词条：${s.bundled.toLocaleString()} · 已导入 ${s.imports.length} 份词典（${s.imports.reduce((n,x)=>n+x.count,0).toLocaleString()} 条）`;list.replaceChildren();
 const built=document.createElement('h4');built.textContent='已预装';list.append(built);if(s.baseCount)list.append(dictionaryEntry({name:'内置基础词库',count:s.baseCount,id:'base'},{builtin:true}));for(const pack of s.builtinPacks)list.append(dictionaryEntry(pack,{builtin:true}));
 const imported=document.createElement('h4');imported.textContent='我导入的词典';list.append(imported);if(!s.imports.length){const empty=document.createElement('p');empty.textContent='尚未导入其他词典。';list.append(empty)}for(const pack of s.imports)list.append(dictionaryEntry(pack));
 }catch(e){console.warn('[Arshu dictionary]',e);summary.textContent='词典暂时无法读取，请重新加载扩展后再试。'}
}
$('dictionary-settings').addEventListener('click',()=>{VerbiomeUI.nativeDialog(dictDialog);updateDictionaryPanel()});
$('dict-close').addEventListener('click',()=>dictDialog.close());
$('dict-file').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;const status=$('dict-import-status');status.textContent='正在导入词典…';try{const result=await ArshuLocalDictionary.importFile(file,{dictionaryType:$('dict-type').value});status.textContent=`导入完成：${result.count} 条 · ${DICTIONARY_TYPES[result.dictionaryType]} · ${result.fileFormat}；可在学习语境中设置领域和启停。`;await updateDictionaryPanel();if(current)render(current)}catch(err){status.textContent='导入失败：'+(err?.message||String(err))}finally{e.target.value=''}});

// Independent local MT channel. Do not mutate definition, aiAnalysis, or AI text nodes.
let mtGeneration=0;
async function renderMachineTranslation(selection){
 const generation=++mtGeneration, out=$('mt-text'), status=$('mt-status'), button=$('mt-start');
 if(!out||!selection?.text)return;
 out.dataset.translated='';out.textContent='检查本机翻译能力…';status.textContent='';button.hidden=true;
 const currentSelection=()=>generation===mtGeneration&&key(current)===key(selection);
 const renderResult=result=>{if(!currentSelection())return;out.textContent=result.translation;status.textContent='';button.hidden=true;out.dataset.translated=result.translation?'yes':'';arrangeResultChannels();};
 try{
   const support=await ArshuMachineTranslation.availability(selection.text);
   if(!currentSelection())return;
   if(support.state==='unsupported'||support.state==='unavailable'||support.state==='error'){
     const info=VerbiomeUI.translationState(support.state);out.textContent=info.message;status.textContent='';button.hidden=!info.retry;button.textContent='重新检测本机翻译';button.onclick=()=>renderMachineTranslation(selection);return;
   }
   if(support.state==='available'){
     const result=await ArshuMachineTranslation.translate(selection.text);
     renderResult(result);return;
   }
   out.textContent=VerbiomeUI.translationState(support.state).message;button.textContent='准备本机语言包';status.textContent='点击下方按钮，允许 Chrome 下载所需语言包（仅首次需要联网）。';
   button.hidden=false;
   button.onclick=()=>{
     // Call create synchronously from the user gesture, before unrelated awaits.
     button.hidden=true;out.textContent='正在准备本机翻译…';
     ArshuMachineTranslation.translate(selection.text,{allowDownload:true,onProgress:(loaded,total)=>{
       if(currentSelection())status.textContent='语言包下载中 '+Math.round(100*(total?loaded/total:loaded))+'%';
     }}).then(renderResult).catch(e=>{if(currentSelection()){out.textContent='本机翻译未完成';status.textContent=e.message;button.hidden=false;}});
   };
 }catch(e){if(currentSelection()){out.textContent='设备端翻译不可用';status.textContent=e.message||String(e);}}
}

VerbiomeUI.setBookmark($('bookmark'),false,'当前选区');
