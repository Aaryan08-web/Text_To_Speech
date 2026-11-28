import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Upload,
  FileText,
  BookOpen,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Loader2,
} from "lucide-react";
import {
  MAX_UPLOAD_SIZE_BYTES,
  MAX_UPLOAD_SIZE_MB,
  SUPPORTED_BOOK_EXTENSIONS,
  SUPPORTED_BOOK_MIME_TYPES,
} from "@/config/brand";
import { apiClient, ApiError } from "@/services/api";
import { Button } from "@/components/ui/button";
import type { ListeningMode } from "@/types";
import { cn } from "@/lib/utils";

type UploadPhase = "idle" | "uploading" | "processing" | "success" | "error";

export const BookUploadZone: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [defaultMode, setDefaultMode] =
    useState<ListeningMode>("complete_audiobook");
  const [phase, setPhase] = useState<UploadPhase>("idle");
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploadedBookId, setUploadedBookId] = useState<string | null>(null);

  const validateFile = (file: File): string | null => {
    const lowerName = file.name.toLowerCase();
    const validExtension = SUPPORTED_BOOK_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext)
    );
    const validMime =
      !file.type ||
      SUPPORTED_BOOK_MIME_TYPES.includes(
        file.type as (typeof SUPPORTED_BOOK_MIME_TYPES)[number]
      );

    if (!validExtension || !validMime) {
      return "Unsupported format. Please select a PDF, DOCX, or TXT file.";
    }
    if (file.size === 0) {
      return "The selected file is empty.";
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      return `File exceeds the ${MAX_UPLOAD_SIZE_MB} MB upload limit.`;
    }
    return null;
  };

  const handleFileSelection = (file: File) => {
    const validationError = validateFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      setPhase("error");
      setSelectedFile(null);
      return;
    }

    setErrorMessage(null);
    setPhase("idle");
    setSelectedFile(file);
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " "));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelection(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setErrorMessage(null);
    setPhase("uploading");
    setProgress(0);

    try {
      const book = await apiClient.uploadBook(
        selectedFile,
        {
          title: title.trim() || undefined,
          author: author.trim() || undefined,
          default_mode: defaultMode,
        },
        (pct) => {
          setProgress(pct);
          if (pct >= 100) {
            setPhase("processing");
          }
        }
      );

      setUploadedBookId(book.id);
      setPhase("success");
    } catch (err) {
      setPhase("error");
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Upload failed. Please verify the file and try again.");
      }
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setTitle("");
    setAuthor("");
    setProgress(0);
    setPhase("idle");
    setErrorMessage(null);
    setUploadedBookId(null);
  };

  return (
    <div className="space-y-6">
      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        aria-label="Select or drop a book file (PDF, DOCX, or TXT)"
        className={cn(
          "rounded-2xl border border-dashed p-8 sm:p-12 text-center cursor-pointer transition-colors",
          isDragging
            ? "border-[#8B5CF6] bg-[#8B5CF6]/10"
            : "border-[#292337] bg-[#100D18] hover:border-[#3D3452] hover:bg-[#171222]/60"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileSelection(file);
          }}
        />

        <div className="mx-auto w-12 h-12 rounded-2xl bg-[#171222] border border-[#292337] flex items-center justify-center text-[#A78BFA] mb-4">
          {selectedFile ? (
            <FileText className="w-5 h-5" />
          ) : (
            <Upload className="w-5 h-5" />
          )}
        </div>

        {selectedFile ? (
          <div>
            <p className="text-sm font-medium text-[#F8F7FC]">
              {selectedFile.name}
            </p>
            <p className="text-xs text-[#A6A0B5] mt-1 tabular-nums">
              {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Click to
              replace file
            </p>
          </div>
        ) : (
          <div>
            <p className="text-sm font-medium text-[#F8F7FC]">
              Drag and drop your book here, or browse
            </p>
            <p className="text-xs text-[#716B80] mt-1.5">
              Accepted formats: PDF, DOCX, TXT · Maximum {MAX_UPLOAD_SIZE_MB} MB
            </p>
          </div>
        )}
      </div>

      {/* Metadata & Listening Mode Selection */}
      <div className="rounded-2xl bg-[#100D18] border border-[#292337] p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="book-title"
              className="block text-xs font-medium text-[#A6A0B5] mb-1.5"
            >
              Book title
            </label>
            <input
              id="book-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Detected from document if left blank"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08070D] border border-[#292337] text-sm text-[#F8F7FC] placeholder-[#716B80] focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>

          <div>
            <label
              htmlFor="book-author"
              className="block text-xs font-medium text-[#A6A0B5] mb-1.5"
            >
              Author (optional)
            </label>
            <input
              id="book-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08070D] border border-[#292337] text-sm text-[#F8F7FC] placeholder-[#716B80] focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-[#A6A0B5] mb-2.5">
            Primary listening mode
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDefaultMode("complete_audiobook")}
              className={cn(
                "text-left p-4 rounded-xl border transition-colors",
                defaultMode === "complete_audiobook"
                  ? "bg-[#171222] border-[#8B5CF6]/70 text-[#F8F7FC]"
                  : "bg-[#08070D]/70 border-[#292337] text-[#A6A0B5] hover:border-[#3D3452]"
              )}
            >
              <div className="flex items-center gap-2 font-medium text-sm">
                <BookOpen className="w-4 h-4 text-[#A78BFA]" />
                <span>Complete Audiobook</span>
              </div>
              <p className="text-xs text-[#716B80] mt-1.5 leading-relaxed">
                Preserves and narrates the original book text chapter by
                chapter without summarizing.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setDefaultMode("ai_explanation")}
              className={cn(
                "text-left p-4 rounded-xl border transition-colors",
                defaultMode === "ai_explanation"
                  ? "bg-[#171222] border-[#8B5CF6]/70 text-[#F8F7FC]"
                  : "bg-[#08070D]/70 border-[#292337] text-[#A6A0B5] hover:border-[#3D3452]"
              )}
            >
              <div className="flex items-center gap-2 font-medium text-sm">
                <Sparkles className="w-4 h-4 text-[#A78BFA]" />
                <span>AI Chapter Explanation</span>
              </div>
              <p className="text-xs text-[#716B80] mt-1.5 leading-relaxed">
                Uses Gemini to unpack difficult concepts into clear, structured
                chapter explanations.
              </p>
            </button>
          </div>
        </div>

        {/* Upload Progress */}
        {(phase === "uploading" || phase === "processing") && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-[#A6A0B5]">
              <span className="flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A78BFA]" />
                {phase === "uploading"
                  ? "Uploading document..."
                  : "Extracting text and detecting chapters..."}
              </span>
              <span className="tabular-nums">{progress}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#292337] overflow-hidden">
              <div
                className="h-full bg-[#8B5CF6] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Error */}
        {phase === "error" && errorMessage && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl bg-red-950/35 border border-red-500/30 p-3.5 text-xs text-red-200"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
            {selectedFile && (
              <button
                type="button"
                onClick={handleUpload}
                className="inline-flex items-center gap-1 text-red-200 hover:text-white underline shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retry
              </button>
            )}
          </div>
        )}

        {/* Success */}
        {phase === "success" && uploadedBookId && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 p-4 text-xs text-[#F8F7FC]">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#A78BFA] shrink-0" />
              <span>
                Book uploaded and processed. Chapters are ready to inspect.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => navigate(`/books/${uploadedBookId}`)}
              >
                Open Book
              </Button>
              <Button size="sm" variant="ghost" onClick={resetForm}>
                Upload Another
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          {selectedFile && phase !== "uploading" && phase !== "processing" && (
            <Button type="button" variant="ghost" onClick={resetForm}>
              Clear
            </Button>
          )}
          <Button
            type="button"
            disabled={
              !selectedFile || phase === "uploading" || phase === "processing"
            }
            onClick={handleUpload}
          >
            Upload & Process Book
          </Button>
        </div>
      </div>
    </div>
  );
};
