// Node 24 exposes native Web Locks. Node 22 uses this explicit test-only scheduler.
// Neither mode constitutes a Chrome cross-process verification.
let tail=Promise.resolve();
const locks=globalThis.navigator?.locks||{request:(name,options,task)=>{const job=tail.catch(()=>{}).then(()=>task({name,mode:options.mode}));tail=job;return job;}};
module.exports={locks,native:Boolean(globalThis.navigator?.locks)};
