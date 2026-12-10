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

La integración añade verificación de recibo y conteo train-only, un límite de dos contextos por frase y eliminación del staging privado al finalizar. Los tests de Tatoeba y de política de fuentes se ejecutan junto con los importadores LibriVox, clásicos y RoDraCor.

### Validación de integración completada — 2026-12-10

El smoke workflow actualizado terminó correctamente en el run `48436504052`, job `148776633924`, para el commit `8d1e7f8300fa119370181721461988c51ce529fc`. Pasaron los 42 tests ejecutados en esa etapa, incluidos los tests del parser Tatoeba y las políticas de fuentes. El recibo Tatoeba verificó versión `2026-12-08`, licencia `CC0-1.0`, SHA-256 fijado y exactamente 86.954 documentos en 20 idiomas.

El entrenador consumió cinco fuentes train-only y contabilizó **93.163 documentos** (457 del corpus original DATA-30, 5.567 LibriVox Indonesia, 95 clásicos multilingües, 90 RoDraCor y 86.954 Tatoeba), con 26.768.352 puntos de código Unicode. La unión de fuentes contiene los 30 idiomas base y las 97 etiquetas de variante del catálogo; esta presencia no equivale a cobertura equilibrada, dominio lingüístico ni comprensión. Tatoeba aporta únicamente 20 idiomas y no cubre el, fa, id, ko, ro, ta, th, tr, ur ni vi.

Se entrenaron y compararon tres candidatos. La selección se realizó usando calibración, nunca el conjunto retenido. Fue elegido el candidato existente `baseline-v0.2` con entropía cruzada macro de calibración 3,94897 y exactitud macro de siguiente carácter 0,19288; el candidato `balanced-capacity-context-v0.4` obtuvo entropía cruzada macro 4,05817 y exactitud macro 0,17201, y `expanded-vocabulary-context-v0.3` obtuvo 4,30837 y 0,16369, por lo que ninguno superó al baseline. En el conjunto retenido de 5.000 contextos, el candidato elegido obtuvo entropía cruzada 4,00292, perplejidad 54,7577 y exactitud de siguiente carácter 0,1962. El promedio macro fue 0,18932 en los 30 idiomas base y 0,20747 en los 97 grupos de variante. Las comprobaciones técnicas generaron continuaciones en los 30 idiomas base.

El reporte mantiene `humanGold: false` y `productionEligible: false`, y no publica texto bruto. Esto valida la adquisición, preparación, entrenamiento experimental, evaluación y generación técnica; no demuestra comprensión semántica, razonamiento narrativo ni calidad humana. El workflow de integración narrativa terminó correctamente (`48436503850`). La integración de contratos entre áreas (`48436504820`) seguía en curso al registrar esta actualización.


## Validación paralela de fuentes auxiliares y contratos — 2026-12-10

En el mismo commit documental, el workflow de adquisición y entrenamiento auxiliar MASSIVE 1.1 terminó correctamente (run `48437014700`, job `148778608844`): **479.109 registros** del conjunto público, 29 locales y 28 idiomas base; 333.906 ejemplos de entrenamiento. El clasificador auxiliar obtuvo accuracy de validación 0,42575, accuracy de test 0,43439 y macro-F1 de test 0,39302. La ejecución verificó métricas por idioma, pesos de balance por locale, separación de test y exclusión de identificadores de participantes. Esta tarea es clasificación auxiliar de intención, no comprensión narrativa ni corpus literario.

La integración de consumidores del Área 3 terminó correctamente en el run `48437015210` (job `148779157399`). La integración de contratos compartidos entre áreas (`48437014698`) seguía en curso al redactar esta nota; no se marca como aprobada antes de su resultado.

El smoke autoregresivo volvió a pasar en el commit `b248d3bb37834b027931852b36821c8f0113ab84` (run `48437015084`, job `148778876595`) con el mismo feed Tatoeba/LibriVox/clásicos/RoDraCor y 93.163 documentos train-only. El baseline `baseline-v0.2` sigue siendo el candidato seleccionado: accuracy de siguiente carácter en test 0,1962; no hubo mejora de los candidatos de mayor capacidad. Se conserva la regla de no promover un candidato solo por tener más parámetros.

