/* Global voice settings in Learning Space; same legacy preference as the side panel. */
(() => {
  'use strict';
  const triggers=[...document.querySelectorAll('[data-voice-settings]')];if(!triggers.length)return;
  const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
  const dialog=el('dialog');dialog.className='appearance-dialog';dialog.setAttribute('aria-label','全局语音设置');
  const title=el('h2','朗读设置');
  const accent=el('select'),voice=el('select'),rate=el('input'),status=el('p'),output=el('output');
  for(const [key,name] of [['en-US','美式英语'],['en-GB','英式英语']])accent.append(new Option(name,key));
  rate.type='range';rate.min='.5';rate.max='2';rate.step='.05';
  for(const [name,input] of [['发音地区',accent],['设备声音',voice],['语速',rate]]){const label=el('label',name);label.style.display='grid';label.style.gap='7px';label.style.margin='15px 0';label.append(input);label.className='vb-field';label.removeAttribute('style');dialog.append(label);}
  status.setAttribute('role','status');dialog.prepend(VerbiomeUI.dialogHead(title,()=>dialog.close(),'关闭朗读设置'),el('p','与侧栏、网页卡片共用语速、声音和朗读来源。'));
  const preview=el('button','试听'),stop=el('button','结束');preview.type=stop.type='button';
  preview.onclick=()=>ArshuSpeech.speak('Verbiome. A personal language learning environment.',text=>status.textContent=text);stop.onclick=()=>ArshuSpeech.stop();
  async function persist(){try{await ArshuSpeech.save({accent:accent.value,voiceURI:voice.value,rate:Number(rate.value)});output.textContent=rate.value;status.textContent='已保存，全局生效。';}catch(e){status.textContent='保存失败：'+e.message;}}
  function voices(){const old=voice.value;voice.replaceChildren(new Option('设备默认声音',''));for(const v of ArshuSpeech.voices().filter(v=>/^en/i.test(v.lang||'')))voice.append(new Option(v.name+' · '+v.lang+(v.localService?' · 本地':' · 网络／浏览器服务'),v.voiceURI));voice.value=old||ArshuSpeech.settings.voiceURI;}
  for(const input of [voice,rate])input.onchange=persist;accent.onchange=()=>{voice.value='';void persist();};
  const rateLabel=rate.closest('label');const rateTitle=el('span','语速');rateTitle.className='rate-label-row';rateTitle.append(output);rateLabel.firstChild?.remove();rateLabel.insertBefore(rateTitle,rate);const actions=el('div');actions.className='dialog-actions';actions.append(preview,stop);dialog.append(actions,status);document.body.append(dialog);
  speechSynthesis.addEventListener?.('voiceschanged',voices);
  for(const t of triggers)t.addEventListener('click',async()=>{await ArshuSpeech.load();const s=ArshuSpeech.settings;accent.value=s.accent;rate.value=s.rate;output.textContent=s.rate;voices();voice.value=s.voiceURI;VerbiomeUI.nativeDialog(dialog);});
  dialog.addEventListener('close',()=>ArshuSpeech.stop());
})();
