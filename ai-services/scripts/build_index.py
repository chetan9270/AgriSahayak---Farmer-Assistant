"""
Builds a local FAISS vector index from agricultural PDF documents using:
- PyPDF for page-by-page text extraction (preserving filename and page number)
- LangChain RecursiveCharacterTextSplitter for chunking
- Multilingual Sentence-Transformer embeddings (English, Hindi, Marathi)

Usage (from ai-services/):
    python scripts/build_index.py
"""
from pathlib import Path
import sys

# Ensure project root (ai-services/) is on sys.path when invoked directly
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader

from app.config import settings
from app.services.rag_service import MultilingualEmbeddings


def extract_pdf_documents(pdf_dir: Path) -> list[Document]:
    pdf_files = sorted(pdf_dir.glob("*.pdf"))
    if not pdf_files:
        raise FileNotFoundError(
            f"No PDF files found in '{pdf_dir}'. Add one or more agricultural PDFs and run this script again."
        )

    documents: list[Document] = []
    for pdf_path in pdf_files:
        print(f"Reading: {pdf_path.name}")
        reader = PdfReader(str(pdf_path))
        page_count = 0

        for page_index, page in enumerate(reader.pages, start=1):
            text = (page.extract_text() or "").strip()
            if not text:
                continue

            documents.append(
                Document(
                    page_content=text,
                    metadata={
                        "source": pdf_path.name,
                        "page": page_index,
                    },
                )
            )
            page_count += 1

        print(f"  Extracted {page_count} non-empty page(s) from {pdf_path.name}")

    return documents


def build_faiss_index() -> None:
    pdf_dir = settings.pdf_data_dir
    index_dir = settings.faiss_index_dir

    pdf_dir.mkdir(parents=True, exist_ok=True)
    index_dir.mkdir(parents=True, exist_ok=True)

    raw_documents = extract_pdf_documents(pdf_dir)
    if not raw_documents:
        raise ValueError(
            "No extractable text was found in the PDFs. Scanned image-only PDFs require OCR before indexing."
        )

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
        separators=["\n\n", "\n", "। ", ". ", " ", ""],
    )
    chunks = splitter.split_documents(raw_documents)
    print(f"Split {len(raw_documents)} page(s) into {len(chunks)} text chunk(s).")

    print(f"Loading multilingual embedding model: {settings.embedding_model_name}")
    embeddings = MultilingualEmbeddings(settings.embedding_model_name)

    print("Generating embeddings and building FAISS index...")
    vector_store = FAISS.from_documents(chunks, embeddings)
    vector_store.save_local(str(index_dir))

    print(f"Done! FAISS index saved to: {index_dir}")


if __name__ == "__main__":
    try:
        build_faiss_index()
    except Exception as error:
        print(f"ERROR: {error}", file=sys.stderr)
        sys.exit(1)
