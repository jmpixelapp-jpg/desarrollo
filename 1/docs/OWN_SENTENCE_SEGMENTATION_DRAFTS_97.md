# LNG-011B.28 — Sondas candidatas originales de segmentación de oraciones para 97 variantes

**Área:** 1 — Ingesta  
**Familia candidata:** `sentence-segmentation`  
**Cobertura:** 30 idiomas · 97 etiquetas BCP 47 · 194 muestras · 388 spans propuestos  
**Estado:** borrador original asistido por IA; no gold, no corpus empírico, revisión humana pendiente y no integrado en paquetes activos.

## 1. Contenido

Cada una de las 97 variantes tiene dos muestras breves. Cada muestra contiene dos oraciones propuestas, con offsets UTF-16 locales, un arreglo de segmentos y los separadores conservados exactamente. Los segmentos reconstruyen el texto original byte por byte cuando se serializa en UTF-8.

El lote no usa la salida de `Intl.Segmenter` como etiqueta de referencia. Las fronteras fueron redactadas manualmente como candidatos de IA y deben ser revisadas. El runtime puede servir para comparar comportamientos, pero no convierte estas anotaciones en gold.

## 2. Escrituras y particularidades

- Chino simplificado y tradicional se mantienen separados: el script Unicode registrado es `Hani`; el campo `writingSystem` distingue `Hans` de `Hant`.
- Japonés conserva texto con mezcla de kanji/kana y sus signos de cierre.
- Árabe, urdu, persa y hebreo quedan identificados como RTL en los metadatos.
- Para tailandés, las fronteras se marcan únicamente como propuestas entre unidades con espacio; no se afirma que el espacio sea un marcador obligatorio de fin de oración.
- El resto de idiomas usa dos oraciones originales con puntuación terminal en el texto de muestra.

Los 97 tags heredan una baseline del idioma base; no se infieren diferencias regionales entre variantes.

## 3. Procedencia y límites

Cada fila declara:
- `authorship=assistant-generated-original-draft`;
- `sourcePolicy=no-third-party-dataset-used`;
- `reviewStatus=pending-native-speaker-review`;
- `sentenceBoundaryReviewStatus=pending-native-speaker-review`;
- `goldStatus=not-gold`;
- `empiricalCorpusStatus=not-empirical-corpus`;
- `humanAdjudicationRequired=true`;
- `packageIntegration=false`.

Las 388 fronteras no son un corpus humano, ni una referencia gold, ni una medición de precisión. La prueba estructural verifica que los spans reconstruyen el texto y que los offsets no cambian; no certifica que la segmentación sea lingüísticamente correcta.

## 4. Archivos y comandos

- Datos: `data/own-language-packs/drafts/sentence-segmentation-97-v0.1.0/samples.jsonl`.
- Índice: `data/own-language-packs/drafts/sentence-segmentation-97-v0.1.0/registry.json`.
- Generador: `scripts/create-own-sentence-segmentation-draft.mjs`.
- Pruebas: `tests/own-sentence-segmentation-drafts.test.mjs`.
- Crear lote: `npm --prefix 1 run draft:sentence-segmentation`.
- Verificar: `npm --prefix 1 run verify:sentence-segmentation-drafts`.

La prueba final reproduce el lote desde los 30 manifiestos, compara el JSONL completo y el registro, y valida los spans por variante. La existencia del script no implica que los archivos se hayan generado de nuevo en el entorno de ejecución.

## 5. Condición para admisión posterior

Se necesita revisión por hablantes competentes de cada idioma/variante, con adjudicación de desacuerdos, registro de procedencia y derechos. Revisar especialmente fronteras sin marca terminal, abreviaturas, números, citas, enumeraciones, elipsis y texto mixto. No elevar automáticamente las fronteras porque los tests estructurales pasen.

**Efecto de esta entrega:** baseline candidata para 97/97 variantes; 194 muestras y 388 spans. No se modifica ningún manifiesto activo y G-DATA-30 permanece bloqueada.
