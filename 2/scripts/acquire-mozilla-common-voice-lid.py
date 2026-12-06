#!/usr/bin/env python3
"""Acquire Mozilla Common Voice Text Language Identification (CC0) through the official MDC SDK.

Only exact language tags present in DATA-30's 97-tag registry are retained.
Original train/dev/test splits are preserved. This source supervises language
recognition only; it is not promoted into regional dialect, semantics, QA or
other task labels.
"""
from __future__ import annotations

import csv
import hashlib
import json
import os
import random
import shutil
import sys
import tarfile
from pathlib import Path, PurePosixPath

DATASET_ID = "cmj8ddapc02c8mb07l6wyr882"
DATASET_URL = "https://mozilladatacollective.com/datasets/" + DATASET_ID
REGISTRY = Path("2/data/source-corpus-intake/target-registry.json")
OUT = Path(os.environ.get("DATA30_ACQUISITION_DIR", "2/.private-training-corpus/sources/mozilla-common-voice-lid"))
CAPS = {"train": 5000, "dev": 500, "test": 500}
RIGHTS_EVIDENCE = "Mozilla Data Collective dataset datasheet declares CC0-1.0; dataset fields include sentence and source-provided lang label."

def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def atomic_json(path: Path, value: object) -> None:
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp, path)
    os.chmod(path, 0o600)

def extract_selected_tsv(archive: Path, target: Path) -> None:
    selected = None
    with tarfile.open(archive, "r:gz") as tf:
        for member in tf.getmembers():
            name = PurePosixPath(member.name)
            if name.is_absolute() or ".." in name.parts or member.issym() or member.islnk():
                raise RuntimeError("Unsafe path/link in Common Voice archive")
            if member.isfile() and name.name == "mcv_text_lid.tsv":
                if selected is not None:
                    raise RuntimeError("Multiple mcv_text_lid.tsv files in archive")
                selected = member
        if selected is None:
            raise RuntimeError("Archive does not contain mcv_text_lid.tsv")
        source = tf.extractfile(selected)
        if source is None:
            raise RuntimeError("Could not read mcv_text_lid.tsv from archive")
        with target.open("wb") as dest:
            shutil.copyfileobj(source, dest, length=1024 * 1024)
    os.chmod(target, 0o600)

