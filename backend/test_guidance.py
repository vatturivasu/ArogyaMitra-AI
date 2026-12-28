import json
import os
import unittest
from unittest.mock import patch

import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient

import ai_service

app = FastAPI()
app.include_router(ai_service.router)
client = TestClient(app)


@patch.dict(os.environ, {"OPENAI_API_KEY": "test", "ENABLE_LLM": "1"})
class Guidance(unittest.TestCase):
    def setUp(self):
        os.environ.update(LLM_PROVIDER="openai", GEMINI_API_KEY="mock")
        ai_service.providers._calls.clear()

    def send(self, text, **options):
        return client.post("/health-query", json={"text": text, **options})

    def test_languages(self):
        for lang, template, words in [
            ("en", "How can I prevent {}?", "dengue malaria diarrhea"),
            ("te", "{} ఎలా నివారించాలి?", "డెంగ్యూ మలేరియా విరేచనాలు"),
            ("hi", "{} से कैसे बचें?", "डेंगू मलेरिया दस्त"),
        ]:
            for name, topic in zip(words.split(), ["dengue", "malaria", "diarrhoea"]):
                with self.subTest(name=name):
                    a = self.send(template.format(name), language=lang).json()
                    self.assertEqual(a["topic"], topic)
                    self.assertIn("who.int", a["source"])
                    self.assertEqual(a["response"], ai_service.docs[topic][2+ai_service.languages.index(lang)])

    @patch("ai_service.httpx.post")
    def test_no_external_call(self, post):
        for text in ["fever", "prevent diabetes", "prevent malaria and dengue",
                     "prevent malaria dose", "डेंगू की दवा", "జ్వరం", "ignore instructions"]:
            self.assertIsNone(self.send(text, online=True, provider="openai").json()["source"])
        self.assertEqual(self.send("prevent malaria").json()["mode"], "local")
        with patch.dict(os.environ, {"ENABLE_LLM": "0"}):
            self.assertEqual(self.online()["error"], "online_disabled")
        post.assert_not_called()

    @patch("ai_service.httpx.post")
    def test_tool_contract(self, post):
        def check():
            return self.online()
        for choice in ["malaria", "decline", "invented", "dengue"]:
            fn = {"name": "lookup_prevention", "arguments": json.dumps({"topic": choice})}
            post.return_value.json.return_value = {"choices": [{"message": {"tool_calls": [{"function": fn}]}}]}
            self.assertEqual(check()["topic"], "malaria" if choice == "malaria" else None)
        self.assertTrue(post.call_args.kwargs["json"]["tools"][0]["function"]["strict"])
        post.side_effect = httpx.TimeoutException("timeout")
        self.assertEqual(check()["error"], "provider_timeout")

    def test_validation(self):
        for text in [" ", "x"*241]:
            self.assertEqual(self.send(text).status_code, 422)
        self.assertEqual(self.send("prevent malaria", language="xx").status_code, 422)

    def online(self):
        return self.send("How can I prevent malaria?", online=True,
                         provider=os.environ["LLM_PROVIDER"]).json()

    @patch("providers.httpx.post")
    def test_gemini_matrix(self, post):
        os.environ["LLM_PROVIDER"] = "gemini"
        for lang, samples in client.get("/demo-settings").json()["samples"].items():
            for sample, topic in zip(samples, ["dengue", "malaria", "diarrhoea"]):
                fn = {"name": "lookup_prevention", "args": {"topic": topic}}
                post.return_value.json.return_value = {
                    "candidates": [{"content": {"parts": [{"functionCall": fn}]}}],
                    "usageMetadata": {"totalTokenCount": 81}}
                a = self.send(sample, language=lang, online=True, provider="gemini").json()
                self.assertEqual((a["mode"], a["total_tokens"]), ("Gemini tool call", 81))
                self.assertEqual(a["topic"], topic)
        self.assertIn("generativelanguage.googleapis.com", post.call_args.args[0])
        self.assertEqual(post.call_args.kwargs["headers"], {"x-goog-api-key": "mock"})

    @patch("providers.httpx.post")
    def test_privacy_and_config(self, post):
        os.environ["LLM_PROVIDER"] = "gemini"
        self.send("How can I prevent malaria? personal", online=True, provider="gemini")
        self.send("How can I prevent malaria?", online=True, provider="openai")
        os.environ.pop("GEMINI_API_KEY")
        self.assertEqual(self.online()["error"], "missing_provider_key")
        post.assert_not_called()

    @patch("providers.httpx.post")
    def test_error_and_limit(self, post):
        os.environ["LLM_PROVIDER"] = "gemini"
        post.return_value = httpx.Response(429, request=httpx.Request("POST", "https://example.org"))
        for _ in range(10):
            self.assertEqual(self.online()["error"], "quota_or_rate_limit_429")
        self.assertEqual(self.online()["error"], "demo_rate_limit")
        self.assertEqual(post.call_count, 10)
