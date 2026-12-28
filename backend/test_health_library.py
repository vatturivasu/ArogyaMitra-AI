import io
import unittest
import zipfile
from unittest.mock import patch
from fastapi import FastAPI
from fastapi.testclient import TestClient
import health_library as h


class Library(unittest.TestCase):
    def test_topic_and_source(self):
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as z:
            z.writestr("sample.xml", """<health-topics>
            <health-topic title="Asthma" id="1" url="https://medlineplus.gov/asthma.html" language="English">
            <also-called>Bronchial asthma</also-called>
            <full-summary>&lt;h2&gt;What is asthma?&lt;/h2&gt;&lt;p&gt;Sample paragraph.&lt;/p&gt;&lt;h2&gt;How is asthma diagnosed?&lt;/h2&gt;&lt;p&gt;Example.&lt;/p&gt;</full-summary>
            </health-topic><health-topic language="Spanish"/></health-topics>""")
        parsed = h.parse(buf.getvalue(),"2026-12-26")
        app = FastAPI()
        app.include_router(h.router)
        client = TestClient(app)
        with patch.object(h, "catalog", return_value=parsed):
            rows = client.get("/library/topics").json()["topics"]
            self.assertTrue(rows[0]["diagnosis"])
            self.assertEqual(len(rows),1)
            self.assertEqual(rows[0]["aliases"],["Bronchial asthma"])
            article = client.get("/library/topics/1").json()
            self.assertEqual(article["sections"][0]["lines"],["Sample paragraph."])
            self.assertEqual(client.get("/library/topics/2").status_code,404)
