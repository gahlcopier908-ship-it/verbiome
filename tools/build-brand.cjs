/* Faithful size exports and SVG viewports around supplied raster sources; no redrawing. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),sharp=require('sharp');
const P=path.resolve(__dirname,'..'),B=path.join(P,'icons','brand');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const originals={wordmark:fs.readFileSync(path.join(B,'wordmark-original.png')),symbol:fs.readFileSync(path.join(B,'symbol-original.png'))};
 const origins=JSON.parse(fs.readFileSync(path.join(P,'tests','fixtures','brand-origin-v1041.json')));
 for(const [key,bytes] of Object.entries(originals)){
  if(digest(bytes)!==origins[key].sha256)throw Error('Supplied brand source has changed: '+key);
  const meta=await sharp(bytes).metadata();if(meta.width!==1254||meta.height!==1254)throw Error('Unexpected brand master dimensions');
 }
 const files={};
 for(const size of [16,32,48,128,256,512,1024]){
  const target=path.join(P,'icons',`icon-${size}.png`);
  await sharp(originals.symbol).resize(size,size,{fit:'contain',kernel:'lanczos3'}).png({compressionLevel:9,adaptiveFiltering:true}).toFile(target);
  files[`icons/icon-${size}.png`]={width:size,height:size,sha256:digest(fs.readFileSync(target))};
 }
 for(const [name,key,viewBox] of [['wordmark.svg','wordmark','64 443 1130 342'],['mark.svg','symbol','0 0 1254 1254']]){
  // A viewport removes unused canvas from layout. The image bytes are preserved verbatim.
  // These SVG containers hold raster data and are not claimed to be vector originals.
  const content=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><image x="0" y="0" width="1254" height="1254" href="data:image/png;base64,${originals[key].toString('base64')}"/></svg>\n`;
  const target=path.join(P,'icons',name);fs.writeFileSync(target,content);files[`icons/${name}`]={sha256:digest(Buffer.from(content)),format:'SVG container with supplied raster master'};
 }
 fs.writeFileSync(path.join(B,'ASSET_MANIFEST.json'),JSON.stringify({product:'Verbiome',descriptor:'A Personal Language Learning Environment.',sources:origins,transforms:'PNG: proportional size export only. SVG: unchanged raster source inside viewport. Original white backgrounds retained.',files},null,2)+'\n');
 console.log(JSON.stringify({brand:'Verbiome',originalsPreserved:true,exports:Object.keys(files).length}));
})().catch(error=>{console.error(error.message);process.exitCode=1;});
