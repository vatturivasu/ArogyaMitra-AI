# ArogyaMitra AI

A searchable health library and a separate document analysis workspace built with React, FastAPI and SQLite.

## Health library

Home links to separate tools and lists bookmarks and recent topics in session storage. Health library searches the English MedlinePlus catalogue. Try “What causes asthma?” or “Diabetes symptoms”. Select a section to change the displayed excerpt. The original three-topic classifier remains available through the API only.

The server downloads the latest compressed English/Spanish health topic XML listed at https://medlineplus.gov/xml.html, extracts English entries, and caches the result per worker for 12 hours. A failed refresh retains the previous catalogue. The first load requires outbound HTTPS access to medlineplus.gov. GET /library/topics supplies titles, synonyms and the snapshot date. GET /library/topics/{id} supplies article sections. The React search runs locally. Only the requested ID is sent to this API, which may appear in access logs. No user query goes to Gemini for this feature.

Search uses words and phrases, selected Telugu and Hindi aliases and section-heading matches. Results are formatted excerpts from MedlinePlus.gov, US National Library of Medicine. They are general educational resources, not diagnosis, individualized treatment, emergency triage or a complete answer to every query. US-specific information may not apply locally. Test with python -m unittest test_health_library from backend and node --test frontend/topicSearch.test.mjs from the project root.

### Translation and speech

Choose తెలుగు, open the library, select ఆస్తమా కారణాలు and tap వినండి. POST /library/translate resolves public topic IDs and translates visible titles or the selected section with Gemini. Translations are cached, may contain errors and are labelled with a link to the original. Unsupported searches may need the English name. If the API or quota is unavailable, retry or use the English original. The A–Z index follows English source names.

The reader tries a matching device voice, then GET /tts for public excerpts. This sends text to Google and can leave text in URL logs. For generated answers the server fallback requires a separate click. Use public examples only. Microphone access and available speech engines depend on the browser.

## AI assistant and analytics

POST /assistant streams Gemini responses as newline-delimited JSON for public study and business examples. It sends the previous exchange for follow-ups. The keyword screen and model instructions cannot guarantee filtering. Both new endpoints require the same Gemini settings as Document Lab and share a per-worker request limit. Test with python -m unittest test_workspace from backend. These tests mock Gemini.

Analytics shows the last 100 assistant and document requests in this tab. Token counts omit embeddings and catalogue translations. Signing out clears metrics, bookmarks and recent topics.

## Document Lab

Enter as a guest and choose Document Lab. Select one or two files with up to 16,000 combined characters including labels. Two files share one retrieval pool, so verify that evidence covers both before drawing comparisons. The separate /documents route uses a fictional advertising report, or public non-medical PDF, TXT, CSV or Markdown files. The original prevention demo is unchanged.

1. Check Generate with Gemini and select the cost-per-order question. Expect Video at ₹400 versus Search at ₹500, a ₹100 difference.
2. Ask "How will its budget change?" with the previous question included. Inspect the June passage. Only the last question carries over, not the previous answer.
3. Try the profit margin example. The document lacks profit data. Verify that the answer abstains or explains the missing data. Compare English, Telugu and Hindi via the language selector.

POST /documents/pdf runs pypdf in a separate process with a six-second timeout and Linux resource limits. No OCR. POST /documents/ask takes document, question, previous, language and online. It ranks up to four excerpts by character TF-IDF, optionally blended with Gemini embedding cosine scores. If embeddings fail it attempts generation with lexical matches. The generation model produces JSON with supporting quotes. Quote validation checks source membership after whitespace normalization, not entailment or factual accuracy. Invalid responses are withheld. Generation token counts exclude embeddings.

Online use needs LLM_PROVIDER=gemini, ENABLE_LLM=1 and GEMINI_API_KEY. Each online question may issue two API calls. Embeddings are recomputed per turn. Search without generation requires no API key. This module does not use OpenAI. The nine-sample restriction below applies only to the legacy prevention API.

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
Use the Health library page or visit http://127.0.0.1:8000/docs directly.

## Two-minute walkthrough

1. Use guest access and search for “What causes asthma?” Inspect the linked section and MedlinePlus source.
2. Open Health library to browse by initial. Choose a heading or listen to the excerpt.
3. Open Document Lab for Gemini generation on a fictional campaign report.

## Provider setup for the separate legacy prevention API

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

The legacy classifier supports three prevention topics. The legacy medical_kb.py is unused. Summaries and translations in backend/prevention.py are project-authored, clinically unreviewed and linked to WHO fact sheets. Substring filters can miss unsafe requests. The demo is unsuitable for patient use or emergencies.

Browser speech availability varies. Voice services can transmit audio or text externally. Existing account tokens are placeholders and clinic contacts and benefit records are sample data. Run locally with fictional data. Keep paid calls disabled on public deployments until authentication, quotas, CORS restrictions and spending controls are in place.
