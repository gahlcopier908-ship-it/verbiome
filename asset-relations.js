/* A single, collapsed context/source disclosure. Relation data remains unchanged. */
function renderAssetRelations(record,container){
  const graph=languageGraph,item=graph?.learningItems.find(x=>x.id===record.id);
  let occurrences;
  if(item){const related=graph.learningItems.filter(x=>x.senseId===item.senseId),ids=new Set(related.flatMap(x=>x.occurrenceIds));occurrences=graph.occurrences.filter(x=>ids.has(x.id)).map(o=>({...o,article:graph.articles.find(x=>x.id===o.articleId)}));}
  else occurrences=(record.related||[record]).flatMap(r=>(r.occurrences?.length?r.occurrences:[r]).map(o=>({rawText:o.selectedText||r.text,surroundingText:o.context||r.context,capturedAt:o.at||o.createdAt||r.createdAt||0,sourceType:o.origin||r.origin||'legacy_unknown',anchor:{status:'unresolved'},article:{canonicalUrl:o.source||r.source,title:o.title||r.title}})));
  const groups=new Map();for(const o of occurrences){const key=o.article?.canonicalUrl||o.article?.id||'local';if(!groups.has(key))groups.set(key,{article:o.article,occurrences:[]});groups.get(key).occurrences.push(o);}
  if(groups.size){const section=el('details','asset-source');section.append(el('summary','','原文与来源'));for(const group of groups.values()){
    const article=group.article,card=el('div','source-group'),head=el('div','source-group-head'),url=linkFor(article?.canonicalUrl);let title=article?.title||'本地摘录';if(!article?.title&&url)try{title=new URL(url).hostname;}catch{}
    if(url){const link=el('a','',title);link.href=url;link.title=url;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label','打开来源：'+title);head.append(link);}else head.append(el('strong','',title));
    const times=group.occurrences.map(o=>Number(o.capturedAt)||0).filter(Boolean);if(times.length){const time=el('time','',safeDate(Math.max(...times)));time.dateTime=new Date(Math.max(...times)).toISOString();head.append(time);}card.append(head);
    if(group.occurrences.some(o=>o.sourceType==='ai_suggested'))card.append(el('small','source-kind','包含延展表达的关联语境'));
    const seen=new Set();for(const o of group.occurrences){const context=String(o.surroundingText||o.rawText||'').trim(),key=norm(context);if(seen.has(key))continue;seen.add(key);if(context&&norm(context)!==norm(record.text))card.append(el('p','source-context',context));
      if(article?.snapshotRef&&o.anchor?.status==='exact')card.append(action('定位保存的原文',()=>{location.hash='#articles/'+encodeURIComponent(article.snapshotRef)+'?paragraph='+encodeURIComponent(o.anchor.paragraphId)+'&start='+o.anchor.start;document.querySelector('[data-view="articles"]').click();}));
    }section.append(card);
  }container.append(section);}
  if(!item)return;
  const practice=el('details','asset-production');practice.append(el('summary','','输出练习'));practice.append(el('p','muted','用这个表达写一句工作或生活中的新句子。'));
  const input=el('textarea');input.rows=3;input.setAttribute('aria-label','主动表达练习');const status=el('p','muted','');status.setAttribute('role','status');
  const save=action('保存表达练习',async()=>{save.disabled=true;try{await VerbiomeAssets.command('production',{attempt:{learningItemId:record.id,selection:{text:record.text,source:record.source,context:record.context},mode:'contextual_sentence',answer:input.value.trim()}});input.value='';status.textContent='已保存';}catch(e){status.textContent='保存失败：'+e.message;}finally{save.disabled=false;}});practice.append(input,save,status);
  const attempts=graph.productionAttempts.filter(x=>x.learningItemIds.includes(record.id));if(attempts.length)practice.append(el('small','',attempts.length+' 条表达记录'));container.append(practice);
}
document.addEventListener('DOMContentLoaded',()=>{
  const settings=document.getElementById('settings');if(!settings)return;const card=document.createElement('section');card.className='settings-card';const heading=document.createElement('h2');heading.textContent='语言资产关系';const status=document.createElement('p');status.setAttribute('role','status');status.id='relation-status';const button=document.createElement('button');button.type='button';button.textContent='检查并重建关系索引';
  const render=async()=>{try{const data=await chrome.storage.local.get([...VerbiomeLanguage.SOURCE_KEYS,'verbiome_relation_migration_v1']);const info=data.verbiome_relation_migration_v1;status.textContent=info?.status==='ready'&&info.sourceDigest===VerbiomeLanguage.digest(data)?'关系索引已保存。原有学习记录保持可读。':'关系索引尚未完成或需要更新；旧记录仍可读，可点击检查。';}catch(e){status.textContent='检查失败：'+e.message;}};
  button.onclick=async()=>{button.disabled=true;try{await VerbiomeAssets.command('sync');await render();}catch(e){status.textContent='关系索引保存失败：'+e.message+'。原有记录未清空。';}finally{button.disabled=false;}};card.append(heading,status,button);settings.append(card);chrome.storage.onChanged.addListener((change,area)=>{if(area==='local'&&change.verbiome_relation_migration_v1)void render();});void render();
});
