/* Display preferences are independent of font size, provider settings and learning data. */
(() => {
  'use strict';
  const KEY='verbiome_display_v1';
  const modules={ai:'AI 语境解释',dictionary:'词典释义',machine:'机器翻译',context:'原文语境',structure:'语言结构',phrases:'表达积累',syntax:'句法拆解',examples:'例句',nuance:'近义辨析',transfer:'场景迁移',practice:'输出练习',notes:'学习笔记'};
  const presets={compact:['dictionary','machine','context','phrases'],standard:Object.keys(modules),deep:Object.keys(modules)};
  const defaultOpen={compact:['ai'],standard:['ai','phrases'],deep:['ai','context','structure','phrases','syntax','examples','nuance','transfer']};
  let prefs={version:1,density:'standard',visible:Object.keys(modules),open:defaultOpen.standard.slice(),sidebar:true},applying=false,queue=Promise.resolve();
  function clean(p){return {version:1,density:['compact','standard','deep'].includes(p?.density)?p.density:'standard',visible:Array.isArray(p?.visible)?p.visible.filter(k=>Object.hasOwn(modules,k)):Object.keys(modules),open:Array.isArray(p?.open)?p.open.filter(k=>Object.hasOwn(modules,k)):defaultOpen.standard.slice(),sidebar:p?.sidebar!==false};}
  function apply(){applying=true;document.documentElement.dataset.density=prefs.density;for(const el of document.querySelectorAll('[data-module]')){const k=el.dataset.module;el.classList.toggle('module-disabled',!prefs.visible.includes(k));if(el.tagName==='DETAILS'&&el.dataset.autoFold!=='true')el.open=prefs.open.includes(k);}document.dispatchEvent(new CustomEvent('verbiome-display-change',{detail:{...prefs}}));applying=false;}
  function set(patch){const job=queue.catch(()=>{}).then(async()=>{const next=clean({...prefs,...patch});await chrome.storage.local.set({[KEY]:next});prefs=next;apply();return {...prefs};});queue=job;return job;}
  document.addEventListener('toggle',e=>{const el=e.target,k=el.dataset?.module;if(applying||el.tagName!=='DETAILS'||!k||el.dataset.autoFold==='true')return;const open=new Set(prefs.open);el.open?open.add(k):open.delete(k);if(JSON.stringify([...open].sort())!==JSON.stringify([...prefs.open].sort()))void set({open:[...open]}).catch(()=>{});},true);
  const ready=chrome.storage.local.get(KEY).then(d=>{prefs=clean(d[KEY]);apply();return prefs;});
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes[KEY]){prefs=clean(changes[KEY].newValue);apply();}});
  window.VerbiomeDisplay={KEY,ready,get:()=>({...prefs}),normalize:clean,set};
  const make=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
  const dialog=make('dialog');dialog.className='display-dialog';dialog.id='display-dialog';dialog.setAttribute('aria-labelledby','display-title');
  const head=make('div');head.className='vb-dialog-head';const title=make('h2','显示设置');title.id='display-title';const close=make('button','关闭');close.type='button';close.onclick=()=>dialog.close();close.replaceChildren(VerbiomeUI.icon('close'));close.setAttribute('aria-label','关闭显示设置');head.append(title,close);dialog.append(head);
  const preset=make('div');preset.className='segmented';const choices=[];for(const [key,label] of [['compact','简洁'],['standard','标准'],['deep','深入']]){const b=make('button',label);b.type='button';b.dataset.density=key;b.onclick=()=>save({density:key,visible:presets[key].slice(),open:defaultOpen[key].slice()});preset.append(b);choices.push(b);}dialog.append(preset);
  const list=make('div');list.className='module-settings';const inputs=[];for(const [key,label] of Object.entries(modules)){const row=make('label');row.className='switch-row';const input=make('input');input.type='checkbox';input.setAttribute('role','switch');input.dataset.moduleChoice=key;input.onchange=()=>save({visible:inputs.filter(x=>x.checked).map(x=>x.dataset.moduleChoice)});row.append(make('span',label),input);list.append(row);inputs.push(input);}dialog.append(list);
  const status=make('p');status.className='notice';status.setAttribute('role','status');const reset=make('button','恢复默认');reset.type='button';reset.onclick=()=>save({density:'standard',visible:Object.keys(modules),open:defaultOpen.standard.slice()});dialog.append(reset,status);document.body.append(dialog);
  async function save(p){try{await set(p);sync();status.textContent='已保存';}catch(e){status.textContent='保存失败：'+e.message;}}
  function sync(){inputs.forEach(x=>x.checked=prefs.visible.includes(x.dataset.moduleChoice));choices.forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.density===prefs.density)));}
  document.querySelectorAll('[data-display-settings]').forEach(b=>b.onclick=async()=>{await ready;sync();status.textContent='';VerbiomeUI.nativeDialog(dialog);});
})();
