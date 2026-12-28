"""Single-turn classification of fixed demo questions. Never send arbitrary user input."""
import json
import os
import re
import threading
import time
from collections import deque

import httpx

SAMPLES = {
    "en": ["How can I prevent dengue?", "How can I prevent malaria?", "How can I prevent diarrhoea?"],
    "te": ["డెంగ్యూ ఎలా నివారించాలి?", "మలేరియా ఎలా నివారించాలి?", "విరేచనాలు ఎలా నివారించాలి?"],
    "hi": ["डेंगू से कैसे बचें?", "मलेरिया से कैसे बचें?", "दस्त से कैसे बचें?"],
}
TOOL = "lookup_prevention"
TASK = ("Classify the subject of a synthetic library search using the tool. "
        "Select the matching topic or decline. Do not answer the question.")
_lock = threading.Lock()
_calls = deque()


def reserve():
    """Best-effort per-worker cap. This is not an account spending limit."""
    with _lock:
        now = time.monotonic()
        while _calls and _calls[0] <= now - 60:
            _calls.popleft()
        if len(_calls) >= 10:
            return False
        _calls.append(now)
        return True


def count(value):
    return value if type(value) is int and value >= 0 else None


def classify(provider, key, sample, candidates):
    if not any(sample in group for group in SAMPLES.values()):
        raise ValueError("sample required")
    schema = {
        "type": "object", "required": ["topic"],
        "properties": {"topic": {"type": "string", "enum": candidates + ["decline"]}},
    }
    fn = {"name": TOOL, "description": "Look up one library topic or decline.", "parameters": schema}
    if provider == "gemini":
        model = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")
        if not re.fullmatch(r"gemini-[a-z0-9.-]+", model):
            raise ValueError("invalid model")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        headers = {"x-goog-api-key": key}
        payload = {
            "systemInstruction": {"parts": [{"text": TASK}]},
            "contents": [{"role": "user", "parts": [{"text": sample}]}],
            "tools": [{"functionDeclarations": [fn]}],
            "toolConfig": {"functionCallingConfig": {"mode": "ANY", "allowedFunctionNames": [TOOL]}},
        }
    elif provider == "openai":
        url = "https://api.openai.com/v1/chat/completions"
        headers = {"Authorization": "Bearer " + key}
        schema["additionalProperties"] = False
        payload = {
            "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            "messages": [{"role": "system", "content": TASK}, {"role": "user", "content": sample}],
            "tools": [{"type": "function", "function": {**fn, "strict": True}}],
            "tool_choice": "required", "parallel_tool_calls": False,
        }
    else:
        raise ValueError("unknown provider")
    response = httpx.post(url, headers=headers, json=payload, timeout=10)
    response.raise_for_status()
    data = response.json()
    if provider == "gemini":
        parts = data["candidates"][0]["content"]["parts"]
        call, = [p["functionCall"] for p in parts if "functionCall" in p]
        args = call["args"]
        total = data.get("usageMetadata", {}).get("totalTokenCount")
    else:
        item, = data["choices"][0]["message"]["tool_calls"]
        call = item["function"]
        args = json.loads(call["arguments"])
        total = data.get("usage", {}).get("total_tokens")
    if call["name"] != TOOL or not isinstance(args, dict) or set(args) != {"topic"}:
        return "decline", count(total)
    return args["topic"], count(total)
