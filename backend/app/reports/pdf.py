from io import BytesIO
from typing import Any

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer


def build_report_pdf(title: str, content: dict[str, Any]) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4)
    styles = getSampleStyleSheet()
    story = [
        Paragraph(f"NEXUS Research Report — {title}", styles["Title"]),
        Spacer(1, 12),
    ]

    sections = [
        ("Executive Summary", content.get("executive_summary")),
        ("Research Question", content.get("research_question")),
        ("Methodology", content.get("methodology")),
        ("Findings", content.get("research_findings")),
        ("Limitations", content.get("limitations")),
        ("Conclusions", content.get("conclusions")),
    ]

    for heading, value in sections:
        story.append(Paragraph(heading, styles["Heading2"]))
        if value is None:
            story.append(Paragraph("Not available.", styles["BodyText"]))
        elif isinstance(value, list):
            for item in value:
                story.append(Paragraph(f"• {item}", styles["BodyText"]))
        else:
            story.append(Paragraph(str(value), styles["BodyText"]))
        story.append(Spacer(1, 8))

    story.append(Paragraph("References", styles["Heading2"]))
    for ref in content.get("references") or []:
        authors = ", ".join(ref.get("authors") or [])
        year = ref.get("year") or "n.d."
        ref_title = ref.get("title") or "Untitled"
        url = ref.get("url") or ref.get("doi") or ""
        story.append(Paragraph(f"• {authors} ({year}). {ref_title}. {url}", styles["BodyText"]))

    doc.build(story)
    return buffer.getvalue()
