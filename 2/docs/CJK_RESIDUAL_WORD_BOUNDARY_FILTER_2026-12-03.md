# CJK residual candidate miner — filtro por límites de palabra de origen

**Fecha:** 3 de diciembre de 2026.  
**Ámbito:** Área 2, idiomas zh/ja/th.  
**Estado:** implementado en la rama `area2/global-owned-writing-audit-20261203`; CI confirmado para el HEAD `f1c5ac4320a41769ca42e684ebfe269a0bf852b6`.

## Problema observado

La versión anterior del minero recorría ventanas n-grama dentro de las secuencias no resueltas. En tailandés eso podía proponer fragmentos superpuestos que aparecían dentro de palabras mayores, por ejemplo `เปลี่ย`, `จ้าหน้า` o `ยการ`. La recurrencia estadística no demostraba que la superficie fuera una palabra completa.

## Cambio implementado

`scripts/mine-cjk-residual-candidates.mjs` introduce `buildCjkWordBoundaryCandidates` y actualiza el algoritmo a:

`document-partitioned-unresolved-run-ngram-mining-v3-source-word-boundary-filter`

Para cada documento completo:
1. Segmenta el texto original con `Intl.Segmenter(language, { granularity: "word" })`.
2. Considera superficies que coinciden con segmentos word-like completos o con secuencias de segmentos contiguos.
3. Conserva el filtro de escritura por idioma y el requisito de que la superficie también aparezca dentro de una secuencia no resuelta.
4. Agrega evidencia por documento, manteniendo el holdout documental determinista SHA-256.
5. Publica sugerencias solo para revisión manual. No añade términos automáticamente al léxico.

El filtro no garantiza que cada segmento sea una unidad semántica correcta en todos los dialectos; elimina fragmentos que no coinciden con límites observados por ICU y reduce falsos positivos evidentes.

## Resultado reproducido en CI

Fuente: **412 documentos CJK** procedentes de 30 idiomas/97 tags, filtrados a zh/ja/th. Holdout y entrenamiento permanecen separados:

| Idioma | Documentos | Train | Holdout | Candidatos elegibles v3 |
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

`tests/cjk-residual-candidate-miner.test.mjs` incluye pruebas de límites de palabra para ejemplos chinos, japoneses y tailandeses; comprueba que fragmentos tailandeses conocidos quedan fuera y que el minero real sigue recorriendo los 412 documentos sin duplicados.

Run Area 2-3: [47068207307](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47068207307).  
Run transversal: [47068207340](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47068207340).

## Límites explícitos

- No se afirma validación humana, gold ni certificación dialectal.
- El filtro no cambia la adquisición de textos ni inicia interpretación narrativa.
- No cambia ningún gate, contrato de otras áreas o léxico de producción.
- Los grafemas no resueltos de zh/ja/th continúan siendo un problema abierto de adquisición/segmentación.
