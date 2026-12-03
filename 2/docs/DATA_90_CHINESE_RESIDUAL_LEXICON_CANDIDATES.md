# DATA-90 — doce candidatos chinos recuperados del residuo no reconocido

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión prevista:** 0.6.7  
**Fecha:** 2026-12-02 (fecha local de trabajo)  
**Estado:** IMPLEMENTADO Y VALIDADO EN CI; adquisición integral posterior confirmada.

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

## 5. Medición integral confirmada

CI [Área 2→3 run 47002939018](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002939018): success. La ejecución confirmó **1.070/1.070** pruebas de Área 2, **2.243/2.243** de Área 3 y **16/16** de integración real 2→3, sin fallos.

DATA-30: **1.940/1.940 documentos completos**, 0 parciales.

| Métrica china | DATA-89 antes | DATA-90 después | Diferencia |
|---|---:|---:|---:|
| Grafemas desconocidos | 13.486 | 13.138 | −348 (−2,6 %) |
| Grafemas desconocidos / 1.000 | 722,84 | 704,19 | −18,65 |
| Tramos sin resolver | 2.591 | 2.639 | +48 |

Global tras DATA-90: **22.084 grafemas desconocidos** (42,76/1.000), **4.359 tramos** y 185.485 unidades. El residuo japonés permanece en 3.193 grafemas; DATA-91 se desarrolla en una pista separada.

Las tres regresiones DATA-90 pasaron:
- `DATA-90 procesa los candidatos chinos residuales por el handler DAG`.
- `DATA-90 reconoce doce candidatos chinos minados en tramos residuales`.
- `DATA-90 mantiene texto chino no cubierto entre nuevas coincidencias`.

El incremento de 48 tramos se mantiene visible: una coincidencia puede dividir una secuencia anteriormente continua. La reducción de 348 corresponde a caracteres reconocidos por coincidencia literal provisional; no acredita calidad gold o evaluación humana.


## 6. Límites y siguiente paso

- El lote deriva de 180 escritos asistidos por IA, no gold ni revisión humana.
- Simplificado/tradicional siguen compartiendo el léxico provisional base `zh`.
- Una coincidencia literal no confirma sentido contextual, límites de palabra, morfología ni naturalidad.
- No se elevan RUNTIME-30, G-DATA-30 ni G-EXTRACT-30; interpretación bloqueada.

**Siguiente tarea:** inspeccionar los 13.138 grafemas chinos residuales por tag, continuar la ampliación conservadora y completar en paralelo el lote japonés DATA-91.
