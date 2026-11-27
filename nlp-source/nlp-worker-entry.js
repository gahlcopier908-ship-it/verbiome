const { analyze } = require('./nlp-core');
self.onmessage = ({ data }) => {
  const { id, text } = data || {};
  try { self.postMessage({ id, ok: true, data: analyze(text) }); }
  catch (e) { self.postMessage({ id, ok: false, error: String(e.message || e) }); }
};
