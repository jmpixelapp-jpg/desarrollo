import hashlib
import tempfile
import unittest
from pathlib import Path
import sys

# The adapter lives under 1/scripts; add the Area 1 package root explicitly
# so unittest discovery works from the repository root on every runner.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pyarrow as pa
import pyarrow.parquet as pq

from scripts.audit_japanese_pd_parquet import audit_parquet

REVISION = "a" * 40


class JapanesePdAuditTests(unittest.TestCase):
    def write_fixture(self, rows):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        path = Path(temp.name) / "fixture.parquet"
        pq.write_table(pa.Table.from_pylist(rows), path)
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        return path, digest

    def test_accepts_only_japanese_public_domain_and_groups_chunks_by_work(self):
        path, digest = self.write_fixture([
            {"identifier": "ndl:123#chunk1", "collection": "National Diet Library of Japan", "open_type": "Open Culture", "curator": "Pleias", "language_type": "Written", "license": "Public Domain", "date": 1880, "title": "作品", "creator": "作者", "language": "Japanese", "text": "本文一"},
            {"identifier": "ndl:123#chunk2", "collection": "National Diet Library of Japan", "open_type": "Open Culture", "curator": "Pleias", "language_type": "Written", "license": "Public Domain", "date": 1880, "title": "作品", "creator": "作者", "language": "Japanese", "text": "本文二"},
            {"identifier": "ndl:456", "collection": "Open Culture", "license": "CC-BY-4.0", "date": 1880, "title": "作品二", "creator": "作者二", "language": "Japanese", "text": "除外"},
            {"identifier": "ndl:789", "collection": "Open Culture", "license": "Public Domain", "date": 1880, "title": "Other", "creator": "Author", "language": "English", "text": "excluded"},
        ])
        report = audit_parquet(path, digest, REVISION, batch_size=1)
        self.assertEqual(report["rowsSeen"], 4)
        self.assertEqual(report["acceptedRows"], 2)
        self.assertEqual(report["rejectedRows"], 2)
        self.assertEqual(report["uniqueWorks"], 1)
        self.assertEqual(report["documents"][0]["chunks"], 2)
        self.assertEqual(report["documents"][0]["openType"], "Open Culture")
        self.assertEqual(report["documents"][0]["languageType"], "Written")
        self.assertEqual(report["documents"][0]["curator"], "Pleias")
        self.assertFalse(report["rawTextPersisted"])
        self.assertNotIn("本文一", str(report))

    def test_rejects_hash_mismatch_and_abbreviated_revision(self):
        path, digest = self.write_fixture([
            {"identifier": "id", "collection": "Open Culture", "license": "Public Domain", "date": 1880, "title": "作品", "creator": "作者", "language": "Japanese", "text": "本文"}
        ])
        with self.assertRaisesRegex(ValueError, "SHA-256 mismatch"):
            audit_parquet(path, "0" * 64, REVISION)
        with self.assertRaisesRegex(ValueError, "full 40-character"):
            audit_parquet(path, digest, "5e660ae")


if __name__ == "__main__":
    unittest.main()
