/* Offline NLP engine. Actual winkNLP model + Compromise are bundled at build time. */
const winkNLP = require('wink-nlp');
const webModel = require('wink-eng-lite-web-model');
const compromise = require('compromise');
const wink = winkNLP(webModel);
const its = wink.its;

function locate(source, value, from = 0) {
  const at = source.indexOf(value, from);
  return at < 0 ? null : { start: at, end: at + value.length };
}

function analyzeSentence(text, start) {
  const doc = wink.readDoc(text);
  const values = doc.tokens().out();
  const pos = doc.tokens().out(its.pos);
  const lemmas = doc.tokens().out(its.lemma);
  let cursor = 0;
  const tokens = values.map((value, i) => {
    const span = locate(text, value, cursor);
    if (span) cursor = span.end;
    return { text: value, pos: pos[i], lemma: lemmas[i],
      start: span ? start + span.start : null, end: span ? start + span.end : null };
  });
  const cdoc = compromise(text);
  const phrases = [];
  for (const [type, selection] of [['名词短语', cdoc.nouns()], ['动词短语', cdoc.verbs()]]) {
    let scan = 0;
    for (const raw of selection.out('array')) {
      const value = raw.trim().replace(/^[,;:.!?\s]+|[,;:.!?\s]+$/g, '')
        .replace(type === '名词短语' ? /^(?:and|or|but)\s+/i : /^$/, '');
      if (!value || value.split(/\s+/).length > 10) continue;
      const span = locate(text, value, scan) || locate(text, value);
      if (!span) continue; // Never highlight a phrase absent from the original.
      const members = tokens.filter(t => t.start !== null && t.start >= start + span.start && t.end <= start + span.end);
      if (type === '名词短语' && !members.some(t => t.pos === 'NOUN' || t.pos === 'PROPN')) continue;
      if (type === '动词短语' && members.filter(t => t.pos === 'VERB').length !== 1) continue;
      scan = span.end;
      phrases.push({ type, text: value, start: start + span.start, end: start + span.end });
    }
  }
  return { text, start, end: start + text.length, tokens, phrases };
}

function analyze(text) {
  if (typeof text !== 'string' || text.length > 30000) throw Error('段落超过 30,000 字符，请拆分文章后重试');
  const doc = wink.readDoc(text);
  let cursor = 0;
  const sentences = [];
  for (const value of doc.sentences().out()) {
    const span = locate(text, value, cursor);
    if (!span) continue;
    cursor = span.end;
    sentences.push(analyzeSentence(value, span.start));
  }
  return { engines: 'wink-nlp 2.4.0 + wink-eng-lite-web-model 1.8.1 + compromise 14.18.0', sentences };
}

module.exports = { analyze };
