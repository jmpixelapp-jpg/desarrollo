# Japanese-PD Parquet intake adapter — DATA-30

Date: 2026-12-08
Branch: `feature/data30-japanese-pd-stream-adapter-2026-12-08`
Status: adapter and tests proposed; not yet run against the 571 MB external shard.

## What this change does
- Streams Parquet record batches with a bounded batch size.
- Verifies the downloaded shard SHA-256 before parsing.
- Requires a full 40-character dataset revision, not the abbreviated UI label.
- Admits only rows explicitly marked Japanese + Public Domain with identifier, title and non-empty text.
- Groups `#chunkN` rows by underlying work so future train/validation splits cannot leak adjacent chunks.
- Emits a metadata/hash-only manifest; never writes or prints source text.
- Keeps OCR review, rights adjudication, training integration and independent evaluation as explicit gates.

## Pilot shard
`japan_pd_029.parquet`; expected SHA-256 `948b94fd631983b544ab8251f9f925d583a2b561747580d9e6a0baddb49c671c`; expected size approximately 571 MB. Source revision shown by Hugging Face UI is abbreviated `5e660ae`; resolve the full immutable commit SHA before execution.

## Local verification
```sh
python -m pip install -r requirements-data30-parquet.txt
python -m unittest tests.test_japanese_pd_parquet
```

## Pilot execution after immutable revision is resolved
```sh
python scripts/audit_japanese_pd_parquet.py \
  --parquet /private-workspace/japan_pd_029.parquet \
  --expected-sha256 948b94fd631983b544ab8251f9f925d583a2b561747580d9e6a0baddb49c671c \
  --dataset-revision FULL_40_CHARACTER_COMMIT_SHA \
  --manifest-out /private-workspace/japanese-pd-preflight.json
```

The command intentionally fails if the revision is abbreviated or the bytes do not match. This preflight does not train RUNTIME-30; it creates the auditable, document-grouped admission manifest required before the training adapter is connected.
