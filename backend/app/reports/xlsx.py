from io import BytesIO
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Font


def _write_sheet(ws, heading: str, value: Any) -> None:
    ws.title = heading[:31]
    ws["A1"] = heading
    ws["A1"].font = Font(bold=True, size=14)
    if value is None or value == "" or value == []:
        ws["A3"] = "Not available."
        return
    items = value if isinstance(value, list) else [str(value)]
    for idx, item in enumerate(items, start=3):
        ws[f"A{idx}"] = str(item)


def build_report_xlsx(title: str, content: dict[str, Any]) -> bytes:
    wb = Workbook()
    wb.remove(wb.active)

    sections = [
        ("Summary", content.get("executive_summary")),
        ("Question", content.get("research_question")),
        ("Methodology", content.get("methodology")),
        ("Findings", content.get("research_findings")),
        ("Limitations", content.get("limitations")),
        ("Conclusions", content.get("conclusions")),
    ]
    for heading, value in sections:
        ws = wb.create_sheet()
        _write_sheet(ws, heading, value)

    refs = content.get("references") or []
    ws = wb.create_sheet()
    ws.title = "References"
    ws["A1"] = "References"
    ws["A1"].font = Font(bold=True, size=14)
    headers = ["Authors", "Year", "Title", "URL/DOI"]
    for col, h in enumerate(headers, start=1):
        cell = ws.cell(row=3, column=col, value=h)
        cell.font = Font(bold=True)
    for row_idx, ref in enumerate(refs, start=4):
        ws.cell(row=row_idx, column=1, value=", ".join(ref.get("authors") or []))
        ws.cell(row=row_idx, column=2, value=str(ref.get("year") or ""))
        ws.cell(row=row_idx, column=3, value=str(ref.get("title") or ""))
        ws.cell(row=row_idx, column=4, value=str(ref.get("url") or ref.get("doi") or ""))

    bio = BytesIO()
    wb.save(bio)
    return bio.getvalue()
