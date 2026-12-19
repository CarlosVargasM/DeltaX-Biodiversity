"""DeltaX's opt-in Google NMT gateway. Never store visitor messages or keys."""
import json
import os
import sqlite3
import mimetypes
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from threading import Lock
from wsgiref.simple_server import make_server

SUPPORTED = frozenset(("es", "qu", "ay", "gn", "pt", "fr", "ht"))
MAX_BATCH_CHARS = 6000
MAX_BODY = 48000
MAX_MONTH = 450000
STATIC = frozenset(("index.html","chat.css","chat-ui.mjs","chat-engine.mjs","carbon-engine.mjs","conversation-controls.mjs","journey-engine.mjs","knowledge-engine.mjs","quick-carbon.mjs","translation-client.mjs","translation-config.json"))
ROOT = Path(__file__).resolve().parent
MONTH_ZONE = ZoneInfo("America/Los_Angeles")

class BudgetExhausted(Exception):
    pass

def period():
    return datetime.now(MONTH_ZONE).strftime("%Y-%m")

class SQLiteLedger:
    def __init__(self, path, limit=MAX_MONTH):
        self.path = str(path)
        self.limit = min(MAX_MONTH, int(limit))
        if self.limit < 1:
            raise ValueError("invalid allowance")
        with sqlite3.connect(self.path, timeout=10) as db:
            db.execute("CREATE TABLE IF NOT EXISTS allowance (month TEXT PRIMARY KEY, used INTEGER NOT NULL)")
    def reserve(self, count):
        with sqlite3.connect(self.path, timeout=10) as db:
            db.execute("BEGIN IMMEDIATE")
            month = period()
            row = db.execute("SELECT used FROM allowance WHERE month = ?", (month,)).fetchone()
            used = row[0] if row else 0
            if used + count > self.limit:
                raise BudgetExhausted()
            db.execute("INSERT INTO allowance(month,used) VALUES(?,?) ON CONFLICT(month) DO UPDATE SET used=excluded.used", (month,used+count))

class FirestoreLedger:
    def __init__(self, project, limit=MAX_MONTH):
        from google.cloud import firestore
        self.client = firestore.Client(project=project)
        self.firestore = firestore
        self.limit = min(MAX_MONTH, int(limit))
        if self.limit < 1:
            raise ValueError("invalid allowance")
    def reserve(self, count):
        ref = self.client.collection("deltax_translation_allowance").document(period())
        @self.firestore.transactional
        def reserve_in_transaction(tx):
            snapshot = ref.get(transaction=tx)
            used = int((snapshot.to_dict() or {}).get("used",0))
            if used + count > self.limit:
                raise BudgetExhausted()
            tx.set(ref, {"used":used+count})
        reserve_in_transaction(self.client.transaction())

class GoogleProvider:
    def __init__(self, project):
        from google.cloud import translate_v3
        self.client = translate_v3.TranslationServiceClient()
        self.parent = "projects/" + project + "/locations/global"
    def __call__(self, texts, source, target):
        response = self.client.translate_text(request={
            "parent":self.parent, "contents":texts, "mime_type":"text/plain",
            "source_language_code":source, "target_language_code":target,
            "model":self.parent+"/models/general/nmt"
        }, retry=None, timeout=12)
        result = [t.translated_text for t in response.translations]
        if len(result) != len(texts):
            raise RuntimeError("invalid translation")
        return result

def validate(body):
    if not isinstance(body, dict) or set(body) != {"source","target","texts"}:
        raise ValueError("invalid payload")
    source,target,texts=body["source"],body["target"],body["texts"]
    if not isinstance(source,str) or not isinstance(target,str) or source not in SUPPORTED or target not in SUPPORTED or source==target or "es" not in (source,target):
        raise ValueError("unsupported language pair")
    if not isinstance(texts,list) or not 1 <= len(texts) <= 15 or not all(isinstance(x,str) and x.strip() for x in texts):
        raise ValueError("invalid texts")
    count=sum(len(x) for x in texts)
    if count>MAX_BATCH_CHARS:
        raise ValueError("batch over limit")
    return source,target,texts,count

