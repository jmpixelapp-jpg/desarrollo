# DATA-106 / Common Voice v27 / CJK residual ranking — 3 de diciembre de 2026

## Frente A — Common Voice v27: catálogo de locales y preparación de frases

La documentación oficial del release v27.0 describe 295 idiomas y la estructura del paquete Scripted Speech, incluidos `validated_sentences.tsv` y sus campos `sentence_id`, `sentence`, `variant`, `sentence_domain`, `source`, `is_used` y `clips_count`. Cada dataset de idioma se publica como CC0-1.0. Fuentes: [catálogo Mozilla Data Collective](https://commonvoice.mozilla.org/en/datasets), [documentación datasets](https://common-voice.github.io/common-voice-docs/en/datasets/), [estructura oficial v27](https://github.com/common-voice/cv-dataset/blob/main/datasets/scripted-speech/README.md), [anuncio del release v27.0](https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490).

Snapshot del catálogo:
- 27/30 idiomas base con locale exacto confirmado. Al contar locales regionales, hay al menos un locale para 29/30 bases; `sv` y `zh` solo tienen variantes regionales.
- 31 tags exactos con locale confirmado: `ar`, `bn`, `cs`, `da`, `de`, `el`, `en`, `es`, `fa`, `fr`, `he`, `hi`, `id`, `it`, `ja`, `ko`, `nl`, `pl`, `pt`, `ro`, `ru`, `sv-SE`, `ta`, `th`, `tr`, `uk`, `ur`, `vi`, `zh-CN`, `zh-HK`, `zh-TW`.
- `no`, `sv` y `zh` no tienen un match exacto de locale base en la captura; `sv` y `zh` sí disponen de candidatos regionales.

La búsqueda live sin filtros del catálogo público de Mozilla Data Collective (workflow [47051714428](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47051714428)) confirmó además las fichas exactas de Korean (`ko`) y Thai (`th`): [Korean — CC0-1.0](https://mozilladatacollective.com/datasets/cmu5rwtaf003dnq07e7n3q6tf), [Thai — CC0-1.0](https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5). Sus páginas publican release Scripted Speech v27.0, locale exacto, CC0-1.0 y `validated_sentences.tsv`. Con ello el catálogo contiene 27/30 locales base exactos, 29/30 idiomas con algún locale al contar regionales y 31 tags objetivo exactos. `no`, `sv` y `zh` siguen sin match exacto de locale base; `sv` y `zh` conservan sus variantes regionales separadas. Ningún archivo se descargó: archivos locales, filas importadas y perfiles siguen en cero. La presencia catalográfica no acredita adquisición de frases.
- 0 paquetes descargados, 0 filas aceptadas y 0 modelos entrenados en este snapshot. El registro es catálogo, no corpus ingerido.

Archivos:
- Catálogo: `data/external-training-sources/common-voice-v27-locale-catalog.json`.
- Auditor: `scripts/audit-common-voice-v27-catalog.mjs`.
- Informe: `reports/common-voice-v27-locale-catalog-coverage.json`.
- Registro de fuentes: `data/external-training-sources/registry.json`.

Comando: `npm --prefix 2 run audit:common-voice-v27-catalog`.

### Importación recomendada

El nuevo lector consume `validated_sentences.tsv`, no una fila por clip. Solo acepta registros con `is_used=true`, `clips_count>=1` y texto no vacío. Extrae exclusivamente `sentence`; ignora IDs, variantes, dominios, fuentes y otros metadatos en el texto preparado. El locale se obtiene del nombre de la carpeta del paquete y se conserva como tag exacto, sin inferir regionalidad.

Comando después de descargar y extraer manualmente los paquetes oficiales:
`npm --prefix 2 run prepare:common-voice-validated-sentences-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root`

El scanner solo reconoce directorios del release solicitado con forma `cv-corpus-27.0-YYYY-MM-DD/{locale}/validated_sentences.tsv`. El contenido y los modelos permanecen en `2/.private-training-corpus/`, fuera de Git y fuera de DATA-30, QA y producto.

## Frente B — minería CJK con diversidad de contexto

El minero pasa a algoritmo v3. Cada candidato conserva la partición documental SHA-256 train/holdout y los mínimos de recurrencia, pero ahora añade:
- tasa de soporte por documentos de entrenamiento y holdout;
- diversidad de contexto izquierdo y derecho, expresada solo en recuentos, nunca como fragmentos de contexto;
- `rankScore` combinado de soporte y diversidad;
- `evidenceTier`: `recurrent` o `recurrent-diverse`.

La clasificación sigue siendo evidencia de repetición superficial, no reconocimiento léxico o comprensión. La política permanece: `automaticLexiconInsertion=false`, revisión manual obligatoria y documentos incompletos excluidos.

## Frente C — DATA-106 adquirido

DATA-106 incorpora 97 escritos de paisaje sonoro (30 base + 67 regionales). El preparador pasó **97/97**, 0 parciales, 0 mismatches, deduplicación contra 2.959 documentos anteriores. Métricas: 46.337 puntos de código, 44.254 grafemas, 14.854 unidades, 2.011 grafemas sin resolver (zh 1.214, ja 244, th 553).

El minero CJK aprobó con 425 documentos (zh 291, ja 67, th 67), holdout documental y sin inserción automática.

Suites CI: Área 2 1.117/1.117; Área 3 2.303/2.303; integración 2→3 16/16; integración transversal 1→2→3 success. Reporte: `reports/data106-original-soundscape-acquisition-summary.json`.

**Límite de Common Voice:** el catálogo v27 y la herramienta de importación están probados, pero todavía no se han descargado paquetes ni importado frases; 0 archivos y 0 filas aceptadas. Los datos externos siguen separados de los escritos propios.

## Revalidación después de las correcciones de main — 3 de diciembre de 2026

La suite transversal del HEAD `d757dbbf615e09d74bdfcf69cbcf5f477ffe162a` terminó con fallo en la suite independiente de Área 1; en el mismo job, el build de las tres áreas, Área 2, QA, Área 3 y la integración 2→3 sí pasaron. La suite independiente de Área 2 se mantiene en 1.117/1.117 y la integración 2→3 en 16/16 (run #47056386936).

Desde ese HEAD, `main` incorporó correcciones de Unicode/segmentación y sus verificaciones de Área 1 y contratos transversales posteriores terminaron success (runs #47060338074 y #47060338215 sobre `8dff3a841ca44b298e4e3f8a616d08ffdd672848`). Esas ejecuciones no sustituyen un rerun del merge ref de esta PR. Se actualiza esta ficha para provocar una nueva evaluación con el main actual y confirmar si el bloqueo transversal desaparece.

**Estado de integración:** DATA-106 sigue sin fusionar. No sumar sus 97 escritos al inventario de main hasta que la PR se fusione y la integración transversal de su HEAD actual termine success.

**Common Voice v27:** el catálogo y la licencia son solo evidencia de disponibilidad; no hay paquetes ni frases locales importadas en esta rama. Las ejecuciones que omitieron la descarga real no se presentan como adquisición efectiva. Mantener separados los resultados de parser/fixtures, catálogo, descarga, extracción e ingestión.
