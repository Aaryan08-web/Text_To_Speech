import React, { useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Loader2,
  AlertCircle,
  BookOpen,
  Sparkles,
} from "lucide-react";
import { useAudioPlayer } from "@/contexts/AudioPlayerContext";
import { PLAYBACK_SPEEDS } from "@/config/brand";
import { NARRATION_STYLES, VOICE_CATALOG } from "@/services/voiceCatalog";
import type { NarrationStyleId } from "@/types";
import { cn } from "@/lib/utils";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(
      2,
      "0"
    )}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export const AudioPlayerBar: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  const {
    currentTrack,
    activeChapters,
    currentChapterIndex,
    listeningMode,
    selectedVoiceId,
    selectedStyleId,
    playbackStatus,
    errorMessage,
    currentTime,
    duration,
    playbackSpeed,
    volume,
    setListeningMode,
    setSelectedVoiceId,
    setSelectedStyleId,
    togglePlayPause,
    seek,
    setPlaybackSpeed,
    setVolume,
    nextChapter,
    previousChapter,
  } = useAudioPlayer();

  const [voiceMenuOpen, setVoiceMenuOpen] = useState(false);

  const hasValidAudio = Boolean(currentTrack?.audioUrl);
  const progressPercent =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const canGoPrev = activeChapters.length > 0 && currentChapterIndex > 0;
  const canGoNext =
    activeChapters.length > 0 &&
    currentChapterIndex < activeChapters.length - 1;

  const selectedVoice =
    VOICE_CATALOG.find((v) => v.id === selectedVoiceId) || VOICE_CATALOG[0];

  const cycleSpeed = () => {
    const idx = PLAYBACK_SPEEDS.indexOf(
      playbackSpeed as (typeof PLAYBACK_SPEEDS)[number]
    );
    const next = PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
    setPlaybackSpeed(next);
  };

  return (
    <div className="w-full max-w-3xl mx-auto relative">
      {/* Voice & Narration Style Drawer */}
      {voiceMenuOpen && (
        <div className="mb-3 rounded-2xl bg-[#100D18]/95 border border-[#292337] backdrop-blur-xl p-4 sm:p-5 shadow-2xl">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-medium text-[#F8F7FC]">
                Narration Voice & Style
              </h3>
              <p className="text-xs text-[#716B80] mt-0.5">
                Style availability depends on the configured TTS provider.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setVoiceMenuOpen(false)}
              className="text-xs text-[#A78BFA] hover:text-[#C4B5FD] px-2 py-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              Done
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs text-[#A6A0B5] mb-2">Voice</span>
              <div className="space-y-1.5">
                {VOICE_CATALOG.map((voice) => (
                  <button
                    key={voice.id}
                    type="button"
                    onClick={() => setSelectedVoiceId(voice.id)}
                    className={cn(
                      "w-full text-left px-3 py-2 rounded-xl border text-xs transition-colors",
                      selectedVoiceId === voice.id
                        ? "bg-[#171222] border-[#8B5CF6]/60 text-[#F8F7FC]"
                        : "bg-[#08070D]/60 border-[#292337] text-[#A6A0B5] hover:border-[#3D3452]"
                    )}
                  >
                    <div className="font-medium">{voice.name}</div>
                    <div className="text-[11px] text-[#716B80]">
                      {voice.accent} · {voice.tone}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs text-[#A6A0B5] mb-2">
                Narration Style
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {NARRATION_STYLES.map((style) => {
                  const isSupported =
                    selectedVoice.supportedStyles.includes(style.id) &&
                    style.providerSupported;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() =>
                        setSelectedStyleId(style.id as NarrationStyleId)
                      }
                      className={cn(
                        "text-left px-3 py-2 rounded-xl border text-xs transition-colors",
                        selectedStyleId === style.id
                          ? "bg-[#171222] border-[#8B5CF6]/60 text-[#F8F7FC]"
                          : "bg-[#08070D]/60 border-[#292337] text-[#A6A0B5] hover:border-[#3D3452]"
                      )}
                    >
                      <div className="font-medium truncate">{style.label}</div>
                      <div className="text-[10px] text-[#716B80] mt-0.5">
                        {isSupported ? "Supported" : "Provider pending"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Player Surface */}
      <div
        className={cn(
          "rounded-2xl bg-[#100D18]/85 border border-[#292337] backdrop-blur-xl shadow-2xl",
          compact ? "p-3.5 sm:p-4" : "p-4 sm:p-6"
        )}
      >
        {/* Top Row: Chapter Info + Listening Mode Switch */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-medium text-[#F8F7FC] truncate">
              {currentTrack ? currentTrack.title : "No chapter loaded"}
            </p>
            <p className="text-xs text-[#A6A0B5] truncate mt-0.5">
              {currentTrack
                ? currentTrack.subtitle
                : "Select a book from your library or load an audio file to listen"}
            </p>
          </div>

          <div
            role="group"
            aria-label="Listening mode"
            className="inline-flex items-center p-1 rounded-xl bg-[#08070D] border border-[#292337] shrink-0 self-start sm:self-auto"
          >
            <button
              type="button"
              onClick={() => setListeningMode("complete_audiobook")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap",
                listeningMode === "complete_audiobook"
                  ? "bg-[#171222] text-[#F8F7FC]"
                  : "text-[#716B80] hover:text-[#A6A0B5]"
              )}
            >
              <BookOpen className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>Complete Audiobook</span>
            </button>
            <button
              type="button"
              onClick={() => setListeningMode("ai_explanation")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap",
                listeningMode === "ai_explanation"
                  ? "bg-[#171222] text-[#F8F7FC]"
                  : "text-[#716B80] hover:text-[#A6A0B5]"
              )}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>AI Explanation</span>
            </button>
          </div>
        </div>

        {/* Status Feedback when Unavailable or Error */}
        {(playbackStatus === "unavailable" || playbackStatus === "error") && (
          <div className="mb-3.5 flex items-start gap-2.5 rounded-xl bg-[#171222] border border-[#292337] px-3.5 py-2.5 text-xs text-[#A6A0B5]">
            <AlertCircle className="w-4 h-4 text-[#A78BFA] shrink-0 mt-0.5" />
            <span>
              {errorMessage ||
                currentTrack?.statusReason ||
                "Audio playback is unavailable until an audio file or configured TTS output is attached."}
            </span>
          </div>
        )}

        {/* Scrubber */}
        <div className="mb-4">
          <div className="relative flex items-center">
            <input
              type="range"
              aria-label="Playback progress"
              min={0}
              max={duration > 0 ? duration : 100}
              step={0.5}
              value={hasValidAudio ? currentTime : 0}
              disabled={!hasValidAudio || duration <= 0}
              onChange={(e) => seek(Number(e.target.value))}
              className="w-full h-1.5 bg-[#292337] rounded-full appearance-none cursor-pointer accent-[#8B5CF6] disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                background: hasValidAudio
                  ? `linear-gradient(to right, #8B5CF6 ${progressPercent}%, #292337 ${progressPercent}%)`
                  : "#292337",
              }}
            />
          </div>
          <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#716B80] tabular-nums">
            <span>{formatTime(hasValidAudio ? currentTime : 0)}</span>
            <span>
              {playbackStatus === "loading"
                ? "Loading audio..."
                : playbackStatus === "completed"
                  ? `Completed · ${formatTime(duration)}`
                  : formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Controls Row */}
        <div className="flex items-center justify-between gap-3">
          {/* Speed + Voice */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cycleSpeed}
              aria-label={`Playback speed ${playbackSpeed}x`}
              className="px-2.5 py-1.5 rounded-lg bg-[#171222] border border-[#292337] text-xs font-medium text-[#A6A0B5] hover:text-[#F8F7FC] hover:border-[#3D3452] transition-colors tabular-nums"
            >
              {playbackSpeed}x
            </button>
            <button
              type="button"
              onClick={() => setVoiceMenuOpen((v) => !v)}
              aria-label="Voice and style settings"
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors",
                voiceMenuOpen
                  ? "bg-[#8B5CF6]/15 border-[#8B5CF6]/50 text-[#F8F7FC]"
                  : "bg-[#171222] border-[#292337] text-[#A6A0B5] hover:text-[#F8F7FC]"
              )}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{selectedVoice.name}</span>
            </button>
          </div>

          {/* Center Transport */}
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={previousChapter}
              disabled={!canGoPrev}
              aria-label="Previous chapter"
              className="p-2 rounded-full text-[#A6A0B5] hover:text-[#F8F7FC] hover:bg-[#171222] disabled:opacity-30 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              <SkipBack className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              disabled={!hasValidAudio || playbackStatus === "loading"}
              aria-label={playbackStatus === "playing" ? "Pause" : "Play"}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#8B5CF6] text-[#F8F7FC] flex items-center justify-center hover:bg-[#7C3AED] disabled:bg-[#292337] disabled:text-[#716B80] transition-colors shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100D18]"
            >
              {playbackStatus === "loading" ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : playbackStatus === "playing" ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 translate-x-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={nextChapter}
              disabled={!canGoNext}
              aria-label="Next chapter"
              className="p-2 rounded-full text-[#A6A0B5] hover:text-[#F8F7FC] hover:bg-[#171222] disabled:opacity-30 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              <SkipForward className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Volume */}
          <div className="hidden sm:flex items-center gap-2 w-28 justify-end">
            <button
              type="button"
              onClick={() => setVolume(volume > 0 ? 0 : 0.9)}
              aria-label={volume === 0 ? "Unmute" : "Mute"}
              className="p-1.5 text-[#A6A0B5] hover:text-[#F8F7FC] transition-colors"
            >
              {volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              aria-label="Volume"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-20 h-1 bg-[#292337] rounded-full appearance-none cursor-pointer accent-[#8B5CF6]"
            />
          </div>
          <div className="sm:hidden w-9 flex justify-end">
            <button
              type="button"
              onClick={() => setVolume(volume > 0 ? 0 : 0.9)}
              aria-label={volume === 0 ? "Unmute" : "Mute"}
              className="p-2 text-[#A6A0B5] hover:text-[#F8F7FC]"
            >
              {volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
