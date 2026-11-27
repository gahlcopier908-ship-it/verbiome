"""Real loopback transport with a synthetic wave; no model, acoustic or translation-quality claim."""
from pathlib import Path
import importlib.util, io, json, threading, unittest, urllib.request, urllib.error, wave

P = Path(__file__).resolve().parents[1]
def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, P / filename)
    obj = importlib.util.module_from_spec(spec); spec.loader.exec_module(obj); return obj
tts = module('local_tts', 'tools/local_tts_server.py')
quality = module('quality', 'tools/translation_quality.py')

class StubEngine:
    ready = True
    calls = []
    def synthesize(self, text, voice, rate):
        self.calls.append((text, voice, rate))
        b = io.BytesIO()
        with wave.open(b, 'wb') as f:
            f.setnchannels(1); f.setsampwidth(2); f.setframerate(24000); f.writeframes(b'\0\0' * 100)
        return b.getvalue()

class Checks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = StubEngine(); cls.token = 'fixture-pairing-token-not-real-0123456789'
        cls.server = tts.ThreadingHTTPServer(('127.0.0.1', 0), tts.handler(cls.engine, cls.token, 'a' * 32))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True); cls.thread.start()
        cls.url = 'http://127.0.0.1:' + str(cls.server.server_port)
    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown(); cls.server.server_close(); cls.thread.join(timeout=2)
    def request(self, path, payload=None, token=None, origin=None, host=None):
        headers = {'Authorization': 'Bearer ' + (token if token is not None else self.token)}
        if origin: headers['Origin'] = origin
        if host: headers['Host'] = host
        body = None
        if payload is not None: body = json.dumps(payload).encode(); headers['Content-Type'] = 'application/json'
        req = urllib.request.Request(self.url + path, body, headers)
        try:
            with urllib.request.urlopen(req, timeout=3) as r: return r.status, r.headers, r.read()
        except urllib.error.HTTPError as e: return e.code, e.headers, e.read()

    def test_health_protocol_real_loopback(self):
        status, _, body = self.request('/health'); self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)['protocol'], 'verbiome.local-tts.v1')
    def test_pairing_origin_host_rejection(self):
        for kw in ({'token': 'invalid'}, {'origin': 'https://page.test'}, {'host': 'evil.test'}):
            self.assertEqual(self.request('/health', **kw)[0], 401)
        self.assertEqual(self.request('/health', origin='chrome-extension://' + 'a' * 32)[0], 200)
    def test_wave_response_and_input_validation(self):
        status, headers, body = self.request('/synthesize', {'text': 'Fixture sentence.', 'voice': 'af_heart', 'rate': .8})
        self.assertEqual(status, 200); self.assertEqual(headers['Content-Type'], 'audio/wav')
        with wave.open(io.BytesIO(body)) as f: self.assertEqual(f.getframerate(), 24000)
        for data in ({'text': 'x' * 1601}, {'text': 'hi', 'rate': 3}, {'text': 'hi', 'voice': '../file'}, {'text': '你好'}):
            self.assertEqual(self.request('/synthesize', data)[0], 400)
    def test_unknown_path_no_text_logging(self):
        self.assertEqual(self.request('/unknown')[0], 404)
        self.assertEqual(self.request('/unknown', {'text': 'fixture'})[0], 404)
        source = (P / 'tools/local_tts_server.py').read_text()
        self.assertIn('def log_message(self, *_):\n            pass', source)
    def test_quality_dataset_direction_coverage_and_draft_status(self):
        samples = quality.read_jsonl(P / 'quality/translation-samples.jsonl')
        self.assertEqual(len(samples), 120); self.assertEqual(len({s['id'] for s in samples}), 120)
        self.assertEqual(sum(s['direction'] == 'en-zh' for s in samples), 60)
        self.assertTrue(all(s['review_status'] == 'NOT_RUN' and 'draft' in s['reference_status'] for s in samples))
        self.assertTrue(any('counterexample' in s['category'] for s in samples))
    def test_missing_outputs_never_become_semantic_pass(self):
        samples = quality.read_jsonl(P / 'quality/translation-samples.jsonl')
        r = quality.evaluate(samples, [], 'capture')
        self.assertEqual(r['status'], 'NOT_RUN'); self.assertEqual(r['semantic_acceptance'], 'PENDING_HUMAN_REVIEW')
        output = {'id': samples[0]['id'], 'translation': 'fixture translation, not a real engine', 'engine': 'fixture', 'model': 'fixture', 'captured_at': '2026-10-13T00:00:00Z'}
        r = quality.evaluate(samples, [output], 'capture'); self.assertEqual(r['status'], 'PARTIAL')
        self.assertEqual(r['captured'], 1); self.assertEqual(r['semantic_acceptance'], 'PENDING_HUMAN_REVIEW')
    def test_duplicate_unknown_empty_outputs_rejected(self):
        samples = quality.read_jsonl(P / 'quality/translation-samples.jsonl')
        row = {'id': samples[0]['id'], 'translation': 'fixture', 'engine': 'fixture', 'model': 'fixture', 'captured_at': 'fixture'}
        for outputs in ([row, row], [{**row, 'id': 'unknown'}], [{**row, 'translation': ''}], [{**row, 'model': ''}]):
            with self.assertRaises(ValueError): quality.align(samples, outputs)

if __name__ == '__main__':
    class Recorded(unittest.TextTestResult):
        def __init__(self, *args, **kwargs): super().__init__(*args, **kwargs); self.checks = []
        def addSuccess(self, test): super().addSuccess(test); self.checks.append({'name': test._testMethodName, 'result': 'PASS'})
        def addFailure(self, test, err): super().addFailure(test, err); self.checks.append({'name': test._testMethodName, 'result': 'FAIL'})
        def addError(self, test, err): super().addError(test, err); self.checks.append({'name': test._testMethodName, 'result': 'FAIL'})
    r = unittest.TextTestRunner(verbosity=2, resultclass=Recorded).run(unittest.defaultTestLoader.loadTestsFromTestCase(Checks))
    out = P / 'test-results'; out.mkdir(exist_ok=True)
    (out / 'quality-companion-results.json').write_text(json.dumps({'environment': 'Actual localhost HTTP server with synthetic silent WAV; quality tool contract tests, zero real translated outputs and no model weights', 'checks': r.checks}, indent=2))
    raise SystemExit(0 if r.wasSuccessful() else 1)
