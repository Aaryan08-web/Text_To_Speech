export const BRAND_CONFIG = {
  name: import.meta.env.VITE_BRAND_NAME || "Cadence",
  tagline: "Intelligent Audiobook Studio",
  description:
    "Turn the books you love into immersive audio experiences, with intelligent chapter explanations and expressive narration.",
  apiBaseUrl:
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1",
} as const;

export const SUPPORTED_BOOK_EXTENSIONS = [".pdf", ".docx", ".txt"] as const;
export const SUPPORTED_BOOK_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
] as const;

export const MAX_UPLOAD_SIZE_MB = 50;
export const MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024;

export const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;
