"""Public catalogue localization only."""
import json
import os
import re
from functools import lru_cache
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException

from pydantic import BaseModel, Field


from health_library import catalog
from providers import reserve

router = APIRouter()
languages = {"te": "Telugu", "hi": "Hindi", "en": "English"}


def target():
    model = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if (not key or os.getenv("ENABLE_LLM") != "1" or
            os.getenv("LLM_PROVIDER", "gemini").strip().lower() != "gemini"
            or not re.fullmatch(r"gemini-[a-z0-9.-]+", model)):
        raise HTTPException(503, "Gemini unavailable")
    if not reserve():
        raise HTTPException(429, "Demo quota")
    API = "https://generativelanguage.googleapis.com/v1beta/models/"
    return API + model + ":generateContent", {"x-goog-api-key":key}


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


