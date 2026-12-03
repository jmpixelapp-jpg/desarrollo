# Auditoría de ciclos de acontecimientos — COMPRENSIÓN-30

## Alcance

La auditoría de cadenas narrativas ahora identifica componentes fuertemente conexos en dos grafos independientes:

- Relaciones temporales orientadas únicamente cuando la anotación declara `after` o `before`.
- Relaciones causales explícitas distintas de `correlates-with`.

## Datos expuestos

El informe devuelve `temporalCycleComponents` y `causalCycleComponents`. Cada componente conserva los IDs de acontecimientos y las aristas que participan en el ciclo, con estado `structural-cycle-review-only`. Los contadores informan componentes y acontecimientos únicos afectados; el resumen de comprensión de proyecto propaga esas métricas.

## Límites de interpretación

- Un ciclo temporal es una señal estructural que requiere revisión; no se corrige ni se convierte automáticamente en cronología.
- Un ciclo causal puede representar retroalimentación narrativa; no se etiqueta automáticamente como contradicción.
- Correlación permanece separada de causalidad y no participa en el grafo causal.
- Se incluyen anotaciones candidatas y ambiguas, preservando su estado original.
- Las pruebas sintéticas verifican topología e integración del contrato, no comprensión humana ni calidad lingüística validada.

## Implementación y pruebas

Algoritmo de componentes fuertemente conexos de dos pasadas, iterativo y lineal en nodos y aristas. Las regresiones cubren ciclos temporales, ciclos causales separados, exclusión de correlación y auto-bucles.

## Procedencia de evidencia en aristas

La auditoría independiente también exige que la evidencia de cada relación temporal o causal pertenezca al documento y revisión de al menos uno de los dos acontecimientos extremos. Se rechazan pistas de evidencia de documentos ajenos y revisiones que no coinciden con ninguno de los extremos. La comprobación ancla la relación al contexto documental sin asumir que la relación sea verdadera.

## Canonicalidad de identificadores

La auditoría rechaza IDs de acontecimientos, relaciones temporales y enlaces causales vacíos, con espacios exteriores o mayores de 256 caracteres. Esto evita que una misma referencia aparente se fragmente en claves distintas por diferencias de formato.

## Complejidad y escalabilidad

El recorrido de componentes y la indexación de aristas entrantes/salientes son iterativos y lineales en nodos y aristas (más la ordenación determinista de resultados). Se evita la recursión para no depender de la profundidad de la pila y se evita volver a recorrer todas las aristas por cada acontecimiento. Una regresión adicional usa una cadena acíclica de 2.500 acontecimientos.
