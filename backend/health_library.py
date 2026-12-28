"""Download the public NLM catalog as a whole. No search text goes to NLM."""
import io
import re
import threading
import time
import xml.etree.ElementTree as ET
import zipfile
from html import unescape

import httpx
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/library")
_lock = threading.Lock()
_cache = None
_next = 0


def plain(value):
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", value)).split())


def parse(archive, date):
    index, articles = [], {}
    with zipfile.ZipFile(io.BytesIO(archive)) as z:
        entry = next(x for x in z.infolist() if x.filename.endswith(".xml"))
        if entry.file_size > 65000000:
            raise ValueError("unexpected catalog size")
        with z.open(entry) as stream:
            for _, node in ET.iterparse(stream):
                if node.tag != "health-topic":
                    continue
                url = node.get("url","")
                if node.get("language") == "English" and url.startswith("https://medlineplus.gov/"):
                    key = node.get("id")
                    title = node.get("title")
                    sections = []
                    raw = node.findtext("full-summary") or ""
                    chunks = re.split(r"<h[1-6][^>]*>(.*?)</h[1-6]>", raw, flags=re.I|re.S)
                    chunks.insert(0,"Overview")
                    for header, html in zip(chunks[::2], chunks[1::2]):
                        lines = [plain(s) for s in re.split(r"</(?:p|li|tr)>",html,flags=re.I) if plain(s)]
                        if lines:
                            sections.append({"heading":plain(header),"lines":lines})
                    articles[key] = {"title":title,"url":url,"sections":sections,
                                     "intro":plain(node.get("meta-desc",""))}
                    index.append({"diagnosis":any(re.search(r"diagnos|testing|tests for",s["heading"],re.I) for s in sections),
                                  "id":key,"title":title,"aliases":[a.text for a in node.findall("also-called") if a.text]})
                node.clear()
    if not index:
        raise ValueError("empty catalog")
    return {"date":date,"topics":index}, articles


def download():
    with httpx.Client(timeout=20,follow_redirects=True) as client:
        listing = client.get("https://medlineplus.gov/xml.html").raise_for_status().text
        date = max(re.findall(r"mplus_topics_compressed_(\d{4}-\d{2}-\d{2})\.zip",listing))
        archive = client.get(f"https://medlineplus.gov/xml/mplus_topics_compressed_{date}.zip")
        return parse(archive.raise_for_status().content,date)


def catalog():
    global _cache, _next
    with _lock:
        if time.monotonic() >= _next:
            try:
                _cache = download()
                _next = time.monotonic()+43200
            except (httpx.HTTPError, ValueError, ET.ParseError, zipfile.BadZipFile, StopIteration):
                _next = time.monotonic()+60
        if not _cache:
            raise HTTPException(503,"Catalog unavailable")
        return _cache


@router.get("/topics")
def topics():
    return catalog()[0]


@router.get("/topics/{topic_id}")
def article(topic_id: str):
    item = catalog()[1].get(topic_id)
    if not item:
        raise HTTPException(404,"Topic unavailable")
    return item
