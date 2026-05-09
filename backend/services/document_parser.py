"""Document parser service for extracting text from various file formats"""

import re
from pathlib import Path
from typing import Optional

try:
    import fitz  # PyMuPDF
    PYMUPDF_AVAILABLE = True
except ImportError:
    PYMUPDF_AVAILABLE = False
    print("Warning: PyMuPDF not installed. PDF parsing will not work.")

try:
    from docx import Document
    DOCX_AVAILABLE = True
except ImportError:
    DOCX_AVAILABLE = False
    print("Warning: python-docx not installed. DOCX parsing will not work.")

try:
    import markdown
    MARKDOWN_AVAILABLE = True
except ImportError:
    MARKDOWN_AVAILABLE = False
    print("Warning: markdown not installed. Markdown parsing will not work.")


class DocumentParser:
    """Parse documents and extract text content"""

    @staticmethod
    def parse_pdf(file_path: str) -> str:
        """Parse PDF file and extract text"""
        if not PYMUPDF_AVAILABLE:
            raise ImportError("PyMuPDF is not installed. Install with: pip install PyMuPDF")

        doc = fitz.open(file_path)
        text = ""
        for page in doc:
            text += page.get_text()
        doc.close()
        return text.strip()

    @staticmethod
    def parse_docx(file_path: str) -> str:
        """Parse DOCX file and extract text"""
        if not DOCX_AVAILABLE:
            raise ImportError("python-docx is not installed. Install with: pip install python-docx")

        doc = Document(file_path)
        text_parts = []

        # Extract paragraphs
        for para in doc.paragraphs:
            if para.text.strip():
                text_parts.append(para.text)

        # Extract tables
        for table in doc.tables:
            for row in table.rows:
                row_text = " | ".join([cell.text.strip() for cell in row.cells])
                if row_text.strip():
                    text_parts.append(row_text)

        return "\n".join(text_parts)

    @staticmethod
    def parse_markdown(file_path: str) -> str:
        """Parse Markdown file and extract text"""
        with open(file_path, 'r', encoding='utf-8') as f:
            md_text = f.read()

        if MARKDOWN_AVAILABLE:
            # Convert to HTML then strip tags
            html = markdown.markdown(md_text)
            # Simple HTML tag removal
            text = re.sub(r'<[^>]+>', '', html)
            return text.strip()
        else:
            # Fallback: return raw markdown
            return md_text.strip()

    @staticmethod
    def parse_file(file_path: str, file_type: Optional[str] = None) -> str:
        """
        Parse file and extract text content

        Args:
            file_path: Path to the file
            file_type: File extension (pdf, docx, md). If None, inferred from file_path

        Returns:
            Extracted text content
        """
        if file_type is None:
            file_type = Path(file_path).suffix.lstrip('.').lower()

        parsers = {
            'pdf': DocumentParser.parse_pdf,
            'docx': DocumentParser.parse_docx,
            'md': DocumentParser.parse_markdown,
            'markdown': DocumentParser.parse_markdown,
        }

        parser = parsers.get(file_type.lower())
        if not parser:
            raise ValueError(f"Unsupported file type: {file_type}")

        return parser(file_path)

    @staticmethod
    def is_supported(file_type: str) -> bool:
        """Check if file type is supported"""
        supported = ['pdf', 'docx', 'md', 'markdown']
        return file_type.lower() in supported
