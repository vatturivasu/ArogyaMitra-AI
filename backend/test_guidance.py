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
            self.assertIsNone(self.send(text, online=True).json()["source"])
        self.assertEqual(self.send("prevent malaria").json()["mode"], "local")
        with patch.dict(os.environ, {"ENABLE_LLM": "0"}):
            self.assertIn("disabled", self.send("prevent malaria", online=True).json()["mode"])
        post.assert_not_called()

    @patch("ai_service.httpx.post")
    def test_tool_contract(self, post):
        def check():
            return self.send("prevent malaria", online=True).json()
        for choice in ["malaria", "decline", "invented", "dengue"]:
            fn = {"name": "lookup_prevention", "arguments": json.dumps({"topic": choice})}
            post.return_value.json.return_value = {"choices": [{"message": {"tool_calls": [{"function": fn}]}}]}
            self.assertEqual(check()["topic"], "malaria" if choice == "malaria" else None)
        self.assertTrue(post.call_args.kwargs["json"]["tools"][0]["function"]["strict"])
        post.side_effect = httpx.TimeoutException("timeout")
        self.assertEqual(check()["mode"], "provider error / local")

    def test_validation(self):
        for text in [" ", "x"*241]:
            self.assertEqual(self.send(text).status_code, 422)
        self.assertEqual(self.send("prevent malaria", language="xx").status_code, 422)
