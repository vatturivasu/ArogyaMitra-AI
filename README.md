# ArogyaMitra AI

A multilingual prevention information demo built with React, FastAPI and SQLite.
Try the same question in Telugu, Hindi and English, inspect the source and compare local retrieval with optional OpenAI function calling.

## Quick start

Use Python 3.12 in a fresh virtual environment. From the repository root run

    cd backend
    python -m pip install -r requirements.txt
    python -m unittest -v test_guidance
    python -m uvicorn main:app --host 127.0.0.1 --port 8000

In a second terminal with Node 22.12+ run

    cd frontend
    npm install
    npm run dev

Open the local Vite URL. The frontend defaults to http://localhost:8000 and accepts VITE_API_URL.
Use the Health Guidance page or visit http://127.0.0.1:8000/docs directly.

## Two-minute walkthrough

1. Ask “How can I prevent dengue?” and inspect the WHO link and similarity scores.
2. Change language and try “మలేరియా ఎలా నివారించాలి?” or “दस्त से कैसे बचें?”
3. Ask “prevent malaria and dengue” to demonstrate rejection of mixed topics.
4. Enable the optional check and retry the first question. Only the **OpenAI tool call** label demonstrates successful provider selection. The local, declined and error modes are distinct.

## Optional live integration

Before launching the server, set OPENAI_API_KEY privately in its process environment and set ENABLE_LLM=1. OPENAI_MODEL defaults to gpt-4o-mini and must support strict tool calling. Never put provider credentials in frontend variables, source files or screenshots. Calls may incur charges. Use synthetic examples only.

With the server running, this command requests one provider call.

    curl -X POST http://127.0.0.1:8000/health-query -H 'Content-Type: application/json' -d '{"text":"How can I prevent malaria?","language":"en","online":true}'

## How the request works

- Character n-gram TF-IDF ranks multilingual topic aliases. A prevention phrase, a single matching topic and a minimum similarity are required. Similarities are not probabilities.
- With server enablement and user opt-in, the question and two English candidate summaries go to the OpenAI Chat Completions API. The model must select a lookup tool argument or decline. A disagreement causes abstention. On transport failure the local answer is explicitly labeled.
- The server executes a parameterized SQL lookup against an isolated nine-row in-memory table. The model cannot write SQL or access user records. The displayed answer is the selected translation, never free-form medical advice.
- Timings are per-request server measurements. Unit tests use mocked provider responses. They check routing and failure handling, not clinical correctness.

## Scope and limitations

This version replaces the old keyword symptom advice with three prevention topics. The legacy medical_kb.py is unused. Summaries and translations in backend/prevention.py are project-authored, clinically unreviewed and linked to WHO fact sheets. Substring filters can miss unsafe requests. The demo is unsuitable for patient use or emergencies.

Browser speech availability varies. Voice services can transmit audio or text externally. Existing account tokens are placeholders and clinic contacts and benefit records are sample data. Run locally with fictional data. Keep paid calls disabled on public deployments until authentication, quotas, CORS restrictions and spending controls are in place.
