# DATA-88 — cinco candidatos léxicos tailandeses derivados del corpus propio

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión:** 0.6.5  
**Fecha:** 2026-12-02  
**Estado:** implementación y regresiones añadidas; CI y medición integral posteriores al cambio pendientes.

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

## 5. Medición pendiente

El baseline anterior a DATA-88, medido sobre los 1.940 escritos completos, indicaba para tailandés 6.177 grafemas no reconocidos de 7.533 (819,99 por 1.000) y 622 tramos sin resolver. No se publica todavía una cifra posterior: debe salir de la ejecución integral del preparador sobre el mismo corpus y commit.

Tras CI se actualizará aquí la diferencia de:
- `unresolvedGraphemeCount` y densidad por 1.000 grafemas;
- `unresolvedRuns`, que puede subir cuando una nueva coincidencia divide un tramo;
- unidades totales, documentos completos/parciales y offsets pendientes.

No se declarará mejora si solo bajan los tramos sin resolver mientras el contenido desconocido no se reduce. Se conservarán ambas métricas.

## 6. Límites y siguiente paso

La base es pequeña (40 textos) y generada con asistencia de IA. El holdout pertenece al mismo corpus interno; no es una partición humana independiente. Una coincidencia provisional solo acredita que el extractor reconoció la cadena literal, no su lematización, función gramatical, segmentación general, sentido, naturalidad ni equivalencia regional.

La ampliación se limita al idioma base `th`; los veinte textos `th-TH` apoyan la recurrencia interna, pero no crean un perfil regional especializado. No se elevan RUNTIME-30, G-DATA-30 ni G-EXTRACT-30 por este cambio. La interpretación sigue bloqueada por la prioridad P0.

**Siguiente tarea:** ejecutar la preparación integral y contrastar las métricas posteriores a DATA-88; después inspeccionar el mayor residuo tailandés y decidir el siguiente lote con el mismo filtro conservador.
