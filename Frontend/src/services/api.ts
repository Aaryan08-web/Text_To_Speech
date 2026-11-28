import { BRAND_CONFIG } from "@/config/brand";
import type {
  Book,
  Chapter,
  ListeningMode,
  ListeningProgress,
  NarrationStyleId,
  User,
  UserPreferences,
} from "@/types";

export class ApiError extends Error {
  status: number;
  isNetworkError: boolean;

  constructor(message: string, status = 0, isNetworkError = false) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BRAND_CONFIG.apiBaseUrl}${path}`;
  const headers = new Headers(options.headers);

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      "Unable to reach the FastAPI backend server. Start the Python backend to enable live API operations.",
      0,
      true
    );
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data?.detail === "string") {
        detail = data.detail;
      } else if (typeof data?.message === "string") {
        detail = data.message;
      }
    } catch {
      // keep fallback message
    }
    throw new ApiError(detail, response.status, false);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const apiClient = {
  // Health
  healthCheck: () => request<{ status: string; tts_configured: boolean }>("/health"),

  // Auth
  getMe: () => request<User>("/auth/me"),
  login: (payload: { email: string; password: string }) =>
    request<User>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  signup: (payload: { name: string; email: string; password: string }) =>
    request<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  forgotPassword: (payload: { email: string }) =>
    request<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () =>
    request<void>("/auth/logout", {
      method: "POST",
    }),
  getGoogleOAuthStartUrl: () =>
    `${BRAND_CONFIG.apiBaseUrl}/auth/google/login`,

  // User preferences
  getPreferences: () => request<UserPreferences>("/users/preferences"),
  updatePreferences: (payload: Partial<UserPreferences>) =>
    request<UserPreferences>("/users/preferences", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  // Library & Books
  getLibrary: (search?: string) => {
    const query = search ? `?q=${encodeURIComponent(search)}` : "";
    return request<{ books: Book[] }>(`/library${query}`);
  },
  getBook: (bookId: string) => request<Book>(`/books/${bookId}`),
  deleteBook: (bookId: string) =>
    request<void>(`/books/${bookId}`, { method: "DELETE" }),

  uploadBook: (
    file: File,
    metadata: { title?: string; author?: string; default_mode: ListeningMode },
    onProgress?: (percent: number) => void
  ): Promise<Book> => {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append("file", file);
      if (metadata.title) formData.append("title", metadata.title);
      if (metadata.author) formData.append("author", metadata.author);
      formData.append("default_mode", metadata.default_mode);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${BRAND_CONFIG.apiBaseUrl}/books/upload`);
      xhr.withCredentials = true;

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText) as Book);
          } catch {
            reject(new ApiError("Invalid server response", xhr.status));
          }
        } else {
          let message = `Upload failed (${xhr.status})`;
          try {
            const body = JSON.parse(xhr.responseText);
            if (body?.detail) message = body.detail;
          } catch {
            // ignore
          }
          reject(new ApiError(message, xhr.status));
        }
      };

      xhr.onerror = () => {
        reject(
          new ApiError(
            "Unable to reach the FastAPI backend server for file upload.",
            0,
            true
          )
        );
      };

      xhr.send(formData);
    });
  },

  // Chapters & Explanations
  generateChapterExplanation: (bookId: string, chapterId: string) =>
    request<Chapter>(`/chapters/${chapterId}/explain`, {
      method: "POST",
      body: JSON.stringify({ book_id: bookId }),
    }),

  // Narration / TTS
  requestChapterAudio: (payload: {
    chapter_id: string;
    audio_mode: ListeningMode;
    voice_id: string;
    emotion_style: NarrationStyleId;
  }) =>
    request<{
      status: string;
      message: string;
      audio_url: string | null;
      duration: number | null;
    }>("/narration/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Progress
  saveListeningProgress: (payload: {
    book_id: string;
    chapter_id: string;
    audio_mode: ListeningMode;
    current_position: number;
    completed: boolean;
  }) =>
    request<ListeningProgress>("/audio/progress", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};
