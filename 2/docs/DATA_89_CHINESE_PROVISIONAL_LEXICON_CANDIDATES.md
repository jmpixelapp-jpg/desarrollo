# DATA-89 — lote chino de 35 candidatos léxicos provisionales

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión prevista:** 0.6.6  
**Fecha:** 2026-12-02 (fecha local de trabajo)  
**Estado:** código y regresiones publicados; CI y medida integral posterior en ejecución.

## 1. Fuente

Se revisaron los 1.940 registros del corpus propio DATA-30 (archivo principal y shards DATA-64…DATA-77). El filtrado produjo **180 escritos con idioma base `zh`**, distribuidos en nueve tags: `zh`, `zh-CN`, `zh-HK`, `zh-Hans`, `zh-Hans-CN`, `zh-Hant`, `zh-Hant-HK`, `zh-Hant-TW` y `zh-TW`.

Los escritos son originales del proyecto con asistencia de IA. No se etiquetan como textos humanos certificados, revisión por hablantes, ni datos gold. No se usaron paquetes, diccionarios, APIs, modelos ni corpus externos.

## 2. Selección

El split determinista usa FNV-1a de 32 bits sobre `documentId`, con `hash % 5 === 0` como reserva interna. Quedaron **148 documentos para selección** y **32 para holdout**.

Se minaron secuencias contiguas de caracteres Han de 2 a 5 caracteres. Para incorporar un candidato se exigió:
- presencia en al menos 10 documentos de entrenamiento;
- al menos 10 apariciones en entrenamiento;
- presencia en al menos 2 documentos reservados.

Esta es una selección de cadenas completas candidatas y no una anotación de límites léxicos. La repetición en holdout interno solo evita depender de un único texto; no es validación independiente ni humana.

## 3. Candidatos añadidos

| Candidato | Docs train | Apariciones train | Docs holdout | Apariciones holdout |
|---|---:|---:|---:|---:|
| `日期` | 31 | 44 | 5 | 6 |
| `位置` | 29 | 31 | 7 | 7 |
| `管理` | 26 | 33 | 5 | 7 |
| `保留` | 26 | 31 | 7 | 7 |
| `整理` | 25 | 29 | 6 | 8 |
| `照片` | 23 | 50 | 6 | 7 |
| `工作` | 21 | 31 | 2 | 2 |
| `時間` | 21 | 25 | 3 | 6 |
| `不同` | 21 | 24 | 4 | 4 |
| `回答` | 20 | 20 | 4 | 4 |
| `使用` | 19 | 21 | 4 | 4 |
| `记录` | 18 | 29 | 9 | 13 |
| `記錄` | 16 | 19 | 2 | 3 |
| `发现` | 18 | 21 | 7 | 8 |
| `發現` | 16 | 18 | 4 | 4 |
| `檢查` | 18 | 21 | 3 | 4 |
| `資料` | 17 | 30 | 3 | 4 |
| `完成` | 17 | 18 | 2 | 2 |
| `通知` | 17 | 17 | 2 | 2 |
| `入口` | 16 | 20 | 3 | 3 |
| `是否` | 16 | 16 | 4 | 5 |
| `登记` | 15 | 17 | 3 | 3 |
| `核对` | 15 | 15 | 3 | 3 |
| `核對` | 11 | 11 | 2 | 2 |
| `人员` | 14 | 20 | 3 | 3 |
| `确认` | 14 | 20 | 6 | 8 |
| `编号` | 12 | 16 | 5 | 7 |
| `編號` | 13 | 15 | 2 | 3 |
| `公告` | 12 | 15 | 2 | 3 |
| `上次` | 12 | 13 | 2 | 2 |
| `市場` | 11 | 12 | 2 | 2 |
| `找到` | 11 | 12 | 3 | 4 |
| `说明` | 10 | 14 | 3 | 4 |
| `需要` | 10 | 10 | 2 | 2 |
| `沒有` | 28 | 46 | 6 | 6 |

Los formularios simplificados y tradicionales se conservan como cadenas distintas, pero se añaden al mismo léxico provisional de idioma base `zh`; no se está afirmando un análisis dialectal ni separación por locale.

## 4. Cambios y regresiones

- Se añaden los 35 candidatos a `PROVISIONAL_WORDS.zh` en `src/source-text-units.ts`.
- `SOURCE_TEXT_UNITS_VERSION` pasa de 0.6.5 a **0.6.6**.
- La prueba unitaria verifica los 35 candidatos, offsets UTF-16, reconstrucción literal y etiqueta `internal-provisional-lexicon`.
- Una regresión negativa conserva `彗星陌生词` como tramo no resuelto entre `日期` y `位置`.
- Una prueba atraviesa el handler DAG `source-surface-acquisition` y verifica spans, salida completa y ajuste de idioma.

## 5. Medición pendiente

El baseline confirmado tras DATA-88 para `zh` es **15.252/18.657** grafemas no reconocidos (**817,49 por 1.000**) y 2.288 tramos. El agregado global DATA-88 es 24.198 grafemas desconocidos y 4.008 tramos.

No se publicará una cifra posterior ni una mejora hasta que la CI ejecute los 1.940 escritos completos en el commit DATA-89 y se compare el mismo corpus. Se registrarán separadamente grafemas desconocidos y tramos: las coincidencias nuevas pueden reducir contenido no reconocido y a la vez dividir tramos.

## 6. Límites y siguiente paso

- El corpus chino contiene 180 escritos asistidos por IA, no gold.
- El holdout procede del mismo corpus interno; no sustituye evaluación independiente.
- Los candidatos son coincidencias literales provisionales, no lematización, segmentación integral, comprensión, naturalidad ni competencia regional.
- Los nueve tags comparten ahora el mismo léxico `zh`; una futura fase debe evaluar cobertura por escritura y variante.
- No se eleva RUNTIME-30, G-DATA-30 ni G-EXTRACT-30; la interpretación continúa bloqueada.

**Siguiente tarea:** medir DATA-89 en los 1.940 escritos; después inspeccionar el residuo chino y revisar el tailandés/japonés de acuerdo con su densidad real, siempre con split por documento, pruebas de spans y recorrido DAG.
