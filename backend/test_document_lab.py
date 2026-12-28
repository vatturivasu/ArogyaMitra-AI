import json
import os
import unittest
from unittest.mock import patch
import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient
import document_lab as lab

app = FastAPI()
app.include_router(lab.router)
client = TestClient(app)
sample = {"document":"East sales grew 20 percent. "*18+"\n\nWest returns fell 10 percent. "*15,
          "question":"What happened to West returns?", "online":True}

@patch.dict(os.environ, {"ENABLE_LLM":"1", "GEMINI_API_KEY":"test","LLM_PROVIDER":"gemini"})
class Lab(unittest.TestCase):
    def setUp(self):
        limit = patch("document_lab.reserve", return_value=True)
        limit.start()
        self.addCleanup(limit.stop)

    def ask(self, **changes):
        return client.post("/documents/ask", json={**sample, **changes})

    @patch("document_lab.call")
    def test_local(self, call):
        data = self.ask(online=False).json()
        self.assertIsNone(data["answer"])
        self.assertIn("West", max(data["passages"],key=lambda x:x["score"])["text"])
        call.assert_not_called()

    @patch("document_lab.call")
    def test_limits(self, call):
        for text in [" ", "x"*16001, "Patient prescription", "example@example.org"]:
            self.assertEqual(self.ask(document=text).status_code,422)
        self.assertEqual(client.post("/documents/pdf",content=b"bad",
            headers={"Content-Type":"application/pdf"}).status_code,422)
        call.assert_not_called()

    @patch("document_lab.call")
    def test_generation(self, call):
        for quote in ["West returns fell", "invented"]:
            output = {"answer":"Returns went down.", "evidence":[{"id":1,"quote":quote}]}
            call.side_effect = [{"embeddings":[{"values":[1,2]}]*2},
                {"candidates":[{"content":{"parts":[{"text":json.dumps(output)}]}}],
                 "usageMetadata":{"totalTokenCount":130}}]
            data = self.ask(document="West returns fell.",previous="What about West?",language="te").json()
            self.assertIn("embeddings",data["retrieval"])
            self.assertEqual(bool(data["answer"]),quote!="invented")
            self.assertIn("What about West?",str(call.call_args))
            self.assertIn("Telugu",str(call.call_args))

    @patch("document_lab.call",side_effect=httpx.TimeoutException("timeout"))
    def test_outage(self, call):
        data = self.ask().json()
        self.assertTrue(data["passages"])
        self.assertIsNone(data["answer"])
        self.assertIn("timed out",data["reason"])
