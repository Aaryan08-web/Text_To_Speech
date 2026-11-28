import React from "react";
import { StudioLayout } from "@/components/layout/StudioLayout";
import { BookUploadZone } from "@/components/upload/BookUploadZone";

export const UploadPage: React.FC = () => {
  return (
    <StudioLayout>
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F8F7FC] tracking-tight">
            Upload Book
          </h1>
          <p className="text-sm text-[#A6A0B5] mt-2 leading-relaxed">
            Upload a PDF, DOCX, or TXT document. We extract its original text,
            detect chapters with safe fallback handling, and prepare your
            preferred listening mode.
          </p>
        </div>

        <BookUploadZone />
      </div>
    </StudioLayout>
  );
};
