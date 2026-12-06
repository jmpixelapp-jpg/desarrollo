> **ACLARACIÓN DATA-189 — 2026-12-06:** el estado `pending-native-linguistic-review` de esta cola CJK es heredado. La evaluación lingüística y la clasificación de candidatos corresponden al asistente de IA conforme a DATA-189, con confianza y abstención; no se exige revisión nativa humana. La cola sigue siendo diagnóstica y no crea gold ni inserta términos automáticamente.

# CJK residual candidate miner v5 — palabras ICU completas y n-gramas de límites exactos

**Fecha:** 3 de diciembre de 2026.  
**Ámbito:** Área 2, idiomas zh/ja/th.  
**Estado:** implementado en la rama `area2/global-owned-writing-audit-20261203`; CI confirmado en el HEAD `9886cd1779991dbcc55616497c7e0ef2f2729fd0`; el v4 y su test de offsets pasaron Área 2-3 y la integración transversal.

## Problema observado

La versión anterior del minero recorría ventanas n-grama dentro de las secuencias no resueltas. En tailandés eso podía proponer fragmentos superpuestos que aparecían dentro de palabras mayores, por ejemplo `เปลี่ย`, `จ้าหน้า` o `ยการ`. La recurrencia estadística no demostraba que la superficie fuera una palabra completa.

## Cambio implementado

`scripts/mine-cjk-residual-candidates.mjs` expone `buildCjkWordBoundaryCandidateSpans` y `buildCjkWordBoundaryCandidates`. La versión v4 calcula rangos UTF-16 exactos para cada candidato; la minería exige que el inicio y final del n-grama coincidan con el mismo tramo de palabra del texto fuente y con la secuencia no resuelta. El algoritmo queda versionado como:

`document-partitioned-unresolved-run-ngram-mining-v4-exact-source-span-word-boundary`

Para cada documento completo:
1. Segmenta el texto original con `Intl.Segmenter(language, { granularity: "word" })`.
2. Considera superficies que coinciden con segmentos word-like completos o con secuencias de segmentos contiguos.
3. Conserva el filtro de escritura por idioma y el requisito de que la superficie también aparezca dentro de una secuencia no resuelta.
4. Alinea offsets absolutos del segmento no resuelto con los offsets UTF-16 exactos del texto completo; no basta con que el mismo fragmento aparezca en otra posición.
5. Agrega evidencia por documento, manteniendo el holdout documental determinista SHA-256.
6. Publica sugerencias solo para revisión manual. No añade términos automáticamente al léxico.

El filtro no garantiza que cada segmento sea una unidad semántica correcta en todos los dialectos; elimina fragmentos que no coinciden con límites observados por ICU y reduce falsos positivos evidentes.

## Resultado reproducido en CI

Fuente del resultado de referencia anterior a DATA-107: **412 documentos CJK** procedentes de 30 idiomas/97 tags, filtrados a zh/ja/th. Holdout y entrenamiento permanecen separados:

| Idioma | Documentos | Train | Holdout | Candidatos elegibles v4 |
|---|---:|---:|---:|---:|
| Chino (zh) | 282 | 232 | 50 | 3 |
| Japonés (ja) | 65 | 57 | 8 | 9 |
| Tailandés (th) | 65 | 45 | 20 | 30 |
| **Total** | **412** | **334** | **78** | **42** |

Ejemplos de sugerencias reproducidas en CI:
- zh: `圖書館`, `下一位`, `志愿者`
- ja: `保管`, `案内`, `整理`, `日付`, `資料`, `点検`, `担当`, `位置`, `記入`
- th: `เปลี่ยน`, `ผู้ดูแล`, `ถ่ายภาพ`, `รายการ`, `พบว่า`, `หลาย`, `พร้อม`, `แสดง`, `สภาพ`, `ทางเดิน`

La selección tailandesa bajó de 104 a 30 sugerencias, sin dejar ningún idioma sin candidatos. El número menor no se interpreta como cobertura lingüística completa: todas las propuestas siguen pendientes de revisión nativa competente antes de convertirse en reglas o léxico.

## Pruebas y CI

`tests/cjk-residual-candidate-miner.test.mjs` incluye pruebas de límites de palabra en chino, japonés y tailandés, offsets UTF-16 exactos (incluida la indexación japonesa), rechazo de fragmentos tailandeses y minería real sobre el lote previo de 412 documentos; la prueba de DATA-109 actualiza el inventario a 415.

