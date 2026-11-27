// Arshu Reader dictionary engine V1.0.7: partitioned extension-local dictionaries.
// Historical arshu_user_dictionaries_v1 is read-only. AI credentials and arshu_items are untouched.
const ArshuLocalDictionary=(()=>{
 const LEGACY='arshu_user_dictionaries_v1',META='arshu_dictionary_packs_v2',PREFIX='arshu_dict_v2_';
 let bundled=null,loading=null,metaCache=null,legacyCache=null,manifestPromise=null;const chunks=new Map(),builtinChunks=new Map(),builtinLoading=new Map();
 const norm=s=>String(s||'').normalize('NFKC').replace(/[’‘]/g,"'").replace(/[‐‑–]/g,'-').toLowerCase().trim().replace(/\s+/g,' ');
 const bucket=s=>{const c=s[0]||'_';return /^[a-z]$/.test(c)?c:'_'};
 const fallbackCandidates=s=>{let a=[s];if(!s.includes(' ')){for(const [suf,repl] of [['ies','y'],['ing',''],['ed',''],['es',''],['s','']])if(s.endsWith(suf)&&s.length>suf.length+2)a.push(s.slice(0,-suf.length)+repl);if(s.endsWith('ing')){a.push(s.slice(0,-3)+'e');const stem=s.slice(0,-3);if(stem.length>3&&stem.at(-1)===stem.at(-2))a.push(stem.slice(0,-1));}if(s.endsWith('ed'))a.push(s.slice(0,-2)+'e');}return [...new Set(a)]};
 async function base(){if(bundled)return bundled;if(!loading)loading=fetch(chrome.runtime.getURL('local-dictionary.json')).then(r=>{if(!r.ok)throw Error('内置词典读取失败');return r.json()}).then(x=>bundled=x.entries||{}).catch(e=>{loading=null;throw e});return loading}
 async function builtinManifest(){if(!manifestPromise)manifestPromise=fetch(chrome.runtime.getURL('dictionary-packs/index.json')).then(async r=>{if(!r.ok)throw Error('内置词库索引读取失败');const data=await r.json();if(!Array.isArray(data.packs))throw Error('内置词库索引格式错误');return data;}).catch(e=>{manifestPromise=null;throw e;});return manifestPromise;}
 async function builtinShard(pack,b){const id=pack.id+':'+b;if(builtinChunks.has(id))return builtinChunks.get(id);if(builtinLoading.has(id))return builtinLoading.get(id);const job=(async()=>{const file='dictionary-packs/'+pack.id+'/'+b+'.json',r=await fetch(chrome.runtime.getURL(file));if(!r.ok)throw Error('内置词库分片读取失败：'+pack.id+'/'+b);const row=await r.json();if(!row||typeof row!=='object'||Array.isArray(row))throw Error('内置词库分片格式错误：'+pack.id+'/'+b);if(builtinChunks.size>=8)builtinChunks.delete(builtinChunks.keys().next().value);builtinChunks.set(id,row);return row;})();builtinLoading.set(id,job);try{return await job;}finally{builtinLoading.delete(id);}}
 async function legacy(){if(legacyCache)return legacyCache;const data=await chrome.storage.local.get(LEGACY);return legacyCache=Array.isArray(data[LEGACY])?data[LEGACY]:[]}
 async function metadata(){if(metaCache)return metaCache;const r=await chrome.storage.local.get(META);return metaCache=Array.isArray(r[META])?r[META]:[]}
 const key=(id,b)=>PREFIX+id+'_'+b;
 async function shard(pack,b){const k=key(pack.id,b);if(chunks.has(k))return chunks.get(k);const r=await chrome.storage.local.get(k);const data=r[k]||{};if(chunks.size>12)chunks.delete(chunks.keys().next().value);chunks.set(k,data);return data}
 const result=(record,dictionary,source,lemma,term)=>{let translation=typeof record==='string'?record:String(record?.translation||record?.meaning||record?.definition||'');return translation?{translation,phonetic:record?.phonetic||'',pos:record?.pos||'',source,dictionary,lemma,exact:lemma===term}:null};
 async function lookupGeneral(input){const term=norm(input).replace(/^[^a-z0-9]+|[^a-z0-9]+$/g,'');if(!term||term.length>120)return null;const errors=[];let packs=[],historical=[],builtinPacks=[];
 try{packs=await metadata();}catch(e){errors.push(e);}try{historical=await legacy();}catch(e){errors.push(e);}try{builtinPacks=(await builtinManifest()).packs;}catch(e){errors.push(e);}
 const forms=fallbackCandidates(term);for(const word of forms){for(let i=packs.length-1;i>=0;i--)try{if(packs[i].enabled===false||(packs[i].domain||'general')!=='general')continue;const row=(await shard(packs[i],bucket(word)))[word];if(row){const r=result(row,packs[i].name,'imported',word,term);if(r)return r;}}catch(e){errors.push(e);}
 for(let i=historical.length-1;i>=0;i--){const row=historical[i].entries?.[word];if(row){const r=result(row,historical[i].name,'legacy-imported',word,term);if(r)return r;}}
 for(let i=builtinPacks.length-1;i>=0;i--){const pack=builtinPacks[i];if(pack.buckets&&!pack.buckets.includes(bucket(word)))continue;try{const row=(await builtinShard(pack,bucket(word)))[word];if(row){const r=result(row,pack.name,'builtin-pack',word,term);if(r)return r;}}catch(e){errors.push(e);}}
 try{const b=await base();if(b[word])return result(b[word],'内置基础词库','bundled',word,term);}catch(e){errors.push(e);}}
 if(errors.length)throw Error(errors[0].message||'本地词典读取失败');return null;}
 function tokenizeCSV(text,delimiter,accept){let row=[],field='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++}else if(c==='"')quoted=false;else field+=c}else if(c==='"')quoted=true;else if(c===delimiter){row.push(field);field=''}else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);accept(row);row=[];field=''}else field+=c}if(field||row.length){row.push(field);accept(row)}}
 function parse(text,name){const ext=name.toLowerCase().split('.').pop();const entries={};let count=0;const insert=(word,value,phonetic='',pos='')=>{const k=norm(word),v=String(value||'').trim();if(!/^[a-z0-9][a-z0-9\s'’\-+./()]*$/.test(k)||k.length>120||!v||v.length>1800)return;entries[k]={translation:v,phonetic:String(phonetic||'').slice(0,120),pos:String(pos||'').slice(0,160)};count++};
 if(ext==='json'){let data=JSON.parse(text),items=data.entries||data;if(Array.isArray(items)){for(const e of items)insert(e.word||e.term||e.text,e.translation||e.meaning||e.definition,e.phonetic,e.pos)}else if(items&&typeof items==='object'){for(const [word,v] of Object.entries(items))insert(word,typeof v==='string'?v:v?.translation||v?.meaning||v?.definition,v?.phonetic,v?.pos)}else throw Error('JSON 格式不支持')}
 else if(ext==='csv'||ext==='tsv'){const sep=ext==='csv'?',':'\t';let header=null,indices=null;tokenizeCSV(text.replace(/^\uFEFF/,''),sep,row=>{if(!header){header=row.map(norm);const at=names=>header.findIndex(x=>names.includes(x));const wi=at(['word','term','text','英文','单词']),ti=at(['translation','中文','释义','翻译'])>=0?at(['translation','中文','释义','翻译']):at(['meaning','definition']);indices={w:wi<0?0:wi,t:ti<0?1:ti,p:at(['phonetic','音标']),pos:at(['pos','词性'])};if(wi>=0&&ti>=0)return;}const get=i=>i<0?'':row[i]||'';insert(get(indices.w),get(indices.t),get(indices.p),get(indices.pos))})}
 else if(ext==='tbx'){
 if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('TBX 不支持外部实体或 DTD');
 const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.getElementsByTagName('parsererror').length||doc.documentElement.localName!=='tbx'&&doc.documentElement.localName!=='martif')throw Error('TBX XML 格式错误');
 const descendants=(node,names)=>[...node.getElementsByTagName('*')].filter(n=>names.includes(n.localName));
 for(const concept of descendants(doc,['termEntry','conceptEntry'])){const langs=descendants(concept,['langSet','langSec']);const english=langs.filter(n=>/^en(?:-|$)/i.test(n.getAttribute('xml:lang')||n.getAttribute('lang')||''));const chinese=langs.filter(n=>/^zh(?:-|$)/i.test(n.getAttribute('xml:lang')||n.getAttribute('lang')||''));const meanings=chinese.flatMap(n=>descendants(n,['term']).map(t=>t.textContent.trim())).filter(Boolean);for(const section of english){const definition=descendants(section,['descrip']).find(n=>n.getAttribute('type')==='definition')?.textContent||'';for(const term of descendants(section,['term']))insert(term.textContent,meanings.join('；')||definition);}}
 }
 else throw Error('仅支持 JSON、CSV、TSV、TBX');return entries}
 async function dictionaryWrite(task){
 if(!globalThis.VerbiomeLearningContext?.withDictionaryLock)throw Error('当前环境无法协调词典写入，请重新加载扩展');
 return VerbiomeLearningContext.withDictionaryLock(async()=>{metaCache=null;legacyCache=null;try{return await task();}finally{metaCache=null;legacyCache=null;chunks.clear();}});
 }
 async function importFile(file,{dictionaryType='en-zh',domain='general'}={}){
 if(file.size>160*1024*1024)throw Error('单词典上限 160 MB');
 if(!['en-zh','en-en','other'].includes(dictionaryType))throw Error('请选择词典类型');
 if(globalThis.VerbiomeLearningContext&&!Object.hasOwn(VerbiomeLearningContext.domains,domain))throw Error('请选择支持的词典领域');
 const entries=parse(await file.text(),file.name),words=Object.keys(entries);
 if(!words.length)throw Error('未识别到有效词条：需要 word 和 translation 字段');
 return dictionaryWrite(async()=>{
 const existing=await metadata();if(existing.length>=12)throw Error('最多支持 12 份新格式词典');
 const id='d'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),groups={},written=[];
 for(const w of words)(groups[bucket(w)]??={})[w]=entries[w];
 try{
 for(const [b,part]of Object.entries(groups)){await chrome.storage.local.set({[key(id,b)]:part});written.push(key(id,b));}
 const pack={id,name:file.name,createdAt:Date.now(),count:words.length,format:'sharded-v2',fileFormat:file.name.split('.').pop().toUpperCase(),dictionaryType,domain,enabled:true,buckets:Object.keys(groups)};
 await chrome.storage.local.set({[META]:[...existing,pack]});
 return {id,count:pack.count,dictionaryType:pack.dictionaryType,fileFormat:pack.fileFormat,domain:pack.domain};
 }catch(e){if(written.length)await chrome.storage.local.remove(written);throw e;}
 });
 }
 async function remove(id){return dictionaryWrite(async()=>{
 const packs=await metadata(),target=packs.find(p=>p.id===id);
 if(target){
 // Commit the descriptor removal first: failed cleanup may leave unused shards,
 // but a failed metadata commit never leaves an active descriptor pointing to missing data.
 await chrome.storage.local.set({[META]:packs.filter(p=>p.id!==id)});
 await chrome.storage.local.remove((target.buckets||[]).map(b=>key(id,b)));return;
 }
 const old=await legacy();await chrome.storage.local.set({[LEGACY]:old.filter(x=>x.id!==id)});
 });}
 async function stats(){const b=await base(),modern=await metadata(),old=await legacy(),built=(await builtinManifest()).packs||[];const baseCount=Object.keys(b).length;return {bundled:baseCount+built.reduce((n,x)=>n+x.count,0),baseCount,builtinPacks:built,imports:[...old.map(x=>({id:x.id,name:x.name,count:x.count||Object.keys(x.entries||{}).length,legacy:true})),...modern]}}
 chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes[META]||changes[LEGACY]||Object.keys(changes).some(k=>k.startsWith(PREFIX)))){metaCache=null;legacyCache=null;chunks.clear()}});
 async function lookup(input){
 let general=null,error=null;try{general=await lookupGeneral(input);}catch(e){error=e;}
 const domainMatches=globalThis.VerbiomeLearningContext?await VerbiomeLearningContext.terms(input):[];
 if(general)return {...general,domainMatches};if(domainMatches.length)return {...domainMatches[0],lemma:norm(input),exact:true,domainMatches,domainOnly:true};if(error)throw error;return null;
 }
 async function setOptions(id,options={}){return dictionaryWrite(async()=>{
 const packs=await metadata(),pack=packs.find(p=>p.id===id);if(!pack)throw Error('没有找到这份导入词典');
 const domain=Object.hasOwn(options,'domain')?options.domain:(pack.domain||'general');
 if(globalThis.VerbiomeLearningContext&&!Object.hasOwn(VerbiomeLearningContext.domains,domain))throw Error('不支持的词典领域');
 if(Object.hasOwn(options,'enabled')&&typeof options.enabled!=='boolean')throw Error('词典启用状态必须为布尔值');
 const next={...pack,enabled:Object.hasOwn(options,'enabled')?options.enabled:pack.enabled!==false,domain};
 await chrome.storage.local.set({[META]:packs.map(p=>p.id===id?next:p)});return next;
 });}
 async function preview(id,query='',limit=40){const pack=(await metadata()).find(p=>p.id===id);if(!pack)throw Error('没有找到这份导入词典');const q=norm(query);let total=0;const entries=[];for(const b of pack.buckets||[]){for(const [term,value]of Object.entries(await shard(pack,b))){const translation=typeof value==='string'?value:String(value?.translation||'');if(q&&!norm(term+' '+translation).includes(q))continue;total++;if(entries.length<Math.min(100,Math.max(1,limit)))entries.push({term,translation});}}return {entries,total};}
 return {norm,lookup,importFile,remove,stats,parse,setOptions,preview};
})();
