import json
import unittest
from unittest.mock import patch
from fastapi import FastAPI
from fastapi.testclient import TestClient
import workspace_ai as api

app = FastAPI()
app.include_router(api.router)
client = TestClient(app)
article = {"title": "Example", "sections": [
    {"heading": "Symptoms", "lines": ["An example passage."]},
    {"heading": "Treatment", "lines": ["Excluded."]}]}


class ExplainTest(unittest.TestCase):
    def setUp(self):
        api.explain_public.cache_clear()
        self.addCleanup(api.explain_public.cache_clear)
        self.enterContext(patch.object(api, "catalog", return_value=({}, {"2": article})))
        self.enterContext(patch.object(api, "target", return_value=("example", {})))
        self.post = self.enterContext(patch("workspace_ai.httpx.post"))
        self.reply = {"explanation": "ఉదాహరణ", "quote": "example passage"}
        self.post.return_value.raise_for_status.return_value.json.side_effect = lambda: {
            "candidates": [{"finishReason": "STOP", "content": {"parts": [
                {"text": json.dumps(self.reply)}]}}]}

    def send(self, **changes):
        body = dict(topic="2", section=0, language="te")
        return client.post("/library/explain", json={**body, **changes})

    def test_source_and_cache(self):
        self.assertEqual(self.send().json()["answer"], "ఉదాహరణ")
        self.send()
        self.post.assert_called_once()
        self.send(style="simpler")
        self.assertEqual(self.post.call_count, 2)

    def test_no_free_text_or_unknown_source(self):
        for data in [dict(question="private"), dict(section=1), dict(line=3), dict(section=8), dict(topic="7")]:
            self.assertIn(self.send(**data).status_code, (404, 422))
        self.post.assert_not_called()

    def test_wrong_script_or_invented_quote(self):
        self.assertEqual(self.send(language="en").status_code, 502)
        self.reply["quote"] = "invented evidence"
        self.assertEqual(self.send().status_code, 502)

    def test_focus(self):
        self.assertEqual(self.send(line=0).status_code, 200)
        source = self.post.call_args.kwargs["json"]["contents"][0]["parts"][0]["text"]
        self.assertEqual(json.loads(source)["focus"], article["sections"][0]["lines"][0])

    def test_quota(self):
        self.post.return_value.status_code = 429
        self.assertEqual(self.send().status_code, 429)
