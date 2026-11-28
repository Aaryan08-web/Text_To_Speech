import re
from dataclasses import dataclass

CHAPTER_HEADING_PATTERN = re.compile(
    r"^(?:chapter|part|section|book)\s+(?:[ivxlcdm]+|\d+)(?:[:.\-\s]+.*)?$",
    re.IGNORECASE | re.MULTILINE,
)

MAX_FALLBACK_CHUNK_WORDS = 3500


@dataclass
class DetectedChapter:
    chapter_number: int
    title: str
    text: str


def detect_chapters(raw_text: str, fallback_title: str = "Full Document") -> list[DetectedChapter]:
    normalized = re.sub(r"\r\n?", "\n", raw_text).strip()
    matches = list(CHAPTER_HEADING_PATTERN.finditer(normalized))

    if len(matches) >= 2:
        chapters: list[DetectedChapter] = []

        # Preserve front matter if substantial
        preface_text = normalized[: matches[0].start()].strip()
        chapter_idx = 1
        if len(preface_text.split()) > 120:
            chapters.append(
                DetectedChapter(
                    chapter_number=chapter_idx,
                    title="Introduction & Front Matter",
                    text=preface_text,
                )
            )
            chapter_idx += 1

        for i, match in enumerate(matches):
            start = match.end()
            end = matches[i + 1].start() if i + 1 < len(matches) else len(normalized)
            heading = match.group(0).strip()
            body = normalized[start:end].strip()
            if not body:
                continue
            chapters.append(
                DetectedChapter(
                    chapter_number=chapter_idx,
                    title=heading[:280],
                    text=body,
                )
            )
            chapter_idx += 1

        if chapters:
            return chapters

    # Uncertain chapter structure fallback: split cleanly by paragraph boundaries
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", normalized) if p.strip()]
    if not paragraphs:
        return [DetectedChapter(chapter_number=1, title=fallback_title, text=normalized)]

    sections: list[DetectedChapter] = []
    buffer: list[str] = []
    word_count = 0
    part_num = 1

    for para in paragraphs:
        w = len(para.split())
        if buffer and (word_count + w > MAX_FALLBACK_CHUNK_WORDS):
            sections.append(
                DetectedChapter(
                    chapter_number=part_num,
                    title=f"Section {part_num}",
                    text="\n\n".join(buffer),
                )
            )
            part_num += 1
            buffer = [para]
            word_count = w
        else:
            buffer.append(para)
            word_count += w

    if buffer:
        title = fallback_title if part_num == 1 else f"Section {part_num}"
        sections.append(
            DetectedChapter(
                chapter_number=part_num,
                title=title,
                text="\n\n".join(buffer),
            )
        )

    return sections