No se activó el workflow privado Common Voice v27 porque requiere `MDC_API_KEY`; no se añadió ese requisito a la ruta pública de entrenamiento ni se registró como adquisición. La ruta actualmente ejecutada no requiere secretos. La prioridad técnica inmediata sigue siendo obtener más texto verificable para los diez idiomas ausentes de Tatoeba y aumentar la calidad de evaluación semántica sin contaminar los conjuntos retenidos.

## Revalidación completa del flujo autoregresivo — 2026-12-10

El workflow de smoke autoregresivo volvió a terminar correctamente en el run `48437586380` (job `148780372389`), sobre el commit documental `23586cb35cac1c580b6a5e2d9b2160959727036c`. Se adquirieron de nuevo las fuentes fijadas y el entrenamiento terminó con **93.163 documentos train-only**: 86.954 Tatoeba CC0 (20 idiomas), 5.567 LibriVox Indonesia, 95 clásicos multilingües y 90 obras RoDraCor, además de 457 registros originales DATA-77. Los recibos confirmaron Tatoeba `2026-12-08` y LibriVox revisión `5e44009`, CC0-1.0; el staging privado se eliminó.

La evaluación cubrió 30 idiomas base y 97 grupos de variante, tanto en calibración como en test retenido. Se compararon tres candidatos; la selección por calibración volvió a elegir `baseline-v0.2` (entropía cruzada macro 3,94897; exactitud macro de siguiente carácter 0,19288). El test retenido de 5.000 contextos obtuvo entropía cruzada 4,00292, perplejidad 54,7577 y exactitud 0,1962. Los candidatos de mayor capacidad no mejoraron el baseline. Hubo 30 comprobaciones de generación técnica, una por idioma base.

El resultado mantiene `productionEligible: false` y `humanGold: false`. La cobertura de la unión de fuentes no implica distribución equilibrada ni dominio de las 97 variantes; Tatoeba sigue sin cubrir el, fa, id, ko, ro, ta, th, tr, ur y vi, y LibriVox solo aporta id. Esta ejecución acredita repetibilidad del pipeline y entrenamiento experimental, no comprensión semántica o razonamiento. La validación de contratos compartidos entre áreas continúa en su workflow independiente y se documentará cuando finalice.

## Reentrenamiento auxiliar MASSIVE 1.1 — 2026-12-10

La adquisición pública y el entrenamiento de la cabeza neuronal auxiliar MASSIVE 1.1 finalizaron correctamente en el run `48437586252` (job `148780371978`). Se validaron **479.109 registros**, 29 locales exactos y 28 idiomas base; el paquete preparado ocupó 355.117.899 bytes y su SHA-256 fue `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`. La licencia registrada es CC-BY-4.0 y el flujo conservó atribución en el artefacto del modelo.

Se entrenaron 333.906 ejemplos reales. La accuracy de validación fue 0,42575; la accuracy de test, 0,43439; y el macro-F1 de test, 0,39302. Se comprobaron métricas por clase y por cada uno de los 28 idiomas base, pesos positivos de balance para los 29 locales y separación del conjunto de test. El modelo auxiliar resultante ocupa 4.068.506 bytes. El staging privado se eliminó tras publicar el reporte agregado y el modelo derivado.

Este resultado corresponde a clasificación de intención, no a comprensión de documentos, razonamiento narrativo ni dominio de los 30 idiomas/97 variantes DATA-30. No se incorporó como corpus original DATA-30 ni como evidencia de comprensión semántica.

## Integración del snapshot Wikisource al entrenamiento autoregresivo — 2026-12-10

Se conectó al flujo de entrenamiento autoregresivo el snapshot privado de Wikisource que ya tenía pins y revisión por obra. El manifiesto fijado contiene **35 páginas, 33 obras y los 30 idiomas base**: incluye bengalí, tamil, griego, persa, indonesio, coreano, rumano, tailandés, turco, urdu y vietnamita, además del resto del catálogo. Cada página conserva pageId/revisionId exactos, idioma base explícito, licencia de transcripción separada de los derechos de la obra, atribución y evidencia de revisión. El snapshot declara 34 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0; no se rebajan sus obligaciones de atribución/compartir-igual.

