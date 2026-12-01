# Sondas propias de segmentación de grafemas — 67 variantes regionales (v0.1.0)

**Área:** 1 — Ingesta · **Etapa:** LNG-011B.21 · **Fecha:** 2026-12-01  
**Familia candidata:** `grapheme-segmentation` · **Regla:** AUT-DATA-30 / PROPIO-01  
**Estado:** borrador estructural asistido; 402 sondas, revisión pendiente, no gold.

## Alcance

Se redactaron seis sondas por cada una de las 67 variantes regionales adicionales: **402 registros** en 30 grupos lingüísticos. Las seis clases son:
1. secuencia básica de la escritura;
2. secuencia con marcas combinantes;
3. unidad compleja de escritura;
4. puntuación y espacios;
5. secuencia emoji extendida (ZWJ/bandera);
6. mezcla de escritura.

Cada fila incluye texto literal, lista de `candidateClusters`, límites acumulados `candidateBoundariesUtf16` en unidades UTF-16, clase, variante y procedencia. Los clusters son propuestas explícitas, no una salida adjudicada del segmentador ni ground truth.

## Archivos

- Datos: `data/own-language-packs/drafts/grapheme-segmentation-regional-67-v0.1.0/samples.jsonl`
- Índice: `data/own-language-packs/drafts/grapheme-segmentation-regional-67-v0.1.0/registry.json`
- Verificador: `scripts/verify-grapheme-segmentation-drafts.mjs`
- Pruebas: `tests/grapheme-segmentation-drafts.test.mjs`
- Comando: `npm --prefix 1 run verify:grapheme-segmentation-drafts`

## Qué verifica el programa

El verificador compara las 67 etiquetas con el inventario del proyecto; valida 402 filas, seis clases por tag, IDs únicos, reensamblaje exacto `candidateClusters.join("") === text`, offsets acumulados UTF-16, secuencias UTF-16 bien formadas, byteLength y SHA-256. No usa `Intl.Segmenter` para dictaminar la corrección de los clusters; así evita confundir la salida de un runtime con gold Unicode fijado.

## Procedencia y límites

El texto se redactó específicamente para el proyecto y se marca `assistant-authored-original-draft`; no se copió ni importó corpus de terceros. Revisión por hablante competente pendiente; `goldStatus=not-gold` y `empiricalCorpusStatus=not-empirical-corpus`. Algunos probes son transversales (por ejemplo emoji y secuencias combinantes latinas) y no pretenden ser vocabulario/regla regional del idioma indicado.

Estas sondas no validan corrección Unicode normativa ni calidad del segmentador. No se agregan a manifiestos funcionales, no elevan paquetes READY_OFFLINE y no cambian G-DATA-30. La fase de aceptación requiere referencias Unicode propias, revisión competente independiente y evaluación comparativa versionada.

## Siguiente paso

Ampliar el inventario estructural y de revisión para las 97 etiquetas; después continuar las familias word/sentence segmentation sin iniciar interpretación lingüística productiva antes del cierre de G-DATA-30.


## Resultado CI — 2026-12-01

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46700995728 (HEAD `1cd7ad59c663ab4b55ccdebe63141e6af0fe41f8`). Los cuatro tests del lote pasaron (443–446). Type-check/build de Áreas 1 y 2 correctos; Área 1 1005/1008 por tres fallos preexistentes CLDR/UCD; Área 2 893/893; auditoría del corpus IA 30/97 aprobada. Área 3 no compiló por cinco errores TS2345/TS18048 de tipos posiblemente indefinidos en `3/src/multilingual-corpus-readiness.ts`; no se ejecutaron su suite ni la integración cruzada. CI global FAILURE.

La prueba valida que la propuesta esté bien formada, no que las fronteras sean gold o correctas normativamente. Revisión independiente pendiente. Digest final 258.052 bytes: `feb1c55337e20a2888457227e1edc7ca081334b037c1912ccfecca19f7da4871`.
