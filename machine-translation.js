// V1.0.13: independently sourced on-device machine translation.
// Chrome 138+ Translator API; never routes page text to a remote service.
// No executable code or models are fetched into the extension.
(function(global){
  'use strict';
  const KEY='arshu_mt_cache_v113';
  const MAX=90;
  const sessions=new Map();
  function direction(text){
    const s=String(text||'');
    const zh=(s.match(/[\u3400-\u9fff]/g)||[]).length;
    const latin=(s.match(/[A-Za-z]/g)||[]).length;
    return zh&&zh>=latin?{sourceLanguage:'zh',targetLanguage:'en'}:{sourceLanguage:'en',targetLanguage:'zh'};
  }
  function signature(text,opt){return [opt.sourceLanguage,opt.targetLanguage,String(text||'').trim()].join('\u0001');}
  async function getCache(text,opt){
    if(!global.chrome?.storage?.local)return null;
    try{const r=await chrome.storage.local.get(KEY), obj=r[KEY]||{}, hit=obj[signature(text,opt)];
      return hit&&Date.now()-hit.at<30*86400000?hit.value:null;}catch{return null;}
  }
  async function putCache(text,opt,value){
    try{const r=await chrome.storage.local.get(KEY),obj=r[KEY]||{};
      obj[signature(text,opt)]={value,at:Date.now()};
      const entries=Object.entries(obj).sort((a,b)=>b[1].at-a[1].at).slice(0,MAX);
      await chrome.storage.local.set({[KEY]:Object.fromEntries(entries)});
    }catch(e){console.warn('[Arshu MT cache]',e);}
  }
  function api(){return typeof global.Translator!=='undefined'?global.Translator:null;}
  async function availability(text){
    const options=direction(text);const T=api();
    if(!T)return {state:'unsupported',options};
    try{return {state:await T.availability(options),options};}
    catch(e){return {state:'error',options,error:e?.message||String(e)};}
  }
  async function translate(text,{allowDownload=false,onProgress}={}){
    const source=String(text||'').trim();
    if(!source||source.length>1600)throw Error('请选中不超过 1600 字符的内容');
    // Start language-pack creation inside the button's user activation, before any await.
    const eagerOptions=direction(source);
    const eagerT=api();
    const eagerKey=eagerOptions.sourceLanguage+'-'+eagerOptions.targetLanguage;
    const eagerSession=(allowDownload&&eagerT&&!sessions.has(eagerKey))?eagerT.create({...eagerOptions,monitor(m){if(onProgress)m.addEventListener('downloadprogress',e=>onProgress(e.loaded,e.total));}}):null;
    const options=direction(source),sig=signature(source,options);
    const cached=allowDownload?null:await getCache(source,options);
    if(cached)return {translation:cached,engine:'chrome-on-device',direction:options,cacheHit:true};
    const T=api();if(!T)throw Error('当前 Chrome 不支持设备端 Translator API（需桌面版 Chrome 138+）');
    const status=await T.availability(options);
    if(status==='unavailable')throw Error('当前设备不支持此语言方向的本地翻译');
    if(status!=='available'&&!allowDownload)throw Error('language-pack-needed');
    let translator=sessions.get(options.sourceLanguage+'-'+options.targetLanguage);
    if(eagerSession&&!translator){translator=await eagerSession;sessions.set(eagerKey,translator);}
    if(!translator){
      const config={...options};
      if(allowDownload&&onProgress)config.monitor=m=>m.addEventListener('downloadprogress',e=>onProgress(e.loaded,e.total));
      translator=await T.create(config);
      sessions.set(options.sourceLanguage+'-'+options.targetLanguage,translator);
    }
    const value=String(await translator.translate(source)).trim();
    if(!value)throw Error('设备端翻译返回了空结果');
    await putCache(source,options,value);
    return {translation:value,engine:'chrome-on-device',direction:options,cacheHit:false};
  }
  global.ArshuMachineTranslation=Object.freeze({direction,availability,translate});
})(globalThis);
