# Evaluación automática con alcance completo — 30 idiomas / 97 variantes

**Fecha:** 2026-11-30  
**Fase:** endurecimiento del consumo de evidencia real de Área 1.

## Cambio

Se añade `assessFullTargetMultilingualCorpusReadiness(records)` en `src/multilingual-corpus-target-readiness.ts`. La función llama al evaluador existente con `createTargetCorpusVariantScope()`, por lo que el llamador ya no necesita reconstruir ni pasar manualmente las listas de tags.

## Resultado esperado sin datos

Con una lista vacía, el informe debe mostrar 30 idiomas bloqueados, cero documentos aceptados y exactamente 97 tags ausentes. Esta es una prueba de control, no una adquisición ni una muestra de corpus.

## Integración

Usar esta entrada en los procesos de aceptación del lote completo. La función base `assessMultilingualCorpusReadiness` se conserva para compatibilidad y para auditorías parciales intencionales; el flujo de cierre 30 idiomas debe utilizar la entrada de alcance completo.

## Límites de confianza

El helper no abre archivos, no recalcula hashes, no valida contratos ni autentica autores/revisores. Solo aplica el catálogo auditado a las declaraciones recibidas. `candidate-ready` sigue significando listo para revisión independiente, nunca adquisición certificada.

## Pruebas

`tests/multilingual-corpus-target-readiness.test.mjs` comprueba el bloqueo de los 30 idiomas, el inventario exacto de 97 faltantes y el rechazo de entradas inválidas.
