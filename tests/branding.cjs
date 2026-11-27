const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert'),sharp=require('sharp');
const {page,fixture,P}=require('./functional.cjs');
const read=name=>fs.readFileSync(path.join(P,name)),hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex'),checks=[];
async function test(name,fn){try{await fn();checks.push({name,result:'PASS'});console.log('PASS',name);}catch(error){checks.push({name,result:'FAIL',error:error.stack});console.error('FAIL',name,error.message);}}
(async()=>{
 await test('Supplied wordmark and symbol bytes match locked original fingerprints; PNG icons match actual declared sizes',async()=>{
  const origins=JSON.parse(read('tests/fixtures/brand-origin-v1041.json'));
  for(const source of Object.values(origins))assert.equal(hash(read(source.file)),source.sha256);
  const asset=JSON.parse(read('icons/brand/ASSET_MANIFEST.json'));
  for(const [name,record]of Object.entries(asset.files)){assert.equal(hash(read(name)),record.sha256);if(name.endsWith('.png')){const meta=await sharp(read(name)).metadata();assert.equal(meta.width,record.width);assert.equal(meta.height,record.height);}}
 });
 await test('Extension identity, description length and toolbar/favicons use packaged brand resources',()=>{
  const manifest=JSON.parse(read('manifest.json'));assert.equal(manifest.name,'Verbiome');assert(manifest.description.startsWith('A Personal Language Learning Environment.'));assert(manifest.description.length<=132);
  for(const file of Object.values(manifest.action.default_icon))assert(fs.existsSync(path.join(P,file)));
  for(const file of ['sidepanel.html','workspace.html','workbook-print.html']){const html=read(file).toString();assert(html.includes('icons/wordmark.svg'));assert(html.includes('icons/icon-32.png'));}
 });
 await test('Active learning interfaces expose supplied wordmark, compact positioning and full descriptor in settings',async()=>{
  for(const name of ['sidepanel.html','workspace.html']){const a=await page(name);try{assert.deepEqual(a.errors,[]);const logo=a.w.document.querySelector('.brand .brand-wordmark');assert(logo);assert.equal(logo.alt,'Verbiome');assert.equal(logo.getAttribute('src'),'icons/wordmark.svg');if(name==='workspace.html')assert(a.w.document.querySelector('.brand-about').textContent.includes('Verbiome — A Personal Language Learning Environment.'));}finally{a.close();}}
 });
 await test('Brand default applies to new users while all existing accent preferences survive loading and backup',async()=>{
  const fresh=await page('workspace.html',fixture());assert.equal(fresh.w.VerbiomeTheme.get().accent,'ocean');fresh.close();
  for(const accent of ['forest','ocean','iris','amber']){const data=fixture();data.verbiome_preferences_v1={accent,themeMode:'dark',fontScale:'large',material:'solid'};const a=await page('workspace.html',data);try{assert.equal(a.w.VerbiomeTheme.get().accent,accent);const b=await a.w.VerbiomeBackup.snapshot();assert.equal(b.verbiome_preferences_v1.accent,accent);assert.equal(b.verbiome_preferences_v1.themeMode,'dark');}finally{a.close();}}
 });
 await test('Protection migration changes only seven expressly branded files and retains all dictionary, NLP and other protected hashes',()=>{
  const old=JSON.parse(read('tests/fixtures/protected-sha256-v1040.json')),current=JSON.parse(read('tests/fixtures/protected-sha256.json')),migration=JSON.parse(read('tests/fixtures/brand-protection-migration-v1041.json'));
  assert.deepEqual(Object.keys(old).sort(),Object.keys(current).sort());const changed=Object.keys(old).filter(k=>old[k]!==current[k]).sort();assert.deepEqual(changed,migration.changed_protected_files.slice().sort());
  for(const [name,value]of Object.entries(current))assert.equal(hash(read(name)),value,name);
 });
 await test('Printable workbook has Verbiome identity without changing legacy storage keys or saved-record reader behavior',()=>{
  const code=read('workbook-print.js').toString();assert(!code.includes('ARSHU READER'));assert(code.includes('A Personal Language Learning Environment.'));assert(code.includes("logo.src='icons/wordmark.svg'"));assert(code.includes("['arshu_items','arshu_notes']"));
  const manifest=JSON.parse(read('manifest.json')),old=JSON.parse(read('tests/fixtures/manifest-v1036.json'));for(const key of ['permissions','optional_host_permissions','web_accessible_resources'])assert.deepEqual(manifest[key],key==='permissions'?old[key].filter(n=>n!=='permissions'):old[key]);
 });
 const out=path.resolve(process.env.VERBIOME_TEST_OUTPUT||path.join(P,'test-results'));fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'branding-results.json'),JSON.stringify({environment:'Original-source fingerprints, real PNG metadata, manifest/assets, production pages and simulated settings/backup. No native Chrome/device/store approval claim.',checks},null,2));process.exitCode=checks.some(c=>c.result==='FAIL')?1:0;
})();
