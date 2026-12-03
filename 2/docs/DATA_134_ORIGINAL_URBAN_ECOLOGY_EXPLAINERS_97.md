## DATA-134 — 97 explicadores originales de ecología urbana y observación comunitaria

**Área:** 2 — adquisición y preparación.  
**Fecha:** 3 de diciembre de 2026.  
**Lote:** 30 idiomas base + 67 tags regionales, un escrito por cada tag.  
**Estado inicial:** datos y preparador añadidos; validación de CI pendiente. HEAD de integración: PR #218; no declarar aceptación hasta comprobar el preparador 97/97 y los workflows del mismo commit.

## Contenido creado

Se incorporaron 97 escritos originales, redactados individualmente para cada tag, con un escenario local de ecología urbana, una práctica de observación repetible y una conclusión que conserva límites e incertidumbre. Cada escrito tiene tres párrafos. No se utilizó un texto semilla común ni una cadena de traducción para rellenar variantes.

- JSONL: `data/original-written-urban-ecology-explainers-97/urban-ecology-explainers-data134.jsonl`
- Registro de procedencia: `data/original-written-urban-ecology-explainers-97/registry.json`
- Preparador: `scripts/prepare-original-urban-ecology-explainers-97.mjs`
- Pruebas: `tests/original-urban-ecology-explainers-97.test.mjs`
- Comando: `npm --prefix 2 run prepare:original-urban-ecology-explainers-97`

## Metadatos y separación

Cada fila incluye `documentId`, `sourceId`, idioma base, tag exacto, script, dirección, familia/género, partición y revisión. La procedencia indica `assistant-generated-original-project-writing`, `humanAuthored:false`, `thirdPartyContentUsed:false`, `translationSource:null`, `sharedSeedReference:null`, `goldStatus:not-gold` y `productIntakeEligible:false`.

El lote permanece separado de los 1.940 escritos principales DATA-30, de los corpus externos de entrenamiento, de QA/gold y de la admisión al producto. No eleva ningún gate ni inicia interpretación.

## Preparación real

El preparador contrasta el lote con el catálogo 30/97, exige 30 tags base + 67 regionales, IDs/fuentes/textos únicos, tres párrafos, mínimos de longitud, procedencia y género exactos. Deduplica por SHA-256 frente a DATA-30 y los suplementos integrados DATA-92 a DATA-107, y ejecuta `acquireSourceText` para cada documento. El informe agrega señales por los 30 idiomas y los 97 tags; no incluye texto, superficies, IDs ni hashes por documento.

Los 13 registros CJK (9 zh, 2 ja, 2 th) también se incorporan a la lista explícita de fuentes del minero CJK y al auditor de residuos, con partición documental train/holdout. La minería mantiene inserción léxica automática desactivada y revisión manual pendiente.

## Criterios de validación

1. JSONL contiene exactamente 97 documentos, 97 IDs de documento, 97 IDs de fuente y 97 textos únicos.
2. Cada tag del catálogo aparece una vez; distribución base/regional exactamente 30/67.
3. Todos los documentos tienen tres párrafos y metadatos de procedencia válidos.
4. `acquireSourceText` devuelve completo para los 97, sin discrepancias de script o dirección.
5. Deduplicación satisfactoria frente a todo el inventario integrado anterior.
6. Minería y auditoría CJK concilian 428 escritos: zh 292, ja 68, th 68; residuos y offsets conservados, sin inserción automática.
7. Suite de Área 2, QA 30/97, Área 2→3 y workflows transversales en verde sobre el mismo HEAD.

## Resultado de contenido previo a CI

El lote preparado para revisión contiene 97 textos y 50.116 puntos de código en total; el más corto tiene 180 puntos de código. Estas son métricas del JSONL, no prueba de naturalidad dialectal ni revisión por hablantes nativos.

**Limitación explícita:** escritos originales asistidos por IA, no humanos certificados, no corpus gold, no revisión nativa. La adquisición técnica completa no certifica semántica, exactitud ecológica ni idoneidad para el producto.
