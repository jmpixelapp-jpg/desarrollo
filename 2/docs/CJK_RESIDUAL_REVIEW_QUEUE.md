> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** los estados `pending-native-linguistic-review` de esta cola son heredados. La evaluación de idioma, variante y clasificación léxica corresponde al asistente de IA conforme a DATA-189, con confianza y abstención; no se exige revisión nativa humana. La cola sigue siendo diagnóstica y no inserta términos automáticamente ni constituye gold.

# DATA-111 — generación reproducible de la cola de revisión CJK

## DATA-114 — evidencia de revisión por variante regional

El minero de Área 2, ampliado para mantener métricas por tag conserva los agregados `languages` y añade `byTag` para los 13 tags zh/ja/th. La cola de revisión también conserva `byTag`, con train/holdout y candidatos separados para cada variante; valida las sumas por tag, idioma y total de documentos. La misma superficie presente en `zh-Hans` y `zh-Hant` mantiene evidencias separadas. No se exponen pasajes ni IDs y no existe inserción automática al léxico. Ficha: `DATA_114_CJK_REVIEW_EVIDENCE_BY_VARIANT_TAG.md`.


## Objetivo

Convertir el reporte completo de mine:cjk-residual-candidates en una cola legible y revisable, unificando las propuestas del canal de n-gramas de límites exactos y el canal de palabras completas ICU por superficie. No se copian rutas del corpus, IDs, hashes ni pasajes originales.

## Ejecución

```bash
npm --prefix 2 run mine:cjk-residual-candidates:with-review-queue
```

La secuencia:
1. Construye Área 2 y ejecuta el minero CJK sobre la cohorte integrada; mantiene los agregados por idioma y, además, `byTag` por variante.
2. Escribe reports/cjk-residual-ngram-candidates.json.
3. Ejecuta scripts/build-cjk-residual-review-queue.mjs.
4. Escribe reports/cjk-residual-candidate-review-queue.json.

También se puede ejecutar el generador por separado:

```bash
npm --prefix 2 run build:cjk-residual-review-queue
```

Opciones del CLI:
- --input PATH: reporte completo de entrada; por defecto reports/cjk-residual-ngram-candidates.json.
- --output PATH: destino; por defecto reports/cjk-residual-candidate-review-queue.json.
- --no-write: validar y resumir sin escribir.
- --help: mostrar el uso.

## Reglas de integridad

- Acepta el esquema 1.0.0 del algoritmo v5, con canales de candidatos n-grama e ICU completos.
- Rechaza idiomas faltantes/duplicados, documentos inconsistentes, candidatos duplicados, superficies vacías o con espacios/control, evidencia por debajo de los umbrales, conteos que no coinciden con las listas y una política que permita inserción automática.
- Une por superficie dentro de cada idioma y marca channelOverlap cuando la misma superficie aparece en ambos canales.
- Conserva por canal los documentos y ocurrencias de train y holdout.
- Conserva candidatos de ambos canales como filas independientes de evidencia; no confunde los totales elegibles con candidatos únicos combinados.
- La salida no incluye sourceFiles, rutas de origen, documentId, sourceId, textos fuente ni hashes.
- Todo candidato queda pending-native-linguistic-review; approvedLexiconInsertions es 0. No se modifica ningún léxico.

## Interpretación permitida

La recurrencia en train y holdout solo demuestra que una superficie aparece en documentos separados bajo el segmentador/filtros actuales. No prueba que sea una palabra correcta, una unidad morfológica, una variante adecuada, ni que sea semánticamente pertinente. La revisión debe clasificar cada candidato como palabra, nombre propio, unidad compuesta, fragmento, artefacto o falso positivo antes de cualquier promoción.

El corpus de origen está redactado por el proyecto con asistencia de IA. La cola no es gold ni evidencia de revisión humana. G-DATA-30 y G-EXTRACT-30 permanecen 0/30 y la interpretación de producto sigue bloqueada.
