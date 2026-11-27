/* Audio adapter for the shared player; no downloaded executable code or model in pages. */
(function(g){'use strict';const owner=crypto.randomUUID();let generation=0,audio=null,url='',pending=false,held=false,startCallback=()=>{};
function release(){if(audio){audio.pause();audio.onended=audio.onerror=null;audio.src='';audio=null;}if(url){URL.revokeObjectURL(url);url='';}}
function stop(){generation++;pending=false;held=false;release();void chrome.runtime.sendMessage({type:'VERBIOME_LOCAL_SPEECH',action:'cancel',owner}).catch(()=>{});}
async function play(text,{rate=1,onstart=()=>{},onend=()=>{},onerror=()=>{},paused=false}={}){const id=++generation;release();pending=true;held=paused;startCallback=()=>{if(id===generation)onstart();};try{const r=await chrome.runtime.sendMessage({type:'VERBIOME_LOCAL_SPEECH',action:'synthesize',owner,text,rate});if(id!==generation)return;if(!r?.ok)throw Error(r?.error||'本机语音服务没有返回结果');const raw=atob(r.data.audio),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));url=URL.createObjectURL(new Blob([bytes],{type:r.data.mime}));audio=new Audio(url);audio.onended=()=>{if(id!==generation)return;release();onend();};audio.onerror=()=>{if(id!==generation)return;release();onerror('本机语音音频无法播放');};pending=false;if(!held){await audio.play();if(id===generation)onstart();}}catch(e){if(id!==generation)return;pending=false;release();onerror(e.message||'本机语音播放失败');}}
function pause(){held=true;audio?.pause();return !!audio||pending;}
function resume(){held=false;if(audio)audio.play().then(()=>startCallback()).catch(()=>{});return !!audio||pending;}
g.VerbiomeLocalSpeech={play,stop,pause,resume};
})(globalThis);
