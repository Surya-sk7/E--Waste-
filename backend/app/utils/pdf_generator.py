"""Zero-dependency pure-Python PDF 1.4 generator for recycling acknowledgement certificates."""

from typing import List


def _escape_pdf_text(text: str) -> str:
    """Escape characters special to PDF literal strings and normalize non-ASCII cleanly."""
    ascii_safe = text.encode("latin-1", errors="replace").decode("latin-1")
    return (
        ascii_safe.replace("\\", "\\\\")
        .replace("(", "\\(")
        .replace(")", "\\)")
    )


def generate_certificate_pdf(lines: List[str], *, title: str = "EcoExchange AI Certificate") -> bytes:
    """
    Build a valid single-page A4 PDF 1.4 binary document containing certificate details.
    Starts with %PDF-1.4 and ends with %%EOF.
    """
    commands: List[str] = [
        # Outer sustainability green border
        "0.08 0.33 0.18 RG",
        "2.5 w",
        "36 36 523 770 re S",
        # Inner hairline border
        "0.52 0.72 0.58 RG",
        "0.8 w",
        "44 44 507 754 re S",
        # Header title
        "BT",
        "/F2 18 Tf",
        "0.08 0.33 0.18 rg",
        "60 755 Td",
        f"({_escape_pdf_text(title)}) Tj",
        "ET",
    ]

    y = 720
    for idx, raw_line in enumerate(lines):
        if y < 70:
            break
        font = "/F2 11 Tf" if idx == 0 else "/F1 10 Tf"
        color = "0.10 0.10 0.10 rg"
        commands.append(f"BT {font} {color} 60 {y} Td ({_escape_pdf_text(raw_line)}) Tj ET")
        y -= 20

    stream_bytes = "\n".join(commands).encode("latin-1")

    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        (
            b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
            b"/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n"
        ),
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
        (
            f"6 0 obj\n<< /Length {len(stream_bytes)} >>\nstream\n".encode("latin-1")
            + stream_bytes
            + b"\nendstream\nendobj\n"
        ),
    ]

    buffer = bytearray(b"%PDF-1.4\n")
    offsets: List[int] = [0]
    for obj in objects:
        offsets.append(len(buffer))
        buffer.extend(obj)

    xref_pos = len(buffer)
    buffer.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    buffer.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        buffer.extend(f"{off:010d} 00000 n \n".encode("latin-1"))

    buffer.extend(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
            f"startxref\n{xref_pos}\n%%EOF\n"
        ).encode("latin-1")
    )
    return bytes(buffer)
