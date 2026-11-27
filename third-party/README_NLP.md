# Offline NLP provenance (V1.0.22)

The runtime file `nlp-worker.js` is a local esbuild bundle of these official npm releases. It includes both engines and the English web model, with no runtime network download. The original model JSON assets are copied into `wink-model-source/` for audit; the worker uses the embedded copies produced by the bundle build.

| Package | Version | Runtime purpose | License |
| --- | --- | --- | --- |
| compromise | 14.18.0 | noun and verb phrase candidates | MIT |
| wink-nlp | 2.4.0 | tokenization, sentence boundary, POS, lemma | MIT |
| wink-eng-lite-web-model | 1.8.1 | English browser model for winkNLP | MIT |
| efrt | 2.9.0 | Compromise dependency | MIT |
| grad-school | 0.0.9 | Compromise dependency | MIT |
| suffix-thumb | 6.0.0 | Compromise dependency | MIT |

All corresponding license texts are stored beside this file. Source entry points and pinned build inputs are in `nlp-source/`. From that directory, run `npm install` and `npm run build` to reproduce the worker. The extension itself does not use npm at runtime.

The English model release contains `eng-core-web-model.json` (~2.9 MB), `eng-pos-model.json`, `eng-sbd-model.json`, plus NER, sentiment, negation and custom entity metadata. The bundle includes the package's model loading code and data. The NLP worker uses only the POS, lemma, boundary and token output required here; other data is shipped because the official model loads it as a unit.

This is basic statistical/rule-based local analysis. Compromise phrase selections are candidates and may be inaccurate; this package does not claim dependency parsing or reliable complex-clause interpretation. The separate Fire Volcano AI `syntax` request remains optional and unchanged.
