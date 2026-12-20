
from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from pypdf import PdfReader


MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_TEXT_LENGTH = 100_000


DOCUMENT_TYPES = {
    "Rental Agreement": [
        "rental agreement",
        "rent agreement",
        "lease agreement",
        "tenant",
        "landlord",
        "monthly rent",
        "security deposit",
    ],
    "Sale Deed": [
        "sale deed",
        "seller",
        "purchaser",
        "sale consideration",
        "property transfer",
        "registration number",
    ],
    "Property Tax Receipt": [
        "property tax",
        "tax receipt",
        "assessment number",
        "tax paid",
        "municipal corporation",
    ],
    "Maintenance Bill": [
        "maintenance bill",
        "maintenance charges",
        "service charges",
        "invoice",
        "amount payable",
    ],
    "Ownership Document": [
        "ownership certificate",
        "title deed",
        "ownership details",
        "owner name",
        "property ownership",
    ],
}


def classify_document(text: str) -> tuple[str, float]:
    normalized = text.lower()

    scores = {
        document_type: sum(
            1
            for keyword in keywords
            if keyword in normalized
        )
        for document_type, keywords in DOCUMENT_TYPES.items()
    }

    best_type = max(scores, key=scores.get)
    best_score = scores[best_type]

    if best_score == 0:
        return "General Property Document", 0.0

    total_keywords = len(DOCUMENT_TYPES[best_type])
    confidence = min(100.0, best_score / total_keywords * 100)

    return best_type, round(confidence, 2)


def extract_dates(text: str) -> list[str]:
    patterns = [
        r"\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b",
        r"\b\d{4}[/-]\d{1,2}[/-]\d{1,2}\b",
        r"\b\d{1,2}\s+"
        r"(?:January|February|March|April|May|June|July|August|"
        r"September|October|November|December)"
        r"\s+\d{4}\b",
    ]

    found = []

    for pattern in patterns:
        found.extend(re.findall(pattern, text, flags=re.IGNORECASE))

    return list(dict.fromkeys(found))[:20]


def extract_amounts(text: str) -> list[str]:
    pattern = (
        r"(?:₹|Rs\.?|INR)\s*"
        r"\d[\d,]*(?:\.\d{1,2})?"
    )

    return list(dict.fromkeys(re.findall(pattern, text, flags=re.IGNORECASE)))[:20]


def extract_reference_numbers(text: str) -> list[str]:
    patterns = [
        r"(?:document|registration|reference|assessment|"
        r"receipt|invoice)\s*(?:no\.?|number|#)\s*[:\-]?\s*"
        r"[A-Z0-9/-]{3,30}",
    ]

    found = []

    for pattern in patterns:
        found.extend(
            re.findall(pattern, text, flags=re.IGNORECASE)
        )

    return list(dict.fromkeys(found))[:20]


def identify_review_flags(
    text: str,
    document_type: str,
) -> list[str]:
    normalized = text.lower()
    flags = []

    if len(text.strip()) < 100:
        flags.append(
            "Very little text was extracted. Check document readability."
        )

    if not extract_dates(text):
        flags.append(
            "No recognizable date was found. Check the document manually."
        )

    if document_type == "Rental Agreement":
        if "tenant" not in normalized:
            flags.append(
                "Tenant details were not clearly identified."
            )

        if "landlord" not in normalized:
            flags.append(
                "Landlord details were not clearly identified."
            )

        if "rent" not in normalized:
            flags.append(
                "Rental amount information was not clearly identified."
            )

    if document_type == "Sale Deed":
        if "seller" not in normalized:
            flags.append(
                "Seller details were not clearly identified."
            )

        if "purchaser" not in normalized and "buyer" not in normalized:
            flags.append(
                "Purchaser details were not clearly identified."
            )

    if not flags:
        flags.append(
            "No basic text-based review flags were detected. "
            "This does not establish legal validity."
        )

    return flags


def analyze_pdf(
    filename: str,
    file_bytes: bytes,
) -> dict[str, Any]:
    if not filename.lower().endswith(".pdf"):
        raise ValueError("Only PDF documents are supported.")

    if not file_bytes:
        raise ValueError("The uploaded file is empty.")

    if len(file_bytes) > MAX_FILE_SIZE:
        raise ValueError("The PDF must be 10 MB or smaller.")

    try:
        import io

        reader = PdfReader(io.BytesIO(file_bytes), strict=True)

        if reader.is_encrypted:
            raise ValueError(
                "Password-protected PDFs are not supported."
            )

        if len(reader.pages) > 100:
            raise ValueError(
                "PDF documents cannot contain more than 100 pages."
            )

        extracted_pages = []

        for page in reader.pages:
            extracted_pages.append(page.extract_text() or "")

        text = "\n".join(extracted_pages).strip()

    except ValueError:
        raise
    except Exception as error:
        raise ValueError(
            "The PDF could not be read. Check that it is a valid PDF."
        ) from error

    text = text[:MAX_TEXT_LENGTH]

    if not text:
        raise ValueError(
            "No readable text found. This may be a scanned PDF. "
            "OCR support will be added separately."
        )

    document_type, confidence = classify_document(text)

    return {
        "filename": Path(filename).name,
        "document_type": document_type,
        "classification_confidence": confidence,
        "page_count": len(reader.pages),
        "character_count": len(text),
        "dates": extract_dates(text),
        "amounts": extract_amounts(text),
        "reference_numbers": extract_reference_numbers(text),
        "review_flags": identify_review_flags(text, document_type),
        "extracted_text": text,
        "analysis_notice": (
            "Automated text analysis only. Extracted information "
            "and review flags are not legal verification."
        ),
    }
