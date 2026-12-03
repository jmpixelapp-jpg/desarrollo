# DATA-106 / Common Voice v27 / CJK residual ranking — 3 de diciembre de 2026

## Frente A — Common Voice v27: catálogo de locales y preparación de frases

La documentación oficial del release v27.0 describe 295 idiomas y la estructura del paquete Scripted Speech, incluidos `validated_sentences.tsv` y sus campos `sentence_id`, `sentence`, `variant`, `sentence_domain`, `source`, `is_used` y `clips_count`. Cada dataset de idioma se publica como CC0-1.0. Fuentes: [catálogo Mozilla Data Collective](https://commonvoice.mozilla.org/en/datasets), [documentación datasets](https://common-voice.github.io/common-voice-docs/en/datasets/), [estructura oficial v27](https://github.com/common-voice/cv-dataset/blob/main/datasets/scripted-speech/README.md), [anuncio del release v27.0](https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490).

Snapshot del catálogo:
- 27/30 idiomas base con entrada localizada confirmada.
- 29 locales concretos verificados: `ar`, `bn`, `cs`, `da`, `de`, `el`, `en`, `es`, `fa`, `fr`, `he`, `hi`, `id`, `it`, `ja`, `nl`, `pl`, `pt`, `ro`, `ru`, `sv-SE`, `ta`, `tr`, `uk`, `ur`, `vi`, `zh-CN`, `zh-HK`, `zh-TW`.
- `ko`, `no` y `th` quedan como **no confirmados en la evidencia recuperada**, no declarados ausentes.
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
