# ArogyaMitra AI

A multilingual health information portal built with React, FastAPI and SQLite.

## Home conversation

Ask about asthma symptoms, then try “What causes it?” or “Explain more simply”. Home retains up to 30 exchanges in memory while mounted. New chat or leaving Home clears them. Local matching resolves a topic, section, and optionally a specific source line. Follow-ups reuse the latest selected topic. No free-form user message or transcript is passed to the explanation endpoint. Topic IDs may appear in access logs. Dictation may use a third-party speech provider.

POST /library/explain accepts a public topic ID, section index, optional line index, language and reading style. Gemini rewrites that public passage. The API checks that a supporting quote occurs in the source before displaying a response. This does not verify all claims. Errors fall back to a labelled excerpt. No clinical review has been performed. The keyword checks are incomplete and cannot assess emergencies. Use general questions only. Apply access and cost controls before scaling.

Run python -m unittest test_explain from backend and node --test chat.test.mjs from frontend.

## Health library

Home links to separate tools and lists bookmarks and recent topics in session storage. Health library searches the English MedlinePlus catalogue. Try “What causes asthma?” or “Diabetes symptoms”. Select a section to change the displayed excerpt. The original three-topic classifier remains available through the API only.

The server downloads the latest compressed English/Spanish health topic XML listed at https://medlineplus.gov/xml.html, extracts English entries, and caches the result per worker for 12 hours. A failed refresh retains the previous catalogue. The first load requires outbound HTTPS access to medlineplus.gov. GET /library/topics supplies titles, synonyms and the snapshot date. GET /library/topics/{id} supplies article sections. The React search runs locally. Only the requested ID is sent to this API, which may appear in access logs. No user query goes to Gemini for this feature.

Search uses words and phrases, selected Telugu and Hindi aliases and section-heading matches. Results are formatted excerpts from MedlinePlus.gov, US National Library of Medicine. They are general educational resources, not diagnosis, individualized treatment, emergency triage or a complete answer to every query. US-specific information may not apply locally. Test with python -m unittest test_health_library from backend and node --test frontend/topicSearch.test.mjs from the project root.

### Translation and speech

Choose తెలుగు, open the library, select ఆస్తమా కారణాలు and tap వినండి. POST /library/translate resolves public topic IDs and translates visible titles or the selected section with Gemini. Translations are cached, may contain errors and are labelled with a link to the original. Unsupported searches may need the English name. If the API or quota is unavailable, retry or use the English original. The A–Z index follows English source names.

The reader tries a matching device voice, then GET /tts for public excerpts. This sends text to Google and can leave text in URL logs. For chat playback the same fallback can send the public explanation to Google when a matching device voice is unavailable. Use public examples only. Microphone access and available speech engines depend on the browser.

## Diagnosis guide and care resources

The /assistant page matches a named condition to a public MedlinePlus diagnosis or testing heading. It never infers a disease from symptoms. The page links to the original article and can play translations. Five common topics also have brief Telugu summaries if Gemini fails. These explanations are educational and have not had clinical review. The catalogue and speech still require network access.

The /tests page provides multilingual introductions with MedlinePlus links. The schemes page links to official portals. The centers page requests geolocation only when asked. No sample eligibility estimates or fictional clinic contacts are served.

The previous general chat, document upload, sample schemes and sample centers API routes are retired. Old document bookmarks redirect to medical tests. Retired routes return to Home. Deploy the frontend and backend together. Gemini translates and explains public catalogue passages. Configure ENABLE_LLM=1, LLM_PROVIDER=gemini and GEMINI_API_KEY on the backend. Keep credentials out of the frontend. Run python -m unittest test_workspace test_health_library test_guidance from backend.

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

1. Search directly from Home for “What causes asthma?” Inspect the linked section and MedlinePlus source.
2. Open Health library to browse by initial. Choose a heading or listen to the excerpt.
3. Switch to తెలుగు and choose వ్యాధి నిర్ధారణ. Try ఆస్తమాను ఎలా నిర్ధారిస్తారు? and listen to the result. Open వైద్య పరీక్షలు and open a test guide.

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
