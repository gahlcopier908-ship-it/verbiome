/* Versioned, allowlisted backups. No AI credentials or unknown fields are restored. */
(() => {
  'use strict';
  const arrays=['arshu_items','arshu_notes','arshu_attempts','arshu_articles','arshu_article_attempts','verbiome_review_attempts_v1','arshu_events'];
  const objects=['arshu_syntax_cache_v1','arshu_speech_preferences','verbiome_preferences_v1','verbiome_display_v1','verbiome_article_drafts_v1','arshu_sessions','arshu_lookup_index_v1','verbiome_learning_context_v1'];
  const dictArrays=['arshu_user_dictionaries_v1','arshu_dictionary_packs_v2'];
  const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const $=id=>document.getElementById(id);
  function download(payload,prefix='verbiome-backup') {
    const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
    link.href=url;link.download=prefix+'-'+new Date().toISOString().slice(0,10)+'.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  async function snapshotData(includeDictionaries=false) {
    const data=await chrome.storage.local.get(includeDictionaries?null:[...arrays,...objects]);
    const result={schema_version:5,product:'Verbiome',exported_at:new Date().toISOString(),scope:{dictionaries:includeDictionaries,credentials:false}};
    for(const key of arrays)result[key]=Array.isArray(data[key])?data[key]:[];
    for(const key of objects)if(data[key]!==undefined)result[key]=data[key];
    if(includeDictionaries){
      for(const key of dictArrays)result[key]=Array.isArray(data[key])?data[key]:[];
      for(const p of result.arshu_dictionary_packs_v2)for(const b of p.buckets||[]){
        const key='arshu_dict_v2_'+p.id+'_'+b;
        if(!isObject(data[key]))throw Error('导入词典分片缺失：'+p.name+' / '+b);
        result[key]=data[key];
      }
    }
    result[VerbiomeLanguage.KEY]=VerbiomeLanguage.build(data);
    return result;
  }
  async function snapshot(includeDictionaries=false){
    return includeDictionaries?VerbiomeLearningContext.withDictionaryLock(()=>snapshotData(true)):snapshotData(false);
  }
  function validate(data) {
    if(!isObject(data))throw Error('备份必须是 JSON 对象');
    if(data.schema_version!==undefined&&![1,2,3,4,5].includes(data.schema_version))throw Error('不支持这个备份版本');
    const patch={};
    for(const key of [...arrays,...dictArrays])if(data[key]!==undefined){if(!Array.isArray(data[key]))throw Error(key+' 必须是列表');patch[key]=data[key];}
    for(const key of objects)if(data[key]!==undefined){if(!isObject(data[key]))throw Error(key+' 必须是对象');patch[key]=data[key];}
    // Stable record ids and paragraph ids are retained verbatim.
    for(const key of ['arshu_items','arshu_articles','verbiome_review_attempts_v1'])if(patch[key]){
      const ids=new Set();for(const r of patch[key]){if(!isObject(r)||typeof r.id!=='string'||!r.id)throw Error(key+' 中有缺少 ID 的记录');if(ids.has(r.id))throw Error(key+' 中存在重复 ID');ids.add(r.id);}
    }
    for(const a of patch.arshu_articles||[])if(!Array.isArray(a.paragraphs)||a.paragraphs.some(p=>!isObject(p)||typeof p.id!=='string'||typeof p.text!=='string'))throw Error('文章段落格式错误');
    for(const p of patch.arshu_dictionary_packs_v2||[]){
      if(!isObject(p)||typeof p.id!=='string'||!/^[a-zA-Z0-9-]+$/.test(p.id)||!Array.isArray(p.buckets))throw Error('词典目录格式错误');
      for(const b of p.buckets){if(!/^[a-z_]$/.test(b))throw Error('词典分片名称错误');const key='arshu_dict_v2_'+p.id+'_'+b;if(!isObject(data[key]))throw Error('词典分片缺失：'+p.name+' / '+b);patch[key]=data[key];}
    }
    if(patch.verbiome_learning_context_v1&&globalThis.VerbiomeLearningContext)patch.verbiome_learning_context_v1=VerbiomeLearningContext.normalize(patch.verbiome_learning_context_v1);
    if(patch.verbiome_preferences_v1)patch.verbiome_preferences_v1=VerbiomeTheme.normalize(patch.verbiome_preferences_v1);
    if(patch.verbiome_display_v1&&window.VerbiomeDisplay)patch.verbiome_display_v1=VerbiomeDisplay.normalize(patch.verbiome_display_v1);
    if(data[VerbiomeLanguage.KEY]!==undefined){
      VerbiomeLanguage.validateGraph(data[VerbiomeLanguage.KEY]);
      if(!VerbiomeLanguage.SOURCE_KEYS.every(k=>Array.isArray(patch[k])))throw Error('关系备份缺少对应的原始记录');
      const rebuilt=VerbiomeLanguage.build(patch);
      if(JSON.stringify(rebuilt)!==JSON.stringify(data[VerbiomeLanguage.KEY]))throw Error('关系备份与原始记录不一致，未恢复');
      patch[VerbiomeLanguage.KEY]=rebuilt;
    }
    if(!Object.keys(patch).length)throw Error('文件中没有可恢复的学习数据');
    return patch;
  }
  window.VerbiomeBackup={snapshot,validate,download};
  if(!$('export'))return;
  const status=$('backup-status')||$('message');
  $('export').onclick=async()=>{try{download(await snapshot(!!$('backup-dictionaries')?.checked));status.textContent='备份已下载；不包含 API Key 和接口配置。';}catch(e){status.textContent='备份失败：'+e.message;}};
  $('import').onchange=async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{
      const patch=validate(JSON.parse(await file.text()));
      const info=[['arshu_items','词句'],['arshu_articles','文章'],['arshu_notes','笔记'],['verbiome_review_attempts_v1','复习记录']].filter(([k])=>patch[k]).map(([k,n])=>patch[k].length+' 条'+n).join('，');
      const hasDict=dictArrays.some(k=>Object.hasOwn(patch,k));
      if(!confirm('恢复范围：'+info+(hasDict?'，包含导入词典':'')+'。同类记录将替换；恢复前会自动下载当前数据备份。继续吗？'))return;
      download(await snapshot(hasDict),'verbiome-before-restore');
      await VerbiomeAssets.command('restore',{patch});
      status.textContent='已恢复；原有 API 接口配置保留。';
    }catch(error){status.textContent='恢复失败：'+error.message;}
    finally{e.target.value='';}
  };
})();
