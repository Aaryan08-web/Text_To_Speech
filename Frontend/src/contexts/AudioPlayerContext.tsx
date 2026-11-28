import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { apiClient } from "@/services/api";
import type {
  AudioPlaybackStatus,
  Book,
  Chapter,
  ListeningMode,
  LocalAudioTrack,
  NarrationStyleId,
} from "@/types";

interface AudioPlayerContextValue {
  activeBook: Book | null;
  activeChapters: Chapter[];
  currentChapterIndex: number;
  currentTrack: LocalAudioTrack | null;
  listeningMode: ListeningMode;
  selectedVoiceId: string;
  selectedStyleId: NarrationStyleId;
  playbackStatus: AudioPlaybackStatus;
  errorMessage: string | null;
  currentTime: number;
  duration: number;
  playbackSpeed: number;
  volume: number;
  analyserNode: AnalyserNode | null;
  isPlaying: boolean;
  setListeningMode: (mode: ListeningMode) => void;
  setSelectedVoiceId: (voiceId: string) => void;
  setSelectedStyleId: (styleId: NarrationStyleId) => void;
  loadBookChapter: (
    book: Book,
    chapters: Chapter[],
    chapterIndex: number,
    mode: ListeningMode,
    resumePosition?: number
  ) => void;
  loadLocalAudioFile: (file: File) => void;
  togglePlayPause: () => Promise<void>;
  play: () => Promise<void>;
  pause: () => void;
  seek: (seconds: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  setVolume: (vol: number) => void;
  nextChapter: () => void;
  previousChapter: () => void;
  clearTrack: () => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextValue | null>(null);

export const AudioPlayerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const lastProgressSyncRef = useRef<number>(0);

  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [activeChapters, setActiveChapters] = useState<Chapter[]>([]);
  const [currentChapterIndex, setCurrentChapterIndex] = useState<number>(0);
  const [currentTrack, setCurrentTrack] = useState<LocalAudioTrack | null>(null);
  const [listeningMode, setListeningModeState] =
    useState<ListeningMode>("complete_audiobook");
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>("studio-clara");
  const [selectedStyleId, setSelectedStyleId] =
    useState<NarrationStyleId>("neutral");
  const [playbackStatus, setPlaybackStatus] =
    useState<AudioPlaybackStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeedState] = useState<number>(1);
  const [volume, setVolumeState] = useState<number>(0.9);
  const [analyserState, setAnalyserState] = useState<AnalyserNode | null>(null);

  const ensureAudioGraph = useCallback(async () => {
    const audioEl = audioRef.current;
    if (!audioEl) return;

    if (!audioContextRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.3;
      analyser.minDecibels = -90;
      analyser.maxDecibels = -10;

      const source = ctx.createMediaElementSource(audioEl);
      source.connect(analyser);
      analyser.connect(ctx.destination);

      audioContextRef.current = ctx;
      sourceNodeRef.current = source;
      analyserRef.current = analyser;
      setAnalyserState(analyser);
    }

    if (audioContextRef.current.state === "suspended") {
      await audioContextRef.current.resume();
    }
  }, []);

  const syncProgressToBackend = useCallback(
    (position: number, completed: boolean) => {
      if (!currentTrack?.bookId || !currentTrack?.chapterId) return;
      const now = Date.now();
      if (!completed && now - lastProgressSyncRef.current < 5000) return;
      lastProgressSyncRef.current = now;

      apiClient
        .saveListeningProgress({
          book_id: currentTrack.bookId,
          chapter_id: currentTrack.chapterId,
          audio_mode: currentTrack.mode,
          current_position: Math.floor(position),
          completed,
        })
        .catch(() => {
          // Silently ignore when backend is offline
        });
    },
    [currentTrack]
  );