Run Area 2-3: [47068977607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47068977607).  
Run transversal: [47068977699](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47068977699).

## Límites explícitos

- No se afirma validación humana, gold ni certificación dialectal.
- El filtro no cambia la adquisición de textos ni inicia interpretación narrativa.
- No cambia ningún gate, contrato de otras áreas o léxico de producción.
- Los grafemas no resueltos de zh/ja/th continúan siendo un problema abierto de adquisición/segmentación.

## V5 — canal separado de palabras completas ICU

El CI Area 2-3 [47076373150](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47076373150) validó una segunda fuente de candidatos sobre los 412 documentos anteriores. DATA-109 incorporó DATA-107 y volvió a ejecutar la v5 sobre la cohorte actual de 415 documentos (zh 283, ja 66, th 66); el resultado final se documenta más abajo. La v5 conserva el canal v4 de n-gramas y añade, por separado, segmentos `word-like` completos de `Intl.Segmenter` que quedan íntegramente dentro de un tramo no resuelto.

Los dos canales aplican la misma separación SHA-256 por documento y los mismos mínimos de recurrencia: al menos 3 documentos/6 apariciones en train y 2 documentos/2 apariciones en holdout. Los segmentos completos no se combinan ni se cortan; las palabras chinas de dos grafemas pueden participar, mientras que tailandés conserva un mínimo de cuatro grafemas. El máximo de longitud de segmento ICU es 24 grafemas. Ningún candidato se añade automáticamente al léxico.

| Idioma | N-gramas v4 | Palabras ICU completas v5 |
|---|---:|---:|
| zh | 3 | 146 |
| ja | 10 | 10 |
| th | 30 | 23 |

Ejemplos de palabras ICU sugeridas:
- zh: `保存`, `仍然`, `时间`, `標示`, `圖書館`, `居民`, `口述`, `值班`
- ja: `保管`, `案内`, `整理`, `日付`, `資料`, `点検`, `担当`, `位置`, `記入`
- th: `เปลี่ยน`, `รายการ`, `หลาย`, `พร้อม`, `แสดง`, `สภาพ`, `ตำแหน่ง`, `ยืนยัน`

**Resultado final de DATA-109 sobre 415 documentos:** CI Área 2→3 [47128926440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926440), success; la prueba del minero y la suite completa pasaron.

| Idioma | Docs | Train | Holdout | N-gramas elegibles | Palabras ICU completas elegibles |
|---|---:|---:|---:|---:|---:|
| zh | 283 | 233 | 50 | 3 | 146 |
| ja | 66 | 58 | 8 | 10 | 10 |
| th | 66 | 46 | 20 | 30 | 23 |
| **Total** | **415** | **337** | **78** | **43** | **179** |

Los conteos de los dos canales son independientes y pueden solaparse; no se presenta una suma combinada de candidatos únicos. El holdout se reserva por documento. Ningún candidato se inserta automáticamente. Informe agregado: `reports/data109-cjk-whole-word-mining-ci.json`.

La cola de revisión `reports/cjk-residual-candidate-review-queue-2026-12-03.json` conserva las superficies devueltas por el resumen de CI y su evidencia agregada por documentos train/holdout: 33 muestras de n-gramas y 50 muestras ICU whole-word. Los totales elegibles (43 y 179) son mayores que algunas listas de muestras porque el resumen limita la cantidad de sugerencias mostradas. La cola no contiene pasajes, IDs ni hashes; todas las superficies siguen en estado pending-native-linguistic-review.

Los ejemplos anteriores sirven solo como superficies candidatas; recurrencia en train y holdout no demuestra corrección semántica, morfológica ni dialectal. Requieren revisión lingüística/nativa.

Estos son candidatos de origen ICU, no palabras certificadas: los límites de ICU pueden ser subóptimos, y la recurrencia en holdout solo acredita repetición en documentos distintos, no corrección semántica o dialectal. Los dos canales se mantienen separados para que una revisión humana/nativa pueda comparar las evidencias sin modificar automáticamente la segmentación de producción.

La suite que valida este resultado recorre corpus real, ejemplos zh/ja/th, offsets de fuente y la política de revisión manual. La integración transversal del mismo HEAD sigue su ejecución por separado.
