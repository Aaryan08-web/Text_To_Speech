import os
import sys
import io
from fastapi import HTTPException, UploadFile
from pypdf import PdfWriter
from docx import Document

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.chapter_detector import detect_chapters
from app.services.document_processor import validate_and_extract_document
from app.services.gemini_service import _chunk_chapter_text
from app.services.tts_service import get_tts_service, TTSGenerationRequest

def _make_dummy_pdf(text_pages: list[str]) -> bytes:
    writer = PdfWriter()
    for t in text_pages:
        # Create a page with text
        page = writer.add_blank_page(width=612, height=792)
    # Write to buffer
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()

def _make_dummy_docx(paragraphs: list[str]) -> bytes:
    doc = Document()
    for p in paragraphs:
        doc.add_paragraph(p)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()

async def test_txt_extraction_and_empty_check():
    """Test text document extraction and validation."""
    content = "Hello, world of audiobooks!\nThis is a test book.".encode("utf-8")
    upload_file = UploadFile(filename="sample.txt", file=io.BytesIO(content), headers={"content-type": "text/plain"})
    
    extracted = await validate_and_extract_document(upload_file)
    assert extracted.extension == "txt"
    assert "Hello, world of audiobooks!" in extracted.text

    # Empty file rejection
    empty_upload = UploadFile(filename="empty.txt", file=io.BytesIO(b""), headers={"content-type": "text/plain"})
    try:
        await validate_and_extract_document(empty_upload)
        assert False, "Should have failed with empty file error"
    except HTTPException as exc:
        assert exc.status_code == 400
        assert "empty" in exc.detail.lower()

    # Unsupported extension rejection
    bad_ext = UploadFile(filename="malicious.exe", file=io.BytesIO(b"binary"), headers={"content-type": "application/octet-stream"})
    try:
        await validate_and_extract_document(bad_ext)
        assert False, "Should have failed with unsupported format error"
    except HTTPException as exc:
        assert exc.status_code == 400
        assert "unsupported" in exc.detail.lower()

async def test_docx_extraction():
    """Test DOCX document extraction."""
    docx_bytes = _make_dummy_docx(["Chapter 1", "This is the first chapter text.", "Chapter 2", "Second chapter text."])
    upload_file = UploadFile(
        filename="test.docx",
        file=io.BytesIO(docx_bytes),
        headers={"content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"}
    )
    extracted = await validate_and_extract_document(upload_file)
    assert extracted.extension == "docx"
    assert "Chapter 1" in extracted.text
    assert "Second chapter text." in extracted.text

def test_chapter_detector_regex_patterns():
    """Test chapter detection across multiple heading patterns."""
    text_data = (
        "Preface\nThis is the preface to the entire book.\n\n"
        "Chapter 1: The Gathering Storm\nIt was a dark and stormy night.\n\n"
        "Chapter II: The Silver Key\nThe ancient key lay hidden in the dust.\n\n"
        "Section 3 - The Resolution\nAll mysteries were finally solved.\n"
    )
    chapters = detect_chapters(text_data, fallback_title="Test Book")
    assert len(chapters) >= 3
    assert any("Chapter 1" in c.title for c in chapters)
    assert any("Chapter II" in c.title for c in chapters)
    assert any("Section 3" in c.title for c in chapters)
    # Check ordering
    for i, ch in enumerate(chapters, start=1):
        assert ch.chapter_number == i

def test_chapter_detector_unstructured_fallback():
    """Test fallback chunking when book has no chapter headings."""
    unstructured_text = "\n\n".join([f"Paragraph {i}. " + "Some narrative content here. " * 50 for i in range(1, 20)])
    chapters = detect_chapters(unstructured_text, fallback_title="Unstructured Book")
    assert len(chapters) >= 1
    assert chapters[0].chapter_number == 1
    assert chapters[0].title is not None
    assert len(chapters[0].text) > 0

def test_gemini_chunking_utility():
    """Verify long chapter chunking preserves paragraphs and adheres to limit."""
    long_text = "\n\n".join([f"Paragraph {i}: " + ("word " * 200) for i in range(50)])
    chunks = _chunk_chapter_text(long_text, max_chars=4000)
    assert len(chunks) > 1
    for chunk in chunks:
        assert len(chunk) <= 4500  # Within bounds

async def test_tts_service_interface():
    """Verify TTS service correctly returns not_configured result for unconfigured state."""
    tts = get_tts_service()
    assert tts.provider_name == "unconfigured"
    req = TTSGenerationRequest(text="Test audio narration.", voice_id="studio-clara")
    res = await tts.synthesize(req)
    assert res.status == "not_configured"
    assert res.audio_bytes is None
    assert "No TTS provider is configured yet" in res.message
