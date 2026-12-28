import json
import os
import unittest
from unittest.mock import patch
from fastapi import FastAPI
from fastapi.testclient import TestClient
import workspace_ai as ai

app=FastAPI()
app.include_router(ai.router)
client=TestClient(app)

@patch.dict(os.environ,{"LLM_PROVIDER":"gemini","ENABLE_LLM":"1","GEMINI_API_KEY":"test"})
class Workspace(unittest.TestCase):
    def setUp(self):
        ai.translate.cache_clear()
        mock=patch("workspace_ai.reserve",return_value=True)
        mock.start()
        self.addCleanup(mock.stop)

    @patch("workspace_ai.catalog",return_value=({},{"1":{"title":"Example","sections":[{"heading":"Heading","lines":["Line"]}]}}))
    @patch("workspace_ai.httpx.post")
    def test_translate(self,post,cat):
        result=["ఉదాహరణ","శీర్షిక","వాక్యం"]
        post.return_value.raise_for_status.return_value.json.return_value={"candidates":[{"content":{"parts":[{"text":json.dumps(result)}]}}]}
        for _ in range(2):
            response=client.post("/library/translate",json={"ids":["1"],"section":0,"language":"te"})
            self.assertEqual(response.json()["strings"],result)
        post.assert_called_once()
        self.assertEqual(client.post("/library/translate",json={"ids":["other"],"language":"te"}).status_code,404)

    def test_no_general_chat(self):
        self.assertEqual(client.post("/assistant",json={"question":"example"}).status_code,404)
        self.assertEqual(client.post("/library/translate",json={"language":"te","question":"example"}).status_code,422)
