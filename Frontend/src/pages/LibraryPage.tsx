import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Upload,
  BookOpen,
  AlertCircle,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { StudioLayout } from "@/components/layout/StudioLayout";
import { BookCard } from "@/components/library/BookCard";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import { apiClient, ApiError } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import type { Book } from "@/types";

export const LibraryPage: React.FC = () => {
  const { backendStatus } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLibrary = useCallback(async (query?: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.getLibrary(query);
      setBooks(response.books);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load your library.");
      }
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchLibrary(search.trim() || undefined);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [fetchLibrary, search]);

  const handleDelete = async (bookId: string) => {
    await apiClient.deleteBook(bookId);
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
  };

  return (
    <StudioLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-start gap-4">
            <BackButton fallback="/app" className="mt-1 shrink-0" />
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F8F7FC] tracking-tight">
                My Library
              </h1>
              <p className="text-sm text-[#A6A0B5] mt-2">
                Your uploaded books, chapter transcriptions, and AI explanations.
              </p>
            </div>
          </div>

          <Button asChild>
            <Link to="/upload">
              <Upload className="w-4 h-4" />
              <span>Upload Book</span>
            </Link>
          </Button>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#716B80] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search books by title or author..."
            aria-label="Search library"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#100D18] border border-[#292337] text-sm text-[#F8F7FC] placeholder-[#716B80] focus:outline-none focus:border-[#8B5CF6]"
          />
        </div>

        {/* States */}
        {loading ? (
          <div className="rounded-2xl bg-[#100D18] border border-[#292337] p-12 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-6 h-6 text-[#A78BFA] animate-spin mb-3" />
            <p className="text-sm text-[#A6A0B5]">Loading library...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-[#100D18] border border-[#292337] p-8 sm:p-10 space-y-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#A78BFA] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-medium text-[#F8F7FC]">
                  {backendStatus === "offline"
                    ? "Python FastAPI backend is not connected"
                    : "Could not load your library"}
                </h2>
                <p className="text-sm text-[#A6A0B5] mt-1 leading-relaxed">
                  {error}
                </p>
                {backendStatus === "offline" && (
                  <p className="text-xs text-[#716B80] mt-2">
                    Run{" "}
                    <code className="text-[#C4B5FD]">
                      uvicorn app.main:app --reload --port 8000
                    </code>{" "}
                    inside <code className="text-[#C4B5FD]">backend/</code> with
                    PostgreSQL configured to persist and browse uploaded books.
                  </p>
                )}
              </div>
            </div>
            <div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => fetchLibrary(search.trim() || undefined)}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </Button>
            </div>
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-2xl bg-[#100D18] border border-[#292337] p-12 text-center">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#171222] border border-[#292337] flex items-center justify-center text-[#A78BFA] mb-4">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-medium text-[#F8F7FC]">
              {search.trim()
                ? "No books match your search"
                : "Your library is empty"}
            </h2>
            <p className="text-sm text-[#A6A0B5] mt-1.5 max-w-sm mx-auto">
              {search.trim()
                ? "Try a different title or author query."
                : "Upload a PDF, DOCX, or TXT book to start listening or generating chapter explanations."}
            </p>
            {!search.trim() && (
              <div className="mt-6">
                <Button asChild>
                  <Link to="/upload">Upload your first book</Link>
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {books.map((book) => (
              <BookCard key={book.id} book={book} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>
    </StudioLayout>
  );
};
