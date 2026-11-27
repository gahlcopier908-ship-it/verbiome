/* Explicit transcription preview; no automatic save, no claim of offline recognition. */
(() => {
  'use strict';
  let active=null;
  const make=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
  function attach(target,{lang='en-US',label='语音输入'}={}){
    if(!target||target.dataset.voiceAttached)return;target.dataset.voiceAttached='true';
    const toolbar=make('div');toolbar.className='voice-input-tools';const start=make('button',label);start.type='button';start.className='voice-input-button';start.setAttribute('aria-label',label);const status=make('span');status.setAttribute('role','status');toolbar.append(start,status);target.insertAdjacentElement('afterend',toolbar);
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    start.onclick=()=>{
      if(active){status.textContent='请先结束当前语音输入';return;}
      if(!Recognition){status.textContent='此浏览器暂不支持语音转写，请用键盘输入';return;}
      const dialog=make('dialog');dialog.className='voice-input-dialog';dialog.setAttribute('aria-label','语音转写');const title=make('h2','语音输入'),hint=make('p','转写服务由浏览器提供，可能联网。确认后才写入答案。');hint.className='notice';const preview=make('textarea');preview.rows=5;preview.setAttribute('aria-label','转写预览，可修改');const state=make('p','正在请求麦克风…');state.setAttribute('role','status');const row=make('div');row.className='button-row';const stop=make('button','结束录入'),confirm=make('button','确认插入'),cancel=make('button','取消');for(const b of [stop,confirm,cancel])b.type='button';confirm.className='main';row.append(stop,confirm,cancel);dialog.append(VerbiomeUI.dialogHead(title,()=>dialog.close(),'关闭语音输入'),hint,preview,state,row);document.body.append(dialog);VerbiomeUI.nativeDialog(dialog,{initialFocus:preview});
      const recognizer=new Recognition();recognizer.lang=lang;recognizer.continuous=true;recognizer.interimResults=true;let finalText='',ended=false;const initial=target.value,position=target.selectionStart??initial.length,end=target.selectionEnd??position;active=recognizer;
      const finish=()=>{try{recognizer.stop();stop.disabled=true;}catch{if(active===recognizer)active=null;ended=true;}};
      recognizer.onstart=()=>state.textContent='正在听…';
      recognizer.onresult=e=>{let interim='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)finalText+=(finalText?' ':'')+t;else interim+=t;}preview.value=finalText+(interim?' '+interim:'');};
      recognizer.onerror=e=>{state.textContent=e.error==='not-allowed'?'麦克风未授权；可返回键盘输入':'语音转写未完成：'+e.error;if(active===recognizer)active=null;ended=true;};
      recognizer.onend=()=>{if(active===recognizer)active=null;ended=true;stop.disabled=true;if(!state.textContent.includes('未'))state.textContent='录入结束，可以修改并确认';};
      stop.onclick=()=>finish();cancel.onclick=()=>dialog.close();confirm.onclick=()=>{if(!ended){finish();state.textContent='已结束录入，请核对文字后再次确认';return;}if(!target.isConnected||target.value!==initial){state.textContent='目标内容已变化，请取消后重新录入';return;}const value=preview.value.trim();if(!value){state.textContent='请先录入内容';return;}const prefix=initial.slice(0,position),suffix=initial.slice(end);target.value=prefix+(prefix&&!/\s$/.test(prefix)?' ':'')+value+(suffix&&!/^\s/.test(suffix)?' ':'')+suffix;target.dataset.inputMode='voice';target.dispatchEvent(new Event('input',{bubbles:true}));dialog.close();target.focus();status.textContent='转写已插入，可修改后保存';};
      dialog.addEventListener('close',()=>{finish();dialog.remove();});try{recognizer.start();}catch(e){state.textContent='无法开始转写：'+e.message;active=null;ended=true;}
    };
    return toolbar;
  }
  window.VerbiomeVoiceInput={attach};
})();
