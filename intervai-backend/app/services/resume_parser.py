import io
import fitz  # PyMuPDF
import docx  # python-docx

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract raw text from PDF file bytes using PyMuPDF."""
    text_content = []
    # fitz can open a document from a memory buffer (bytes)
    with fitz.open(stream=file_bytes, filetype="pdf") as doc:
        for page in doc:
            text_content.append(page.get_text())
    return "\n".join(text_content).strip()


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract raw text from DOCX file bytes using python-docx."""
    doc_io = io.BytesIO(file_bytes)
    doc = docx.Document(doc_io)
    text_content = []
    for paragraph in doc.paragraphs:
        if paragraph.text.strip():
            text_content.append(paragraph.text)
    
    # Also extract text from tables inside docx
    for table in doc.tables:
        for row in table.rows:
            row_text = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if row_text:
                text_content.append(" | ".join(row_text))
                
    return "\n".join(text_content).strip()


def parse_resume_file(filename: str, file_bytes: bytes) -> str:
    """Validate, identify format, and parse resume file content."""
    # File size validation (5MB max)
    if len(file_bytes) > 5 * 1024 * 1024:
        raise ValueError("File size exceeds 5MB limit.")
        
    lower_filename = filename.lower()
    if lower_filename.endswith(".pdf"):
        try:
            return extract_text_from_pdf(file_bytes)
        except Exception as e:
            raise ValueError(f"Failed to parse PDF document: {str(e)}")
    elif lower_filename.endswith(".docx"):
        try:
            return extract_text_from_docx(file_bytes)
        except Exception as e:
            raise ValueError(f"Failed to parse DOCX document: {str(e)}")
    else:
        raise ValueError("Unsupported file type. Please upload a PDF or DOCX file.")
