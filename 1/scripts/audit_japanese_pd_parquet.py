#!/usr/bin/env python3
"""Stream-audit Japanese-PD Parquet records without writing source text.

The output is a metadata-only manifest. This preflight deliberately does not
train a model or persist raw text; training integration is a separate gate.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from collections import Counter
from pathlib import Path

try:
    import pyarrow.parquet as pq
except ImportError as exc:  # pragma: no cover - exercised by CLI
    raise SystemExit("Missing dependency: install requirements-data30-parquet.txt") from exc

EXPECTED_COLUMNS = {
    "identifier", "collection", "license", "date", "title",
    "creator", "language", "text",
}
OPTIONAL_METADATA_COLUMNS = {"open_type", "language_type", "curator"}
REVISION_RE = re.compile(r"^[0-9a-f]{40}$")
CHUNK_SUFFIX_RE = re.compile(r"#chunk\d+$", re.IGNORECASE)


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def document_key(identifier: str) -> str:
    return CHUNK_SUFFIX_RE.sub("", identifier.strip())


def audit_parquet(path: Path, expected_sha256: str, revision: str, batch_size: int = 512):
    if not REVISION_RE.fullmatch(revision):
        raise ValueError("dataset revision must be a full 40-character commit SHA")
    if not re.fullmatch(r"[0-9a-f]{64}", expected_sha256):
        raise ValueError("expected SHA-256 must contain 64 lowercase hexadecimal characters")
    if not path.is_file():
        raise ValueError("Parquet file does not exist")
    actual_sha256 = sha256_file(path)
    if actual_sha256 != expected_sha256:
        raise ValueError(f"file SHA-256 mismatch: expected {expected_sha256}, got {actual_sha256}")

    parquet = pq.ParquetFile(path)
    columns = set(parquet.schema_arrow.names)
    missing = sorted(EXPECTED_COLUMNS - columns)
    if missing:
        raise ValueError("missing required Parquet columns: " + ", ".join(missing))

    selected_columns = sorted(EXPECTED_COLUMNS | (OPTIONAL_METADATA_COLUMNS & columns))
    accepted = Counter()
    rejected = Counter()
    documents: dict[str, dict] = {}
    rows_seen = 0
    text_codepoints = 0
    for batch in parquet.iter_batches(batch_size=batch_size, columns=selected_columns):
        for row in batch.to_pylist():
            rows_seen += 1
            language = str(row.get("language") or "").strip().casefold()
            license_name = str(row.get("license") or "").strip().casefold()
            identifier = str(row.get("identifier") or "").strip()
            title = str(row.get("title") or "").strip()
            text = row.get("text")
            reason = None
            if language != "japanese":
                reason = "language-not-japanese"
            elif license_name not in {"public domain", "public-domain"}:
                reason = "license-not-public-domain"
            elif not identifier:
                reason = "missing-identifier"
            elif not title:
                reason = "missing-title"
            elif not isinstance(text, str) or not text.strip():
                reason = "empty-text"
            if reason:
                rejected[reason] += 1
                continue

            key = document_key(identifier)
            text_hash = hashlib.sha256(text.encode("utf-8")).hexdigest()
            item = documents.setdefault(key, {
                "documentId": key,
                "title": title,
                "creator": str(row.get("creator") or "").strip() or None,
                "collection": str(row.get("collection") or "").strip() or None,
                "openType": str(row.get("open_type") or "").strip() or None,
                "languageType": str(row.get("language_type") or "").strip() or None,
                "curator": str(row.get("curator") or "").strip() or None,
                "language": "Japanese",
                "license": "Public Domain",
                "date": row.get("date"),
                "chunks": 0,
                "codePoints": 0,
                "chunkHashes": [],
            })
            item["chunks"] += 1
            item["codePoints"] += len(text)
            item["chunkHashes"].append(text_hash)
            text_codepoints += len(text)
            accepted["rows"] += 1

    manifest = {
        "schemaVersion": "data30-japanese-pd-preflight/1.0.0",
        "dataset": "PleIAs/Japanese-PD",
        "datasetRevision": revision,
        "file": path.name,
        "fileBytes": path.stat().st_size,
        "fileSha256": actual_sha256,
        "rowsSeen": rows_seen,
        "acceptedRows": accepted["rows"],
        "rejectedRows": sum(rejected.values()),
        "rejectionsByReason": dict(sorted(rejected.items())),
        "uniqueWorks": len(documents),
        "acceptedTextCodePoints": text_codepoints,
        "documents": sorted(documents.values(), key=lambda item: item["documentId"]),
        "rawTextPersisted": False,
        "rawTextPrinted": False,
        "trainingPerformed": False,
        "limitations": [
            "Metadata screening is not a substitute for rights review of each underlying work.",
            "The dataset's OCR quality requires a separate sampled human/automated quality audit.",
            "This manifest contains hashes and metadata only; it is not a training dataset.",
            "Do not split train/validation by chunk; group all chunks by documentId."
        ],
    }
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--parquet", required=True, type=Path)
    parser.add_argument("--expected-sha256", required=True)
    parser.add_argument("--dataset-revision", required=True)
    parser.add_argument("--manifest-out", required=True, type=Path)
    parser.add_argument("--batch-size", type=int, default=512)
    args = parser.parse_args()
    if args.batch_size < 1 or args.batch_size > 8192:
        parser.error("--batch-size must be between 1 and 8192")
    manifest = audit_parquet(args.parquet, args.expected_sha256, args.dataset_revision, args.batch_size)
    args.manifest_out.parent.mkdir(parents=True, exist_ok=True)
    args.manifest_out.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in manifest.items() if k != "documents"}, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(json.dumps({"status": "rejected", "error": str(exc)}, ensure_ascii=False), file=sys.stderr)
        raise SystemExit(2)
