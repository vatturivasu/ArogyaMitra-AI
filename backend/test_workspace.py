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

    @patch("workspace_ai.httpx.stream")
    def test_stream(self,stream):
        stream.return_value.__enter__.return_value.iter_lines.return_value=[
            "data: "+json.dumps({"candidates":[{"content":{"parts":[{"text":"నమస్కారం"}]}}],"usageMetadata":{"totalTokenCount":25}})]
        r=client.post("/assistant",json={"language":"te","question":"Explain SQL"})
        items=[json.loads(line) for line in r.text.splitlines()]
        self.assertEqual(items,[{"text":"నమస్కారం"},{"done":True,"tokens":25}])
        self.assertEqual(client.post("/assistant",json={"language":"te","question":"జ్వరం"}).status_code,422)
        stream.assert_called_once()
