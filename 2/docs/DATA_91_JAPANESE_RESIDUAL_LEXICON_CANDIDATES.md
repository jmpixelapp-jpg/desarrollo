# DATA-91 — ocho candidatos japoneses recuperados del residuo

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión:** 0.6.8  
**Fecha:** 2026-12-02 (fecha local de trabajo)  
**Estado:** IMPLEMENTADO Y VALIDADO EN CI; medición integral confirmada.

## 1. Fuente y baseline

Se analizaron los 40 escritos japoneses del corpus DATA-30, 20 con tag `ja` y 20 con tag `ja-JP`. La división FNV-1a determinista por `documentId` dejó **29 documentos para selección y 11 para holdout interno**.

Tras DATA-90, el baseline japonés era **3.193/4.936 grafemas desconocidos** (646,88 por 1.000) y **1.056 tramos sin resolver**.

Los escritos son originales del proyecto asistidos por IA. No se describen como texto humano certificado, anotación gold o evaluación independiente. No se usaron recursos ni software de terceros.

## 2. Selección de candidatos

Se minaron secuencias de 2 a 6 unidades dentro de los tramos japoneses aún no reconocidos. Se revisaron contextos literales para descartar fragmentos morfológicos o terminaciones incompletas frecuentes, como `てい`, `いた`, `ていた`, `確認し` y `認し`.

La selección exigió recurrencia tanto en documentos de entrenamiento como en la reserva. El holdout pertenece al mismo corpus y solo ofrece comprobación interna; no es una validación humana o externa.

## 3. Candidatos añadidos

| Candidato | Significado contextual orientativo | Docs train | Ocurrencias train | Docs holdout | Ocurrencias holdout |
|---|---|---:|---:|---:|---:|
| `確認` | confirmar / comprobar | 14 | 21 | 3 | 5 |
| `古い` | viejo / antiguo | 11 | 15 | 5 | 6 |
| `小さな` | pequeño/a | 8 | 10 | 4 | 4 |
| `いる` | estar / existir (animado) | 8 | 12 | 3 | 3 |
| `する` | hacer | 5 | 9 | 2 | 5 |
| `地図` | mapa | 4 | 7 | 3 | 5 |
| `場所` | lugar | 3 | 3 | 4 | 7 |
| `午前` | mañana / antes del mediodía | 3 | 4 | 2 | 2 |

Las glosas son orientativas y se incluyen solo para describir la selección. El motor no incorpora interpretación semántica ni análisis morfológico mediante este lote.

## 4. Cambios y pruebas

- Se añadieron los ocho candidatos a `PROVISIONAL_WORDS.ja`.
- `SOURCE_TEXT_UNITS_VERSION` pasa de 0.6.7 a **0.6.8**.
- Prueba unitaria: ocho coincidencias, offsets UTF-16 exactos y reconstrucción literal.
- Prueba negativa: `未知語` permanece como tramo sin resolver entre `確認` y `古い`.
- Prueba DAG: el handler `source-surface-acquisition` procesa el lote, conserva spans y devuelve ajuste de idioma consistente.

Las tres regresiones DATA-91 pasaron en CI.

## 5. Medición integral confirmada

CI: [Área 2→3 run 47003171217](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171217) y [cross-area run 47003171281](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171281), ambos success.

- Área 2: **1.073/1.073** pruebas, 0 fallos.
- Área 3: **2.243/2.243** pruebas, 0 fallos.
- Integración real 2→3: **16/16**, 0 fallos.
- DATA-30: **1.940/1.940 documentos completos**, 0 parciales.

| Métrica japonesa | DATA-90 antes | DATA-91 después | Diferencia |
|---|---:|---:|---:|
| Grafemas desconocidos | 3.193 | 2.943 | −250 (−7,8 %) |
| Grafemas desconocidos / 1.000 | 646,88 | 596,23 | −50,65 |
| Tramos sin resolver | 1.056 | 1.045 | −11 |

Global tras DATA-91: **21.834 grafemas desconocidos** (42,28/1.000), **4.348 tramos** y 185.592 unidades. El residuo chino se mantiene en 13.138 grafemas desconocidos y 2.639 tramos; el tailandés en 5.753 grafemas y 664 tramos.

La reducción mide coincidencias literales del léxico provisional dentro de los escritos del proyecto. No acredita exactitud lingüística, cobertura de todo el japonés, revisión nativa ni gold.

## 6. Límites y siguiente paso

- Corpus pequeño: 40 escritos japoneses, asistidos por IA.
- Los tags `ja` y `ja-JP` comparten el léxico provisional; no se afirma especialización regional.
- No se implementa análisis de conjugación, lematización ni segmentación exhaustiva.
- RUNTIME-30, G-DATA-30 y G-EXTRACT-30 no cambian. La fase de interpretación permanece bloqueada.

**Siguiente tarea:** inspeccionar los 2.943 grafemas japoneses restantes por tag; después comparar el mayor residuo chino y tailandés por densidad y continuar adquiriendo unidades completas, sin añadir fragmentos morfológicos para maquillar métricas.
