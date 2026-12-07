# DATA-30 — deduplicación exacta y prioridad de particiones en dataset mixto

Fecha: 2026-12-06 (hora São Paulo)  
Alcance: constructor/auditor del dataset PD/CC0 de nueve objetivos.

## Defecto de integridad corregido

El constructor anterior aplicaba reservoir sampling por tarea/split, pero no detectaba filas exactamente repetidas entre fuentes ni entre train/dev/test. Esto podía permitir que un ejemplo de evaluación se repitiese en entrenamiento bajo otro `sourceId`, aunque no existiera fuga por documento.

## Implementación

- Huella SHA-256 canónica de `task + sourceLanguageTag + targetLanguageTag + inputText + targetText`.
- Texto normalizado a Unicode NFC, trim y espacios consecutivos normalizados; no se eliminan diferencias de etiquetas BCP-47, tarea ni contenido.
- El constructor procesa **test primero, dev después y train al final**. Ante colisión idéntica, conserva la primera copia de la partición más protegida y descarta la copia posterior; así nunca gana train frente a test/dev.
- Cuenta filas observadas, admitidas y duplicados eliminados por fuente.
- El manifiesto refleja prioridad de splits, número de huellas únicas y duplicados eliminados.
- El auditor vuelve a calcular la huella de cada fila y falla ante duplicado dentro del mismo split o entre splits, además del control previo de documento compartido.

## Límites

Es deduplicación exacta tras NFC/normalización de espacios, no deduplicación semántica/fuzzy. Los documentos con paráfrasis, OCR diferente o distintas segmentaciones siguen requiriendo controles adicionales. La procedencia fuente/hash por documento se mantiene sin cambios.

## Pruebas añadidas

La suite comprueba NFC, espacios, sensibilidad a tarea y tags, prioridad test>dev>train, colisiones dentro de split, contadores y rechazo de entrada inválida. La integración de estos cambios requiere nueva CI verde antes de considerarlos aceptados.
