# Orden editorial global de documentos de COMPRENSIÓN-30

**Módulo:** `src/narrative-work-document-order.ts`  
**Versión:** 0.1.0  
**Estado:** implementación añadida; validación CI pendiente.

## Propósito

Proporcionar una fuente explícita y validada de orden editorial para capítulos/documentos de una obra. La secuencia editorial se mantiene separada de la cronología diegética: un capítulo posterior puede narrar un flashback y una misma obra puede contener líneas temporales alternativas.

## Contrato

`buildNarrativeWorkDocumentOrder({ work, orders })` recibe el inventario documental de `NarrativeWorkContextReport` y una lista explícita de `documentId`, `revision` y `documentOrder`.

- Requiere IDs canónicos, revisión exacta y valores enteros no negativos.
- Rechaza documentos ajenos, revisiones obsoletas, asignaciones duplicadas y posiciones editoriales duplicadas.
- Ordena únicamente por el número editorial declarado; no deriva posiciones de títulos, IDs, fechas ni orden de entrada.
- Devuelve `complete` si todos los documentos del inventario tienen orden y `partial` si faltan documentos, enumerándolos sin inferencia.
- Conserva idioma y título del inventario para facilitar trazabilidad.
- La salida es inmutable y serializable.

La propiedad `orderedDocuments` puede convertirse en `documentOrders` para los consumidores que ya requieren `NarrativeKnowledgeEvolutionDocumentOrder[]`. No reemplaza las anotaciones temporales, ni decide la posición de flashbacks, anticipaciones o acontecimientos.

## Pruebas

`tests/narrative-work-document-order.test.mjs` cubre orden completo y determinista, inventario parcial, lista vacía, duplicados, documento ajeno, revisión obsoleta, valores malformados e inmutabilidad.

**No se afirma que typecheck, build o tests hayan pasado hasta observar CI sobre el commit que contiene esta implementación.**

## Restricciones

Código original del proyecto, sin dependencias nuevas ni corpus externo. No modifica manuscritos, canon ni archivos fuera de `3/`.
