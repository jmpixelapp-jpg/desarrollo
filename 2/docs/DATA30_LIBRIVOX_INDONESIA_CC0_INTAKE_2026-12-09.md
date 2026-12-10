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

Los 15 tests de los tres importadores terminaron correctamente. La primera ejecución de integración encontró un error de declaración de variable (`ReferenceError: libriVoxIndonesiaRows is not defined`), causado por una secuencia de escape que dejó la declaración dentro de un comentario. Se corrigió en el commit `c38cb860e120018b7eb5640019221942a195b5f0`.

La siguiente ejecución de CI terminó satisfactoriamente (run `48435652885`, job `148773988829`): los tres importadores pasaron; se adquirieron los 95 clásicos, las 90 obras RoDraCor y los 5.567 textos de LibriVox; el entrenador generó y evaluó dos candidatos. El reporte registró 6.209 documentos de entrenamiento, 30 idiomas base y las 97 etiquetas del catálogo en la unión de fuentes; 187 documentos de calibración y 5.000 contextos retenidos para evaluación. El candidato elegido obtuvo exactitud de siguiente carácter de 0,1988 en el conjunto retenido, entropía cruzada 3,9670 y perplejidad 52,83. La selección por calibración dio 0,1954 de exactitud macro; el segundo candidato obtuvo 0,1614. El modelo se marcó explícitamente `productionEligible: false`: esta prueba demuestra adquisición, entrenamiento y generación técnica en los 30 idiomas, pero no comprensión semántica ni preparación para producción.

En paralelo, MASSIVE 1.1 terminó correctamente (run `48435652882`): 479.109 registros, 29 locales y 28 idiomas base; 333.906 ejemplos de entrenamiento, exactitud de test 0,4344 y macro-F1 0,3930. Es una cabeza auxiliar de intención, no un modelo de comprensión narrativa. El entrenamiento multitarea de ocho cabezas sobre DATA-77 también terminó correctamente (run `48435652958`); su evaluación se mantiene separada de la adquisición externa y no convierte las etiquetas débiles en gold.

Para mejorar el motor sin degradar el candidato existente, se añadió un tercer candidato de mayor capacidad (`balanced-capacity-context-v0.4`: vocabulario 4.096, embedding 12, estado oculto 24, contexto 16, 20.000 muestras y 2 épocas). La selección seguirá haciéndose solo con calibración; el conjunto retenido no se usa para optimización. Esta nueva comparación está pendiente de CI.

## Ampliación del feed neuronal con Tatoeba CC0 — 2026-12-10

Se conectó al mismo flujo autoregresivo el importador oficial Tatoeba CC0 ya existente en DATA-30. La nueva etapa descarga en cada ejecución el export oficial `sentences_CC0.csv` a staging privado, aplica el allowlist CC0-only, valida host HTTPS, UTF-8, límites de tamaño, metadatos, procedencia y etiquetas exactas, y pasa las frases al entrenador como suplemento de superficie lingüística. No se usa el export general CC-BY, no se incorporan audio, nombres de usuario ni metadatos demográficos, y no se infieren variantes regionales.

La versión aprobada fijada para esta comparación es `2026-12-08`, con SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`: 86.954 frases admitidas en 20 idiomas base. El corpus no cubre los 30 idiomas: faltan el, fa, id, ko, ro, ta, th, tr, ur y vi. Tatoeba queda marcado como complemento de frases, no como corpus literario ni supervisión narrativa.

La integración añade verificación de recibo y conteo train-only, un límite de dos contextos por frase y eliminación del staging privado al finalizar. Los tests de Tatoeba y de política de fuentes se ejecutan junto con los importadores LibriVox, clásicos y RoDraCor. El smoke workflow actualizado está en ejecución pendiente de runner (run `48436380434`); no se contabiliza todavía esta nueva ejecución como entrenamiento completado. El modelo anterior sigue siendo la referencia hasta que la comparación de tres candidatos y el nuevo feed superen CI.
