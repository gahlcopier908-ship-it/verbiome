(()=>{'use strict';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e};
const params=new URLSearchParams(location.search),source=params.get('source')||'',filtered=params.get('mode')==='filtered',idSet=new Set((params.get('ids')||'').split(',').filter(Boolean));
$('print').onclick=()=>window.print();$('back').onclick=()=>{location.href=chrome.runtime.getURL('workspace.html')+'#reading'};
const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
const norm=s=>clean(s).toLocaleLowerCase();
const unique=list=>[...new Set(list.map(clean).filter(Boolean))];
// Group identical or strongly overlapping excerpts only within the same source.
// Missing excerpts stay independent: never merge unrelated items just because context is empty.
function groupEntries(entries){
 const groups=[];
 for(const item of entries){
  const context=clean(item.context),base=norm(context),origin=String(item._origin||item.source||'unknown');
  let group=null;
  if(base){group=groups.find(g=>g.origin===origin && g.norm && (g.norm===base || (Math.min(g.norm.length,base.length)>=90 && (g.norm.includes(base)||base.includes(g.norm)) && Math.min(g.norm.length,base.length)/Math.max(g.norm.length,base.length)>.78)));}
  if(!group){group={origin,context,norm:base,items:[]};groups.push(group)}
  else if(context.length>group.context.length){group.context=context;group.norm=base}
  group.items.push(item);
 }
 return groups;
}
async function load(){
 const data=await chrome.storage.local.get(['arshu_items','arshu_notes']);const entries=[];
 for(const item of data.arshu_items||[]){
  const occurrences=Array.isArray(item.occurrences)&&item.occurrences.length?item.occurrences:[item];
  const matched=occurrences.find(o=>(o.source||item.source||'unknown')===source);
  if(!matched && !(filtered&&idSet.has(String(item.id))))continue;
  const hit=matched||occurrences[0]||item;
  entries.push({...item,context:hit.context||item.context||'',title:hit.title||item.title||'',_origin:hit.source||item.source||'unknown'});
 }
 const notes=filtered?[]:(data.arshu_notes||[]).filter(n=>(n.selection?.source||'unknown')===source);
 const main=$('pages');main.replaceChildren();
 if(!entries.length&&!notes.length){main.append(el('p','','此来源暂无收藏或笔记。'));return}
 const title=filtered?'按条件筛选的语言复习工作簿':entries[0]?.title||notes[0]?.selection?.title||'未命名文章';
 const paper=el('article','paper');const logo=el('img','workbook-brand');logo.src='icons/wordmark.svg';logo.alt='Verbiome';paper.append(logo,el('div','eyebrow','A Personal Language Learning Environment.'),el('h1','',title),el('p','source',filtered?'跨文章学习资料 · 已筛选':source==='unknown'?'来源未记录':source),el('p','meta','导出日期：'+new Date().toLocaleDateString('zh-CN')+'  ·  '+entries.length+' 条收藏 / '+notes.length+' 条笔记'));
 paper.append(el('h2','','第一部分 · 阅读语境与主动回忆'));
 const groups=groupEntries(entries);let num=0;
 for(let gi=0;gi<groups.length;gi++){
  const group=groups[gi], section=el('section','context-group');
  section.append(el('h3','group-heading','语境 '+(gi+1)+(group.items.length>1?' · '+group.items.length+' 条相关表达':'')));
  if(group.context)section.append(el('p','context','原文语境：'+group.context));
  else section.append(el('p','context missing-context','未保存原文语境；请根据收藏表达进行回忆。'));
  if(filtered && group.origin!=='unknown')section.append(el('p','origin','来源：'+group.origin));
  const exercises=el('div','group-exercises');
  for(const item of group.items){num++;const task=el('section','exercise');task.append(el('h4','',num+'. '+item.text),el('p','prompt','请写下释义、关键搭配或更自然的表达：'),el('div','writing-lines',''));exercises.append(task)}
  section.append(exercises);paper.append(section)
 }
 if(notes.length){paper.append(el('h2','','第二部分 · 阅读思考'));notes.forEach((note,i)=>{const section=el('section','note');section.append(el('strong','',`笔记 ${i+1}`),el('p','',note.value));paper.append(section)})}
 paper.append(el('h2','','自由批注'));paper.append(el('div','free-writing',''));main.append(paper);
 const answer=el('article','paper answer-page');answer.append(el('div','eyebrow','VERBIOME · REFERENCE NOTES'),el('h1','','参考答案与来源'));
 num=0;for(const group of groups){for(const item of group.items){num++;const block=el('section','answer');block.append(el('h3','',num+'. '+item.text),el('p','',item.translation||item.meaning||item.aiAnalysis?.translation||'暂无已保存释义，可通过词典查询补全'));const ai=item.aiAnalysis;if(ai?.usage)block.append(el('p','sub','结构与用法：'+ai.usage));const examples=unique([ai?.example,...(Array.isArray(ai?.examples)?ai.examples:[])]);for(const example of examples.slice(0,2))block.append(el('p','sub','例句：'+example));answer.append(block)}}
 answer.append(el('p','disclaimer','答案来自已保存的词典、AI 或用户编辑记录；不代表自动评测成绩。仅导出已保存的摘录，不抓取完整网页。'));main.append(answer)
}
load().catch(err=>{$('pages').textContent='导出失败：'+err.message});
})();
