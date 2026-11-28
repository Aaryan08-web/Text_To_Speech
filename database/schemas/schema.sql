-- PostgreSQL Schema for Cadence AI Audiobook Platform
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    email VARCHAR(320) NOT NULL UNIQUE,
    password_hash VARCHAR(255),
    avatar_url VARCHAR(1024),
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_users_email ON users (email);

CREATE TABLE IF NOT EXISTS oauth_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL,
    provider_user_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_oauth_provider_user UNIQUE (provider, provider_user_id)
);

CREATE INDEX IF NOT EXISTS ix_oauth_accounts_user_id ON oauth_accounts (user_id);

CREATE TABLE IF NOT EXISTS books (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(300) NOT NULL,
    author VARCHAR(200),
    original_filename VARCHAR(300) NOT NULL,
    mime_type VARCHAR(120) NOT NULL,
    storage_key VARCHAR(500) NOT NULL UNIQUE,
    default_mode VARCHAR(32) NOT NULL DEFAULT 'complete_audiobook'
        CHECK (default_mode IN ('complete_audiobook', 'ai_explanation')),
    processing_status VARCHAR(32) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_books_user_id ON books (user_id);

CREATE TABLE IF NOT EXISTS chapters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    chapter_number INTEGER NOT NULL CHECK (chapter_number > 0),
    title VARCHAR(300) NOT NULL,
    extracted_text TEXT NOT NULL,
    explanation_text TEXT,
    processing_status VARCHAR(32) NOT NULL DEFAULT 'completed',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_book_chapter_number UNIQUE (book_id, chapter_number)
);

CREATE INDEX IF NOT EXISTS ix_chapters_book_id_number ON chapters (book_id, chapter_number);

CREATE TABLE IF NOT EXISTS audio_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    audio_mode VARCHAR(32) NOT NULL CHECK (audio_mode IN ('complete_audiobook', 'ai_explanation')),
    voice_id VARCHAR(100) NOT NULL,
    emotion_style VARCHAR(64) NOT NULL DEFAULT 'neutral',
    storage_key VARCHAR(500),
    duration DOUBLE PRECISION,
    processing_status VARCHAR(32) NOT NULL DEFAULT 'pending',
    provider_name VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_audio_files_chapter_mode ON audio_files (chapter_id, audio_mode);

CREATE TABLE IF NOT EXISTS listening_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    audio_mode VARCHAR(32) NOT NULL DEFAULT 'complete_audiobook',
    current_position INTEGER NOT NULL DEFAULT 0 CHECK (current_position >= 0),
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_listening_progress_key UNIQUE (user_id, book_id, chapter_id, audio_mode)
);

CREATE INDEX IF NOT EXISTS ix_listening_progress_user_id ON listening_progress (user_id);

CREATE TABLE IF NOT EXISTS user_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    preferred_voice VARCHAR(100) NOT NULL DEFAULT 'studio-clara',
    narration_style VARCHAR(64) NOT NULL DEFAULT 'neutral',
    playback_speed DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    auto_advance_chapter BOOLEAN NOT NULL DEFAULT TRUE,
    resume_last_position BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
