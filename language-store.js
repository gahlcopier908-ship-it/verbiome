/* Additive relation layer. Legacy records remain the readable rollback format. */
(() => {
  'use strict';
  const KEY = 'verbiome_language_graph_v1';
  const SOURCE_KEYS = ['arshu_items', 'arshu_articles', 'arshu_attempts', 'arshu_article_attempts', 'verbiome_review_attempts_v1'];
  const norm = x => String(x || '').normalize('NFKC').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
  const text = x => typeof x === 'string' ? x : '';
  const list = x => Array.isArray(x) ? x : [];
  const clone = x => JSON.parse(JSON.stringify(x));
  const url = x => { try { const u = new URL(x); if (!['https:', 'http:'].includes(u.protocol)) return ''; u.hash = ''; return u.href; } catch { return ''; } };
  function hash(value) {
    const s = typeof value === 'string' ? value : JSON.stringify(value);
    let a = 2166136261, b = 2246822519;
    for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 16777619); b = Math.imul(b ^ s.charCodeAt(i), 3266489917); }
    return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
  }
  const id = (prefix, parts) => prefix + '_' + hash(parts);
  const language = r => text(r.language) || (/[\u3400-\u9fff]/.test(r.text || '') ? 'zh' : 'en');
  function expressionType(r) {
    const t = text(r.text).trim();
    if (['word', 'phrase', 'pattern', 'sentence', 'paragraph'].includes(r.expressionType)) return r.expressionType;
    if (r.kind === '句型') return 'pattern';
    if (t.length > 280 || t.split(/\s+/).length > 35) return 'paragraph';
    if (/[.!?。！？]$/.test(t) || t.split(/\s+/).length > 12) return 'sentence';
    return /\s/.test(t) ? 'phrase' : 'word';
  }
  const expressionKey = r => [language(r), expressionType(r), norm(r.text)];
  const gloss = r => text(r.translation) || text(r.meaning) || text(r.aiAnalysis?.translation);
  const occasions = r => list(r.occurrences).length ? r.occurrences : [{ source: r.source, title: r.title, context: r.context || r.text, articleId: r.articleId, paragraphId: r.paragraphId, range: r.range, selectedText: r.selectedText, origin: r.origin, at: r.createdAt }];
  const occasionKey = (r, o) => [url(o.source || r.source), o.articleId || r.articleId || '', o.paragraphId || '', o.range?.start ?? '', text(o.context || r.context || r.text), text(o.selectedText || r.selectedText || r.text), (o.origin || r.origin)==='ai_suggested'?'ai_suggested':'source_text'];
  const senseKey = r => [expressionKey(r), norm(gloss(r)), norm(r.senseLabel), gloss(r) || r.senseLabel ? '' : occasionKey(r, occasions(r)[0])];
  function sameOccurrence(r, incoming) { return occasions(r).some(o => hash(occasionKey(r, o)) === hash(occasionKey(incoming, occasions(incoming)[0]))); }
  function matches(r, incoming) {
    if (hash(expressionKey(r)) !== hash(expressionKey(incoming))) return false;
    if (!gloss(incoming) && !incoming.senseLabel) return sameOccurrence(r,incoming);
    if (norm(r.senseLabel) !== norm(incoming.senseLabel)) return false;
    const a = norm(gloss(r)), b = norm(gloss(incoming));
    return a && b ? a === b : sameOccurrence(r, incoming);
  }
  function safeAnalysis(value) {
    if (Array.isArray(value)) return value.map(safeAnalysis);
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).filter(([k]) => !/^(key|apiKey|api_key|endpoint|authorization|token|prompt|messages|providerUrl)$/i.test(k)).map(([k,v]) => [k, safeAnalysis(v)]));
  }
  function digest(data) { return hash(SOURCE_KEYS.map(k => [k, list(data[k])])); }
  function validateGraph(g) {
    if (!g || g.schemaVersion !== 1) throw Error('不支持这个语言关系版本');
    const sets = {};
    for (const k of ['articles','expressions','senses','occurrences','expressionOccurrences','learningItems','analyses','reviewAttempts','productionAttempts']) {
      if (!Array.isArray(g[k])) throw Error('语言关系缺少 ' + k);
      sets[k] = new Set();
      for (const r of g[k]) { if (!r || typeof r.id !== 'string' || !r.id || sets[k].has(r.id)) throw Error('语言关系 ID 无效或重复：' + k); sets[k].add(r.id); }
    }
    const ref = (k,v) => { if (!sets[k].has(v)) throw Error('语言关系引用不存在：' + k); };
    for (const r of g.senses) ref('expressions', r.expressionId);
    for (const r of g.occurrences) ref('articles', r.articleId);
    for (const r of g.expressionOccurrences) { ref('expressions',r.expressionId);ref('senses',r.senseId);ref('occurrences',r.occurrenceId);for (const v of list(r.learningItemIds))ref('learningItems',v); }
    for (const r of g.learningItems) { ref('expressions',r.expressionId);ref('senses',r.senseId);for(const v of list(r.occurrenceIds))ref('occurrences',v); }
    const senses=new Map(g.senses.map(x=>[x.id,x]));for(const r of [...g.learningItems,...g.expressionOccurrences])if(senses.get(r.senseId).expressionId!==r.expressionId)throw Error('义项与表达关联不一致');
    for(const r of g.analyses){if(r.targetType!=='learningItem')throw Error('分析目标类型无效');ref('learningItems',r.targetId);}
    for (const r of [...g.reviewAttempts,...g.productionAttempts]) for (const v of list(r.learningItemIds)) ref('learningItems', v);
    return g;
  }
  function build(data) {
    const g = { schemaVersion:1, sourceDigest:digest(data), articles:[], expressions:[], senses:[], occurrences:[], expressionOccurrences:[], learningItems:[], analyses:[], reviewAttempts:[], productionAttempts:[], warnings:[] };
    const maps = Object.fromEntries(['articles','expressions','senses','occurrences','expressionOccurrences','analyses'].map(k => [k, new Map()]));
    const keys = new Map();
    function put(table, keyParts, record, fixedId) {
      const identifier = fixedId || id(table.slice(0,3), keyParts), key = JSON.stringify(keyParts), stamp = table + ':' + identifier;
      if (keys.has(stamp) && keys.get(stamp) !== key) throw Error('关系标识冲突，请保留原数据并报告');
      keys.set(stamp,key);
      if (!maps[table].has(identifier)) { const row={id:identifier,...record}; maps[table].set(identifier,row);g[table].push(row); }
      return maps[table].get(identifier);
    }
    const savedArticles = list(data.arshu_articles), byURL = new Map();
    for (const a of savedArticles) {
      if (!a?.id) throw Error('文章缺少 ID，旧数据未修改');
      const canonicalUrl = url(a.source || a.canonicalUrl);
      put('articles',['saved',a.id],{canonicalUrl,title:text(a.title),language:a.language||'en',savedAt:a.createdAt||a.savedAt||0,snapshotRef:a.id,contentHash:hash(list(a.paragraphs).map(p=>[p.id,p.text]))},a.id);
      if(canonicalUrl) { if(!byURL.has(canonicalUrl))byURL.set(canonicalUrl,[]);byURL.get(canonicalUrl).push(a); }
    }
    function locate(r,o) {
      const canonicalUrl=url(o.source||r.source), explicit=o.articleId||r.articleId;
      let a=savedArticles.find(x=>x.id===explicit);
      if(!a) { const candidates=byURL.get(canonicalUrl)||[]; if(candidates.length===1)a=candidates[0]; }
      const rawText=text(o.selectedText||r.selectedText||r.text), surroundingText=text(o.context||r.context||rawText);
      let anchor={quote:rawText,status:'text_only',paragraphId:null,start:null,end:null,prefix:'',suffix:''};
      if(a) {
        const hits=[];
        for(const p of list(a.paragraphs)) { let from=-1; while((from=text(p.text).indexOf(rawText,from+1))>=0&&rawText) { hits.push({p,start:from,end:from+rawText.length}); if(hits.length>100)break; } }
        let candidates=hits;
        if(o.paragraphId||r.paragraphId)candidates=hits.filter(h=>h.p.id===(o.paragraphId||r.paragraphId));
        if(o.range?.start!==undefined)candidates=candidates.filter(h=>h.start===o.range.start&&h.end===o.range.end);
        if(candidates.length!==1) { const exactContext=hits.filter(h=>text(h.p.text)===surroundingText); if(exactContext.length===1)candidates=exactContext; }
        if(candidates.length===1) { const h=candidates[0];anchor={quote:rawText,status:'exact',paragraphId:h.p.id,start:h.start,end:h.end,prefix:h.p.text.slice(Math.max(0,h.start-40),h.start),suffix:h.p.text.slice(h.end,h.end+40)}; }
        else anchor.status=hits.length?'ambiguous':'unresolved';
      }
      const article=a?maps.articles.get(a.id):put('articles',['web',canonicalUrl||text(r.source)||r.id],{canonicalUrl,title:text(o.title||r.title),language:language(r),savedAt:0,snapshotRef:null,contentHash:null});
      const declared=o.origin||r.origin;
      const sourceType=declared==='ai_suggested'?'ai_suggested':surroundingText.includes(r.text)?'source_text':'legacy_unknown';
      return {articleId:article.id,rawText,surroundingText,anchor,sourceType,capturedAt:Number(o.at||o.createdAt||r.createdAt)||0};
    }
    const learningIds=new Set();
    for (const r of list(data.arshu_items)) {
      if (!r?.id || !text(r.text).trim() || learningIds.has(r.id)) throw Error('学习项缺少 ID/文本或 ID 重复，旧数据未修改');
      learningIds.add(r.id);
      const expression=put('expressions',expressionKey(r),{normalizedForm:norm(r.text),displayForm:r.text,language:language(r),type:expressionType(r)});
      const sense=put('senses',senseKey(r),{expressionId:expression.id,gloss:gloss(r),label:text(r.senseLabel),partOfSpeech:text(r.partOfSpeech),status:gloss(r)||r.senseLabel?'specified':'unresolved'});
      const occurrenceIds=[];
      for(const o of occasions(r)) {
        const details=locate(r,o),occurrence=put('occurrences',occasionKey(r,o),details);
        if(!occurrenceIds.includes(occurrence.id))occurrenceIds.push(occurrence.id);
        const relation=put('expressionOccurrences',[expression.id,sense.id,occurrence.id],{expressionId:expression.id,senseId:sense.id,occurrenceId:occurrence.id,learningItemIds:[]});
        if(!relation.learningItemIds.includes(r.id))relation.learningItemIds.push(r.id);
      }
      g.learningItems.push({id:r.id,expressionId:expression.id,senseId:sense.id,occurrenceIds,createdAt:r.createdAt||0,nextDueAt:r.dueAt||null,tags:list(r.tags),active:true});
      if(r.aiAnalysis)put('analyses',[r.id,hash(r.aiAnalysis)],{targetType:'learningItem',targetId:r.id,sourceType:'ai',structuredPayload:safeAnalysis(r.aiAnalysis),provenance:safeAnalysis(r.aiAnalysis._provenance||null),createdAt:r.updatedAt||r.createdAt||0});
    }
    function evidenceLinks(a,articleMode) {
      if(a.learningItemId&&learningIds.has(a.learningItemId))return {learningItemIds:[a.learningItemId],linkStatus:'explicit'};
      const targets=list(data.arshu_items).filter(r=>articleMode?occasions(r).some(o=>(o.articleId||r.articleId)===a.articleId&&(o.paragraphId||r.paragraphId)===a.paragraphId&&text(r.text)===text(a.sentence)):a.selection&&hash(expressionKey(r))===hash(expressionKey(a.selection))&&sameOccurrence(r,a.selection));
      return {learningItemIds:targets.length===1?[targets[0].id]:[],linkStatus:targets.length===1?'exact_context':targets.length>1?'ambiguous':'unlinked'};
    }
    for(const a of list(data.verbiome_review_attempts_v1))g.reviewAttempts.push({id:a.id,reviewType:a.reviewType||'self_assessed_recall',grade:a.grade,attemptedAt:a.attemptedAt,nextDueAt:a.nextDueAt,...evidenceLinks(a,false)});
    for(const [key,articleMode] of [['arshu_attempts',false],['arshu_article_attempts',true]])for(const a of list(data[key]))g.productionAttempts.push({id:id('production',[key,a.id||hash(a)]),legacyId:a.id||null,legacyKey:key,task:a.mode||'free_response',response:text(a.answer),createdAt:a.at||a.createdAt||0,assessment:'not_verified',...evidenceLinks(a,articleMode)});
    return validateGraph(g);
  }
  let queue=Promise.resolve();
  function execute(action,payload={}) {
    const run=async()=>{
      const data=await chrome.storage.local.get([...SOURCE_KEYS,KEY,'verbiome_relation_migration_v1','arshu_events']);
      const patch={},items=clone(list(data.arshu_items));let result={};
      if(action==='state') { const incoming=payload.item; return {saved:items.some(r=>matches(r,incoming)&&sameOccurrence(r,incoming))}; }
      if(action==='restore') {
        const incoming=payload.patch||{},arrays=[...SOURCE_KEYS,'arshu_notes','arshu_events','arshu_user_dictionaries_v1','arshu_dictionary_packs_v2'],objects=['arshu_syntax_cache_v1','arshu_speech_preferences','verbiome_preferences_v1','verbiome_display_v1','verbiome_article_drafts_v1','arshu_sessions','arshu_lookup_index_v1','verbiome_learning_context_v1'];
        for(const k of arrays)if(Object.hasOwn(incoming,k)){if(!Array.isArray(incoming[k]))throw Error('恢复列表格式无效');patch[k]=clone(incoming[k]);}
        for(const k of objects)if(Object.hasOwn(incoming,k)){if(!incoming[k]||typeof incoming[k]!=='object'||Array.isArray(incoming[k]))throw Error('恢复设置格式无效');patch[k]=clone(incoming[k]);}
        for(const pack of list(patch.arshu_dictionary_packs_v2)){if(!/^[a-zA-Z0-9-]+$/.test(pack.id)||!Array.isArray(pack.buckets))throw Error('词典目录格式无效');for(const bucket of pack.buckets){if(!/^[a-z_]$/.test(bucket))throw Error('词典分片名称无效');const k='arshu_dict_v2_'+pack.id+'_'+bucket;if(!incoming[k]||typeof incoming[k]!=='object'||Array.isArray(incoming[k]))throw Error('词典分片缺失');patch[k]=clone(incoming[k]);}}
        if(patch.verbiome_learning_context_v1&&globalThis.VerbiomeLearningContext)patch.verbiome_learning_context_v1=VerbiomeLearningContext.normalize(patch.verbiome_learning_context_v1);if(!Object.keys(patch).length)throw Error('没有可恢复记录');
        if(incoming[KEY]&&JSON.stringify(build({...data,...patch}))!==JSON.stringify(validateGraph(incoming[KEY])))throw Error('恢复关系与原始记录不一致');
        result={restored:true};
      } else if(action==='capture') {
        const incoming=clone(payload.item||{});if(globalThis.VerbiomeLearningContext)incoming.learningContext=await VerbiomeLearningContext.load();if(!text(incoming.text).trim())throw Error('缺少学习表达');
        const candidates=items.filter(r=>matches(r,incoming));if(candidates.length>1&&!gloss(incoming)&&!incoming.senseLabel)throw Error('当前语境有多个义项，请到语言资产选择具体义项操作');
        const i=items.findIndex(r=>matches(r,incoming)),now=Date.now(),occasion=occasions(incoming)[0];
        if(i>=0&&payload.mode!=='save'&&sameOccurrence(items[i],incoming)) {
          const remaining=occasions(items[i]).filter(o=>hash(occasionKey(items[i],o))!==hash(occasionKey(incoming,occasion)));
          if(remaining.length)items[i]={...items[i],occurrences:remaining,source:remaining[0].source||'',title:remaining[0].title||'',context:remaining[0].context||items[i].text,articleId:remaining[0].articleId,paragraphId:remaining[0].paragraphId,updatedAt:now};else items.splice(i,1);
          result={saved:false};
        } else if(i>=0) {
          const old=items[i],occ=occasions(old).map(o=>({...o}));if(!sameOccurrence(old,incoming))occ.push({...occasion,at:occasion.at||now});
          items[i]={...old,occurrences:occ,updatedAt:now};result={saved:true,itemId:old.id,linked:true};
        } else {
          incoming.id=incoming.id||crypto.randomUUID();if(items.some(r=>r.id===incoming.id))throw Error('学习项 ID 已存在');
          items.unshift({...incoming,createdAt:incoming.createdAt||now,dueAt:incoming.dueAt||now+86400000,step:incoming.step||0,occurrences:[{...occasion,at:occasion.at||now}]});result={saved:true,itemId:incoming.id,linked:false};
        }
        patch.arshu_items=items;patch.arshu_events=[...list(data.arshu_events),{type:result.saved?'saved':'unsaved',text:incoming.text,at:now,url:incoming.source}].slice(-300);
      } else if(action==='remove') { patch.arshu_items=items.filter(r=>r.id!==payload.id);result={saved:false}; }
      else if(action==='edit') {
        const i=items.findIndex(r=>r.id===payload.id);if(i<0)throw Error('学习项已被移除');
        const fields=payload.fields||{},allowed=['translation','meaning','pattern','senseLabel','aiAnalysis'];
        const changes=Object.fromEntries(allowed.filter(k=>Object.hasOwn(fields,k)).map(k=>[k,fields[k]]));if(changes.aiAnalysis)changes.aiAnalysis={...(items[i].aiAnalysis||{}),...safeAnalysis(changes.aiAnalysis)};items[i]={...items[i],...changes,updatedAt:Date.now()};patch.arshu_items=items;result={item:items[i]};
      } else if(action==='enrich') {
        const i=items.findIndex(r=>matches(r,payload.selection)&&sameOccurrence(r,payload.selection));
        if(i<0)return {updated:false};
        items[i]={...items[i],aiAnalysis:safeAnalysis(payload.analysis),translation:items[i].translation||payload.analysis.translation||'',updatedAt:Date.now()};patch.arshu_items=items;result={updated:true};
      } else if(action==='queue_review') {
        const i=items.findIndex(r=>r.id===payload.id);if(i<0)throw Error('学习项已被移除');items[i]={...items[i],dueAt:Date.now(),updatedAt:Date.now()};patch.arshu_items=items;result={queued:true,itemId:items[i].id};
      } else if(action==='review') {
        const i=items.findIndex(r=>r.id===payload.id);if(i<0)throw Error('学习项已被移除');
        if(![0,1,2,3].includes(payload.grade))throw Error('复习评分无效');
        const now=Date.now(),next=now+[1,2,5,12][payload.grade]*86400000;
        const attempt={id:crypto.randomUUID(),learningItemId:payload.id,text:items[i].text,reviewType:payload.answer?.trim()?'recall_and_output':'self_assessed_recall',answer:text(payload.answer).trim().slice(0,4000),grade:payload.grade,attemptedAt:now,previousDueAt:items[i].dueAt||null,nextDueAt:next,learningContext:items[i].learningContext||null};
        items[i]={...items[i],dueAt:next,step:(items[i].step||0)+1,lastGrade:payload.grade,lastReviewedAt:now};patch.arshu_items=items;patch.verbiome_review_attempts_v1=[...list(data.verbiome_review_attempts_v1),attempt];result={attempt};
      } else if(action==='production') {
        const key=payload.article?'arshu_article_attempts':'arshu_attempts',a=clone(payload.attempt||{});
        if(!text(a.answer).trim())throw Error('请先完成回答');a.id=a.id||crypto.randomUUID();a.at=a.at||Date.now();
        if(a.learningItemId&&!items.some(r=>r.id===a.learningItemId))throw Error('关联学习项已被移除');
        patch[key]=[a,...list(data[key])];result={id:a.id};
      } else if(action==='article_capture') {
        const input=clone(payload.article||{});if(!text(input.source)||!Array.isArray(input.paragraphs)||input.paragraphs.some(p=>!p||typeof p.text!=='string'))throw Error('文章内容格式无效');
        const all=clone(list(data.arshu_articles)),at=all.findIndex(a=>a.source===input.source),old=at>=0?all[at]:null,byText=new Map();
        for(const p of old?.paragraphs||[])byText.set(p.text,[...(byText.get(p.text)||[]),p.id]);
        const paragraphs=input.paragraphs.map(p=>({...p,id:byText.get(p.text)?.shift()||crypto.randomUUID()}));const focused=old?.paragraphs?.[old.progress?.paragraph||0]?.text,nextFocus=focused?paragraphs.findIndex(p=>p.text===focused):-1;
        const article={...input,paragraphs,id:old?.id||crypto.randomUUID(),createdAt:old?.createdAt||Date.now(),updatedAt:Date.now(),progress:{...(old?.progress||{}),paragraph:nextFocus>=0?nextFocus:0},studyNotes:old?.studyNotes||{},studyCues:old?.studyCues||{},articleSummary:old?.articleSummary||'',annotations:Array.isArray(old?.annotations)?old.annotations:[],articleMap:old?.articleMap||null,articleMapDraft:old?.articleMapDraft||null,kind:'article'};
        if(at>=0)all[at]=article;else all.unshift(article);patch.arshu_articles=all;result={article};
      } else if(action==='article_update') {
        const all=clone(list(data.arshu_articles)),at=all.findIndex(a=>a.id===payload.id);if(at<0)throw Error('文章已从本地移除');
        if(hash(JSON.stringify(all[at]))!==payload.expectedHash)throw Error('文章已更新，请重试');
        const input=clone(payload.article||{});if(input.id!==payload.id||!Array.isArray(input.paragraphs))throw Error('文章修改格式无效');
        all[at]={...input,updatedAt:Date.now()};patch.arshu_articles=all;result={article:all[at]};
      } else if(action!=='sync') throw Error('未知学习操作');
      const combined={...data,...patch},changed=digest(combined);
      if(Object.keys(patch).length||!data[KEY]||data[KEY].sourceDigest!==changed){
        patch[KEY]=build(combined);patch.verbiome_relation_migration_v1={schemaVersion:1,status:'ready',sourceDigest:changed,updatedAt:Date.now(),firstMigratedAt:data.verbiome_relation_migration_v1?.firstMigratedAt||Date.now(),compatibility:'legacy_records_retained'};
        await chrome.storage.local.set(patch);
      }
      return {...result,graph:patch[KEY]||data[KEY]};
    };
    const restoresDictionaries=action==='restore'&&['arshu_dictionary_packs_v2','arshu_user_dictionaries_v1'].some(k=>Object.hasOwn(payload.patch||{},k));
    const job=queue.catch(()=>{}).then(()=>restoresDictionaries?VerbiomeLearningContext.withDictionaryLock(run):run());
    queue=job;return job;
  }
  globalThis.VerbiomeLanguage={KEY,SOURCE_KEYS,norm,hash,digest,build,validateGraph,matches,sameOccurrence,senseKey,execute};
  globalThis.VerbiomeAssets={command:async(action,payload={})=>{const r=await chrome.runtime.sendMessage({type:'VERBIOME_ASSET_COMMAND',action,payload});if(!r?.ok)throw Error(r?.error||'学习数据服务未响应，请重新加载扩展');return r.data;}};
})();