  // Initialize hidden HTMLAudioElement once
  useEffect(() => {
    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.preload = "metadata";
    audio.volume = volume;
    audio.playbackRate = playbackSpeed;
    audioRef.current = audio;

    const handleLoadStart = () => {
      setPlaybackStatus("loading");
      setErrorMessage(null);
    };

    const handleCanPlay = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      setPlaybackStatus((prev) => (prev === "loading" ? "paused" : prev));
    };

    const handlePlay = () => {
      setPlaybackStatus("playing");
      setErrorMessage(null);
    };

    const handlePause = () => {
      if (!audio.ended) {
        setPlaybackStatus("paused");
      }
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };

    const handleEnded = () => {
      setPlaybackStatus("completed");
      setCurrentTime(audio.duration || 0);
    };

    const handleError = () => {
      if (!audio.src) return;
      setPlaybackStatus("error");
      setErrorMessage("Unable to decode or stream the selected audio source.");
    };

    audio.addEventListener("loadstart", handleLoadStart);
    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.pause();
      audio.removeEventListener("loadstart", handleLoadStart);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }

      try {
        sourceNodeRef.current?.disconnect();
        analyserRef.current?.disconnect();
        if (
          audioContextRef.current &&
          audioContextRef.current.state !== "closed"
        ) {
          audioContextRef.current.close();
        }
      } catch {
        // ignore teardown errors
      }
    };
  }, []);

  useEffect(() => {
    if (playbackStatus === "playing") {
      syncProgressToBackend(currentTime, false);
    } else if (playbackStatus === "completed") {
      syncProgressToBackend(currentTime, true);
    }
  }, [currentTime, playbackStatus, syncProgressToBackend]);

  const loadBookChapter = useCallback(
    (
      book: Book,
      chapters: Chapter[],
      chapterIndex: number,
      mode: ListeningMode,
      resumePosition = 0
    ) => {
      const chapter = chapters[chapterIndex];
      if (!chapter) return;

      const audio = audioRef.current;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }

      setActiveBook(book);
      setActiveChapters(chapters);
      setCurrentChapterIndex(chapterIndex);
      setListeningModeState(mode);
      setErrorMessage(null);

      const matchingAudio = chapter.audio_files?.find(
        (af) => af.audio_mode === mode && af.audio_url
      );

      if (matchingAudio && matchingAudio.audio_url && audio) {
        audio.src = matchingAudio.audio_url;
        audio.currentTime = resumePosition;
        audio.playbackRate = playbackSpeed;
        setCurrentTime(resumePosition);
        setDuration(matchingAudio.duration ?? 0);
        setPlaybackStatus("loading");
        setCurrentTrack({
          id: matchingAudio.id,
          title: chapter.title,
          subtitle: `${book.title} · Chapter ${chapter.chapter_number}`,
          bookTitle: book.title,
          chapterTitle: chapter.title,
          mode,
          audioUrl: matchingAudio.audio_url,
          durationSeconds: matchingAudio.duration,
          chapterId: chapter.id,
          bookId: book.id,
        });
      } else {
        if (audio) {
          audio.pause();
          audio.removeAttribute("src");
          audio.load();
        }
        setCurrentTime(0);
        setDuration(0);
        setPlaybackStatus("unavailable");
        setCurrentTrack({
          id: `${chapter.id}-${mode}`,
          title: chapter.title,
          subtitle: `${book.title} · Chapter ${chapter.chapter_number}`,
          bookTitle: book.title,
          chapterTitle: chapter.title,
          mode,
          audioUrl: null,
          durationSeconds: null,
          chapterId: chapter.id,
          bookId: book.id,
          statusReason:
            "Audio narration is pending because a TTS provider is not yet configured on the backend.",
        });
      }
    },
    [playbackSpeed]
  );

  const loadLocalAudioFile = useCallback(
    (file: File) => {
      const audio = audioRef.current;
      if (!audio) return;

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }

      const objectUrl = URL.createObjectURL(file);
      objectUrlRef.current = objectUrl;

      audio.src = objectUrl;
      audio.currentTime = 0;
      audio.playbackRate = playbackSpeed;
      setCurrentTime(0);
      setDuration(0);
      setErrorMessage(null);
      setPlaybackStatus("loading");

      const cleanTitle = file.name.replace(/\.[^/.]+$/, "");
      setActiveBook(null);
      setActiveChapters([]);
      setCurrentChapterIndex(0);
      setCurrentTrack({
        id: `local-${Date.now()}`,
        title: cleanTitle,
        subtitle: "Local audio playback",
        bookTitle: cleanTitle,
        chapterTitle: "Local Audio Track",
        mode: listeningMode,
        audioUrl: objectUrl,
        durationSeconds: null,
        isLocalFile: true,
      });
    },
    [listeningMode, playbackSpeed]
  );

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack?.audioUrl) {
      setPlaybackStatus("unavailable");
      return;
    }

    try {
      await ensureAudioGraph();
      await audio.play();
    } catch (err) {
      setPlaybackStatus("error");
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Playback was blocked or the audio stream failed."
      );
    }
  }, [currentTrack, ensureAudioGraph]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const togglePlayPause = useCallback(async () => {
    if (playbackStatus === "playing") {
      pause();
    } else {
      await play();
    }
  }, [pause, play, playbackStatus]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    const clamped = Math.max(0, Math.min(seconds, audio.duration || seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setPlaybackSpeed = useCallback((speed: number) => {
    setPlaybackSpeedState(speed);
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const setListeningMode = useCallback(
    (mode: ListeningMode) => {
      setListeningModeState(mode);
      if (activeBook && activeChapters.length > 0) {
        loadBookChapter(activeBook, activeChapters, currentChapterIndex, mode);
      } else if (currentTrack) {
        setCurrentTrack({ ...currentTrack, mode });
      }
    },
    [activeBook, activeChapters, currentChapterIndex, currentTrack, loadBookChapter]
  );

  const nextChapter = useCallback(() => {
    if (!activeBook || currentChapterIndex >= activeChapters.length - 1) return;
    loadBookChapter(
      activeBook,
      activeChapters,
      currentChapterIndex + 1,
      listeningMode
    );
  }, [
    activeBook,
    activeChapters,
    currentChapterIndex,
    listeningMode,
    loadBookChapter,
  ]);

  const previousChapter = useCallback(() => {
    if (!activeBook || currentChapterIndex <= 0) return;
    loadBookChapter(
      activeBook,
      activeChapters,
      currentChapterIndex - 1,
      listeningMode
    );
  }, [
    activeBook,
    activeChapters,
    currentChapterIndex,
    listeningMode,
    loadBookChapter,
  ]);

  const clearTrack = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setCurrentTrack(null);
    setActiveBook(null);
    setActiveChapters([]);
    setCurrentChapterIndex(0);
    setCurrentTime(0);
    setDuration(0);
    setPlaybackStatus("idle");
    setErrorMessage(null);
  }, []);

  return (
    <AudioPlayerContext.Provider
      value={{
        activeBook,
        activeChapters,
        currentChapterIndex,
        currentTrack,
        listeningMode,
        selectedVoiceId,
        selectedStyleId,
        playbackStatus,
        errorMessage,
        currentTime,
        duration,
        playbackSpeed,
        volume,
        analyserNode: analyserState,
        isPlaying: playbackStatus === "playing",
        setListeningMode,
        setSelectedVoiceId,
        setSelectedStyleId,
        loadBookChapter,
        loadLocalAudioFile,
        togglePlayPause,
        play,
        pause,
        seek,
        setPlaybackSpeed,
        setVolume,
        nextChapter,
        previousChapter,
        clearTrack,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  );
};

export function useAudioPlayer(): AudioPlayerContextValue {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) {
    throw new Error("useAudioPlayer must be used within an AudioPlayerProvider");
  }
  return ctx;
}
