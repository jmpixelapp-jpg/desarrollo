# DATA-88 — cinco candidatos léxicos tailandeses derivados del corpus propio

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión:** 0.6.5  
**Fecha:** 2026-12-02  
**Estado:** IMPLEMENTADO Y VALIDADO EN CI; adquisición 1.940/1.940 completa y métricas posteriores verificadas.

## 1. Fuente y alcance

La minería se ejecutó sobre los 1.940 registros de DATA-30, leyendo el JSONL principal y los shards DATA-64 a DATA-77. Se filtraron exclusivamente los 40 documentos cuyo idioma base declarado es `th`: veinte con tag `th` y veinte con `th-TH`. No se usaron documentos de otro idioma, diccionarios ni textos de terceros.

Los 40 documentos son escritos originales del proyecto asistidos por IA. Mantienen `humanAuthored:false` y `goldStatus:not-gold`; no se presentan como prosa humana revisada ni como evidencia dialectal certificada.

## 2. Selección de candidatos

Se aplicó una partición determinista FNV-1a de 32 bits sobre `documentId`, con `hash % 5 === 0` reservado como holdout interno. Resultado: 32 documentos de selección y 8 de comprobación interna.

La exploración buscó secuencias de 2–6 segmentos tailandeses consecutivos, adjuntando las marcas Unicode combinantes al segmento precedente. Esta agrupación es un filtro de minería de candidatos, no una anotación lingüística gold ni una declaración de límites de palabra. Se exigió por candidato:

- presencia en al menos 3 documentos de entrenamiento;
- al menos 4 apariciones en entrenamiento;
- presencia en al menos 1 documento reservado.

Se descartaron fragmentos cortos de alta frecuencia que no forman candidatos léxicos completos de forma defendible. La repetición en holdout interno evita elegir términos que solo aparecieron en una única muestra, pero no equivale a validación independiente ni humana.

## 3. Entradas incorporadas

| Candidato | Docs train | Apariciones train | Docs holdout | Apariciones holdout |
|---|---:|---:|---:|---:|
| `ตรวจ` | 18 | 27 | 3 | 3 |
| `เวลา` | 11 | 25 | 2 | 2 |
| `บันทึก` | 9 | 13 | 3 | 4 |
| `เอกสาร` | 5 | 11 | 2 | 3 |
| `ข้อมูล` | 5 | 8 | 1 | 3 |

Las cinco entradas se añaden a `PROVISIONAL_WORDS.th` como coincidencias de `internal-provisional-lexicon`. El trie las compara con los clusters del segmentador propio, incluyendo sus marcas combinantes, y el resultado conserva la superficie literal y los offsets UTF-16 originales.

## 4. Cambios funcionales y pruebas

- Se agregan las cinco entradas a `PROVISIONAL_WORDS.th`.
- Se aumenta `SOURCE_TEXT_UNITS_VERSION` de 0.6.4 a 0.6.5.
- Se añade una regresión con los cinco términos contiguos/separados por espacio: exige reconocimiento de cada candidato, offsets exactos y reconstrucción literal del texto.
- Se añade una regresión negativa para `ตรวจดาวใหม่เวลา`: reconoce `ตรวจ` y `เวลา`, pero mantiene `ดาวใหม่` como `unresolved-script-run`; no se fuerza una segmentación inventada.
- Se añade una prueba del handler DAG que envía el texto tailandés por `source-surface-acquisition` y comprueba las mismas salidas, spans y estado completo.

Las pruebas son fixtures técnicos propios. No se incorporan al corpus, no cuentan como datos humanos/gold y no validan naturalidad.

## 5. Medición integral confirmada

CI confirmada en HEAD `cb19b96b41fe49937a6f382affee68817b8e520f`: [Área 2→3 run 47001626089](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626089) y [integración cruzada 47001626254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626254), ambos success. Área 2 **1.064/1.064**, Área 3 **2.243/2.243**, integración 2→3 **16/16**.

DATA-30: **1.940/1.940 completos, 0 parciales**, 539.444 puntos de código, 516.411 grafemas, 184.148 unidades, 4.008 tramos sin resolver y 24.198 grafemas desconocidos (46,86/1.000).

En tailandés: **5.753/7.533** grafemas desconocidos (763,71/1.000), **664** tramos. Frente a DATA-87: −424 grafemas desconocidos (6.177→5.753; −6,9 %; densidad 819,99→763,71/1.000) y +42 tramos (622→664), porque las coincidencias nuevas pueden dividir tramos.

| Métrica tailandesa | DATA-87 antes | DATA-88 después | Diferencia |
|---|---:|---:|---:|
| Grafemas desconocidos | 6.177 | 5.753 | −424 (−6,9 %) |
| Grafemas desconocidos / 1.000 | 819,99 | 763,71 | −56,28 |
| Tramos sin resolver | 622 | 664 | +42 |

Las tres regresiones DATA-88 pasaron:
- `DATA-88 procesa candidatos tailandeses por el handler DAG y conserva spans fuente`.
- `DATA-88 reconoce cinco candidatos tailandeses recurrentes sin perder offsets ni superficie`.
- `DATA-88 conserva un tramo tailandés desconocido entre candidatos reconocidos`.

La ejecución completa mantuvo 1.940 documentos completos, 0 parciales y 0 discrepancias de escritura/dirección. No implica revisión humana ni cobertura lingüística integral.

## 6. Límites y siguiente paso

La base es pequeña (40 textos) y generada con asistencia de IA. El holdout pertenece al mismo corpus interno; no es una partición humana independiente. Una coincidencia provisional solo acredita que el extractor reconoció la cadena literal, no su lematización, función gramatical, segmentación general, sentido, naturalidad ni equivalencia regional.

La ampliación se limita al idioma base `th`; los veinte textos `th-TH` apoyan la recurrencia interna, pero no crean un perfil regional especializado. No se elevan RUNTIME-30, G-DATA-30 ni G-EXTRACT-30 por este cambio. La interpretación sigue bloqueada por la prioridad P0.

**Siguiente tarea:** inspeccionar los 5.753 grafemas tailandeses aún no reconocidos, minar el siguiente conjunto de candidatos completos con partición por documento y repetir adquisición/CI; conservar separadas las métricas de grafemas y tramos.
