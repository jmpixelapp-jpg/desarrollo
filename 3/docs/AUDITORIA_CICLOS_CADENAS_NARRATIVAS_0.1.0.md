# Auditoría de ciclos de acontecimientos — COMPRENSIÓN-30

## Alcance

La auditoría de cadenas narrativas identifica componentes fuertemente conexos en dos grafos independientes:

- Relaciones temporales orientadas únicamente cuando la anotación declara `after` o `before`.
- Relaciones causales explícitas distintas de `correlates-with`.

## Datos expuestos

El informe devuelve `temporalCycleComponents` y `causalCycleComponents`. Cada componente conserva los IDs de acontecimientos y las aristas que participan en el ciclo, con estado `structural-cycle-review-only`. Los contadores informan componentes y acontecimientos únicos afectados; el resumen de comprensión de proyecto propaga esas métricas.

## Límites de interpretación

- Un ciclo temporal es una señal estructural que requiere revisión; no se corrige ni se convierte automáticamente en cronología.
- Un ciclo causal puede representar retroalimentación narrativa; no se etiqueta automáticamente como contradicción.
- Correlación permanece separada de causalidad y no participa en el grafo causal.
- Se incluyen anotaciones candidatas y ambiguas, preservando su estado original.
- La evidencia de cada arista debe pertenecer al documento y revisión de al menos uno de sus acontecimientos extremos.
- Los IDs de eventos y relaciones deben ser canónicos.
- Las pruebas sintéticas verifican topología e integridad, no comprensión humana ni calidad lingüística validada.

## Complejidad y pruebas

El recorrido de componentes y la indexación de aristas entrantes/salientes son iterativos y lineales en nodos y aristas, más la ordenación determinista de resultados. Se evita la recursión y los escaneos repetidos por nodo. Las regresiones cubren ciclos temporales, ciclos causales, correlación, auto-bucles, evidencia huérfana, IDs no canónicos y una cadena acíclica de 2.500 acontecimientos.

## Contexto de entidades entre documentos

El trazado de variaciones de relaciones y ciclos de referencia ahora construye índices de acontecimientos e impactos por `entityId` una sola vez. Los contextos reutilizan esos índices, y las menciones repetidas del mismo ID dentro de un evento no duplican su evidencia. Esto evita volver a recorrer todos los acontecimientos e impactos por cada pareja o ciclo de referencias.
