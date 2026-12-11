# DATA-30 — frescura de corpus y uso efectivo de fuentes en el entrenamiento subword (2026-12-11)

## Problemas corregidos

### 1. Recibo Tatoeba fijado a un único snapshot histórico

El entrenador autoregresivo rechazaba cualquier recibo que no coincidiera exactamente con la versión `2026-12-08`, 86.954 frases y un único SHA-256. Esto hacía que una actualización legítima del export oficial CC0 obligara a cambiar código aunque el formato y la licencia siguieran siendo correctos.

Cambios:
- Nuevo módulo `scripts/tatoeba-training-receipt.mjs`.
- Cada adquisición nueva incluye `acquiredAt` en su recibo privado.
- El entrenador valida el identificador del dataset, versión con fecha admitida desde `2026-12-08`, URL y host oficiales, edad del recibo (máximo 14 días), tamaño, SHA-256, conteos de documentos y licencia CC0, junto con los límites de privacidad.
- La versión, cantidad de filas, hash y tamaño se leen del recibo realmente adquirido. Ya no están fijados a la descarga histórica de 86.954 filas.
- Cada fila preparada debe coincidir con la versión del recibo, ser CC0, tener hash de texto válido y mapear únicamente al idioma base exacto; no se inventan variantes regionales.
- La validación por fila reconcilia `sourceRecordId`, `documentId` y la URL oficial `https://tatoeba.org/en/sentences/show/{id}`; rechaza IDs no numéricos, URLs ajenas o IDs duplicados, además de texto alterado respecto de su SHA-256.

Los recibos históricos sin `acquiredAt` no pasan la nueva puerta. La importación debe repetirse desde el export oficial.

### 2. Subword no respetaba el límite de muestras por frase

El modelo de caracteres usaba `sampleLimit` por documento (por ejemplo, ocho objetivos Tatoeba), pero el sampler BPE/Transformer lo ignoraba y aplicaba solo el máximo global por documento.

Cambios:
- El sampler subword usa ahora el mínimo entre el límite global, `sampleLimit` de la fuente y los objetivos disponibles (incluido EOS).
- Rechaza límites documentales inválidos.
- BPE-MLP y Transformer comparten exactamente los mismos ejemplos, mismos límites y mismo orden de origen.

Esto evita sobrerrepresentar frases cortas externas por encima de la política documental usada por el modelo de caracteres.

### 3. Una fuente podía entrar en el preparado pero desaparecer del entrenamiento subword

Ahora el pipeline comprueba que **cada fuente train admitida** aparezca en:
- el subconjunto utilizado para entrenar el tokenizador;
- el subconjunto de documentos BPE;
- los objetivos optimizados por BPE-MLP;
- los objetivos optimizados por el Transformer.

Si una fuente como `tatoeba-cc0` o `wikimedia-wikisource` está declarada como admitida pero no contribuye realmente, la ejecución falla en vez de publicar una falsa afirmación de entrenamiento externo. Los informes ya guardan las muestras por fuente y por locale.

## Corpus autorizados y límites de acceso

### Tatoeba CC0

- Export permitido: `https://downloads.tatoeba.org/exports/sentences_CC0.csv`.
- Solo se acepta el fichero CC0; no se sustituye por el export general CC-BY.
- Sin audio, nombres de usuario ni metadatos demográficos.
- El nuevo recibo registra fecha de adquisición, tamaño, SHA-256, conteo y licencia. La preparación queda en staging privado.

### Wikisource

Se mantiene la puerta por obra/edición, jurisdicción y licencia de transcripción. Se conservan atribución y obligaciones CC BY-SA cuando corresponde. El texto no se reclasifica como corpus original DATA-30 ni se declara gold humano.

### Common Voice v27.0 — no descargado en esta iteración

La licencia de los textos de Common Voice se declara CC0, pero desde la release 23 sus datasets se descargan exclusivamente a través de Mozilla Data Collective. El importer actual requiere `MDC_API_KEY`. Como la ejecución del proyecto debe poder funcionar sin secretos ni claves obligatorias, no se intenta descargar ni se cuenta como cobertura importada. Su catálogo es solo evidencia metadata-only hasta disponer de un camino público oficial sin autenticación.

Referencias oficiales:
- `https://common-voice.github.io/common-voice-docs/en/datasets/`
- `https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/`
- `https://mozilladatacollective.com/datasets/`

### HPLT v2.0 — candidato en hold, no entrenado

HPLT publica grandes paquetes multilingües etiquetados CC0, incluso con idiomas útiles para cubrir checo y ucraniano. Sin embargo, sus propios términos especifican que no posee el texto extraído y que CC0 cubre el empaquetado, no los derechos de los textos subyacentes. Por tanto no se incorpora al entrenamiento sin resolver la licencia por documento y conservar la procedencia del original.

Referencias oficiales:
- `https://hplt-project.org/datasets/v2.0`
- `https://hplt-project.org/datasets/v3.0`

## Pruebas añadidas

- `tests/tatoeba-training-receipt.test.mjs`: aceptación de snapshot reciente con conteo/hash nuevos; rechazo de versiones anteriores al mínimo, recibos viejos o futuros, conteos/licencias desalineados, hash inválido y campos de privacidad ausentes.
- `tests/neural-subword-language-model.test.mjs`: límites por frase y reparto de fuentes iguales para BPE-MLP y Transformer; rechazo de `sampleLimit` inválido.
- El entrenamiento completo mantiene el test retenido fuera de la selección de candidatos.

## Estado de ejecución

La rama de trabajo es `data30/subword-utf8-bits-per-byte-20261210` y el PR #687 sigue sin fusionar. Los checks lanzados para el último commit deben completar para certificar estas modificaciones. El último smoke DATA-77-only no equivale a reentrenamiento Tatoeba/Wikisource; el entrenamiento completo con fuentes externas se ejecuta mediante la ruta de adquisición y entrenamiento autorizada ya descrita en los informes previos.

## Siguiente cuello de botella

1. Ejecutar el pipeline completo con una nueva adquisición Tatoeba CC0 y los fragmentos Wikisource revisados, midiendo muestras BPE/Transformer por fuente y por locale.
2. Ampliar páginas/capítulos CJK, tamil, árabe, hindi, urdu y bengalí manteniendo los identificadores de edición, revisión y licencia por página.
3. Resolver una fuente sin autenticación y con derechos de texto por documento para los idiomas checo y ucraniano. HPLT no pasa todavía esta puerta.
4. No habilitar Common Voice mediante credenciales obligatorias ni afirmar que está descargado hasta que el flujo no requiera secretos.
