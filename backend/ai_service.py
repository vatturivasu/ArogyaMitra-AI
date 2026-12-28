"""Bounded tool calling for a multilingual prevention demo."""
import providers
import os
import sqlite3
from contextlib import closing
from time import perf_counter
from typing import Literal

import httpx
from fastapi import APIRouter
from pydantic import BaseModel, Field
from sklearn.feature_extraction.text import TfidfVectorizer

from prevention import base, docs

router = APIRouter()
topics = list(docs)
languages = ("en", "te", "hi")
vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5))
index = vectorizer.fit_transform([docs[k][1] for k in topics])
names = {
    "dengue": ("dengue", "డెంగ్యూ", "డెంగీ", "डेंगू"),
    "malaria": ("malaria", "మలేరియా", "मलेरिया"),
    "diarrhoea": ("diarrhoea", "diarrhea", "విరేచనాలు", "दस्त", "डायरिया"),
}
intent = "prevent prevention avoid reduce protect रोक बचाव बचें నివార తగ్గించ రాకుండా".split()
blocked = ("dose dosage medicine treatment symptom cure tablet fever emergency pain diagnose "
           "drug medication మందు జ్వరం నొప్పి చికిత్స दवा इलाज बुखार लक्षण खुराक").split()
fallback = (
    "Ask about preventing one listed disease. For personal questions contact a clinician.",
    "ఒక వ్యాధి నివారణ గురించి అడగండి. వ్యక్తిగత సలహా కోసం వైద్యుడిని సంప్రదించండి.",
    "एक रोग की रोकथाम के बारे में पूछें। निजी सलाह के लिए डॉक्टर से संपर्क करें।",
)


class Query(BaseModel):
    text: str = Field(min_length=1, max_length=240, pattern=r"\S")
    language: Literal["en", "te", "hi"] = "en"
    online: bool = False
    provider: Literal["gemini", "openai"] | None = None


def lookup(topic, language):
    # Nine rows only. Isolate this tool from the application's user database.
    with closing(sqlite3.connect(":memory:")) as db:
        db.execute("CREATE TABLE cards(topic, lang, body, source, PRIMARY KEY(topic,lang))")
        db.executemany("INSERT INTO cards VALUES (?,?,?,?)", [
            (k, lang, row[i+2], base + row[0])
            for k, row in docs.items() for i, lang in enumerate(languages)
        ])
        db.execute("PRAGMA query_only=ON")
        return db.execute("SELECT body, source FROM cards WHERE topic=? AND lang=?",
                          (topic, language)).fetchone()


@router.get("/demo-settings")
def settings():
    return {"provider": os.getenv("LLM_PROVIDER", "gemini").strip().lower(),
            "samples": providers.SAMPLES}


@router.post("/health-query")
def ask(q: Query):
    start = perf_counter()
    text = q.text.casefold()
    values = (index @ vectorizer.transform([text]).T).toarray().ravel()
    scores = {k: round(float(v), 3) for k, v in zip(topics, values)}
    ranked = sorted(topics, key=scores.get, reverse=True)
    first = ranked[0]

    def result(mode, topic=None, *, error=None, tokens=None):
        body, source = (lookup(topic, q.language) if topic else
                        (fallback[languages.index(q.language)], None))
        return dict(response=body, source=source, topic=topic, mode=mode,
                    scores=scores, error=error, total_tokens=tokens, ms=round((perf_counter()-start)*1000, 2))

    matches = [k for k in topics if any(w in text for w in names[k])]
    if (matches != [first] or scores[first] < .12 or any(w in text for w in blocked)
            or not any(w in text for w in intent)):
        return result("outside scope")
    if not q.online:
        return result("local", first)
    provider = settings()["provider"]
    if provider not in ("gemini", "openai") or q.provider != provider:
        return result("local", first, error="refresh_provider_settings")
    if q.text not in providers.SAMPLES[q.language]:
        return result("custom question / local", first)
    key = os.getenv(provider.upper() + "_API_KEY", "").strip()
    if os.getenv("ENABLE_LLM") != "1":
        return result("local", first, error="online_disabled")
    if not key:
        return result("local", first, error="missing_provider_key")
    if not providers.reserve():
        return result("local", first, error="demo_rate_limit")
    try:
        selected, tokens = providers.classify(provider, key, q.text, ranked[:2])
    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code
        code = {400: "request_or_key", 401: "authentication", 403: "access_denied",
                404: "model_or_endpoint", 429: "quota_or_rate_limit"}.get(status, "provider")
        return result("local", first, error=f"{code}_{status}")
    except httpx.TimeoutException:
        return result("local", first, error="provider_timeout")
    except httpx.HTTPError:
        return result("local", first, error="connection_failed")
    except (ValueError, TypeError, KeyError, IndexError, AttributeError):
        return result("local", first, error="invalid_tool_response")
    if selected != first:
        return result("model declined or disagreed", tokens=tokens)
    name = "Gemini" if provider == "gemini" else "OpenAI"
    return result(name + " tool call", selected, tokens=tokens)
