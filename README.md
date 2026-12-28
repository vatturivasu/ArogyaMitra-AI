# ArogyaMitra AI

A multilingual prevention information demo built with React, FastAPI and SQLite.
Try the same question in Telugu, Hindi and English, inspect the source and compare local retrieval with optional Gemini or OpenAI function calling.

## Health library

Health Guidance opens a searchable English MedlinePlus catalogue. Try “What causes asthma?” or “Diabetes symptoms”. Select a section to change the displayed excerpt. The other tab preserves the original three multilingual Gemini prevention examples.

The server downloads the latest compressed English/Spanish health topic XML listed at https://medlineplus.gov/xml.html, extracts English entries, and caches the result per worker for 12 hours. A failed refresh retains the previous catalogue. The first load requires outbound HTTPS access to medlineplus.gov. GET /library/topics supplies titles, synonyms and the snapshot date. GET /library/topics/{id} supplies article sections. The React search runs locally. Only the requested ID is sent to this API, which may appear in access logs. No user query goes to Gemini for this feature.

Search uses words and phrases, selected Telugu and Hindi aliases and section-heading matches. Results are formatted excerpts from MedlinePlus.gov, US National Library of Medicine. They are general educational resources, not diagnosis, individualized treatment, emergency triage or a complete answer to every query. US-specific information may not apply locally. Test with python -m unittest test_health_library from backend and node --test frontend/topicSearch.test.mjs from the project root.

## Document Lab

Choose **Try Document Lab** on the login page. The separate /documents route uses a fictional advertising report, or public non-medical PDF, TXT, CSV or Markdown files. The original prevention demo is unchanged.

1. Check Generate with Gemini and select the cost-per-order question. Expect Video at ₹400 versus Search at ₹500, a ₹100 difference.
2. Ask "How will its budget change?" with the previous question included. Inspect the June passage. Only the last question carries over, not the previous answer.
3. Try the profit margin example. The document lacks profit data. Verify that the answer abstains or explains the missing data. Compare English, Telugu and Hindi via the language selector.

POST /documents/pdf runs pypdf in a separate process with a six-second timeout and Linux resource limits. No OCR. POST /documents/ask takes document, question, previous, language and online. It ranks up to four excerpts by character TF-IDF, optionally blended with Gemini embedding cosine scores. If embeddings fail it attempts generation with lexical matches. The generation model produces JSON with supporting quotes. Quote validation checks source membership after whitespace normalization, not entailment or factual accuracy. Invalid responses are withheld. Generation token counts exclude embeddings.

Online use needs LLM_PROVIDER=gemini, ENABLE_LLM=1 and GEMINI_API_KEY. Each online question may issue two API calls. Embeddings are recomputed per turn. Search without generation requires no API key. This module does not use OpenAI. The nine-sample restriction below applies only to Health Guidance.

The server processes documents in memory without an application database. Online mode sends document chunks and questions to Google. Never upload private, medical, copyrighted material without permission, or confidential content. The keyword screen is incomplete. Demo login is not access control. Apply authentication, upload limits at the proxy, shared quotas and spending controls before public use. Check provider retention terms. Run python -m unittest -v test_document_lab test_guidance from backend. Provider tests use mocks.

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
4. Enable the optional check and retry the first question. Only the **Gemini tool call** or **OpenAI tool call** label demonstrates successful provider selection. The local, declined and error modes are distinct.

## Provider setup

The default classifier is Gemini. In your backend environment set ENABLE_LLM=1, LLM_PROVIDER=gemini and GEMINI_API_KEY from [Google AI Studio](https://aistudio.google.com/apikey). GEMINI_MODEL defaults to gemini-3.1-flash-lite. Check [pricing](https://ai.google.dev/gemini-api/docs/pricing) and project quotas before enabling. Use a free-tier project for a free demo. Never commit keys or set them in Vite.

For OpenAI instead, set LLM_PROVIDER=openai and OPENAI_API_KEY. OPENAI_MODEL defaults to gpt-4o-mini. There is no automatic switch to another provider. Set ENABLE_LLM=0 for local-only use. Restart the backend and refresh the frontend after changes.

GET /demo-settings returns the configured provider and supported prompts. It does not verify credentials. Request one synthetic classification with

    curl -X POST http://127.0.0.1:8000/health-query -H 'Content-Type: application/json' -d '{"text":"How can I prevent malaria?","language":"en","online":true,"provider":"gemini"}'

The response includes mode, source, scores, ms, error and total_tokens. Tokens are provider-reported per request when available. Missing values do not imply zero cost. No question history or usage database is added.

## Troubleshooting

- missing_provider_key or online_disabled — check backend environment variables and redeploy.
- refresh_provider_settings — refresh the frontend after a provider change.
- 400/401/403 — review key restrictions, request format, project access and model permissions.
- 404 — check the model name and endpoint.
- 429 — check provider quota and rate limits. demo_rate_limit is a separate local throttle of 10 attempts per minute per worker. Restarts reset the counter. This cannot guarantee a spending limit.
- provider_timeout or connection_failed — check provider connectivity. invalid_tool_response means the response could not be parsed.

## How the request works

- A multilingual character TF-IDF index ranks topics. Scores measure similarity, not probability.
- Only exact synthetic samples can be submitted for external classification after opt-in. The provider receives a library topic classification task and returns a constrained tool selection. No personal questions, chat history, medical summaries or database rows are included in the model request.
- The service checks agreement with retrieval and executes an isolated, parameterized SQLite lookup. It declines disagreement and labels local fallback on API failures. All displayed summaries are fixed educational content. No generated medical advice.
- Tests use mocked HTTP responses for both providers. Run a live check separately before claiming provider success.

## Scope and limitations

This version replaces the old keyword symptom advice with three prevention topics. The legacy medical_kb.py is unused. Summaries and translations in backend/prevention.py are project-authored, clinically unreviewed and linked to WHO fact sheets. Substring filters can miss unsafe requests. The demo is unsuitable for patient use or emergencies.

Browser speech availability varies. Voice services can transmit audio or text externally. Existing account tokens are placeholders and clinic contacts and benefit records are sample data. Run locally with fictional data. Keep paid calls disabled on public deployments until authentication, quotas, CORS restrictions and spending controls are in place.
