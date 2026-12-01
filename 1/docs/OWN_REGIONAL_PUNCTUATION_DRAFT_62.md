# LNG-011B.25 — Puntuación y tipografía compartidas para variantes regionales

**Área:** 1 — Ingesta  
**Familia candidata:** `punctuation-typography`  
**Rama:** main  
**Estado:** borrador original asistido por IA; fuera de manifiestos; revisión lingüística y de derechos pendiente.

## 1. Objetivo y alcance

Extender las muestras de puntuación/tipografía ya creadas para los 30 idiomas base a las variantes regionales cuya escritura de origen es compatible. La fuente es exclusivamente `data/own-language-packs/drafts/punctuation-typography-v0.1.0/samples.jsonl`, colección propia de 180 muestras (seis por idioma base).

Cada variante compatible recibe las seis muestras base exactas, nuevos IDs y la etiqueta BCP 47 exacta. La nota señala que el lote es una baseline heredada y no acredita convenciones regionales. No se redactan reglas dialectales por inferencia.

## 2. Cobertura y exclusiones deliberadas

El alcance maestro tiene 67 variantes no-base. La colección incluye **62 variantes × 6 muestras = 372 registros**. Excluye cinco variantes chinas de escritura tradicional (`zh-Hant`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-TW`, `zh-HK`) porque el lote fuente actual está redactado en chino simplificado. No se reutiliza un texto Hans como si fuera contenido Hant; queda una brecha documentada que requiere muestras propias en escritura tradicional.

La colección incluida conserva la escritura y dirección de la fuente base. La reutilización no significa que las convenciones tipográficas sean iguales en toda región; precisamente por eso cada fila indica que no establece una norma regional.

## 3. Clasificación y límites

Todas las filas conservan:
- `authorship=assistant-generated-original-sample`;
- `sourcePolicy=no-third-party-dataset-used`;
- `reviewStatus=pending-native-speaker-review`;
- `rightsReviewStatus=pending-formal-human-confirmation`.

El registro marca `lexicalOrEditorialDifferenceClaimed=false`, `empiricalStatus=not-empirical-corpus`, `packageIntegration=false` y `gData30Effect=none`. No se promueven filas a recursos activos. No cuentan como datos humanos empíricos, revisión gold, norma editorial aprobada ni paquete completo.

## 4. Generación y verificación

- Generador: `scripts/create-regional-punctuation-draft.mjs`.
- Pruebas: `tests/regional-punctuation-draft.test.mjs`.
- Crear: `npm --prefix 1 run draft:regional-punctuation`.
- Validar: `npm --prefix 1 run verify:regional-punctuation-drafts`.

El generador verifica la fuente de 30 idiomas, seis tipos por tag, scripts/dirección y el contrato JSONL. Produce dos partes JSONL y un índice con byteLength y SHA-256 exactos. Se niega a sobrescribir archivos existentes. Las pruebas cubren el conteo esperado, exclusión Hans/Hant, validación de cada variante y cobertura derivada de los manifiestos reales.

## 5. Siguiente paso

Crear muestras en escritura tradicional para las cinco variantes excluidas; después obtener revisión independiente de hablantes competentes por locale y confirmación documental de derechos/privacidad. Las demás baselines también necesitan revisión regional antes de representar una convención local. Mantener G-DATA-30 bloqueada hasta que las 14 familias y sus 97 variantes tengan recursos admisibles, íntegros y aprobados.
