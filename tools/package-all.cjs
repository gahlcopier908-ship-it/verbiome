const path=require('path'),{spawnSync}=require('child_process');
for(const name of ['package_release.py','package_webstore.py','package_brand.py','package_handoff.py']){
 const result=spawnSync(process.execPath,[path.join(__dirname,'run-python.cjs'),path.join(__dirname,name)],{stdio:'inherit'});
 if(result.status!==0)process.exit(result.status||1);
}
