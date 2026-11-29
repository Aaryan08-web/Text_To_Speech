# Cadence — AI-Powered Audiobook Platform

> **Every book has a voice.**  
> Cadence is an intelligent audiobook studio designed to transform uploaded literary and technical manuscripts into expressive audio narrations and clear, educational AI chapter explanations.

---

## Table of Contents

1. [Overview](#overview)
2. [Key Features](#key-features)
3. [Technology Stack](#technology-stack)
4. [Project Structure](#project-structure)
5. [Prerequisites](#prerequisites)
6. [Database Setup (PostgreSQL 16)](#database-setup-postgresql-16)
7. [Backend Setup (FastAPI & Python 3.14)](#backend-setup-fastapi--python-314)
8. [Frontend Setup (React 19 & Vite)](#frontend-setup-react-19--vite)
9. [Google OAuth 2.0 Configuration](#google-oauth-20-configuration)
10. [Google Gemini AI Configuration](#google-gemini-ai-configuration)
11. [Running the Application](#running-the-application)
12. [Testing & Verification](#testing--verification)
13. [Security Architecture](#security-architecture)
14. [Troubleshooting & Common Issues](#troubleshooting--common-issues)
15. [License](#license)

---

## Overview

Cadence offers two distinct listening experiences:

1. **Mode 1: Complete Audiobook**
   - Extracts and preserves original book text word-for-word, partitioned chapter by chapter.
   - Retains front matter, introductions, and section sequencing without summarizing or rewriting.
   - Converts the original text directly into voice audio using configurable narration styles.

2. **Mode 2: AI Chapter Explanation**
   - Employs Google Gemini models (`gemini-4-hydrogen`, `gemini-1.5-pro`, or `gemini-2.0-flash`) server-side to break down complex or dense concepts.
   - For long chapters (>3,500 words), uses an automated chunking and recursive synthesis pipeline to ensure high coherence without context degradation.
   - Generates structured, educational summaries ready for text-to-speech audio narration.

---

## Technology Stack

### Frontend
- **Framework:** React 19, TypeScript
- **Bundler & Tooling:** Vite 8, `@tailwindcss/vite`
- **Styling:** Tailwind CSS v4, Lucide React icons, Framer Motion
- **Navigation:** React Router v7 with protected route guards
- **Audio & Visualizer:** HTML5 Audio + Web Audio API (`AudioContext`, `AnalyserNode`) driving dynamic waveform visualizations (`VoicePoweredOrb`)

### Backend
- **Framework:** Python 3.14.0, FastAPI 0.115, Pydantic v2
- **Database ORM:** SQLAlchemy 2.0 with `psycopg 3` (binary driver)
- **Security:** Native `bcrypt` (12 salt rounds), `python-jose` (JWT HS256), PKCE (RFC 7636) S256 OAuth exchange
- **Document Processing:** `pypdf 5.1`, `python-docx 1.1`, fallback multi-encoding text decoding (`utf-8`, `utf-16`, `latin-1`)
- **AI Integration:** Google GenAI SDK (`google-genai` 1.5+)
- **Speech Synthesis:** Extensible `TTSProvider` modular interface

### Database
- **Engine:** PostgreSQL 16
- **Architecture:** Relational schema with UUID primary keys, foreign key cascades, and composite unique constraints

---

## Project Structure

```text
cadence/
├── .env.example                     # Root frontend environment variable templates
├── .gitignore                       # Git ignore rules (secrets, venv, storage, caches)
├── package.json                     # Frontend scripts and Node dependencies
├── tsconfig.json                    # TypeScript compiler options and @/* aliases
├── vite.config.ts                   # Vite bundler, Tailwind CSS v4 plugin, and asset resolvers
├── index.html                       # HTML5 entrypoint with dark theme metadata
│
├── Frontend/                        # React Frontend Source
│   └── src/
│       ├── components/              # Modular UI components
│       │   ├── audio/               # AudioPlayerBar, seeking, speed selectors
│       │   ├── layout/              # StudioLayout, navigation containers
│       │   ├── library/             # BookCard, library search controls
│       │   ├── navigation/          # FloatingNav, header bars
│       │   ├── ui/                  # Buttons, animated switches, fluid backgrounds
│       │   └── upload/              # BookUploadZone (drag-and-drop file ingestion)
│       ├── config/                  # Brand configuration, constants, and endpoints
│       ├── contexts/                # AuthContext, AudioPlayerContext
│       ├── lib/                     # Utility helpers (cn, formatting)
│       ├── pages/                   # App routes (Landing, Library, Studio, Upload, Auth)
│       ├── routes/                  # AppRoutes, ProtectedRoute, PublicOnlyRoute
│       ├── services/                # API client (fetch wrapper with credentials)
│       ├── styles/                  # Global Tailwind CSS directives
│       ├── types/                   # Shared TypeScript data models
│       ├── App.tsx                  # Main component wrapper
│       └── main.tsx                 # Client entry point
│
├── backend/                         # FastAPI Python Backend
│   ├── .env.example                 # Backend environment variable template
│   ├── requirements.txt             # Python 3.14 dependencies
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/              # Modular API controllers
│   │   │       ├── audio.py         # Audio streaming & progress persistence
│   │   │       ├── auth.py          # Email auth, Google OAuth PKCE, logout
│   │   │       ├── books.py         # Book upload, metadata, and deletion
│   │   │       ├── chapters.py      # Chapter retrieval and AI explanation trigger
│   │   │       ├── library.py       # User-owned book catalog listing
│   │   │       ├── narration.py     # TTS generation dispatch
│   │   │       └── users.py         # User preferences and profile
│   │   ├── core/                    # Core configuration and security
│   │   │   ├── config.py            # Pydantic Settings (.env loader)
│   │   │   ├── dependencies.py      # Auth and ownership validation dependencies
│   │   │   └── security.py          # Native bcrypt, JWT, and PKCE generators
│   │   ├── database/                # Database layer
│   │   │   ├── connection.py        # SQLAlchemy engine and session factory
│   │   │   └── models.py            # Declarative PostgreSQL ORM models
│   │   ├── schemas/                 # Pydantic request/response schemas
│   │   │   ├── audio.py
│   │   │   ├── auth.py
│   │   │   └── books.py
│   │   ├── services/                # Business logic services
│   │   │   ├── chapter_detector.py  # Regex heading detector + fallback chunker
│   │   │   ├── document_processor.py# PDF, DOCX, and TXT extractors
│   │   │   ├── explanation_service.py # Orchestrator for chapter explanations
│   │   │   ├── gemini_service.py    # Google Gemini client with retries
│   │   │   ├── google_auth.py       # Google OAuth authorization & token exchange
│   │   │   ├── storage_service.py   # Safe file storage with path traversal guards
│   │   │   └── tts_service.py       # Abstract TTSProvider architecture
│   │   └── main.py                  # FastAPI application entrypoint and CORS
│   └── tests/                       # Automated backend test suites
│       ├── test_auth_and_api.py     # Auth unit tests & PKCE validation
│       ├── test_doc_and_ai.py       # Document parsers & AI chunking unit tests
│       ├── test_full_auth_flow.py   # In-memory integration auth & IDOR tests
│       ├── test_live_api_and_routes.py # Live end-to-end user journeys
│       └── test_live_postgresql.py  # Live PostgreSQL CRUD, FK, & cascade tests
│
└── database/                        # Database schemas and migrations
    ├── README.md                    # Database management notes
    ├── migrations/                  # Versioned SQL migrations
    └── schemas/
        └── schema.sql               # Canonical PostgreSQL 16 schema
```

---

## Prerequisites

Ensure the following tools are installed on your workstation:

- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **Python**: 3.14.0 (or Python 3.11–3.13)
- **Docker**: Docker Desktop (or local PostgreSQL 16 service)
- **Git**: For version control

---

## Database Setup (PostgreSQL 16)

Cadence requires a running PostgreSQL 16 database named `ai_audiobook`.

### Option A: Using Docker (Recommended)

1. Start a PostgreSQL container named `cadence-postgres`:
   ```bash
   docker run -d \
     --name cadence-postgres \
     -e POSTGRES_USER=postgres \
     -e POSTGRES_PASSWORD=postgres \
     -e POSTGRES_DB=ai_audiobook \
     -p 5432:5432 \
     postgres:16
   ```

2. If the container already exists from a previous session, simply start it:
   ```bash
   docker start cadence-postgres
   ```

3. Initialize the database schema:
   ```bash
   docker exec -i cadence-postgres psql -U postgres -d ai_audiobook < database/schemas/schema.sql
   ```

### Option B: Using a Native PostgreSQL Server

1. Open your `psql` console and create the database:
   ```sql
   CREATE DATABASE ai_audiobook;
   ```
2. Apply the canonical schema:
   ```bash
   psql -U postgres -d ai_audiobook -f database/schemas/schema.sql
   ```

---

## Backend Setup (FastAPI & Python 3.14)

1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   - **Windows (PowerShell):**
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   - **Windows (Command Prompt):**
     ```cmd
     venv\Scripts\activate.bat
     ```
   - **Linux / macOS:**
     ```bash
     source venv/bin/activate
     ```

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Configure environment variables:
   ```bash
   # Copy the example file
   cp .env.example .env
   ```

6. Open `backend/.env` in your editor and configure the variables:
   ```env
   APP_NAME=Cadence API
   ENVIRONMENT=development
   FRONTEND_ORIGIN=http://localhost:3000

   # PostgreSQL connection string
   DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/ai_audiobook

   # Security: Replace with a random 64-character string in production
   SESSION_SECRET_KEY=replace_with_a_strong_random_64_char_secret
   ACCESS_TOKEN_EXPIRE_MINUTES=10080
   COOKIE_SECURE=false
   COOKIE_SAMESITE=lax

   # Google AI Studio / Gemini API (Server-side only)
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-4-hydrogen

   # Google OAuth 2.0 / OpenID Connect
   GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   GOOGLE_REDIRECT_URI=http://localhost:8000/api/v1/auth/google/callback

   # Local file storage
   STORAGE_ROOT=./storage
   MAX_UPLOAD_SIZE_MB=50

   # TTS Provider (leave unconfigured until vendor is selected)
   TTS_PROVIDER=unconfigured
   ```

---

## Frontend Setup (React 19 & Vite)

1. Navigate to the project root:
   ```bash
   cd ..
   ```

2. Install Node dependencies:
   ```bash
   npm install
   ```

3. (Optional) Create a root `.env` file if you wish to override defaults:
   ```env
   VITE_API_BASE_URL=http://localhost:8000/api/v1
   VITE_BRAND_NAME=Cadence
   ```

---

## Google OAuth 2.0 Configuration

To enable one-click Google Sign-In with PKCE:

1. Visit the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project.
3. Configure the **OAuth consent screen** (User Type: External, Scopes: `openid`, `email`, `profile`).
4. Under **Credentials**, click **Create Credentials** -> **OAuth client ID**:
   - **Application Type:** Web application
   - **Name:** Cadence Web Client
   - **Authorized JavaScript origins:**
     - `http://localhost:3000`
   - **Authorized redirect URIs:**
     - `http://localhost:8000/api/v1/auth/google/callback`
5. Copy the generated **Client ID** and **Client Secret** into your `backend/.env` file.

---

## Google Gemini AI Configuration

To enable Mode 2 AI Chapter Explanations:

1. Visit [Google AI Studio](https://aistudio.google.com/) and click **Get API Key**.
2. Create an API key and copy it.
3. Paste the key into `backend/.env`:
   ```env
   GEMINI_API_KEY=AIzaSy...
   GEMINI_MODEL=gemini-4-hydrogen
   ```
4. If the key is left as `"your_key_here"` or unconfigured, the backend safely reports `gemini_configured: false` on the `/health` endpoint and raises a descriptive 503 error when explanation generation is requested.

---

## Running the Application

### 1. Start the PostgreSQL Container
```powershell
docker start cadence-postgres
```

### 2. Start the FastAPI Backend Server
```powershell
cd backend
.\venv\Scripts\activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
- API Base: `http://localhost:8000/api/v1`
- Interactive OpenAPI Docs: `http://localhost:8000/docs`
- Health Probe: `http://localhost:8000/api/v1/health`

### 3. Start the React Frontend Dev Server
Open a second terminal at the project root:
```powershell
npm run dev
```
- Web Application: `http://localhost:3000`

---

## Testing & Verification

Cadence includes comprehensive unit, integration, and live database test suites.

### Run All Unit and Integration Tests
```bash
python -c "
import sys, asyncio
sys.path.insert(0, 'backend')
from tests import test_auth_and_api, test_doc_and_ai, test_full_auth_flow

test_full_auth_flow.setup_module()
try:
    test_auth_and_api.test_app_imports_and_health()
    test_auth_and_api.test_security_hash_and_verify()
    test_auth_and_api.test_session_token_lifecycle()
    test_auth_and_api.test_pkce_generation()
    test_auth_and_api.test_oauth_state_and_pkce_ttl()
    test_auth_and_api.test_google_login_redirect_url()
    test_auth_and_api.test_google_callback_missing_params()
    test_auth_and_api.test_google_callback_user_denied()
    test_auth_and_api.test_google_callback_invalid_state()
    test_auth_and_api.test_unauthenticated_protected_route()
    test_auth_and_api.test_google_oauth_missing_config()
    test_full_auth_flow.test_full_email_registration_and_login()
    test_full_auth_flow.test_bearer_token_authorization()
    test_full_auth_flow.test_google_oauth_callback_flow_and_linking()
    test_full_auth_flow.test_user_data_isolation()
    test_doc_and_ai.test_chapter_detector_regex_patterns()
    test_doc_and_ai.test_chapter_detector_unstructured_fallback()
    test_doc_and_ai.test_gemini_chunking_utility()
    asyncio.run(test_doc_and_ai.test_txt_extraction_and_empty_check())
    asyncio.run(test_doc_and_ai.test_docx_extraction())
    asyncio.run(test_doc_and_ai.test_tts_service_interface())
    print('All unit and integration tests passed successfully.')
finally:
    test_full_auth_flow.teardown_module()
"
```

### Run Frontend Static Analysis & Build Checks
```bash
# Type check without emitting
npm run lint

# Production build check
npm run build
```

---

## Security Architecture

1. **Authentication:**
   - Dual-flow authentication: Email/Password (salted bcrypt, 12 rounds) and Google OAuth 2.0 PKCE.
   - Passwords truncated at 72 bytes safely before hashing to prevent DoS attacks.
   - Session stored in HTTP-only, SameSite-restricted signed JWT cookie (`cadence_session`).

2. **Authorization & IDOR Protection:**
   - Multi-tenant isolation enforced at the database level: all book, chapter, and audio lookups filter on `Book.user_id == current_user.id`.
   - Direct requests for another user's content return `404 Not Found` rather than `403 Forbidden`, preventing resource ID enumeration.

3. **Storage & File Upload Hardening:**
   - Upload size strictly bounded to 50 MB (`MAX_UPLOAD_SIZE_MB`).
   - Extensions checked against whitelist (`.pdf`, `.docx`, `.txt`) and validated against MIME types.
   - Files stored using UUID keys; paths resolved using `resolve()` and checked against `storage_root` to eliminate path traversal (`../`) attacks.

4. **CSRF & OAuth Replay Defenses:**
   - OAuth flow uses cryptographic state tokens and SHA-256 PKCE code challenges.
   - States expire in 10 minutes (TTL) and are single-use consumed upon callback receipt.

---

## Troubleshooting & Common Issues

### 1. `AttributeError: module 'bcrypt' has no attribute '__about__'`
- **Cause:** Legacy `passlib` version is incompatible with Python 3.14 and `bcrypt 4.0+`.
- **Solution:** Cadence uses native `bcrypt.hashpw` and `bcrypt.checkpw` in `app/core/security.py`. Ensure your virtual environment uses `bcrypt>=4.0.0`.

### 2. Google OAuth Redirect URI Mismatch (`redirect_uri_mismatch`)
- **Cause:** The redirect URI in Google Cloud Console does not match `GOOGLE_REDIRECT_URI` in `backend/.env`.
- **Solution:** Ensure `http://localhost:8000/api/v1/auth/google/callback` is listed in your Google Cloud Console Authorized redirect URIs.

### 3. PostgreSQL TCP Connection Refused (`port 5432`)
- **Cause:** The Docker container is stopped or PostgreSQL service is inactive.
- **Solution:** Run `docker start cadence-postgres` or verify with `docker ps`.

### 4. 503 Service Unavailable on AI Chapter Explanation
- **Cause:** `GEMINI_API_KEY` is not set or retains the placeholder string `"your_key_here"`.
- **Solution:** Supply a valid key from Google AI Studio in `backend/.env`.

---

## License

MIT License. Designed and built with the Cadence AI Audiobook Platform engineering standards.