def build_application(provider=None, ledger=None, allowed_origins=None):
    origins=set(allowed_origins or ("https://carlosvargasm.github.io",))
    def app(env,start):
        method,path=env["REQUEST_METHOD"],env["PATH_INFO"]
        origin=env.get("HTTP_ORIGIN","")
        # Same-origin requests may carry Origin. In Cloud Run, the configured service URL
        # is added to allowed_origins; localhost may be used only for local private stand.
        same_host=origin in ("http://"+env.get("HTTP_HOST",""), "https://"+env.get("HTTP_HOST",""))
        cors_ok=not origin or same_host or origin in origins
        def result(status,obj):
            raw=json.dumps(obj,ensure_ascii=False).encode("utf-8")
            headers=[("Content-Type","application/json; charset=utf-8"),("Content-Length",str(len(raw))),("Cache-Control","no-store"),("X-Content-Type-Options","nosniff")]
            if origin and cors_ok:
                headers.extend([("Access-Control-Allow-Origin",origin),("Vary","Origin"),("Access-Control-Allow-Methods","GET, POST, OPTIONS"),("Access-Control-Allow-Headers","Content-Type")])
            start(status,headers)
            return [raw]
        if path in ("/api/translation","/api/translation/status"):
            if not cors_ok:
                return result("403 Forbidden",{"error":"origin_not_allowed"})
            if method=="OPTIONS":
                return result("200 OK",{})
            if path.endswith("/status") and method=="GET":
                return result("200 OK",{"available":bool(provider and ledger),"provider":"google-nmt","languages":sorted(SUPPORTED-{"es"})})
            if path!="/api/translation" or method!="POST":
                return result("405 Method Not Allowed",{"error":"method"})
            if provider is None or ledger is None:
                return result("503 Service Unavailable",{"error":"not_configured"})
            if env.get("CONTENT_TYPE","").split(";")[0]!="application/json":
                return result("415 Unsupported Media Type",{"error":"content_type"})
            try:
                size=int(env.get("CONTENT_LENGTH") or 0)
                if not 0<size<=MAX_BODY:
                    return result("413 Payload Too Large",{"error":"size"})
                req=json.loads(env["wsgi.input"].read(size))
                source,target,texts,count=validate(req)
            except (ValueError,TypeError,UnicodeError):
                return result("400 Bad Request",{"error":"invalid_request"})
            try:
                # Count before sending to Google. Failed or uncertain calls remain reserved.
                # No automatic retries (including transport retries).
                ledger.reserve(count)
                translated=provider(texts,source,target)
                if len(translated)!=len(texts) or not all(isinstance(x,str) for x in translated):
                    raise RuntimeError("invalid translation")
                return result("200 OK",{"translations":translated})
            except BudgetExhausted:
                return result("429 Too Many Requests",{"error":"monthly_limit"})
            except Exception:
                # Never expose authentication failures, raw text, or provider details.
                return result("503 Service Unavailable",{"error":"translation_unavailable"})
        # Serve only the existing app's public assets for a same-origin local exhibition.
        name=path.strip("/") or "index.html"
        if method!="GET" or name not in STATIC:
            return result("404 Not Found",{"error":"not_found"})
        try:
            raw=(ROOT/name).read_bytes()
        except OSError:
            return result("404 Not Found",{"error":"not_found"})
        mime="text/javascript" if name.endswith(".mjs") else mimetypes.guess_type(name)[0] or "application/octet-stream"
        start("200 OK",[("Content-Type",mime),("Content-Length",str(len(raw))),("Cache-Control","no-cache"),("X-Content-Type-Options","nosniff")])
        return [raw]
    return app

def from_environment():
    project=os.environ.get("GOOGLE_CLOUD_PROJECT","").strip()
    enabled=os.environ.get("TRANSLATION_ENABLED","").lower()=="true"
    origins=os.environ.get("TRANSLATION_ALLOWED_ORIGINS","https://carlosvargasm.github.io").split(",")
    if not enabled or not project:
        return build_application(allowed_origins=origins)
    limit=int(os.environ.get("TRANSLATION_MONTHLY_LIMIT","450000"))
    if os.environ.get("K_SERVICE") and os.environ.get("TRANSLATION_LEDGER")!="firestore":
        raise RuntimeError("Cloud Run requires persistent Firestore ledger")
    ledger=(FirestoreLedger(project,limit) if os.environ.get("TRANSLATION_LEDGER")=="firestore" else SQLiteLedger(os.environ.get("TRANSLATION_LEDGER_PATH","deltax-translation-usage.sqlite3"),limit))
    return build_application(GoogleProvider(project),ledger,origins)

# WSGI target for Gunicorn. Direct invocation serves locally, never public by default.
application=from_environment()
if __name__=="__main__":
    with make_server("127.0.0.1",int(os.environ.get("PORT",8080)),application) as server:
        print("DeltaX Chat local: http://127.0.0.1:"+str(server.server_port))
        server.serve_forever()
