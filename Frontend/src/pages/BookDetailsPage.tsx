import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Sparkles,
  Play,
  Loader2,
  AlertCircle,
  Volume2,
} from "lucide-react";
import { StudioLayout } from "@/components/layout/StudioLayout";
import { Button } from "@/components/ui/button";
import { useAudioPlayer } from "@/contexts/AudioPlayerContext";
import { apiClient, ApiError } from "@/services/api";
import type { Book, Chapter, ListeningMode } from "@/types";
import { cn } from "@/lib/utils";

export const BookDetailsPage: React.FC = () => {
  const { bookId } = useParams<{ bookId: string }>();
  const navigate = useNavigate();
  const {
    loadBookChapter,
    selectedVoiceId,
    selectedStyleId,
  } = useAudioPlayer();

  const [book, setBook] = useState<Book | null>(null);
  const [mode, setMode] = useState<ListeningMode>("complete_audiobook");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadBook = useCallback(async () => {
    if (!bookId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getBook(bookId);
      setBook(data);
      setMode(data.default_mode || "complete_audiobook");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load book details."
      );
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  useEffect(() => {
    loadBook();
  }, [loadBook]);

  const handleExplainChapter = async (chapter: Chapter) => {
    if (!book) return;
    setActionBusyId(`explain-${chapter.id}`);
    setActionMessage(null);
    try {
      const updated = await apiClient.generateChapterExplanation(
        book.id,
        chapter.id
      );
      setBook((prev) =>
        prev
          ? {
              ...prev,
              chapters: (prev.chapters || []).map((c) =>
                c.id === updated.id ? updated : c
              ),
            }
          : prev
      );
      setActionMessage(`Generated AI explanation for "${updated.title}".`);
    } catch (err) {
      setActionMessage(
        err instanceof ApiError
          ? err.message
          : "Unable to generate chapter explanation."
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const handlePrepareAudio = async (chapter: Chapter) => {
    setActionBusyId(`tts-${chapter.id}`);
    setActionMessage(null);
    try {
      const res = await apiClient.requestChapterAudio({
        chapter_id: chapter.id,
        audio_mode: mode,
        voice_id: selectedVoiceId,
        emotion_style: selectedStyleId,
      });
      setActionMessage(res.message);
      await loadBook();
    } catch (err) {
      setActionMessage(
        err instanceof ApiError
          ? err.message
          : "Unable to request chapter audio."
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const handleOpenInStudio = (chapterIndex: number) => {
    if (!book || !book.chapters) return;
    loadBookChapter(book, book.chapters, chapterIndex, mode);
    navigate("/now-playing");
  };

  const chapters = book?.chapters || [];

  return (
    <StudioLayout>
      <div className="space-y-8">
        <div>
          <Link
            to="/library"
            className="inline-flex items-center gap-2 text-xs text-[#A6A0B5] hover:text-[#F8F7FC] transition-colors mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Library</span>
          </Link>

          {loading ? (
            <div className="rounded-2xl bg-[#100D18] border border-[#292337] p-12 flex items-center justify-center gap-3">
              <Loader2 className="w-5 h-5 animate-spin text-[#A78BFA]" />
              <span className="text-sm text-[#A6A0B5]">Loading book...</span>
            </div>
          ) : error || !book ? (
            <div className="rounded-2xl bg-[#100D18] border border-[#292337] p-8 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#A78BFA] shrink-0 mt-0.5" />
              <div>
                <h1 className="text-base font-medium text-[#F8F7FC]">
                  Book unavailable
                </h1>
                <p className="text-sm text-[#A6A0B5] mt-1">
                  {error || "This book could not be found."}
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F8F7FC] tracking-tight">
                    {book.title}
                  </h1>
                  <p className="text-sm text-[#A6A0B5] mt-1.5">
                    {book.author || "Unknown author"} · {chapters.length}{" "}
                    chapters
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Select listening mode"
                  className="inline-flex items-center p-1 rounded-xl bg-[#100D18] border border-[#292337] self-start"
                >
                  <button
                    type="button"
                    onClick={() => setMode("complete_audiobook")}
                    className={cn(
                      "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors",
                      mode === "complete_audiobook"
                        ? "bg-[#171222] text-[#F8F7FC]"
                        : "text-[#716B80] hover:text-[#A6A0B5]"
                    )}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#A78BFA]" />
                    <span>Complete Audiobook</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("ai_explanation")}
                    className={cn(
                      "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors",
                      mode === "ai_explanation"
                        ? "bg-[#171222] text-[#F8F7FC]"
                        : "text-[#716B80] hover:text-[#A6A0B5]"
                    )}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#A78BFA]" />
                    <span>AI Chapter Explanation</span>
                  </button>
                </div>
              </div>

              {actionMessage && (
                <div className="rounded-xl bg-[#171222] border border-[#292337] px-4 py-3 text-xs text-[#C4B5FD]">
                  {actionMessage}
                </div>
              )}

              <div className="divide-y divide-[#292337] rounded-2xl bg-[#100D18] border border-[#292337] overflow-hidden">
                {chapters.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#A6A0B5]">
                    No chapters detected yet for this document.
                  </div>
                ) : (
                  chapters.map((chapter, idx) => {
                    const hasExplanation = Boolean(chapter.explanation_text);
                    const hasAudio = Boolean(
                      chapter.audio_files?.some(
                        (af) => af.audio_mode === mode && af.audio_url
                      )
                    );

                    return (
                      <div
                        key={chapter.id}
                        className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="text-xs text-[#716B80] tabular-nums">
                            Chapter {chapter.chapter_number} ·{" "}
                            {chapter.word_count.toLocaleString()} words ·{" "}
                            {hasAudio ? "Audio ready" : "Audio pending"}
                          </div>
                          <h2 className="font-display text-base font-medium text-[#F8F7FC]">
                            {chapter.title}
                          </h2>
                          {mode === "ai_explanation" && (
                            <p className="text-xs text-[#A6A0B5] line-clamp-2 max-w-2xl">
                              {hasExplanation
                                ? chapter.explanation_text
                                : "Explanation not yet generated for this chapter."}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          {mode === "ai_explanation" && !hasExplanation && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={
                                actionBusyId === `explain-${chapter.id}`
                              }
                              onClick={() => handleExplainChapter(chapter)}
                            >
                              {actionBusyId === `explain-${chapter.id}` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="w-3.5 h-3.5 text-[#A78BFA]" />
                              )}
                              <span>Generate Explanation</span>
                            </Button>
                          )}

                          {!hasAudio && (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={actionBusyId === `tts-${chapter.id}`}
                              onClick={() => handlePrepareAudio(chapter)}
                            >
                              {actionBusyId === `tts-${chapter.id}` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5 text-[#A78BFA]" />
                              )}
                              <span>Prepare Audio</span>
                            </Button>
                          )}

                          <Button
                            size="sm"
                            onClick={() => handleOpenInStudio(idx)}
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>Listen</span>
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </StudioLayout>
  );
};
