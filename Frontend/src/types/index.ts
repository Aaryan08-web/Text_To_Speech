export type ListeningMode = "complete_audiobook" | "ai_explanation";

export type ProcessingStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "not_configured";

export type NarrationStyleId =
  | "neutral"
  | "emotional"
  | "intense"
  | "sarcastic"
  | "professional"
  | "dramatic";

export interface NarrationStyleOption {
  id: NarrationStyleId;
  label: string;
  description: string;
  providerSupported: boolean;
}

export interface VoiceOption {
  id: string;
  name: string;
  accent: string;
  tone: string;
  supportedStyles: NarrationStyleId[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  email_verified: boolean;
  auth_provider: "google" | "email";
  created_at: string;
}

export interface AudioFileMetadata {
  id: string;
  chapter_id: string;
  audio_mode: ListeningMode;
  voice_id: string;
  emotion_style: NarrationStyleId;
  storage_key: string | null;
  audio_url: string | null;
  duration: number | null;
  processing_status: ProcessingStatus;
  provider_name: string | null;
  status_message?: string;
}

export interface Chapter {
  id: string;
  book_id: string;
  chapter_number: number;
  title: string;
  extracted_text: string;
  explanation_text: string | null;
  processing_status: ProcessingStatus;
  word_count: number;
  audio_files?: AudioFileMetadata[];
}

export interface Book {
  id: string;
  user_id: string;
  title: string;
  author: string | null;
  original_filename: string;
  mime_type: string;
  storage_key: string;
  cover_url?: string | null;
  processing_status: ProcessingStatus;
  chapter_count: number;
  default_mode: ListeningMode;
  created_at: string;
  updated_at: string;
  chapters?: Chapter[];
}

export interface ListeningProgress {
  book_id: string;
  chapter_id: string;
  audio_mode: ListeningMode;
  current_position: number;
  completed: boolean;
  updated_at: string;
}

export interface UserPreferences {
  preferred_voice: string;
  narration_style: NarrationStyleId;
  playback_speed: number;
  auto_advance_chapter: boolean;
  resume_last_position: boolean;
}

export type AudioPlaybackStatus =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "completed"
  | "error"
  | "unavailable";

export interface LocalAudioTrack {
  id: string;
  title: string;
  subtitle: string;
  bookTitle: string;
  chapterTitle: string;
  mode: ListeningMode;
  audioUrl: string | null;
  durationSeconds: number | null;
  chapterId?: string;
  bookId?: string;
  isLocalFile?: boolean;
  statusReason?: string;
}
