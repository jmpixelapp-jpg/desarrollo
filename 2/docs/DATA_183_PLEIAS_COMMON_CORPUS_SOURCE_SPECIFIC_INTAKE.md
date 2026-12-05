# DATA-183 — adquisición específica de PleIAs Common Corpus

**Fecha:** 4 de diciembre de 2026. **Área:** 2 — DATA-30. **Estado:** adaptador y pruebas implementados; adquisición real pendiente de un workflow conectado exitoso.

## Alcance

Este adaptador introduce una ruta específica para PleIAs Common Corpus sin reactivar el importador general antiguo ni desbloquear Common Voice o Tatoeba. Solo selecciona la colección OpenCulture para trabajar con libros, patrimonio cultural y textos largos. No ingiere código, ciencia, gobierno, web ni datos semánticos.

## Snapshot y límites de la API

- Dataset: https://huggingface.co/datasets/PleIAs/common_corpus
- Revisión fijada: 307910e4c5d040d6f318e6edf2a2b97849155771.
- Snapshot del Hub: 2026-05-06.
- Lectura por Dataset Viewer /rows, config default, split train, hasta 100 filas por página.
- El adaptador verifica el SHA del Hub antes y después de descargar filas; aborta si no coincide con el pin.
- La API /rows no expone una revisión por fila ni acepta un parámetro de revisión. El recibo dice hub-metadata-matched-before-and-after y no lo presenta como atestación criptográfica de cada fila.
- Se rechaza cualquier respuesta marcada partial.

El visor admite páginas de hasta 100 filas y documenta que /rows devuelve las celdas sin truncamiento. Referencia: https://huggingface.co/docs/dataset-viewer/en/rows

## Puerta por documento

Se exige collection=OpenCulture, licencia por documento admitida, identifier único, URL HTTPS original, idioma/tag compatible con el catálogo 30/97, texto de al menos 1.000 puntos de código y no más de 2 MiB. Se rechazan los registros que activen detectores básicos de email/teléfono. Estos detectores son preliminares y no sustituyen una auditoría de privacidad.

Por defecto solo pasan Public Domain y CC0. CC-BY-4.0 y ODC-By-1.0 requieren el flag explícito --allow-attribution y conservan creador, título, fuente y licencia. NC, ND, SA, desconocidas y no reconocidas quedan fuera. Un alias de idioma solo puede mapear al tag base; nunca genera una variante regional.

## Separación y salida

El JSONL se escribe en 2/.private-training-corpus/pleias-common-corpus/{datasetVersion}/{runId}/prepared-training.jsonl. El recibo agregado omite texto, IDs de filas, URLs individuales y hashes por documento. El staging de CI se elimina al terminar.

Los datos son externos y conservan sus derechos/atribución. No se incorporan al inventario de escritos propios, intake humano, gold ni cobertura DATA-30 propia. Reporte: data30InventoryEffect=none, productRuntimeIntake=false, coverageStatus=incomplete.

## Comandos

```bash
npm --prefix 2 run verify:pleias-common-corpus
npm --prefix 2 run acquire:pleias-common-corpus -- --dataset-version 2026-05-06 --max-pages 1 --page-size 100 --min-accepted 1 --run-id manual-01
```

Para permitir las dos licencias con atribución: añadir --allow-attribution.

## Pruebas y límites

El test usa respuestas controladas para revisar licencias, idiomas, PII básica, duplicados, revisión discordante, respuestas parciales y privacidad. Solo un workflow conectado exitoso con al menos un documento aceptado acredita adquisición real; la suite unitaria sola no lo hace.

Próximos pasos: (1) validar el workflow conectado y sus recuentos; (2) revisar calidad, bibliografía y derechos de las primeras filas; (3) ampliar offsets para medir cobertura real por idioma/tag; (4) continuar en paralelo con los originales humanos DATA-178/179/180.

DATA-183 no modifica G-DATA-30/G-EXTRACT-30 ni sustituye los originales humanos propios. No reactiva el importador común heredado, Common Voice ni Tatoeba.