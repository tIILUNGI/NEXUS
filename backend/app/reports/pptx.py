from io import BytesIO
from typing import Any

from pptx import Presentation
from pptx.util import Inches, Pt


def _add_title_slide(prs: Presentation, title: str, subtitle: str) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[0])
    slide.shapes.title.text = "NEXUS Research Report"
    if len(slide.placeholders) > 1:
        slide.placeholders[1].text = f"{title}\n{subtitle}"


def _add_content_slide(prs: Presentation, heading: str, value: Any) -> None:
    slide = prs.slides.add_slide(prs.slide_layouts[1])
    slide.shapes.title.text = heading
    body = slide.shapes.placeholders[1].text_frame
    body.clear()

    if value is None or value == "" or value == []:
        p = body.paragraphs[0]
        p.text = "Not available."
        p.font.size = Pt(18)
        return

    items = value if isinstance(value, list) else [str(value)]
    for idx, item in enumerate(items):
        para = body.paragraphs[0] if idx == 0 else body.add_paragraph()
        text = str(item)
        if len(text) > 700:
            text = text[:697] + "..."
        para.text = text
        para.font.size = Pt(18 if len(items) <= 6 else 16)
        para.level = 0


def build_report_pptx(title: str, content: dict[str, Any]) -> bytes:
    prs = Presentation()
    research_question = str(content.get("research_question") or title)
    _add_title_slide(prs, title, research_question)

    sections = [
        ("Executive Summary", content.get("executive_summary")),
        ("Research Question", content.get("research_question")),
        ("Methodology", content.get("methodology")),
        ("Findings", content.get("research_findings")),
        ("Limitations", content.get("limitations")),
        ("Conclusions", content.get("conclusions")),
    ]

    for heading, value in sections:
        _add_content_slide(prs, heading, value)

    refs = content.get("references") or []
    if refs:
        formatted = []
        for ref in refs:
            authors = ", ".join(ref.get("authors") or [])
            year = ref.get("year") or "n.d."
            ref_title = ref.get("title") or "Untitled"
            url = ref.get("url") or ref.get("doi") or ""
            formatted.append(f"{authors} ({year}). {ref_title}. {url}".strip())
        _add_content_slide(prs, "References", formatted)

    buffer = BytesIO()
    prs.save(buffer)
    return buffer.getvalue()
