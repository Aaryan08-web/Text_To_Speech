# Cadence — AI Audiobook Platform

A dark editorial AI-powered audiobook studio offering two distinct listening experiences:

1. **Complete Audiobook** — Extracts and preserves the original uploaded book text chapter by chapter for expressive narration.
2. **AI Chapter Explanation** — Uses Google Gemini on the backend to unpack complex concepts into clear, structured chapter explanations.

## Architecture

- **Frontend (`src/`)**: React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui conventions, Framer Motion, React Router, and OGL/WebGL (`VoicePoweredOrb` wired to Web Audio API `AnalyserNode`).
- **Backend (`backend/`)**: Python, FastAPI, Pydantic, SQLAlchemy, Google AI Studio (`google-genai`), `pypdf`, `python-docx`, Google OAuth 2.0 (PKCE + HTTP-only cookies), and a provider-agnostic TTS interface (`tts_service.py`).
- **Database (`database/`)**: PostgreSQL schema and SQL migrations storing metadata and storage keys (no binary audio/document blobs in SQL).

## Running the Frontend

```bash
npm install
npm run dev
```

Configure optional frontend environment variables in `.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_BRAND_NAME=Cadence
```

## Running the Python FastAPI Backend Locally

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Set `DATABASE_URL`, `SESSION_SECRET_KEY`, `GEMINI_API_KEY`, and Google OAuth credentials in `backend/.env`, apply the PostgreSQL schema (`psql -d ai_audiobook -f ../database/schemas/schema.sql`), and start FastAPI:

```bash
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI documentation is available at `http://localhost:8000/docs`.
