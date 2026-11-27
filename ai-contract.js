/* Versioned contract for the exact text sent to the provider. No secret in cache keys. */
(() => {
  'use strict';
  const VERSION='2026-10-13.1';
  const roles=new Set(['main_clause','subordinate_clause','relative_clause','participial_phrase','prepositional_phrase','connector','other']);
  const limit=kind=>['article_map','article_outline'].includes(kind)?5600:1600;
  const effective=(kind,s)=>({text:String(s?.text||'').slice(0,limit(kind)),context:String(s?.context||'').slice(0,2200),learningContext:s?._learningContext||null});
  async function sha(value){const bytes=new TextEncoder().encode(JSON.stringify(value));return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');}
  async function signature(kind,selection,cfg){
    const s=effective(kind,selection),chinese=/[\u3400-\u9fff]/.test(s.text)&&(s.text.match(/[\u3400-\u9fff]/g)||[]).length>=(s.text.match(/[A-Za-z]/g)||[]).length;
    const targetLanguage=chinese?'en':'zh',contentHash=await sha(s),providerFingerprint=await sha(cfg.endpoint),settingsHash=await sha({endpoint:cfg.endpoint,model:cfg.model,stream:false,jsonMode:cfg.jsonMode||'auto',outputTokens:8192,policy:'byok-explicit-v1'});
    const provenance={contractVersion:1,schemaVersion:1,promptVersion:VERSION,kind,model:cfg.model,targetLanguage,contentHash,providerFingerprint,settingsHash,learningContext:s.learningContext};
    return {key:await sha(provenance),provenance};
  }
  function validate(data,kind,selection){
    if(!data||typeof data!=='object'||Array.isArray(data)||typeof data.translation!=='string'||!data.translation.trim())throw Error('模型输出缺少有效 translation，未保存分析');
    const out={...data},warnings=[];const s=effective(kind,selection);
    if(kind==='syntax') {
      out.segments=(Array.isArray(data.segments)?data.segments:[]).filter(x=>x&&typeof x.text==='string'&&x.text.trim()&&roles.has(x.role)&&s.text.includes(x.text));
      if(out.segments.length!==(data.segments||[]).length)warnings.push('原文外的句法引文或未知角色已丢弃');
      if(!out.segments.length)warnings.push('没有可验证的句法片段，保留译文及本地分析');
    }
    if(kind==='article_map') {
      const paragraphs=new Map();for(const m of s.text.matchAll(/\[\[([^\]\n]+)\]\]\s*([\s\S]*?)(?=\[\[|$)/g))paragraphs.set(m[1],m[2]);
      out.relationships=(data.relationships||[]).filter(x=>x&&typeof x.quote==='string'&&x.quote.trim()&&paragraphs.get(x.paragraphId)?.includes(x.quote));
      if(out.relationships.length!==(data.relationships||[]).length)warnings.push('无法在本批原文验证的篇章引文已丢弃');
    }
    if(Array.isArray(out.learning_phrases))out.learning_phrases=out.learning_phrases.map(x=>{
      const actual=s.text.includes(x.text)||s.context.includes(x.text);
      if(x.origin==='source_text'&&!actual)warnings.push('原文外的表达已改标为 AI 建议');
      return {...x,origin:x.origin==='source_text'&&actual?'source_text':'ai_suggested'};
    });
    out._contractWarnings=warnings;return out;
  }
  globalThis.VerbiomeAIContract={VERSION,effective,signature,validate};
})();
