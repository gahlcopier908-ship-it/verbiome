(()=>{
 if(window.__arshuQuietReader)return;
 const dictionary={
 'make sense of':{zh:'理解；弄清楚复杂信息',explain:'强调通过梳理信息去理解某件事的意义。',example:'We need to make sense of the data.'},
 'far-reaching implications':{zh:'深远的影响',explain:'常用于科技、政策和商业决策等正式语境，强调广泛而长期的后果。',example:'The policy has far-reaching implications for education.'},
 'artificial intelligence':{zh:'人工智能',explain:'用计算方法执行通常需要人类智能的任务。',example:'Artificial intelligence is changing education.'},
 'learning':{zh:'学习',explain:'通过实践、研究或体验获得知识与能力。',example:'Learning takes time and practice.'},
 'education':{zh:'教育',explain:'教学、学习及相关制度的总称。',example:'Technology can support education.'}
 };
 void ArshuSpeech.load();
 let selected=null, host=null, root=null, panel=null, card=null, pinned=false, currentSessionKey='arshu_sessions',speechUnsubscribe=null,cardPlayer=null,cardLayer=null,cardAnchor=null,selectionDOMRange=null;

 const css=`:host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}.card{position:fixed;z-index:2147483647;width:min(370px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:var(--glass-tint),var(--glass);backdrop-filter:var(--glass-filter);-webkit-backdrop-filter:var(--glass-filter);color:var(--text-primary);border:1px solid var(--glass-edge);border-radius:20px;box-shadow:var(--overlay-shadow);font:400 calc(14px * var(--font-scale))/1.65 -apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC',sans-serif;-webkit-font-smoothing:antialiased}.head{padding:12px 20px 16px}.translation-only .term{display:none}.meaning:empty{display:none}.term{font-size:calc(20px * var(--font-scale));line-height:1.5;font-weight:550;letter-spacing:-.02em;padding-right:44px;min-height:36px;max-height:100px;overflow:auto;overflow-wrap:anywhere}.meaning{font-size:calc(15px * var(--font-scale));margin-top:12px;color:var(--text-primary)}.muted,.source-label{font-size:11px;color:var(--text-secondary)}.head>.muted,.card-brand,.seen-badge{display:none!important}.ai-meaning{margin-top:14px;line-height:1.75;overflow-wrap:anywhere}.translation-only .mt-meaning{margin-top:0}.translation-only .mt-meaning>summary{min-height:36px;padding-right:44px}.ai-meaning>summary{cursor:pointer;display:flex;align-items:center;justify-content:space-between;list-style:none;font-size:12px}.ai-meaning>summary:after{content:'⌄';margin-left:12px}.ai-meaning>summary::-webkit-details-marker{display:none}.ai-meaning>div{margin-top:5px}button{font:500 12px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC',sans-serif;border:0;border-radius:10px;min-height:32px;padding:7px 10px;background:transparent;color:var(--accent);cursor:pointer;transition:background .16s}button:hover{background:var(--bg-subtle)}button:disabled{opacity:.5}.ai-trigger{margin-top:12px;background:var(--accent-subtle)}.ai-trigger[data-completed=yes]{background:transparent;min-height:28px;padding:5px 0}.dismiss{position:absolute;right:12px;top:12px}.deep-row{display:grid;grid-template-columns:max-content minmax(0,1fr) minmax(0,1fr);align-items:stretch;gap:7px;padding:14px 16px 16px}.deep-row>button{min-width:0;min-height:38px;overflow-wrap:anywhere}.deep-row>.card-bookmark.vb-bookmark{min-height:38px;align-self:stretch}.deep-row .vb-bookmark-label{min-width:3em;text-align:left}.article-entry{background:var(--accent-subtle)}.deep-entry{background:var(--accent);color:var(--on-accent)}.deep-entry:hover{background:var(--accent-hover)}.deep-feedback,.state{padding:0 20px 10px;font-size:11px;line-height:1.6;color:var(--text-secondary)}.deep-feedback:empty,.state:empty{display:none}.details{padding:17px 20px;background:var(--bg-subtle)}.details h4{font-size:12px;font-weight:500;margin:8px 0;color:var(--text-secondary)}.details p{margin:0 0 10px;font-size:13px;overflow-wrap:anywhere;line-height:1.8}.rec{padding:12px;background:var(--bg-subtle);border-radius:12px;margin-top:10px}.rec audio{width:100%;height:32px}.lower{display:flex;gap:5px}.rec button{font-size:12px}button:focus-visible,summary:focus-visible{outline:2px solid var(--focus-ring);outline-offset:2px}@media(max-width:360px){.deep-row{grid-template-columns:max-content minmax(0,1fr)}.deep-row>.deep-entry{grid-column:1/-1}}@media(pointer:coarse){.term,.translation-only .mt-meaning>summary{min-height:44px;padding-right:52px}.deep-row>button,.deep-row>.card-bookmark.vb-bookmark{min-height:44px}}@supports not (backdrop-filter:blur(1px)){.card{background:var(--bg-surface)}}@media(forced-colors:active){.card{background:Canvas;color:CanvasText;border:1px solid CanvasText;box-shadow:none}}@media(prefers-reduced-motion:reduce){button{transition:none}}`;
 function mount(){host=document.createElement('div');host.setAttribute('data-arshu-host','');host.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483647';document.documentElement.append(host);root=host.attachShadow({mode:'open'});const style=document.createElement('style');style.textContent=css;VerbiomeTheme.bind(host);VerbiomeUI.install(root);root.append(style);panel=document.createElement('div');panel.style.pointerEvents='auto';panel.className='card';panel.hidden=true;root.append(panel)}
 mount();window.__arshuQuietReader=true;
 function getSelectionData(){const s=window.getSelection();if(!s||s.isCollapsed||!s.rangeCount)return null;const text=s.toString().trim().replace(/\s+/g,' ');if(!text||text.length>900)return null;const r=s.getRangeAt(0);selectionDOMRange=r.cloneRange();const el=r.commonAncestorContainer.nodeType===1?r.commonAncestorContainer:r.commonAncestorContainer.parentElement;if(el?.closest('input,textarea,[contenteditable],button,[role="textbox"],[data-arshu-host]'))return null;const boxes=r.getClientRects();if(!boxes.length)return null;const rect=boxes[boxes.length-1];const context=(el?.closest('p,li,blockquote')?.textContent||el?.textContent||text).trim().replace(/\s+/g,' ').slice(0,800);return{text,context,rect:{top:rect.top,bottom:rect.bottom,left:rect.left,right:rect.right},source:location.href,title:document.title};}
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 const createBtn=(txt,fn,cls='')=>{const n=el('button',cls,txt);n.type='button';n.addEventListener('click',fn);return n};
 function closeCard(){cardLayer?.destroy({restoreFocus:true});cardLayer=null;cardAnchor?.destroy();cardAnchor=null;panel.hidden=true;cardPlayer?.destroy();pinned=false;}
 function hide(){if(!pinned)closeCard();}
 function position(rect){panel.style.visibility='hidden';panel.hidden=false;panel.style.left='12px';panel.style.top='12px';const height=panel.offsetHeight;const width=panel.offsetWidth;const x=Math.max(12,Math.min(innerWidth-width-12,rect.left));let y=rect.bottom+9;if(y+height>innerHeight-10)y=rect.top-height-9;y=Math.max(10,Math.min(innerHeight-height-10,y));panel.style.left=x+'px';panel.style.top=y+'px';panel.style.visibility='visible'}
 async function logLookup(data){try{const result=await chrome.storage.local.get([currentSessionKey,'arshu_events']);const sessions=result[currentSessionKey]||{};const key=data.source;const old=sessions[key]||{title:data.title,url:key,startedAt:Date.now(),lookups:0};sessions[key]={...old,title:data.title,lastAt:Date.now(),lookups:old.lookups+1};const events=(result.arshu_events||[]).concat({type:'lookup',text:data.text,url:key,at:Date.now()}).slice(-300);await chrome.storage.local.set({[currentSessionKey]:sessions,arshu_events:events})}catch{}}
 function render(data){cardLayer?.destroy();cardAnchor?.destroy();const range=selectionDOMRange?.cloneRange();if(selected&&selected!==data){ArshuSpeech.stop();}speechUnsubscribe?.();speechUnsubscribe=null;cardPlayer?.destroy();cardPlayer=null;selected=data;pinned=false;panel.replaceChildren();const kind=VerbiomeUI.selectionKind(data.text);panel.classList.toggle('translation-only',['sentence','translation'].includes(kind));const isZh=/[\u3400-\u9fff]/.test(data.text);const term=isZh?null:dictionary[data.text.toLowerCase()];const head=el('div','head');head.style.background='var(--reading-surface)';head.append(el('div','term',data.text),el('div','meaning',term?.zh||(isZh?'':'正在查词…')));head.append(el('div','muted',isZh?'中译英 · 可主动生成 AI 英文表达；本地英汉词典不支持反向句译':'本地词典 · 正在检索'));const mtBlock=el('details','ai-meaning mt-meaning');mtBlock.open=true;mtBlock.hidden=true;const mtLabel=el('summary','source-label','机器翻译');const mtText=el('div','');const mtAction=createBtn('下载本机语言包并翻译',()=>{},'');mtAction.hidden=true;mtBlock.append(mtLabel,mtText,mtAction);head.append(mtBlock);const aiBlock=el('div','ai-meaning');aiBlock.hidden=true;const aiLabel=el('div','source-label',isZh?'AI 英文译文':'AI 语境解释');const aiText=el('div','');aiBlock.append(aiLabel,aiText);head.append(aiBlock);const aiTrigger=createBtn(isZh?'AI 生成英文':'AI 语境解释',()=>requestCardAI(data,aiBlock,aiText,aiTrigger),'ai-trigger');head.append(aiTrigger);panel.append(head);
 const meaningNode=head.querySelector('.meaning'),captionNode=head.querySelector('.muted'),lexical=el('div','lookup-entry');head.insertBefore(lexical,meaningNode);
 const seenBadge=el('div','seen-badge','');seenBadge.hidden=true;head.append(seenBadge);
 chrome.runtime.sendMessage({type:'ARSHU_LOOKUP_OCCURRENCE',selection:{text:data.text,source:data.source}}).then(r=>{
  if(!r?.ok||selected!==data)return;
  seenBadge.hidden=false;seenBadge.textContent='第 '+r.count+' 次查询 · '+r.uniquePages+' 个网页'+(saveButton.getAttribute('aria-pressed')==='true'?' · 已收藏':' · 可加入词库');

 }).catch(()=>{});

 const close=VerbiomeUI.iconButton('close','关闭查词',closeCard);close.className='dismiss vb-close';panel.prepend(close);
 const status=el('div','state');
 cardPlayer=VerbiomeUI.player({getText:()=>data.text,target:'web:'+data.text,onStatus:t=>status.textContent=t});head.append(cardPlayer.element);
 let saveTouched=false;const syncSaved=saved=>{VerbiomeUI.setBookmark(saveButton,saved,'当前选区',{showLabel:true});if(!seenBadge.hidden)seenBadge.textContent=seenBadge.textContent.replace(/ · (已收藏|可加入词库)$/,saved?' · 已收藏':' · 可加入词库')};
 const saveButton=createBtn('收藏',async()=>{
  saveButton.disabled=true;saveTouched=true;
  try{const result=await VerbiomeAssets.command('capture',{item:{...data},mode:'toggle'});syncSaved(result.saved);status.textContent='';
  }catch(err){status.textContent='保存失败：'+(err?.message||String(err))}finally{saveButton.disabled=false}
 });
saveButton.classList.add('card-bookmark');VerbiomeUI.setBookmark(saveButton,false,'当前选区',{showLabel:true});
 try {
   if (globalThis.chrome?.storage?.local?.get) {
     VerbiomeAssets.command('state',{item:data}).then(r=>{if(!saveTouched)syncSaved(r.saved)}).catch(()=>{});
   }
 } catch (err) { console.warn('[Verbiome] 收藏状态读取失败，不影响卡片：',err); }

 const deepRow=el('div','deep-row'); const deepFeedback=el('div','deep-feedback'); deepFeedback.setAttribute('role','status'); const deepButton=createBtn('打开学习侧栏 →',()=>{
   deepFeedback.textContent='正在打开学习侧栏…';
   chrome.runtime.sendMessage({type:'ARSHU_OPEN_SIDE_PANEL',selection:{text:data.text,context:data.context,source:data.source,title:data.title,at:Date.now()}}).then(r=>{
     deepFeedback.textContent=r?.ok?'':'打开失败：'+(r?.error||'后台无响应，请刷新页面或重新加载扩展')
   }).catch(e=>{deepFeedback.textContent='打开失败：'+(e?.message||String(e))});
 },'deep-entry');const articleButton=createBtn('存入整篇文章',async()=>{
   articleButton.disabled=true;deepFeedback.textContent='正在保存当前网页正文…';
   try{const extracted=extractArticle();const result=await VerbiomeAssets.command('article_capture',{article:extracted});const article=result.article;deepFeedback.textContent='已存入本地文章库，正在打开全文';const opened=await chrome.runtime.sendMessage({type:'ARSHU_OPEN_ARTICLE',articleId:article.id});if(!opened?.ok)throw Error(opened?.error||'无法打开学习空间');}
   catch(err){deepFeedback.textContent='文章保存失败：'+(err?.message||String(err))}finally{articleButton.disabled=false}
 },'article-entry');deepRow.append(saveButton,articleButton,deepButton);panel.append(deepRow,deepFeedback);
 panel.append(status);
  // Critical ordering: the complete interactive card must be visible before AI is attempted.
  position(data.rect);cardLayer=VerbiomeUI.overlay(panel,{label:'网页查词',autoFocus:false,onClose:closeCard});if(range)cardAnchor=VerbiomeUI.anchor(panel,()=>range);
  // Schedule the remote request separately. A failed runtime API, stopped worker or bad API key
  // must never abort rendering or disable listening, saving, recording and panel navigation.
  setTimeout(()=>loadTranslation(data,meaningNode,captionNode,term,mtBlock,mtText,mtAction,lexical),0);
 }
 chrome.storage.onChanged.addListener((c,a)=>{if(a==='local'&&(c.verbiome_learning_context_v1||c.arshu_dictionary_packs_v2)&&selected&&!panel.hidden)render({...selected});});
 function headHasResult(n){return [...n.parentElement.querySelectorAll('.ai-meaning')].some(x=>!x.hidden&&x.textContent.trim());}
 function loadTranslation(data,meaningNode,captionNode,term,mtBlock,mtText,mtAction,lexical){
   const isZh=/[\u3400-\u9fff]/.test(data.text);
   const active=()=>selected===data && !panel.hidden && panel.contains(meaningNode);
   VerbiomeUI.dictionaryView({text:data.text,title:meaningNode.parentElement.querySelector('.term'),meaning:meaningNode,entry:lexical,isActive:active,renderTokens:false,onResult:()=>{captionNode.textContent='';if(headHasResult(meaningNode))meaningNode.hidden=true;}});
   // Local MT, dictionary and AI are separately rendered and independently recoverable.
   (async()=>{
      try{
        const availability=await ArshuMachineTranslation.availability(data.text);
        if(!active())return;
        if(availability.state==='available'){
          const r=await ArshuMachineTranslation.translate(data.text);
          if(active()){mtText.textContent=r.translation;mtBlock.hidden=false;mtBlock.open=!mtBlock.dataset.aiReady;meaningNode.hidden=true;}
        }else{
          const info=VerbiomeUI.translationState(availability.state);mtBlock.hidden=false;mtText.textContent=info.message;
          mtAction.hidden=!(info.download||info.retry);mtAction.textContent=info.download?'准备本机语言包':'重新检测本机翻译';
          mtAction.onclick=()=>{
            mtAction.hidden=true;
            if(info.retry){loadTranslation(data,meaningNode,captionNode,term,mtBlock,mtText,mtAction,lexical);return;}
            mtText.textContent='正在准备本机翻译…';
            ArshuMachineTranslation.translate(data.text,{allowDownload:true,onProgress:(loaded,total)=>{if(active())mtText.textContent='语言包下载中 '+Math.round(100*(total?loaded/total:loaded))+'%';}}).then(r=>{if(active())mtText.textContent=r.translation}).catch(e=>{if(active()){mtText.textContent='本机翻译未完成，可再次准备语言包';mtAction.hidden=false;}});
          };
        }
      }catch(e){if(active()){mtBlock.hidden=false;mtText.textContent=VerbiomeUI.translationState('error').message;mtAction.textContent='重新检测本机翻译';mtAction.hidden=false;mtAction.onclick=()=>loadTranslation(data,meaningNode,captionNode,term,mtBlock,mtText,mtAction,lexical);}}
   })();

 }
 async function requestCardAI(data,aiBlock,aiText,button){
   if(selected!==data||button.disabled)return;
   button.disabled=true;aiBlock.hidden=false;aiText.textContent='AI 正在生成 · 你可以继续使用网页';
   try{
     const result=await chrome.runtime.sendMessage({type:'ARSHU_AI_REQUEST',kind:'translation',selection:{text:data.text,context:data.context,source:data.source,title:data.title,forceRefresh:button.dataset.completed==='yes'}});
     if(selected!==data||panel.hidden)return;
     if(!result?.ok)throw Error(result?.error||'模型没有返回有效结果');
     if(typeof result.data?.translation!=='string'||!result.data.translation.trim())throw Error('没有可展示的译文');
     const isZh=/[\u3400-\u9fff]/.test(data.text);
     aiText.textContent=result.data.translation;
     aiBlock.querySelector('.source-label').textContent=isZh?'AI 英文表达':'AI 语境解释';
     if(isZh&&result.data.alternatives?.length){aiText.textContent=result.data.translation+'\n'+result.data.alternatives.map(x=>x.text+' ('+x.register+')').join('\n');aiText.style.whiteSpace='pre-line'}
     button.dataset.completed='yes';button.textContent='刷新解释 ↻';const head=aiBlock.parentElement;const mt=head.querySelector('details.ai-meaning');if(mt){mt.dataset.aiReady='yes';mt.open=false;}head.querySelector('.meaning').hidden=true;
   }catch(error){if(selected===data)aiText.textContent='AI 暂不可用：'+(error?.message||String(error))+'。离线释义和本机翻译仍可使用。'}
   finally{button.disabled=false;if(selected===data&&!panel.hidden)position(data.rect)}
 }

 function extractArticle(){const source=document.querySelector('article')||document.querySelector('main')||document.querySelector('[role="main"]')||document.body;const nodes=[...source.querySelectorAll('h2,h3,h4,p,blockquote,table,figure')].filter(n=>!n.closest('nav,header,footer,aside,[role="navigation"],[data-arshu-host]')&&!n.parentElement?.closest('table,figure'));let parts=nodes.map(n=>{const tag=n.tagName;let text=(n.innerText||n.textContent||'').trim().replace(/\s+/g,' ');if(tag==='TABLE')text=[...n.rows].map(row=>[...row.cells].map(cell=>(cell.innerText||cell.textContent||'').trim().replace(/\s+/g,' ')).join(' | ')).join(' / ');if(tag==='FIGURE'){const caption=(n.querySelector('figcaption')?.innerText||'').trim(),alt=(n.querySelector('img')?.alt||'').trim();text=['图像',caption||alt].filter(Boolean).join(' · ')}return{text,type:/^H[234]$/.test(tag)?'heading':tag==='TABLE'?'table':tag==='FIGURE'?'figure':'paragraph'}}).filter(x=>x.text.length>=(x.type==='heading'?6:14)&&x.text.length<=5000);parts=parts.filter((x,i)=>i===0||x.text!==parts[i-1].text);if(parts.filter(x=>x.type==='paragraph').length<2){parts=(source.innerText||'').split(/\n{2,}/).map(text=>({text:text.trim().replace(/\s+/g,' '),type:'paragraph'})).filter(x=>x.text.length>=35)}let total=0;parts=parts.slice(0,350).filter(x=>(total+=x.text.length)<=140000);if(parts.filter(x=>x.type==='paragraph').map(x=>x.text).join('').length<80)throw Error('未识别到足够的文章正文，请在文章页面重试');return{title:document.title,source:location.href,language:document.documentElement.lang||'',paragraphs:parts.map((x,i)=>({id:'p'+(i+1),...x}))}}
 chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{if(message?.type!=='ARSHU_EXTRACT_ARTICLE')return;try{sendResponse({ok:true,article:extractArticle()})}catch(err){sendResponse({ok:false,error:err.message})}return false;});
 document.addEventListener('mouseup',e=>{if(e.composedPath().includes(host))return;setTimeout(()=>{try{const data=getSelectionData();if(data){render(data);void logLookup(data)}}catch(err){console.error('[Verbiome] 划词卡渲染异常',err)}},30)},true);
 document.addEventListener('keyup',e=>{if(e.key==='Escape')return;if(e.key==='Shift'||e.key.startsWith('Arrow')){const data=getSelectionData();if(data){try{render(data);void logLookup(data)}catch(err){console.error('[Verbiome] 键盘选区异常',err)}}}},true);
 document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(host))hide()},true);

})();
