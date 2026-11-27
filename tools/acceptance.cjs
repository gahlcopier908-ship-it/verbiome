/* Run offline extension smoke in a fresh profile; never use a personal Chrome profile. */
const fs=require('fs'),path=require('path'),os=require('os'),{spawnSync}=require('child_process');
const root=path.resolve(__dirname,'..');
let playwright;
try{playwright=require('playwright');}catch{console.error('缺少锁定依赖。请先在工程目录运行 npm ci --ignore-scripts，再运行 npm run acceptance。');process.exit(2);}
if(process.argv.includes('--install-browser')){
 const installed=spawnSync(process.execPath,[require.resolve('playwright/cli'),'install','chromium'],{cwd:root,stdio:'inherit'});
 if(installed.status!==0){console.error('Chromium安装未完成；没有运行扩展验收。');process.exit(installed.status||2);}
}
const executable=process.env.VERBIOME_CHROMIUM_PATH||playwright.chromium.executablePath();
const report={version:JSON.parse(fs.readFileSync(path.join(root,'manifest.json'))).version,at:new Date().toISOString(),platform:os.platform(),architecture:os.arch(),node:process.version,browserAvailable:fs.existsSync(executable),personalProfileUsed:false};
const out=path.resolve(process.env.VERBIOME_TEST_OUTPUT||path.join(root,'test-results'));fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'acceptance-environment.json'),JSON.stringify(report,null,2));
const flags=process.argv.includes('--headless')?['--headless']:[];
const run=spawnSync(process.execPath,[path.join(__dirname,'browser-smoke.cjs'),...flags],{cwd:root,stdio:'inherit',env:process.env});
console.log('结果：'+path.join(out,'browser','smoke-results.json'));
process.exit(run.status??2);
