# DATA-30 — LibriVox Indonesia CC0 intake (2026-12-09)

## Purpose and scope

This source supplements the exact base-language gap for Indonesian (id) with transcript text from public-domain LibriVox books. It is a train-only auxiliary source for the experimental autoregressive character model. It does not enter the DATA-30 owned corpus, evaluation, calibration, narrative gold, or product runtime.

Source dataset: https://huggingface.co/datasets/indonesian-nlp/librivox-indonesia
Pinned repository revision: 5e44009
Pinned metadata file: data/metadata_train.csv.gz (SHA-256: 075516a8d1b97550570e0d4c006aa30da2d6b55856e35d0cef65d2ca28e867fe)
Acquisition URL: https://huggingface.co/datasets/indonesian-nlp/librivox-indonesia/resolve/5e44009/data/metadata_train.csv.gz
Dataset card declares Public Domain / CC-0 and describes text aligned to public-domain LibriVox audiobooks. The dataset's annotation/curation details are incomplete; this is not independent transcription-quality certification.

## Exact language handling

The dataset uses ISO-639-3 language codes. The importer accepts only rows whose code is exactly ind and maps that code to the catalog's exact ISO-639-1 base target id. It accepts only source paths under train/indonesian/ and explicitly excludes ace, ban, bug, min, jav, and sun; none may be relabeled as Indonesian. No regional variant is inferred, so this source contributes only id, not regional tags.

## Privacy and integrity

- Download only the pinned compressed training metadata; audio is not downloaded.
- Keep only path, language, and sentence as needed for provenance and text preparation.
- Never retain reader identifiers, audio, or speaker metadata.
- Record SHA-256 for the downloaded metadata archive and each normalized transcript.
- Reject invalid source paths, short/oversized text, likely contact data, and duplicate Indonesian text.
- Store prepared text and receipts only in private train staging. CI publishes aggregate metrics only.
- Keep source language code, normalized target code, dataset version, pinned revision, license, split, and text origin on every record.

## Training and validation contract

The importer emits train records only. The neural trainer validates the exact id/id target, source revision, CC0 receipt, text digest, and privacy flags before adding them to training. Duplicate text is removed against the other train sources. DATA-77 validation and held-out test remain unchanged and are never augmented with this source.

The corpus is human-authored public-domain book text with machine-aligned transcription; it is not synthetic text. However, the dataset card does not provide enough detail to claim native-speaker gold or independently verified transcription accuracy. No independent jurisdiction-by-jurisdiction legal review is claimed.

## Implementation

- scripts/prepare-librivox-indonesia-training-corpus.mjs
- tests/librivox-indonesia-training-corpus.test.mjs
- npm run prepare:librivox-indonesia
- npm run test:librivox-indonesia

The neural smoke workflow acquires this source in private staging, runs the importer tests, and passes the resulting records into the existing autoregressive trainer. The aggregate report exposes counts and hashes, never raw text or speaker identifiers.

## Evidence and limitations

- Hugging Face dataset card: https://huggingface.co/datasets/indonesian-nlp/librivox-indonesia
- Source loader documents the path, language, reader, and sentence fields, Public Domain / CC0 declaration, and metadata CSV download path: https://huggingface.co/datasets/indonesian-nlp/librivox-indonesia/blob/5e44009/librivox-indonesia.py
- Mozilla Data Collective re-publication identifies the CC0-1.0 package and states that it contains LibriVox public-domain book transcripts: https://mozilladatacollective.com/datasets/cmwcnachv003007o1frm0lclz
- The source is a small speech-transcript corpus (roughly eight hours across seven languages), not a substitute for a large Indonesian literary corpus.
- Dataset-level CC0 is recorded separately from the underlying work's public-domain claim. This intake is train-only and does not claim legal certification.

## Ejecución real y corrección de integración — 2026-12-09

La ejecución de GitHub Actions en el commit anterior confirmó la descarga del archivo fijado y la preparación de **5.567 registros indonesios** a partir de 7.061 filas de metadatos. Los otros idiomas del paquete no se incorporaron a la etiqueta id. El mismo job preparó 95 documentos de clásicos multilingües y 90 obras RoDraCor; estos conteos son de preparación train-only, no una afirmación de calidad editorial ni de cobertura completa de las 97 variantes.

Los 15 tests de los tres importadores terminaron correctamente. La etapa de entrenamiento falló después por un error de declaración de variable (`ReferenceError: libriVoxIndonesiaRows is not defined`): una secuencia de escape había dejado la declaración dentro de un comentario. Se corrigió el salto de línea y la declaración en el commit `c38cb860e120018b7eb5640019221942a195b5f0`. La adquisición del corpus sí terminó en ese job, pero el entrenamiento combinado no; por tanto, no se reporta todavía como entrenamiento validado. La confirmación final depende de una nueva ejecución satisfactoria de CI.
