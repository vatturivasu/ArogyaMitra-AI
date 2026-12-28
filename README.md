# ArogyaMitra AI

A multilingual prevention information demo built with React, FastAPI and SQLite.
Try the same question in Telugu, Hindi and English, inspect the source and compare local retrieval with optional Gemini or OpenAI function calling.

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
