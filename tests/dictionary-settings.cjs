const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert'),{JSDOM}=require('jsdom');
const {setupWindow,wait,P}=require('./functional.cjs');
const checks=[];
function settings(db,hub){
 const d=new JSDOM('<!doctype html><body><button data-learning-context>学习语境与词典</button>',{url:'https://extension.test/',runScripts:'outside-only'}),w=d.window;
 setupWindow(w,db,hub);delete w.ArshuLocalDictionary;
 w.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(P,String(url).replace('https://extension.test/','')),'utf8'))});
 for(const file of ['learning-context.js','local-dictionary.js','ui-components.js','learning-context-settings.js'])new vm.Script(fs.readFileSync(path.join(P,file),'utf8'),{filename:file}).runInContext(d.getInternalVMContext());
 return {w,dict:vm.runInContext('ArshuLocalDictionary',d.getInternalVMContext()),close:()=>w.close()};
}
async function test(name,fn){try{await fn();checks.push({name,result:'PASS'});console.log('PASS',name);}catch(error){checks.push({name,result:'FAIL',error:error.stack});console.error('FAIL',name,error.message);}}
(async()=>{
 for(const field of ['enabled','domain'])await test('Settings '+field+' edit preserves the other field changed in another page',async()=>{
  const db={},hub=[],a=settings(db,hub),b=settings(db,hub);
  try{
   const pack=await a.dict.importFile({name:'team.json',size:34,text:async()=>'{"entries":{"lead":"销售线索"}}'},{domain:'marketing'});
   a.w.document.querySelector('[data-learning-context]').click();await wait(12);
   const row=a.w.document.querySelector('.dictionary-entry');assert(row);
   if(field==='enabled'){
    await b.dict.setOptions(pack.id,{domain:'technology'});
    const checkbox=row.querySelector('input[type=checkbox]');checkbox.checked=false;checkbox.dispatchEvent(new a.w.Event('change'));
   }else{
    await b.dict.setOptions(pack.id,{enabled:false});
    const select=row.querySelector('select');select.value='education';select.dispatchEvent(new a.w.Event('change'));
   }
   await wait(12);
   const stored=db.arshu_dictionary_packs_v2.find(p=>p.id===pack.id);
   assert.equal(stored.domain,field==='enabled'?'technology':'education');assert.equal(stored.enabled,false);
   assert.equal(row.querySelector('select').value,stored.domain);assert.equal(row.querySelector('input[type=checkbox]').checked,stored.enabled);
  }finally{a.close();b.close();}
 });
 const out=path.resolve(process.env.VERBIOME_TEST_OUTPUT||path.join(P,'test-results'));fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'dictionary-settings-results.json'),JSON.stringify({environment:'Two JSDOM extension pages, production dictionary/settings/UI source, shared simulated Chrome storage and native Node Web Locks; no Chrome process claim',checks},null,2));
 process.exitCode=checks.some(c=>c.result==='FAIL')?1:0;
})();