def main() -> None:
    if not os.environ.get("MDC_API_KEY"):
        raise RuntimeError("Missing MDC_API_KEY. Create it as a GitHub Actions secret; never commit or paste it into the repository.")
    if not REGISTRY.is_file():
        raise RuntimeError("DATA-30 target registry is missing")
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    if registry.get("requiredLanguageCount") != 30 or registry.get("requiredVariantCount") != 97:
        raise RuntimeError("Unexpected DATA-30 registry contract")
    exact_tags = {tag for language in registry["languages"] for tag in language["targetVariantTags"]}
    OUT.mkdir(parents=True, exist_ok=True)
    os.chmod(OUT, 0o700)
    downloads = OUT / "downloads"
    downloads.mkdir(exist_ok=True, mode=0o700)
    os.environ["MDC_DOWNLOAD_PATH"] = str(downloads.resolve())

    from datacollective import download_dataset, get_dataset_details
    details = get_dataset_details(DATASET_ID)
    license_code = details.get("licenseAbbreviation")
    if license_code != "CC0-1.0":
        raise RuntimeError("MDC API license mismatch; expected CC0-1.0, got " + repr(license_code))
    archive = Path(download_dataset(DATASET_ID, download_directory=str(downloads), show_progress=False, enable_logging=True, max_download_attempts=8))
    if not archive.is_file() or archive.stat().st_size <= 0:
        raise RuntimeError("MDC SDK returned an empty or missing archive")
    archive_hash = sha256_file(archive)

    tsv = OUT / "mcv_text_lid.tsv"
    extract_selected_tsv(archive, tsv)
    tsv_hash = sha256_file(tsv)
    rngs = {(tag, split): random.Random("DATA30-MCV-LID-v1:" + tag + ":" + split) for tag in exact_tags for split in CAPS}
    buckets = {(tag, split): [] for tag in exact_tags for split in CAPS}
    seen = {(tag, split): 0 for tag in exact_tags for split in CAPS}
    required_columns = {"id", "sentence", "lang", "style", "split"}

    with tsv.open("r", encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream, delimiter="\t")
        if not reader.fieldnames or not required_columns.issubset(set(reader.fieldnames)):
            raise RuntimeError("Unexpected Common Voice TSV schema: " + repr(reader.fieldnames))
        for row in reader:
            tag = (row.get("lang") or "").strip()
            split = (row.get("split") or "").strip()
            sentence = (row.get("sentence") or "").strip()
            row_id = (row.get("id") or "").strip()
            if tag not in exact_tags or split not in CAPS or not sentence or not row_id:
                continue
            key = (tag, split)
            seen[key] += 1
            payload = {
                "task": "language-recognition",
                "sourceLanguageTag": tag,
                "targetLanguageTag": tag,
                "inputText": sentence,
                "targetText": tag,
                "provenance": {
                    "rightsBasis": "CC0-1.0",
                    "rightsEvidence": RIGHTS_EVIDENCE,
                    "sourceUrl": DATASET_URL,
                    "sourceId": DATASET_ID,
                    "documentId": row_id,
                    "sha256": hashlib.sha256(json.dumps(row, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest(),
                    "sourceFileSha256": tsv_hash,
                    "split": split,
                },
                "supervision": {
                    "kind": "language-label",
                    "reviewStatus": "source-annotated",
                    "definition": "The dataset-provided lang field is the language label for the corresponding sentence.",
                    "annotationSource": "mcv_text_lid.tsv: lang column",
                },
            }
            encoded = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
            cap = CAPS[split]
            bucket = buckets[key]
            if len(bucket) < cap:
                bucket.append(encoded)
            else:
                pick = rngs[key].randrange(seen[key])
                if pick < cap:
                    bucket[pick] = encoded

    coverage = {}
    split_totals = {split: 0 for split in CAPS}
    for split in CAPS:
        target = OUT / (split + ".jsonl")
        lines = []
        for tag in sorted(exact_tags):
            rows = buckets[(tag, split)]
            coverage.setdefault(tag, {})[split] = {"availableRows": seen[(tag, split)], "selectedRows": len(rows)}
            lines.extend(rows)
        tmp = target.with_suffix(".jsonl.tmp")
        tmp.write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")
        os.replace(tmp, target)
        os.chmod(target, 0o600)
        split_totals[split] = len(lines)

    manifest = {
        "dataset": "Mozilla Common Voice Text Language Identification dataset",
        "datasetId": DATASET_ID,
        "datasetUrl": DATASET_URL,
        "releaseDate": "2025-12-16",
        "license": "CC0-1.0",
        "licenseVerifiedFromMdcApi": license_code,
        "sourceDescription": "19 million labelled sentences from more than 300 languages; scripted v23 and spontaneous v1.",
        "acquiredAt": __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat(),
        "archive": {"name": archive.name, "bytes": archive.stat().st_size, "sha256": archive_hash},
        "sourceTsv": {"name": tsv.name, "bytes": tsv.stat().st_size, "sha256": tsv_hash},
        "exactData30TagsRetained": sorted(exact_tags),
        "selectionCapsPerTag": CAPS,
        "sourceRowsBySplitAndTag": coverage,
        "selectedRowsBySplit": split_totals,
        "taskSupervised": ["language-recognition"],
        "supervisionStatus": "source-annotated",
        "limitations": [
            "This corpus supervises text-based language recognition only.",
            "Only exact lang values matching one of the 97 DATA-30 tags are retained; no base-language-to-region inference is performed.",
            "A tag with zero rows remains uncovered.",
            "The source train/dev/test split is preserved; evaluation rows must never be merged into training.",
            "The source lang label is not proof of dialect, register, semantic understanding, QA or translation quality."
        ]
    }
    atomic_json(OUT / "MCV-LID-MANIFEST.json", manifest)
    print(json.dumps({"status": "ACQUIRED_AND_FILTERED", "archiveBytes": archive.stat().st_size, "sourceTsvBytes": tsv.stat().st_size, "selectedRowsBySplit": split_totals, "tagsWithTrainRows": sum(1 for tag in exact_tags if coverage[tag]["train"]["selectedRows"]), "tagsWithAnyRows": sum(1 for tag in exact_tags if sum(coverage[tag][s]["selectedRows"] for s in CAPS)), "outputDirectory": str(OUT), "trainingReadiness": "LANGUAGE_RECOGNITION_ONLY_NOT_NINE_TASK_TRAINING"}, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("COMMON VOICE LID ACQUISITION FAILED: " + str(exc), file=sys.stderr)
        raise
