# DATA-30 — conexión de Wikisource público al entrenamiento neuronal

**Fecha:** 2026-12-13  
**Ámbito:** exclusivamente integración y código dentro de `2/`; workflow de entrenamiento de Área 2.  
**Estado:** implementación enviada; aceptación funcional pendiente del CI que se disparó con los commits de esta tanda.

## Problema que se corrige

La adquisición DATA-148 descargaba revisiones exactas de Wikisource, comprobaba los pins de página/revisión y la licencia de transcripción, y dejaba texto preparado en staging privado. Sin embargo, esa ruta de adquisición no garantizaba por sí sola que sus documentos llegaran al optimizador autoregresivo. La existencia de un `prepared-training.jsonl` no se contabilizaba como aprendizaje.

## Integración añadida

- Nuevo adaptador `scripts/build-wikisource-neural-training-package.mjs`: transforma únicamente registros DATA-148 ya preparados y fijados en el contrato externo estricto que consume el entrenador.
- Revalida por registro el dataset/version, idioma base exacto, URL HTTPS, licencia de obra en dominio público, hash SHA-256, revisión IA declarada, jurisdicción, pageId/revisionId y licencia de transcripción.
- Genera ocho etiquetas débiles deterministas por documento mediante las reglas del proyecto (character, memory, event, dialogue, reference, temporal, causal y coherence). No son anotaciones humanas ni gold.
- Mantiene separadas las capas de derechos: obra subyacente en dominio público, texto/transcripción bajo la licencia real de Wikisource y anotaciones bajo licencia interna del proyecto. Conserva atribución y share-alike cuando corresponde.
- La validación final usa `validateNarrativeNeuralRightsReviewedExternalPackage`; los paquetes regionales no se fabrican a partir de un idioma base.
- Añade pruebas de contrato, hash e impedimento de inferir tags regionales.
- El workflow de entrenamiento ahora ejecuta adquisición pública de Wikisource sin API key, crea el paquete en staging privado y lo entrega al entrenador mediante `COMPRENSION30_EXTERNAL_PACKAGE`. El paso de aceptación exige muestras de `wikimedia-wikisource` consumidas por el optimizador, además de Tatoeba CC0 e IndicCorpV2.

## Privacidad y derechos

El texto preparado y el paquete transformado viven en staging privado del runner; el workflow elimina ambos al finalizar. Los artefactos publicados siguen limitados a checkpoints y métricas agregadas. La fuente permanece como corpus externo auxiliar, no se incorpora al inventario de escritura original DATA-30. La revisión de derechos existente está declarada como asistida por IA y jurisdicción Brasil; no es certificación jurídica ni revisión humana independiente. CC BY-SA conserva atribución y share-alike.

## Criterio de aceptación pendiente

La integración no se contabilizará como aprendizaje hasta que el workflow completo demuestre:

1. Las páginas fijadas del manifiesto fueron descargadas y preparadas con coincidencia de pageId, revisionId y licencia.
2. El adaptador produjo un paquete válido y el entrenador aceptó sus derechos por capa.
3. `trainingSamplesBySource["wikimedia-wikisource"] > 0` en el recibo autoregresivo.
4. Tatoeba e IndicCorpV2 siguen aportando muestras reales y la evaluación held-out mantiene 30 idiomas / 97 variantes.
5. Los artefactos no contienen texto fuente ni se atribuye estatus gold o de producción.

Los workflows disparados por los commits de integración están pendientes al redactar este informe. No se declara aún consumo efectivo ni mejora de pérdida/perplejidad/bits por byte.
