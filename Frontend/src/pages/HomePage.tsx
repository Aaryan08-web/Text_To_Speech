import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FileAudio, Library, FileText, X } from "lucide-react";
import { StudioLayout } from "@/components/layout/StudioLayout";
import { VoicePoweredOrb } from "@/components/ui/voice-powered-orb";
import { AudioPlayerBar } from "@/components/audio/AudioPlayerBar";
import { useAudioPlayer } from "@/contexts/AudioPlayerContext";
import { Button } from "@/components/ui/button";

export const HomePage: React.FC = () => {
  const {
    analyserNode,
    isPlaying,
    currentTrack,
    activeChapters,
    currentChapterIndex,
    listeningMode,
    loadLocalAudioFile,
  } = useAudioPlayer();

  const [controlsVisible, setControlsVisible] = useState(true);
  const [readerOpen, setReaderOpen] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const localAudioInputRef = useRef<HTMLInputElement>(null);

  const activeChapter = activeChapters[currentChapterIndex] ?? null;

  const handleStageTap = () => {
    setControlsVisible((prev) => !prev);
  };

  return (
    <StudioLayout immersive controlsVisible={controlsVisible}>
      <div className="min-h-screen w-full relative flex flex-col justify-between bg-[#08070D] overflow-hidden">
        {/* Controlled violet radial atmosphere */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 transition-opacity duration-700"
          style={{
            background: isPlaying
              ? "radial-gradient(circle at 50% 42%, rgba(139, 92, 246, 0.16) 0%, rgba(16, 13, 24, 0.35) 38%, rgba(8, 7, 13, 0) 68%)"
              : "radial-gradient(circle at 50% 42%, rgba(139, 92, 246, 0.08) 0%, rgba(16, 13, 24, 0.25) 36%, rgba(8, 7, 13, 0) 64%)",
          }}
        />

        {/* Top-right restrained actions */}
        <div
          className={`relative z-20 flex items-center justify-end gap-2.5 px-4 sm:px-8 pt-5 transition-opacity duration-300 ${
            controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none sm:opacity-100 sm:pointer-events-auto"
          }`}
        >
          <input
            ref={localAudioInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) loadLocalAudioFile(file);
              e.target.value = "";
            }}
          />

          {activeChapter && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setReaderOpen((v) => !v)}
            >
              <FileText className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>
                {listeningMode === "ai_explanation"
                  ? "View Explanation"
                  : "View Chapter Text"}
              </span>
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={() => localAudioInputRef.current?.click()}
          >
            <FileAudio className="w-3.5 h-3.5 text-[#A78BFA]" />
            <span>Load Audio</span>
          </Button>

          <Button asChild size="sm" variant="ghost">
            <Link to="/library">
              <Library className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Library</span>
            </Link>
          </Button>
        </div>

        {/* Central Immersive Visualizer Stage */}
        <div
          onClick={handleStageTap}
          className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6 cursor-pointer sm:cursor-default select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-64 h-64 sm:w-80 sm:h-80 lg:w-[400px] lg:h-[400px] flex items-center justify-center"
          >
            <VoicePoweredOrb
              analyserNode={analyserNode}
              isPlaying={isPlaying}
              hue={0}
              voiceSensitivity={1.65}
              maxRotationSpeed={1.35}
              maxHoverIntensity={0.85}
              onVoiceDetected={setVoiceActive}
            />
          </motion.div>

          <div className="mt-4 text-center max-w-md px-4">
            <p className="font-display text-lg sm:text-xl font-medium text-[#F8F7FC] tracking-tight">
              {currentTrack ? currentTrack.bookTitle : "Listening Studio"}
            </p>
            <p className="text-xs sm:text-sm text-[#A6A0B5] mt-1">
              {currentTrack
                ? `${currentTrack.chapterTitle} · ${
                    listeningMode === "ai_explanation"
                      ? "AI Chapter Explanation"
                      : "Complete Audiobook"
                  }${voiceActive && isPlaying ? " · Active narration" : ""}`
                : "Upload a book in your library or load an audio file to experience the visualizer."}
            </p>
          </div>
        </div>

        {/* Bottom Docked Audio Player */}
        <div className="relative z-20 px-4 sm:px-8 pb-6 pt-2">
          <AudioPlayerBar />
        </div>

        {/* Optional Chapter Text / Explanation Side Drawer */}
        <AnimatePresence>
          {readerOpen && activeChapter && (
            <motion.aside
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Chapter text panel"
              className="fixed top-4 right-4 bottom-4 w-[calc(100%-2rem)] sm:w-[440px] z-40 rounded-2xl bg-[#100D18]/95 border border-[#292337] backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#292337]">
                <div className="min-w-0">
                  <p className="text-xs text-[#A78BFA]">
                    {listeningMode === "ai_explanation"
                      ? "AI Chapter Explanation"
                      : "Original Chapter Text"}
                  </p>
                  <h2 className="font-display text-base font-semibold text-[#F8F7FC] truncate mt-0.5">
                    {activeChapter.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReaderOpen(false)}
                  aria-label="Close reader panel"
                  className="p-2 rounded-lg text-[#716B80] hover:text-[#F8F7FC] hover:bg-[#171222]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 sm:p-6 text-sm leading-relaxed text-[#A6A0B5] whitespace-pre-wrap">
                {listeningMode === "ai_explanation"
                  ? activeChapter.explanation_text ||
                    "No AI explanation has been generated for this chapter yet. Open the book details page to generate an explanation with Gemini."
                  : activeChapter.extracted_text}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </StudioLayout>
  );
};
