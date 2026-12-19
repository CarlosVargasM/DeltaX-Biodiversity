import io
import json
import tempfile
import unittest
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from translation_service import build_application, SQLiteLedger, BudgetExhausted, MAX_MONTH

def request(app,path="/api/translation",data=None,origin="https://carlosvargasm.github.io",method=None):
    raw=json.dumps(data).encode() if data is not None else b""
    status=[]
    environ={"REQUEST_METHOD":method or ("POST" if data is not None else "GET"),"PATH_INFO":path,
             "HTTP_ORIGIN":origin,"HTTP_HOST":"example.net","CONTENT_TYPE":"application/json","CONTENT_LENGTH":str(len(raw)), "wsgi.input":io.BytesIO(raw)}
    response=b"".join(app(environ,lambda s,h: status.append((s,h))))
    return int(status[0][0].split()[0]),json.loads(response)

class TranslationTest(unittest.TestCase):
    def test_disabled_fails_closed(self):
        app=build_application()
        self.assertEqual(request(app,"/api/translation/status"),(200,{"available":False,"provider":"google-nmt","languages":["ay","fr","gn","ht","pt","qu"]}))
        self.assertEqual(request(app,data={"source":"es","target":"qu","texts":["Hola"]})[0],503)
    def test_quota_and_not_logging_text(self):
        with tempfile.TemporaryDirectory() as d:
            ledger=SQLiteLedger(Path(d)/"quota.db",5)
            seen=[]
            app=build_application(lambda t,s,d: seen.append((t,s,d)) or ["translated"],ledger)
            self.assertEqual(request(app,data={"source":"es","target":"qu","texts":["hola"]}),(200,{"translations":["translated"]}))
            self.assertEqual(request(app,data={"source":"es","target":"qu","texts":["dos"]})[0],429)
            self.assertEqual(len(seen),1)
    def test_reject_unsupported_and_origin(self):
        with tempfile.TemporaryDirectory() as d:
            app=build_application(lambda *_:["x"],SQLiteLedger(Path(d)/"quota.db"))
            self.assertEqual(request(app,data={"source":"es","target":"guna","texts":["hola"]})[0],400)
            self.assertEqual(request(app,data={"source":"es","target":"qu","texts":["hola"]},origin="https://untrusted.example")[0],403)
            self.assertEqual(request(app,data={"source":"es","target":"qu","texts":["x"*6001]})[0],400)
    def test_persistent_atomic_reservation(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"quota.db"
            ledger=SQLiteLedger(p,10)
            def attempt(_):
                try: ledger.reserve(2);return True
                except BudgetExhausted: return False
            with ThreadPoolExecutor(max_workers=8) as executor:
                self.assertEqual(sum(executor.map(attempt,range(20))),5)
            with self.assertRaises(BudgetExhausted):SQLiteLedger(p,10).reserve(1)
    def test_failed_provider_spends_reservation_conservatively(self):
        with tempfile.TemporaryDirectory() as d:
            def broken(*args):raise TimeoutError()
            app=build_application(broken,SQLiteLedger(Path(d)/"quota.db",4))
            payload={"source":"es","target":"qu","texts":["hola"]}
            self.assertEqual(request(app,data=payload)[0],503)
            self.assertEqual(request(app,data=payload)[0],429)
    def test_capped_even_if_config_larger(self):
        with tempfile.TemporaryDirectory() as d:
            ledger=SQLiteLedger(Path(d)/"quota.db",10000000)
            self.assertEqual(ledger.limit,MAX_MONTH)
if __name__=="__main__":unittest.main()
