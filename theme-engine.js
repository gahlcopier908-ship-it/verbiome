/* Verbiome appearance v1. Shared across extension pages and the isolated web card.
 * Legacy storage and provider credentials are deliberately untouched. */
(() => {
  'use strict';
  const KEY = 'verbiome_preferences_v1';
  const page = document.currentScript?.hasAttribute('data-verbiome-page');
  const defaults = { version: 1, themeMode: 'system', accent: 'ocean', fontScale: 'standard', material: 'glass' };
  const palettes = {
    forest: { light: ['#12766A','#10685D','#E7F3EE'], dark: ['#76C9B6','#95DDCA','#253E36'] },
    ocean: { light: ['#286DB7','#225C9A','#EAF2FA'], dark: ['#8DBBF3','#AFD0F8','#24374D'] },
    iris: { light: ['#7557B6','#604398','#F1EDF8'], dark: ['#C0ADF0','#D5C7F9','#39304D'] },
    amber: { light: ['#91601C','#795017','#FBF1E2'], dark: ['#E5BB78','#F1D1A0','#433725'] }
  };
  const surfaces = {
    light: { canvas:'#F5F5F7', surface:'#FFFFFF', subtle:'#F0F1F3', text:'#1D1D1F', secondary:'#535860', muted:'#656C74', border:'#DDE0E4', note:'#FFF0BD', shadow:'0 10px 35px rgba(20,45,35,.07)', onAccent:'#FFFFFF' },
    dark: { canvas:'#161719', surface:'#222426', subtle:'#2D3033', text:'#F1F2F4', secondary:'#BFC4CB', muted:'#A5ABB3', border:'#3D4248', note:'#51452A', shadow:'0 10px 35px rgba(0,0,0,.25)', onAccent:'#161719' }
  };
  const media = matchMedia('(prefers-color-scheme: dark)');
  const subscribers = new Set(), targets = new Set();
  let preference = {...defaults},writeQueue=Promise.resolve();
  const clean = v => ({
    version: 1,
    themeMode: ['system','light','dark'].includes(v?.themeMode) ? v.themeMode : 'system',
    accent: Object.hasOwn(palettes,v?.accent) ? v.accent : 'ocean',
    fontScale: ['compact','standard','large'].includes(v?.fontScale) ? v.fontScale : 'standard',
    material: ['glass','solid'].includes(v?.material) ? v.material : 'glass'
  });
  const resolved = () => preference.themeMode === 'system' ? (media.matches ? 'dark' : 'light') : preference.themeMode;
  function apply(target) {
    const theme = resolved(), s = surfaces[theme], a = palettes[preference.accent][theme];
    target.dataset.theme = theme;
    target.dataset.accent = preference.accent;
    target.dataset.fontScale = preference.fontScale;
    target.dataset.material=preference.material;
    const solid=preference.material==='solid'||matchMedia('(prefers-reduced-transparency: reduce)').matches;
    target.style.setProperty('--glass',solid?s.surface:(theme==='dark'?'rgba(34,36,40,.86)':'rgba(250,250,252,.78)'));
    target.style.setProperty('--glass-filter',solid?'none':'blur(28px) saturate(150%)');
    target.style.setProperty('--glass-edge',theme==='dark'?'rgba(255,255,255,.10)':'rgba(255,255,255,.72)');
    target.style.setProperty('--glass-shadow',solid?'none':(theme==='dark'?'inset 0 1px 0 #ffffff10,0 5px 20px #0003':'inset 0 1px 0 #fff,0 5px 20px #27364a0c')); 
    target.style.setProperty('--glass-tint',solid?'linear-gradient(transparent,transparent)':(theme==='dark'?'linear-gradient(145deg,rgba(255,255,255,.07),rgba(255,255,255,0) 58%)':'linear-gradient(145deg,rgba(255,255,255,.55),rgba(255,255,255,.08) 58%)'));
    target.style.setProperty('--reading-surface',s.surface);
    target.style.setProperty('--control-fill',theme==='dark'?'rgba(255,255,255,.07)':'rgba(35,40,50,.055)');
    target.style.setProperty('--control-hover',theme==='dark'?'rgba(255,255,255,.13)':'rgba(35,40,50,.09)');
    target.style.setProperty('--overlay-shadow',theme==='dark'?'0 24px 80px rgba(0,0,0,.5),0 3px 12px rgba(0,0,0,.25)':'0 24px 80px rgba(25,31,42,.18),0 3px 12px rgba(25,31,42,.06)');
    const tokens = { 'bg-canvas':s.canvas,'bg-surface':s.surface,'bg-subtle':s.subtle,'text-primary':s.text,'text-secondary':s.secondary,'text-muted':s.muted,'border':s.border,'accent':a[0],'accent-hover':a[1],'accent-subtle':a[2],'on-accent':s.onAccent,'focus-ring':a[0],'note-bg':s.note,'shadow':s.shadow,'brand-ink':theme==='dark'?'#DCEBFF':'#0A1931','brand-surface':theme==='dark'?'#203346':'#EDF5FC','brand-navy':'#0A1931','brand-blue':'#008BFF','brand-mint':'#35F0BD','font-scale':{compact:'.94',standard:'1',large:'1.14'}[preference.fontScale] };
    for (const [key,value] of Object.entries(tokens)) target.style.setProperty('--'+key,value);
    target.style.colorScheme = theme;
  }
  function broadcast() {
    for (const target of targets) apply(target);
    if (page) { try { localStorage.setItem(KEY,JSON.stringify(preference)); } catch {} }
    for (const fn of subscribers) fn({...preference},resolved());
  }
  if (page) {
    try { preference=clean(JSON.parse(localStorage.getItem(KEY))); } catch {}
    targets.add(document.documentElement);
    apply(document.documentElement);
  }
  const ready = (async () => {
    try { const data=await chrome.storage.local.get(KEY); preference=clean(data[KEY]); broadcast(); }
    catch { /* A temporary storage error must not block basic reading. */ }
    return {...preference};
  })();
  chrome.storage.onChanged.addListener((changes,area) => {
    if (area==='local' && changes[KEY]) { preference=clean(changes[KEY].newValue); broadcast(); }
  });
  media.addEventListener('change',() => { if (preference.themeMode==='system') broadcast(); });
  matchMedia('(prefers-reduced-transparency: reduce)').addEventListener('change',broadcast);
  window.VerbiomeTheme = {
    ready, key:KEY,
    get:() => ({...preference}),
    resolved,
    normalize:clean,
    bind(target) { targets.add(target); apply(target); return () => targets.delete(target); },
    subscribe(fn) { subscribers.add(fn); fn({...preference},resolved()); return () => subscribers.delete(fn); },
    set(patch) {
      const job=writeQueue.catch(()=>{}).then(async()=>{
        await ready;
        const next=clean({...preference,...patch});
        await chrome.storage.local.set({[KEY]:next});
        preference=next;
        broadcast();
        return {...next};
      });
      writeQueue=job;
      return job;
    }
  };
})();
