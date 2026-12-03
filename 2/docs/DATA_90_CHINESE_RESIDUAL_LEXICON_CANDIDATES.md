# DATA-90 — doce candidatos chinos recuperados del residuo no reconocido

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión prevista:** 0.6.7  
**Fecha:** 2026-12-02 (fecha local de trabajo)  
**Estado:** código y tres regresiones publicados; CI integral pendiente.

## 1. Fuente y estado previo

Se utilizó el mismo corpus propio DATA-30: 180 escritos chinos en nueve tags (`zh`, `zh-CN`, `zh-HK`, `zh-Hans`, `zh-Hans-CN`, `zh-Hant`, `zh-Hant-HK`, `zh-Hant-TW`, `zh-TW`). La partición FNV-1a por `documentId` mantiene 148 documentos train y 32 holdout.

Tras DATA-89, la CI dejó en chino **13.486/18.657** grafemas desconocidos (722,84/1.000) y 2.591 tramos sin resolver. El corpus completo quedó en 22.432 grafemas desconocidos y 4.311 tramos.

Los 180 escritos son originales del proyecto asistidos por IA; no son textos humanos certificados ni gold. No se utilizó contenido, software, diccionarios o APIs de terceros.

## 2. Minería del residuo

Se aplicó el léxico DATA-89 a los escritos y se extrajeron nuevas secuencias únicamente de los tramos Han que permanecían sin resolver. Se minaron ventanas de 2 a 6 caracteres. Para incorporarse, cada candidato debía aparecer en al menos **6 documentos train**, acumular **6 apariciones train** y estar presente en al menos **3 documentos holdout**.

La selección se inspeccionó junto con contextos literales. Se descartaron secuencias de borde/frases parciales como `了一`, `旁的` o `有一`; no se usan para rellenar artificialmente el léxico. La repetición en holdout interno no equivale a validación humana ni independiente.

## 3. Candidatos añadidos

| Candidato | Docs train | Apariciones train | Docs holdout | Apariciones holdout |
|---|---:|---:|---:|---:|
| `十二月` | 15 | 15 | 3 | 3 |
| `一次` | 14 | 15 | 3 | 3 |
| `記下` | 12 | 14 | 3 | 4 |
| `检查` | 9 | 11 | 7 | 7 |
| `负责` | 8 | 10 | 6 | 6 |
| `下次` | 8 | 9 | 3 | 3 |
| `重新` | 8 | 8 | 3 | 3 |
| `设备` | 7 | 8 | 3 | 5 |
| `同一` | 7 | 7 | 3 | 3 |
| `存放` | 7 | 7 | 3 | 4 |
| `尺寸` | 6 | 6 | 4 | 5 |
| `避免` | 6 | 6 | 3 | 3 |

Los términos representan cadenas observadas en contextos propios, por ejemplo fechas mensuales, anotación de hallazgos, inspección de equipos, almacenamiento y evitación de errores. Siguen siendo coincidencias léxicas provisionales; no se acredita segmentación gold.

## 4. Cambios y regresiones

- Se agregan los 12 candidatos a `PROVISIONAL_WORDS.zh`.
- `SOURCE_TEXT_UNITS_VERSION` pasa de 0.6.6 a **0.6.7**.
- La prueba unitaria exige reconocimiento de los doce candidatos, offsets UTF-16 exactos, reconstrucción de la superficie literal y etiqueta `internal-provisional-lexicon`.
- Otra regresión conserva `彗星陌生词` como tramo chino no resuelto entre dos candidatos conocidos.
- La prueba DAG envía el lote por `source-surface-acquisition` y valida estado completo, spans y ajuste de idioma.

## 5. Medición pendiente

CI debe volver a procesar los 1.940 escritos y comparar con el baseline DATA-89: `zh` 13.486 grafemas desconocidos y 2.591 tramos; global 22.432 grafemas desconocidos y 4.311 tramos. Se publicarán ambos indicadores por separado, sin inferir mejora antes del resultado real.

## 6. Límites y siguiente paso

- El lote deriva de 180 escritos asistidos por IA, no gold ni revisión humana.
- Simplificado/tradicional siguen compartiendo el léxico provisional base `zh`.
- Una coincidencia literal no confirma sentido contextual, límites de palabra, morfología ni naturalidad.
- No se elevan RUNTIME-30, G-DATA-30 ni G-EXTRACT-30; interpretación bloqueada.

**Siguiente tarea:** confirmar CI y medir los 12 términos en el mismo corpus; luego continuar la inspección de residuos chinos o abordar japonés según los conteos posteriores.
