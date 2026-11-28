import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Trash2, ArrowUpRight, Loader2 } from "lucide-react";
import type { Book } from "@/types";
import { Button } from "@/components/ui/button";

interface BookCardProps {
  book: Book;
  onDelete: (bookId: string) => Promise<void>;
}

const STATUS_LABEL: Record<Book["processing_status"], string> = {
  pending: "Pending",
  processing: "Processing",
  completed: "Ready",
  failed: "Processing failed",
  not_configured: "Pending setup",
};

export const BookCard: React.FC<BookCardProps> = ({ book, onDelete }) => {
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(book.id);
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <article className="group rounded-2xl bg-[#100D18] border border-[#292337] hover:border-[#3D3452] transition-colors p-5 flex flex-col justify-between gap-5">
      <div className="flex items-start gap-4">
        <div className="w-12 h-16 rounded-lg bg-[#171222] border border-[#292337] flex items-center justify-center shrink-0 overflow-hidden">
          {book.cover_url ? (
            <img
              src={book.cover_url}
              alt={book.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <BookOpen className="w-5 h-5 text-[#A78BFA]" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base font-semibold text-[#F8F7FC] truncate">
            {book.title}
          </h2>
          <p className="text-sm text-[#A6A0B5] truncate mt-0.5">
            {book.author || "Unknown author"}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#716B80] mt-2 tabular-nums">
            <span>{book.chapter_count} chapters</span>
            <span aria-hidden="true">·</span>
            <span>{STATUS_LABEL[book.processing_status]}</span>
            <span aria-hidden="true">·</span>
            <span>
              {book.default_mode === "ai_explanation"
                ? "AI Explanation"
                : "Complete Audiobook"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-[#292337]">
        {confirmDelete ? (
          <div className="flex items-center gap-2 w-full justify-between">
            <span className="text-xs text-red-300">Remove this book?</span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  "Delete"
                )}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label={`Delete ${book.title}`}
              className="p-2 rounded-lg text-[#716B80] hover:text-red-300 hover:bg-[#171222] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate(`/books/${book.id}`)}
            >
              <span>Open</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </>
        )}
      </div>
    </article>
  );
};
