/* Extension-origin IndexedDB only. Never load this file into content scripts.
 * Persist first, then remove legacy plaintext settings; migration failure keeps the old record recoverable.
 */
(() => {
 'use strict';
 const DB='verbiome-private-connections-v1',STORE='connections',META='verbiome_ai_connection_meta_v1';
 const LEGACY=['arshu_ai_settings','arshu_ai_candidate'];let opening,initializing,queue=Promise.resolve();
 const clone=v=>v===undefined?undefined:structuredClone(v);
 const connectionFields=['endpoint','model','provider','jsonMode','region','verifiedAt','revision'];
 function view(v){if(!v)return null;return {...Object.fromEntries(connectionFields.filter(k=>v[k]!==undefined).map(k=>[k,clone(v[k])])),hasKey:Boolean(v.key)};}
 function open(){return opening||(opening=new Promise((resolve,reject)=>{const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>request.result.createObjectStore(STORE);request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db)};request.onerror=()=>{opening=null;reject(Error('无法打开本机凭据存储，请重新加载扩展后重试'))};request.onblocked=()=>{opening=null;reject(Error('凭据存储被旧页面占用，请关闭旧设置页后重试'))};}));}
 async function transaction(mode,fn){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE);let result;try{fn(store,v=>result=v)}catch(e){tx.abort();reject(e);return}tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(Error('本机凭据写入或读取失败；原连接数据未丢弃'));});}
 const readRaw=slot=>transaction('readonly',(s,done)=>{const r=s.get(slot);r.onsuccess=()=>done(r.result||null)});
 async function publish(){const active=await readRaw('active'),candidate=await readRaw('candidate');try{await chrome.storage.local.set({[META]:{version:1,configured:Boolean(active?.key),hasCandidate:Boolean(candidate?.key)}})}catch{console.warn('[Verbiome] Connection metadata temporarily unavailable')}}
 async function migrate(){const old=await chrome.storage.local.get(LEGACY),active=await readRaw('active'),candidate=await readRaw('candidate');await transaction('readwrite',s=>{if(!active&&old.arshu_ai_settings?.key)s.put({...clone(old.arshu_ai_settings),revision:crypto.randomUUID()},'active');if(!candidate&&old.arshu_ai_candidate?.key)s.put({...clone(old.arshu_ai_candidate),revision:crypto.randomUUID()},'candidate');});await chrome.storage.local.remove(LEGACY);await publish();}
 function ready(){return initializing||(initializing=migrate().catch(e=>{initializing=null;throw e}));}
 function mutate(fn){const job=queue.catch(()=>{}).then(async()=>{await ready();return fn()});queue=job;return job;}
 async function status(){await ready();return {active:view(await readRaw('active')),candidate:view(await readRaw('candidate'))};}
 async function active(){await ready();return clone(await readRaw('active'))||{};}
 function save(input,resumeRevision){return mutate(async()=>{const current=await readRaw('active'),old=await readRaw('candidate');let saved=current||{};if(!input.key?.trim()&&old?.revision===resumeRevision&&VerbiomeAIConfig.sameService(old,input))saved=old;const candidate={...VerbiomeAIConfig.candidate(input,saved),revision:crypto.randomUUID()};await transaction('readwrite',s=>s.put(candidate,'candidate'));await publish();return view(candidate);});}
 async function candidate(revision){await ready();const value=await readRaw('candidate');if(!value?.key||value.revision!==revision)throw Error('候选连接已变化，请重新保存并测试');return clone(value);}
 function promote(revision){return mutate(async()=>{const value=await readRaw('candidate');if(!value||value.revision!==revision)throw Error('测试期间候选已变化或被清除，本次结果未启用');const active={...value,verifiedAt:Date.now()};await transaction('readwrite',s=>{s.put(active,'active');s.delete('candidate')});await publish();return view(active);});}
 function clear(){return mutate(async()=>{await transaction('readwrite',s=>s.clear());await chrome.storage.local.remove(LEGACY);await publish();return {cleared:true};});}
 globalThis.VerbiomeCredentialVault={ready,status,active,save,candidate,promote,clear};
})();
