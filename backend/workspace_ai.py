"""Opt-in text assistant and public catalogue localization."""
import json
import os
import re
from functools import lru_cache
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from document_lab import API, RESTRICTED
from health_library import catalog
from providers import reserve

router = APIRouter()
languages = {"te": "Telugu", "hi": "Hindi", "en": "English"}


def target(stream=False):
    model = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if (not key or os.getenv("ENABLE_LLM") != "1" or
            os.getenv("LLM_PROVIDER", "gemini").strip().lower() != "gemini"
            or not re.fullmatch(r"gemini-[a-z0-9.-]+", model)):
        raise HTTPException(503, "Gemini unavailable")
    if not reserve():
        raise HTTPException(429, "Demo quota")
    action = "streamGenerateContent?alt=sse" if stream else "generateContent"
    return API + model + ":" + action, {"x-goog-api-key":key}


class Translation(BaseModel):
    language: Literal["te", "hi"]
    ids: list[str] = Field(min_length=1, max_length=100)
    section: int | None = Field(default=None, ge=0)


@lru_cache(maxsize=128)
def translate(language, lines):
    url, headers = target()
    prompt = ("Translate the following public reference strings into "+languages[language]+
              " script only. Translate literally for accessibility. No added advice, "
              "no interpretation, no omissions. Keep numbers, negation and proper nouns. "
              "Return a JSON array of translated strings, same length and order.")
    body = {"systemInstruction":{"parts":[{"text":prompt}]},
            "contents":[{"role":"user","parts":[{"text":json.dumps(lines,ensure_ascii=False)}]}],
            "generationConfig":{"temperature":0,"responseMimeType":"application/json",
                                "responseSchema":{"type":"ARRAY","items":{"type":"STRING"}}}}
    try:
        resp = httpx.post(url,headers=headers,json=body,timeout=35)
        if resp.status_code == 429:
            raise HTTPException(429,"Provider quota")
        data = resp.raise_for_status().json()
        out = json.loads(data["candidates"][0]["content"]["parts"][0]["text"])
        script = "[ఀ-౿]" if language=="te" else "[ऀ-ॿ]"
        if (not isinstance(out,list) or len(out)!=len(lines)
                or not all(isinstance(x,str) and x.strip() for x in out)
                or not re.search(script," ".join(out))):
            raise ValueError()
        return out
    except (ValueError,TypeError,IndexError,KeyError,httpx.HTTPError):
        raise HTTPException(502,"Translation unavailable")


@router.post("/library/translate")
def localize(q: Translation):
    # Resolve only public catalogue IDs. Never accept user queries for translation.
    articles = catalog()[1]
    if any(key not in articles for key in q.ids):
        raise HTTPException(404,"Unknown topic")
    if q.section is None:
        strings = [articles[key]["title"] for key in q.ids]
    else:
        item = articles[q.ids[0]]
        sections = item["sections"]
        if len(q.ids)!=1 or q.section>=len(sections):
            raise HTTPException(422,"Unknown section")
        strings = [item["title"]] + [s["heading"] for s in sections] + sections[q.section]["lines"]
    if sum(map(len,strings))>22000:
        raise HTTPException(413,"Source too long")
    return {"strings":translate(q.language,tuple(strings))}


class Chat(BaseModel):
    language: Literal["en","hi","te"]
    question: str = Field(min_length=1,max_length=800,pattern=r"\S")
    previous: str = Field(default="",max_length=800)
    reply: str = Field(default="",max_length=4000)


def events(url, headers, body):
    tokens = None
    seen = False
    try:
        with httpx.stream("POST",url,headers=headers,json=body,timeout=25) as response:
            response.raise_for_status()
            for line in response.iter_lines():
                if not line.startswith("data:"):
                    continue
                data = json.loads(line[5:])
                tokens = data.get("usageMetadata",{}).get("totalTokenCount",tokens)
                for candidate in data.get("candidates",[])[:1]:
                    if candidate.get("finishReason") in ("SAFETY","BLOCKLIST","PROHIBITED_CONTENT"):
                        raise ValueError()
                    for part in candidate.get("content",{}).get("parts",[]):
                        if part.get("text") and not part.get("thought"):
                            seen = True
                            yield json.dumps({"text":part["text"]})+"\n"
        if not seen:
            raise ValueError()
        yield json.dumps({"done":True,"tokens":tokens})+"\n"
    except (httpx.HTTPError,ValueError,AttributeError,TypeError):
        yield '{"error":true}\n'


@router.post("/assistant")
def assistant(q: Chat):
    if RESTRICTED.search(" ".join([q.previous,q.reply,q.question])) or re.search(
            "diagnos|health advice|చికిత్స|జ్వరం|లక్షణ|लक्षण|बीमारी|बुखार",q.question,re.I):
        raise HTTPException(422,"Outside scope")
    url,headers=target(True)
    turns=[]
    if q.previous and q.reply:
        turns=[{"role":"user","parts":[{"text":q.previous}]},
               {"role":"model","parts":[{"text":q.reply}]}]
    turns.append({"role":"user","parts":[{"text":q.question}]})
    prompt=("You are a study and business analysis assistant. Reply concisely in plain "+
            languages[q.language]+". Decline clinical, health or sensitive personal questions "
            "in every language and direct users to the health library for general information. "
            "Do not claim access to files or live facts. Never invent sources.")
    return StreamingResponse(events(url,headers,{"systemInstruction":{"parts":[{"text":prompt}]},
        "contents":turns,"generationConfig":{"maxOutputTokens":1400}}),
        media_type="application/x-ndjson",headers={"Cache-Control":"no-store","X-Accel-Buffering":"no"})
