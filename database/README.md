# Database Setup (PostgreSQL)

## Schema Overview

- `users`: Primary user accounts (`UUID` primary keys).
- `oauth_accounts`: Linked OAuth 2.0 / OIDC identities (e.g. Google).
- `books`: Uploaded book metadata and object storage keys (never stores binary blobs).
- `chapters`: Extracted original text (`extracted_text`) and Gemini-generated explanations (`explanation_text`).
- `audio_files`: Generated audio metadata and storage keys separated by `audio_mode` (`complete_audiobook` vs `ai_explanation`).
- `listening_progress`: Per-user, per-book, per-chapter resume position.
- `user_preferences`: Default voice, narration style, and playback speed.

## Apply Initial Migration

```bash
createdb ai_audiobook
psql -d ai_audiobook -f database/schemas/schema.sql
```