Se añadió `scripts/wikisource-neural-training-adapter.mjs` para verificar recibo agregado, conteos por idioma, integridad SHA-256, pins exactos, dominio público de la obra subyacente, licencia de la transcripción, atribución y revisión asistida por IA. El adaptador solo emite filas `train`; rechaza licencias no permitidas, variantes regionales inferidas, IDs/páginas/textos duplicados y discrepancias de recibo. La revisión se identifica expresamente como asistida por IA; no es revisión humana ni certificación legal.

El workflow autoregresivo ahora descarga esas 35 revisiones exactas a staging privado, ejecuta pruebas del adaptador, las integra como fuente `wikimedia-wikisource` en el entrenamiento y exige conciliación de 35 páginas/30 idiomas/licencias en el reporte. El conjunto de calibración y el test retenido DATA-77 permanecen intactos. El staging de Wikisource se elimina al terminar. El código y las pruebas ya están en esta rama; la ejecución CI que verifica adquisición y entrenamiento está en curso, por lo que aún no se cuentan estas 35 páginas como entrenamiento completado hasta que el workflow finalice.

Archivos nuevos/modificados:
- `scripts/wikisource-neural-training-adapter.mjs`
- `tests/wikisource-neural-training-adapter.test.mjs`
- `scripts/train-neural-character-language-model.mjs`
- `.github/workflows/area2-autoregressive-neural-lm-smoke.yml`

La incorporación mejora la presencia de documentos largos en los 30 idiomas base, pero no acredita cobertura equilibrada de las 97 variantes ni comprensión semántica. Los textos de Wikisource son capítulos/páginas heterogéneos y siguen siendo una fuente externa auxiliar.

### Corrección de aislamiento del staging Wikisource — 2026-12-10

La primera revisión del adaptador de almacenamiento detectó que el corpus Wikisource debía quedar fuera del árbol del repositorio: el resolvedor compartido rechaza explícitamente paquetes externos ubicados dentro del checkout. Se corrigió el workflow para guardar corpus y recibo bajo `$RUNNER_TEMP/area2-wikisource-private`, se ajustó la ruta informada por el script y se mantiene la eliminación completa en el paso `always()`. También se añadió una prueba para bloquear tags regionales no revisados. Esta corrección evita que los textos privados se escriban dentro del checkout y permite que el entrenador los valide con el contrato de almacenamiento existente.

La revisión de aislamiento detectó además que el ejecutor llamaba directamente al preparador sin pasarle `outputRoot`; aunque la ruta informada ya apuntaba a TEMP, el preparador podía conservar su valor predeterminado bajo el checkout. Se corrigió la llamada para pasar explícitamente `resolveWikisourcePrivateOutputRoot(DATA148_PRIVATE_ROOT)`. Se añadió una regresión que comprueba tanto el argumento real de salida como la ruta absoluta resultante bajo el directorio temporal externo.


## Corrección de regresión en la prueba de adquisición Wikisource (2026-12-10)

La integración continua detectó que la prueba de extremo a extremo de `run-wikisource-pinned-public-seed.mjs` restauraba `DATA148_PRIVATE_ROOT` en su bloque `finally` sin haber capturado antes el valor original. El fallo era de aislamiento del entorno de prueba (`ReferenceError: originalPrivateRoot is not defined`), no un fallo de descarga, licencia o preparación de los textos.

Corrección aplicada en `2/tests/run-wikisource-pinned-public-seed.test.mjs`: capturar el valor previo, establecer un directorio temporal privado dentro del directorio temporal de la prueba y restaurar el entorno al terminar, incluso si la prueba falla. La prueba ya comprueba que el preparador recibe ese directorio externo y que la ruta privada del resultado coincide. El nuevo commit activa otra ejecución de CI; la adquisición y el entrenamiento con Wikisource no se consideran validados hasta que esa ejecución finalice correctamente.
