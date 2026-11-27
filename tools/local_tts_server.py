"""Optional Kokoro loopback adapter. Python 3.10-3.13; model weights are not bundled."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse, hmac, io, json, os, re, secrets, threading, wave

class KokoroEngine:
    def __init__(self):
        from kokoro import KPipeline
        self.pipelines = {"a": KPipeline(lang_code="a"), "b": KPipeline(lang_code="b")}
        for lang, voice in (("a", "af_heart"), ("b", "bf_emma")):
            for _ in self.pipelines[lang]("Ready.", voice=voice):
                pass
        self.ready = True
        self.lock = threading.Lock()

    def synthesize(self, text, voice, rate):
        if not re.fullmatch(r"[ab][fm]_[a-z0-9_]+", voice):
            raise ValueError("Only installed American/British English voices are supported")
        with self.lock:
            # Model tensors stay in the optional local process, never in the extension.
            outputs = [audio for _, _, audio in self.pipelines[voice[0]](text, voice=voice, speed=rate)]
            import numpy as np
            arrays = [a.detach().cpu().numpy() if hasattr(a, "detach") else np.asarray(a) for a in outputs]
            if not arrays:
                raise ValueError("No audio generated")
            samples = np.concatenate(arrays)
            pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes()
        out = io.BytesIO()
        with wave.open(out, "wb") as f:
            f.setnchannels(1); f.setsampwidth(2); f.setframerate(24000); f.writeframes(pcm)
        return out.getvalue()

def handler(engine, token, extension_id):
    expected_origin = "chrome-extension://" + extension_id
    capacity = threading.BoundedSemaphore(2)
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass  # Never log user text, tokens or authorization headers.

        def allowed(self, *, auth=True):
            host = self.headers.get("Host", "").split(":")[0]
            if host not in ("127.0.0.1", "localhost"):
                return False
            origin = self.headers.get("Origin")
            if origin and origin != expected_origin:
                return False
            return not auth or hmac.compare_digest(self.headers.get("Authorization", ""), "Bearer " + token)

        def respond(self, code, body, mime="application/json"):
            if not isinstance(body, bytes):
                body = json.dumps(body).encode()
            self.send_response(code)
            if self.headers.get("Origin") == expected_origin:
                self.send_header("Access-Control-Allow-Origin", expected_origin)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            try:
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError):
                pass

        def do_OPTIONS(self):
            if not self.allowed(auth=False):
                self.respond(403, {"error": "origin denied"}); return
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", expected_origin)
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
            self.end_headers()

        def do_GET(self):
            if not self.allowed():
                self.respond(401, {"error": "pairing required"}); return
            if self.path != "/health":
                self.respond(404, {"error": "unknown path"}); return
            self.respond(200, {"protocol": "verbiome.local-tts.v1", "engine": "kokoro", "ready": engine.ready})

        def do_POST(self):
            if not self.allowed():
                self.respond(401, {"error": "pairing required"}); return
            if self.path != "/synthesize":
                self.respond(404, {"error": "unknown path"}); return
            try:
                size = int(self.headers.get("Content-Length", "0"))
                if size <= 0 or size > 16000:
                    raise ValueError("invalid request length")
                data = json.loads(self.rfile.read(size))
                text = data.get("text", "")
                if not isinstance(text, str) or not text.strip() or len(text) > 1600:
                    raise ValueError("invalid text")
                rate = float(data.get("rate", 1))
                if not .5 <= rate <= 2:
                    raise ValueError("invalid rate")
                voice = data.get("voice", "af_heart")
                if not isinstance(voice, str) or not re.fullmatch(r"[ab][fm]_[a-z0-9_]+", voice):
                    raise ValueError("unsupported voice")
                if re.search(r"[\u3400-\u9fff]", text):
                    raise ValueError("this adapter supports English text only")
                if not capacity.acquire(blocking=False):
                    self.respond(429, {"error": "local model busy"}); return
                try:
                    audio = engine.synthesize(text, voice, rate)
                finally:
                    capacity.release()
                if len(audio) > 12 * 1024 * 1024:
                    raise ValueError("audio too large")
                self.respond(200, audio, "audio/wav")
            except (ValueError, TypeError, KeyError):
                self.respond(400, {"error": "invalid text, voice or rate"})
            except Exception:
                self.respond(503, {"error": "local model unavailable"})
    return Handler

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--extension-id", required=True, help="ID shown in chrome://extensions")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--token-file", type=Path, default=Path.home() / ".verbiome-local-tts-token")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-p]{32}", args.extension_id):
        parser.error("extension ID must be 32 letters a-p")
    if args.token_file.exists():
        token = args.token_file.read_text().strip()
    else:
        token = secrets.token_urlsafe(32)
        args.token_file.write_text(token + "\n"); os.chmod(args.token_file, 0o600)
    print("Preparing Kokoro; first use may download model/tokenizer dependencies. Use HF_HUB_OFFLINE=1 after caching.", flush=True)
    engine = KokoroEngine()
    server = ThreadingHTTPServer(("127.0.0.1", args.port), handler(engine, token, args.extension_id))
    print("Ready: http://127.0.0.1:" + str(args.port), flush=True)
    print("Pairing token is in " + str(args.token_file) + "; paste it into the extension's local voice settings.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
