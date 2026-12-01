# Carpeta 1 — Runtime funcional de los 30 idiomas

**Fase 1 · Prioridad máxima.** La especificación vinculante está en [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

## Responsabilidad

Hacer que el programa procese realmente los 30 idiomas: Unicode, preservación de texto, escrituras complejas, offsets UTF-16, segmentación/tokenización específica, reglas propias de puntuación y límites, señales lingüísticas, salida estructurada, APIs y pruebas individuales. La salida debe informar capacidades soportadas, omisiones y límites.

## Criterio de aceptación por idioma

1. Entrada textual real en ese idioma.
2. Procesamiento ejecutado en el runtime principal, no solo función aislada.
3. Salida estructurada, no vacía y trazable.
4. Spans/offsets UTF-16 comprobados.
5. Pruebas específicas de escritura y reglas.
6. Casos de ambigüedad/abstención y límites.
7. Integración, build/typecheck y CI aprobados.
8. Matriz de capacidades que no exagere la cobertura.

No suma: código en catálogo, manifest, perfil, fixture JSON, tokenizador aislado, recuento de palabras ni métrica superficial.

## Límites

No adquirir corpus ni ejecutar comprensión literaria profunda. Entrega a Área 2 capacidades, segmentación, idioma/escritura, offsets y versión de reglas. El listado fijo de 30 idiomas y los contadores están en la arquitectura maestra.

## Estado conocido

Hay recursos léxicos y ortográficos presentes para 30/30 y 90 muestras originales sintéticas (3 por idioma), pero pendientes de revisión. Esto no acredita RUNTIME-30. No marcar ningún idioma aceptado sin pruebas del recorrido principal.