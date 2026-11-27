"""Evaluate captured real translations. Never generate fake model outputs or auto-certify semantic accuracy."""
from pathlib import Path
import argparse, json

def read_jsonl(path):
    return [json.loads(line) for line in Path(path).read_text().splitlines() if line.strip()]

def align(samples, outputs):
    ids = [r['id'] for r in samples]
    if len(ids) != len(set(ids)):
        raise ValueError('duplicate sample IDs')
    mapped = {}
    for row in outputs:
        if row['id'] in mapped or row['id'] not in ids:
            raise ValueError('duplicate or unknown output ID')
        if not isinstance(row.get('translation'), str) or not row['translation'].strip():
            raise ValueError('empty translation')
        if not row.get('engine') or not row.get('model') or not row.get('captured_at'):
            raise ValueError('engine, model/version, captured_at are required')
        mapped[row['id']] = row
    return [(r, mapped[r['id']]) for r in samples if r['id'] in mapped], [i for i in ids if i not in mapped]

def evaluate(samples, outputs, metric, model_name=None):
    paired, missing = align(samples, outputs)
    result = {'status': 'PARTIAL' if missing else 'CAPTURED', 'semantic_acceptance': 'PENDING_HUMAN_REVIEW',
              'total_samples': len(samples), 'captured': len(paired), 'missing_ids': missing, 'metric': metric,
              'model': model_name, 'scores': []}
    if not paired:
        result['status'] = 'NOT_RUN'; return result
    if metric == 'comet':
        from comet import download_model, load_from_checkpoint
        if not model_name:
            raise ValueError('explicit COMET model required; check that model license before downloading')
        model = load_from_checkpoint(download_model(model_name))
        data = [{'src': s['source'], 'mt': o['translation'], 'ref': s['reference']} for s, o in paired]
        prediction = model.predict(data, batch_size=2, gpus=0)
        result['scores'] = [{'id': s['id'], 'score': float(score)} for (s, _), score in zip(paired, prediction.scores)]
    elif metric == 'sacrebleu':
        import sacrebleu
        for direction in ('en-zh', 'zh-en'):
            rows = [(s, o) for s, o in paired if s['direction'] == direction]
            if not rows:
                continue
            hyps = [o['translation'] for s, o in rows]; refs = [[s['reference'] for s, o in rows]]
            from sacrebleu.metrics import BLEU, CHRF
            bleu = BLEU(tokenize='zh' if direction == 'en-zh' else '13a'); chrf = CHRF(word_order=2)
            result['scores'].append({'direction': direction, 'count': len(rows), 'BLEU': bleu.corpus_score(hyps, refs).score,
                                     'chrF++': chrf.corpus_score(hyps, refs).score,
                                     'BLEU_signature': str(bleu.get_signature()), 'chrF_signature': str(chrf.get_signature()),
                                     'version': sacrebleu.__version__})
    return result

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--samples', default='quality/translation-samples.jsonl')
    p.add_argument('--outputs', required=True)
    p.add_argument('--metric', choices=['capture', 'comet', 'sacrebleu'], default='capture')
    p.add_argument('--model'); p.add_argument('--report', default='test-results/translation-quality.json')
    a = p.parse_args(); result = evaluate(read_jsonl(a.samples), read_jsonl(a.outputs), a.metric, a.model)
    path = Path(a.report); path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(result, ensure_ascii=False, indent=2))
    print(json.dumps({'status': result['status'], 'captured': result['captured'], 'total': result['total_samples'],
                      'semantic_acceptance': result['semantic_acceptance']}))

if __name__ == '__main__':
    main()
