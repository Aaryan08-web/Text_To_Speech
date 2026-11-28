import io
from dataclasses import dataclass
from fastapi import HTTPException, UploadFile, status
from pypdf import PdfReader
from docx import Document

from app.core.config import get_settings

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "application/octet-stream",
}


@dataclass
class ExtractedDocument:
    text: str
    extension: str
    mime_type: str
    raw_bytes: bytes


async def validate_and_extract_document(file: UploadFile) -> ExtractedDocument:
    settings = get_settings()
    filename = file.filename or "untitled"
    lower_name = filename.lower()

    extension = ""
    for ext in ALLOWED_EXTENSIONS:
        if lower_name.endswith(ext):
            extension = ext
            break

    if not extension:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Accepted formats: PDF, DOCX, TXT.",
        )

    mime_type = file.content_type or "application/octet-stream"
    if mime_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported MIME type: {mime_type}",
        )

    raw_bytes = await file.read()
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum size of {settings.max_upload_size_mb} MB.",
        )

    text = ""
    if extension == ".pdf":
        text = _extract_pdf(raw_bytes)
    elif extension == ".docx":
        text = _extract_docx(raw_bytes)
    elif extension == ".txt":
        text = _extract_txt(raw_bytes)

    cleaned = text.strip()
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No readable text could be extracted. Scanned PDFs requiring OCR are not supported in the MVP.",
        )

    return ExtractedDocument(
        text=cleaned,
        extension=extension.lstrip("."),
        mime_type=mime_type,
        raw_bytes=raw_bytes,
    )


def _extract_pdf(data: bytes) -> str:
    try:
        reader = PdfReader(io.BytesIO(data))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n\n".join(pages)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Failed to parse PDF document.",
        ) from exc


def _extract_docx(data: bytes) -> str:
    try:
        doc = Document(io.BytesIO(data))
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        return "\n\n".join(paragraphs)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Failed to parse DOCX document.",
        ) from exc


def _extract_txt(data: bytes) -> str:
    for encoding in ("utf-8", "utf-16", "latin-1"):
        try:
            return data.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail="Unable to decode text file encoding.",
    )
