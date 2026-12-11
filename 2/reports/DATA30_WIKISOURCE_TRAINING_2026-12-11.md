# DATA-30 — integración de Wikisource train-only (2026-12-11)

**Ámbito:** exclusivamente `2/`  
**Estado al registrar:** integración y pruebas de transporte presentes; primer smoke de descarga agotó el timeout y el smoke repetido está pendiente. No se cuentan páginas Wikisource como entrenamiento hasta que el recibo neural confirme el consumo.

## Alcance y autorización

Se integra únicamente el manifiesto fijado existente:

- Dataset: `wikimedia-wikisource`.
- Versión: `2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works`.
- 35 páginas, 33 obras y 30 idiomas base.
- Cada página conserva `sourceEdition`, `pageId`, `revisionId`, licencia de transcripción esperada y revisión específica por obra/jurisdicción.
- Las 35 obras se declaran public domain; las transcripciones son 34 CC-BY-SA-4.0 y 1 CC-BY-SA-3.0. Se mantiene la atribución exigida por las licencias CC-BY-SA.
- Revisión existente: `assistant-ai-evidence-review`, confianza alta y evidencia HTTPS por obra. Esto no es certificación humana ni asesoría legal.
- La aprobación del registro permite entrenamiento solo según la revisión por obra; no concede uso de runtime ni modifica el inventario de DATA-30.

Los 35 tags preparados son tags base. No se extrapola ni se afirma cobertura de 97 variantes regionales.

## Integración en el entrenamiento

`2/scripts/train-neural-character-language-model.mjs` prepara la fuente directamente desde el manifiesto aprobado en un staging privado temporal fuera del repositorio. Antes de admitir cada documento, valida nuevamente el pin exacto, el tag base, licencia de obra y transcripción, revisión, atribución, URL HTTPS e integridad SHA-256. Se excluyen coincidencias con calibración/test, duplicados de otros corpus y duplicados internos de Wikisource. Los documentos admitidos se marcan train-only y tienen límite explícito de 96 muestras por documento.

El staging de texto completo se elimina en un bloque `finally`. No se publica texto fuente, IDs individuales ni hashes en el recibo. La descarga requiere solo HTTPS público, sin claves ni secretos.

El pipeline falla si la fuente no aporta al menos un documento único por cada uno de los 30 idiomas base o si no demuestra consumo efectivo en cada uno de estos modelos: LM autoregresivo de caracteres, BPE-MLP y Transformer BPE. El recibo desglosa documentos admitidos, licencias, selección para tokenizador/BPE y ventanas consumidas por modelo e idioma.

## Resiliencia de adquisición

El primer intento de CI (`48834685928`, job `150158121513`) falló al descargar HTML de `ja.wikisource.org`: Node devolvió una DOMException `TimeoutError` originada por `AbortSignal.timeout()`. El importador ya reintentaba errores de socket y HTTP transitorios, pero clasificaba el código numérico 23 como no transitorio.

Se corrigió `2/scripts/prepare-wikisource-training-corpus.mjs` para reintentar `TimeoutError` y `AbortError` (incluido el código 23) y los estados HTTP 408/425; se conserva el límite de intentos, el límite de espera, los redirects solo HTTPS del mismo origen y el rechazo de fallos no transitorios. Una prueba en `2/tests/wikisource-training-corpus.test.mjs` reproduce la DOMException y verifica el reintento.

## Estado de validación

- Suite Área 2 / integración Área 2–3 en commit `37d53a5a784215378916cf9853f62030131fbff3`: CI `48835221960`, éxito. Incluye prueba de reintento TimeoutError.
- Integración cruzada inicial y entrenamiento multitarea: CI `48835222067` y `48835222241`, ambos completados con éxito.
- El smoke autoregresivo con Wikisource después de la corrección (`48835222113`) seguía en ejecución al registrar este informe. Sus logs no estaban disponibles todavía; por tanto, todavía no hay número verificado de documentos ni de ventanas Wikisource consumidas.

## Criterio para declarar resultado

Solo después de un smoke final exitoso se registrarán en una versión de este informe: documentos descargados y admitidos por idioma, distribución de licencias, duplicados/solapamientos rechazados, ventanas realmente consumidas por cada modelo e idioma, y comparación de pérdida / bits por byte / precisión en el mismo test DATA-77 retenido. El volumen descargado por sí solo no demuestra aumento de capacidad. No se promueve ningún checkpoint a producción.
