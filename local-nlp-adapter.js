/* Dedicated extension worker keeps model load and article parsing off the UI thread. */
window.ArshuLocalNLP = (() => {
  let worker, serial = 0;
  const pending = new Map();
  function ensure() {
    if (worker) return worker;
    worker = new Worker(chrome.runtime.getURL('nlp-worker.js'));
    worker.onmessage = ({ data }) => {
      const p = pending.get(data.id);
      if (!p) return;
      pending.delete(data.id);
      data.ok ? p.resolve(data.data) : p.reject(Error(data.error));
    };
    worker.onerror = e => {
      for (const p of pending.values()) p.reject(Error('本地 NLP worker 加载失败：' + (e.message || '未知错误')));
      pending.clear(); worker.terminate(); worker = null;
    };
    return worker;
  }
  return {
    analyze(text) {
      return new Promise((resolve, reject) => {
        try { const id = ++serial; pending.set(id, { resolve, reject }); ensure().postMessage({ id, text }); }
        catch (e) { pending.delete(serial); reject(e); }
      });
    }
  };
})();
