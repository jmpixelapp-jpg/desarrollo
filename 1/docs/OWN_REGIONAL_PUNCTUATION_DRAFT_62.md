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


## Publicación e integridad — LNG-011B.25

Se publicaron 372 registros en dos JSONL:

| Archivo | Variantes | Muestras | Bytes UTF-8 | SHA-256 |
|---|---:|---:|---:|---|
| `samples-part-01.jsonl` | 37 | 222 | 233.854 | `38e001bc97a8e1d1be0f69941537b29ffb1cd8cb87fd83180ae8045c7237a1f3` |
| `samples-part-02.jsonl` | 25 | 150 | 164.048 | `50b60a93e1c873e1d27268c17b524b1aab3cb7f5d113d306185e6be2e54b17f4` |

Total: **62 variantes / 372 muestras / 397.902 bytes**. El registro `registry.json` incluye los 62 tags, tipos de muestra, herencia desde idioma base, 5 exclusiones y estados de revisión. Los SHA-256 corresponden a los bytes UTF-8 exactos de cada lote. Se añadió una prueba de comparación entre los dos archivos publicados, el registro y la generación reproducible; la prueba queda pendiente de CI.


## Suplemento Hant — cobertura completa de las cinco variantes excluidas

La brecha de escritura tradicional se cubrió con un conjunto separado: `punctuation-traditional-chinese-v0.1.0/`. Contiene 30 muestras originales (seis por `zh-Hant`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-TW` y `zh-HK`) redactadas directamente en caracteres tradicionales. No se fusiona con el lote compartido de 62 variantes para preservar la procedencia diferenciada de Hans/Hant.

**Integridad del suplemento:** 22.489 bytes UTF-8; SHA-256 `fe8d4ea442c709a3682c2d863785b45c06d6845953600d4d36712c1030ccadae`. Registro separado con cinco etiquetas, seis tipos por variante, script Hani, autoría asistida, revisión pendiente y sin incorporación a manifiestos.

**Cobertura candidata conjunta de puntuación/tipografía:** 67 variantes no-base y 402 muestras (372 en las otras 62 variantes + 30 Hant). Las 402 son borradores asistidos no empíricos y no aumentan la cobertura aprobada de G-DATA-30.
