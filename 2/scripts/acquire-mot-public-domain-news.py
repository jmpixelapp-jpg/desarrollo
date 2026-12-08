#!/usr/bin/env python3
"""Private, project-owned importer for the pinned MOT v1.11 VOA article release.

Only allowlisted target-language assets and article JSON are read. The archive is
never extracted to disk; raw text remains in a private ephemeral workspace.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import re
import shutil
import tarfile
import tempfile
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path, PurePosixPath

RELEASE_ID = 217453338
RELEASE_TAG = "v1.11"
RELEASE_API = "https://api.github.com/repos/bltlab/mot/releases/217453338"
RELEASE_PAGE = "https://github.com/bltlab/mot/releases/tag/v1.11"
DATASET_ID = "mot-voa-news"
DATASET_LICENSE = "CC BY 4.0"
DATASET_CITATION = "Palen-Michel, Chester; Kim, June; Lignos, Constantine (2022). Multilingual Open Text Release 1: Public Domain News in 44 Languages. LREC 2022, pp. 2080-2089."
USER_AGENT = "MotorLiterario-DATA30-MOT-v1.0"
MAX_ASSET_BYTES = 1_000_000_000
MAX_BATCH_BYTES = 1_000_000_000
MAX_MEMBER_BYTES = 8 * 1024 * 1024
MAX_TEXT_BYTES = 2 * 1024 * 1024
MAX_CODEPOINTS = 2_000_000
MAX_MEMBERS = 500_000
MAX_DOCS_PER_LANGUAGE = 5_000
MIN_ARTICLE_CODEPOINTS = 300
PRIVATE_ROOT = Path(__file__).resolve().parents[1] / ".private-training-corpus" / DATASET_ID / RELEASE_TAG

# Release API sizes were independently checked against the pinned v1.11 release.
# This allowlist intentionally contains only languages mapped to DATA-30.
ASSETS = {
    "bn": ("ben_voabangla.tgz", "ben", 106095407),
    "zh": ("cmn_voachinese.tgz", "cmn", 757528067),
    "el": ("ell_gr_voanews.tgz", "ell", 43205160),
    "en": ("eng_voanews.tgz", "eng", 916062539),
    "fa": ("fas_ir_voanews.tgz", "fas", 384135156),
    "fr": ("fra_voaafrique.tgz", "fra", 118514957),
    "id": ("ind_voaindonesia.tgz", "ind", 287744924),
    "ko": ("kor_voakorea.tgz", "kor", 343095260),
    "pt": ("por_voaportugues.tgz", "por", 90729276),
    "ru": ("rus_golosameriki.tgz", "rus", 444157097),
    "es": ("spa_voanoticias.tgz", "spa", 158451847),
    "th": ("tha_voathai.tgz", "tha", 60610755),
    "tr": ("tur_voaturkce.tgz", "tur", 264239626),
    "uk": ("ukr_ukrainian_voanews.tgz", "ukr", 126059076),
    "ur": ("urd_urduvoa.tgz", "urd", 267439194),
    "vi": ("vie_voatiengviet.tgz", "vie", 356287673),
}
ISO3_TO_BASE = {iso3: base for base, (_, iso3, _) in ASSETS.items()}
BASE_ALIASES = {base: base for base in ASSETS}
BASE_ALIASES.update(ISO3_TO_BASE)
EMAIL_RE = re.compile(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}", re.UNICODE)
PHONE_RE = re.compile(r"(?<!\d)(?:\+\d{1,3}[\s().-]*)?(?:\d[\s().-]*){9,}(?!\d)")


def fail(message: str) -> None:
    raise RuntimeError(message)


def safe_archive_name(name: str) -> str:
    if not isinstance(name, str) or not name or "\\" in name:
        fail("MOT archive contains an invalid member path.")
    cleaned = name
    while cleaned.startswith("./"):
        cleaned = cleaned[2:]
    path = PurePosixPath(cleaned)
    if path.is_absolute() or any(part in ("", ".", "..") for part in path.parts):
        fail("MOT archive contains an unsafe member path.")
    return cleaned


def normalize_text(paragraphs: list[str]) -> str:
    clean = [part.strip() for part in paragraphs if isinstance(part, str) and part.strip()]
    return "\n\n".join(clean).strip()


def prepare_document(document: object, *, base_language: str, iso3: str,
                     asset_name: str, member_name: str) -> tuple[dict | None, str | None]:
    if not isinstance(document, dict):
        return None, "invalid-json-document"
    content_type = document.get("content_type")
    if content_type != "article":
        return None, "non-article-content-type"
    source_language = document.get("site_language")
    if not isinstance(source_language, str) or source_language.lower() != iso3:
        return None, "site-language-mismatch"
    url = document.get("url")
    if not isinstance(url, str):
        return None, "missing-source-url"
    try:
        parsed = urllib.parse.urlparse(url)
    except ValueError:
        return None, "invalid-source-url"
    if parsed.scheme != "https" or not parsed.hostname or "voa" not in parsed.hostname.lower():
        return None, "source-url-outside-voa"
    title = document.get("title")
    if not isinstance(title, str) or not title.strip():
        return None, "missing-title"
    paragraphs = document.get("paragraphs")
    if not isinstance(paragraphs, list):
        return None, "missing-paragraphs"
    text = normalize_text(paragraphs)
    codepoints = len(text)
    encoded = text.encode("utf-8")
    if codepoints < MIN_ARTICLE_CODEPOINTS:
        return None, "article-too-short"
    if codepoints > MAX_CODEPOINTS or len(encoded) > MAX_TEXT_BYTES:
        return None, "article-over-limit"
    if EMAIL_RE.search(text) or PHONE_RE.search(text):
        return None, "possible-direct-contact-data"
    authors = document.get("authors")
    if isinstance(authors, list):
        bylines = [item.strip() for item in authors if isinstance(item, str) and item.strip()]
    else:
        bylines = []
    creator = "; ".join(bylines) if bylines else "Voice of America"
    creator += "; MOT corpus: Chester Palen-Michel, June Kim, Constantine Lignos"
    stable_key = "\0".join((RELEASE_TAG, asset_name, member_name, url))
    source_id = "mot-" + hashlib.sha256(stable_key.encode("utf-8")).hexdigest()[:32]
    record = {
        "sourceRecordId": source_id,
        "sourceUrl": url,
        "language": source_language,
        "license": DATASET_LICENSE,
        "creator": creator,
        "title": title.strip(),
        "text": text,
        "collection": "MOT-v1.11:" + asset_name + ":article-paragraphs",
        "sourceDateModified": document.get("time_published") or document.get("time_modified"),
    }
    return record, None


def consume_tar(fileobj, *, base_language: str, iso3: str, asset_name: str,
                output, seen_text_hashes: set[str]) -> dict:
    counts = Counter()
    accepted_codepoints = 0
    member_count = 0
    try:
        archive = tarfile.open(fileobj=fileobj, mode="r|gz")
        for member in archive:
            member_count += 1
            if member_count > MAX_MEMBERS:
                fail("MOT archive exceeds the member-count safety limit.")
            safe_name = safe_archive_name(member.name)
            if member.isdir():
                continue
            if not member.isreg():
                fail("MOT archive contains a non-regular file entry.")
            if not safe_name.lower().endswith(".json"):
                counts["non-json-files"] += 1
                continue
            if counts["accepted-articles"] >= MAX_DOCS_PER_LANGUAGE:
                counts["over-language-document-budget"] += 1
                continue
            if member.size <= 0 or member.size > MAX_MEMBER_BYTES:
                counts["json-member-over-limit"] += 1
                continue
            extracted = archive.extractfile(member)
            if extracted is None:
                counts["unreadable-json-member"] += 1
                continue
            raw = extracted.read(MAX_MEMBER_BYTES + 1)
            if len(raw) != member.size or len(raw) > MAX_MEMBER_BYTES:
                counts["json-member-size-mismatch"] += 1
                continue
            try:
                document = json.loads(raw.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                counts["invalid-json"] += 1
                continue
            record, reason = prepare_document(
                document, base_language=base_language, iso3=iso3,
                asset_name=asset_name, member_name=safe_name
            )
            if reason:
                counts[reason] += 1
                continue
            text_hash = hashlib.sha256(record["text"].encode("utf-8")).hexdigest()
            dedupe_key = base_language + ":" + text_hash
            if dedupe_key in seen_text_hashes:
                counts["duplicate-text"] += 1
                continue
            seen_text_hashes.add(dedupe_key)
            record["sourceTextSha256"] = text_hash
            output.write(json.dumps(record, ensure_ascii=False, separators=(",", ":")) + "\n")
            counts["accepted-articles"] += 1
            accepted_codepoints += len(record["text"])
    except (tarfile.TarError, OSError, EOFError) as error:
        fail("MOT archive integrity/parsing failure: " + str(error))
    return {
        "asset": asset_name,
        "baseLanguage": base_language,
        "sourceLanguageCode": iso3,
        "archiveMembers": member_count,
        "acceptedArticles": counts["accepted-articles"],
        "acceptedCodePoints": accepted_codepoints,
        "rejections": {key: value for key, value in sorted(counts.items()) if key != "accepted-articles"},
    }


def fetch_release_assets() -> dict[str, dict]:
    request = urllib.request.Request(RELEASE_API, headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": USER_AGENT,
        "X-GitHub-Api-Version": "2022-11-28",
    })
    with urllib.request.urlopen(request, timeout=60) as response:
        if response.status != 200:
            fail("MOT release API returned HTTP " + str(response.status))
        payload = json.loads(response.read(16 * 1024 * 1024).decode("utf-8"))
    if payload.get("id") != RELEASE_ID or payload.get("tag_name") != RELEASE_TAG or payload.get("draft") or payload.get("prerelease"):
        fail("MOT release identity does not match the pinned v1.11 release.")
    assets = {}
    for item in payload.get("assets", []):
        if isinstance(item, dict) and isinstance(item.get("name"), str):
            assets[item["name"]] = item
    for base, (name, _iso3, size) in ASSETS.items():
        item = assets.get(name)
        if not item or item.get("size") != size or item.get("state") != "uploaded":
            fail("MOT pinned release asset metadata mismatch: " + name)
        url = item.get("browser_download_url")
        parsed = urllib.parse.urlparse(url or "")
        if parsed.scheme != "https" or parsed.hostname != "github.com":
            fail("MOT release asset URL is not an exact HTTPS GitHub release URL.")
    return assets


def download_asset(asset: dict, expected_size: int, destination: Path) -> str:
    url = asset["browser_download_url"]
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/octet-stream"})
    digest = hashlib.sha256()
    total = 0
    with urllib.request.urlopen(request, timeout=180) as response:
        final = urllib.parse.urlparse(response.geturl())
        if final.scheme != "https" or final.hostname not in ("release-assets.githubusercontent.com", "objects.githubusercontent.com"):
            fail("MOT asset download redirected outside the approved GitHub release asset hosts.")
        declared = response.headers.get("Content-Length")
        if declared and declared.isdigit() and int(declared) != expected_size:
            fail("MOT asset Content-Length differs from the pinned release metadata.")
        with destination.open("wb") as output:
            os.chmod(destination, 0o600)
            while True:
                chunk = response.read(1024 * 1024)
                if not chunk:
                    break
                total += len(chunk)
                if total > expected_size or total > MAX_ASSET_BYTES:
                    fail("MOT asset exceeded its pinned size limit.")
                digest.update(chunk)
                output.write(chunk)
    if total != expected_size:
        fail("MOT asset byte count differs from the pinned release metadata.")
    return digest.hexdigest()


def run_acquisition(languages: list[str], output_path: Path, report_path: Path) -> dict:
    if not languages or len(set(languages)) != len(languages):
        fail("Specify one or more unique DATA-30 base languages.")
    unknown = sorted(set(languages) - set(ASSETS))
    if unknown:
        fail("MOT source allowlist does not contain: " + ", ".join(unknown))
    total_expected = sum(ASSETS[language][2] for language in languages)
    if total_expected > MAX_BATCH_BYTES:
        fail("Selected MOT batch exceeds 1 GB; split it into smaller language batches.")
    release_assets = fetch_release_assets()
    PRIVATE_ROOT.mkdir(parents=True, exist_ok=True, mode=0o700)
    os.chmod(PRIVATE_ROOT, 0o700)
    try:
        output_path.relative_to(PRIVATE_ROOT)
    except ValueError:
        fail("MOT raw JSONL output must remain inside the private training workspace.")
    output_path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    os.chmod(output_path.parent, 0o700)
    seen_text_hashes: set[str] = set()
    source_assets = []
    language_totals = defaultdict(lambda: {"documents": 0, "codePoints": 0})
    rejections = Counter()
    try:
        with output_path.open("w", encoding="utf-8") as output:
            os.chmod(output_path, 0o600)
            for language in languages:
                name, iso3, expected_size = ASSETS[language]
                asset = release_assets[name]
                with tempfile.NamedTemporaryFile(prefix="mot-", suffix=".tgz", dir=PRIVATE_ROOT, delete=False) as temp:
                    archive_path = Path(temp.name)
                try:
                    archive_sha = download_asset(asset, expected_size, archive_path)
                    with archive_path.open("rb") as archive_file:
                        result = consume_tar(
                            archive_file, base_language=language, iso3=iso3,
                            asset_name=name, output=output, seen_text_hashes=seen_text_hashes
                        )
                    result.update({"assetId": asset["id"], "compressedBytes": expected_size, "archiveSha256": archive_sha})
                    source_assets.append(result)
                    language_totals[language]["documents"] += result["acceptedArticles"]
                    language_totals[language]["codePoints"] += result["acceptedCodePoints"]
                    rejections.update(result["rejections"])
                finally:
                    archive_path.unlink(missing_ok=True)
        if sum(item["acceptedArticles"] for item in source_assets) == 0:
            fail("MOT batch yielded no eligible article documents.")
        report = {
            "status": "acquired-and-prepared-private-candidates",
            "datasetId": DATASET_ID,
            "datasetVersion": RELEASE_TAG,
            "releaseId": RELEASE_ID,
            "releaseUrl": RELEASE_PAGE,
            "license": DATASET_LICENSE,
            "attributionRequired": True,
            "datasetCitation": DATASET_CITATION,
            "languagesRequested": languages,
            "languageCount": len(language_totals),
            "sourceAssets": source_assets,
            "acceptedArticles": sum(item["acceptedArticles"] for item in source_assets),
            "acceptedCodePoints": sum(item["acceptedCodePoints"] for item in source_assets),
            "languages": {key: value for key, value in sorted(language_totals.items())},
            "rejections": dict(sorted(rejections.items())),
            "sourceTextIncludedInReport": False,
            "individualDocumentIdsIncluded": False,
            "individualDocumentHashesIncluded": False,
            "speakerIdentifiersIncluded": False,
            "audioIncluded": False,
            "demographicMetadataIncluded": False,
            "exactRegionalTagsClaimed": False,
            "data30InventoryEffect": "none",
            "productRuntimeEffect": "none",
            "purpose": "private-auxiliary-training-and-development",
            "maxDocumentsPerLanguage": MAX_DOCS_PER_LANGUAGE,
        }
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        os.chmod(report_path, 0o600)
        return report
    except Exception:
        output_path.unlink(missing_ok=True)
        raise


def self_test() -> None:
    valid = {
        "content_type": "article", "site_language": "ben",
        "url": "https://www.voabangla.com/a/example/123.html",
        "url_origin": "https://www.voabangla.com", "title": "পরীক্ষামূলক সংবাদ",
        "authors": ["VOA Bangla"], "paragraphs": ["বাংলা ভাষার একটি দীর্ঘ অনুচ্ছেদ। " * 30],
        "time_published": "2022-01-01T00:00:00Z",
    }
    snippet = dict(valid, content_type="photo")
    wrong_language = dict(valid, site_language="fra", url="https://www.voabangla.com/a/wrong/124.html")
    fixture = io.BytesIO()
    with tarfile.open(fileobj=fixture, mode="w:gz") as archive:
        for name, document in (("site/article/a1.json", valid), ("site/photo/p1.json", snippet), ("site/article/a2.json", wrong_language)):
            raw = json.dumps(document, ensure_ascii=False).encode("utf-8")
            info = tarfile.TarInfo(name)
            info.size = len(raw)
            archive.addfile(info, io.BytesIO(raw))
    fixture.seek(0)
    output = io.StringIO()
    summary = consume_tar(fixture, base_language="bn", iso3="ben", asset_name="ben_voabangla.tgz", output=output, seen_text_hashes=set())
    rows = [json.loads(line) for line in output.getvalue().splitlines()]
    assert summary["acceptedArticles"] == 1
    assert summary["rejections"].get("non-article-content-type") == 1
    assert summary["rejections"].get("site-language-mismatch") == 1
    assert len(rows) == 1 and rows[0]["language"] == "ben" and rows[0]["license"] == DATASET_LICENSE
    unsafe = io.BytesIO()
    with tarfile.open(fileobj=unsafe, mode="w:gz") as archive:
        raw = b"{}"
        info = tarfile.TarInfo("../escape.json")
        info.size = len(raw)
        archive.addfile(info, io.BytesIO(raw))
    unsafe.seek(0)
    try:
        consume_tar(unsafe, base_language="bn", iso3="ben", asset_name="ben_voabangla.tgz", output=io.StringIO(), seen_text_hashes=set())
    except RuntimeError:
        pass
    else:
        fail("MOT self-test did not reject a path-traversal member.")
    print(json.dumps({"selfTest": "success", "acceptedFixtureArticles": 1, "rejectedFixtureRecords": 2, "pathTraversalRejected": True}))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--languages", default="bn,el,fr,ko,th")
    parser.add_argument("--output", default=str(PRIVATE_ROOT / "raw-training.jsonl"))
    parser.add_argument("--report", default=str(PRIVATE_ROOT / "acquisition-report.json"))
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    languages = [item.strip() for item in args.languages.split(",") if item.strip()]
    report = run_acquisition(languages, Path(args.output).resolve(), Path(args.report).resolve())
    print(json.dumps({
        "status": report["status"],
        "datasetId": report["datasetId"],
        "datasetVersion": report["datasetVersion"],
        "acceptedArticles": report["acceptedArticles"],
        "languageCount": report["languageCount"],
        "languages": report["languages"],
        "sourceAssets": [{"asset": item["asset"], "compressedBytes": item["compressedBytes"], "archiveSha256": item["archiveSha256"], "acceptedArticles": item["acceptedArticles"]} for item in report["sourceAssets"]],
        "sourceTextIncludedInReport": False,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
