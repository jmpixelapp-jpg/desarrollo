# Índice de evidencia para checkpoints epistemológicos

## Problema

`integrateNarrativeEventEpistemicBridge` valida checkpoints cuyas entradas no están presentes en el mapa de IDs. Antes buscaba cada evidencia recorriendo todos los valores de conocimiento, repitiendo la exploración para el extremo izquierdo y derecho. Con H entradas y C checkpoints, el fallback podía costar O(H × C).

## Cambio

- Durante la construcción del índice de entradas se crea también `entryIdsByEvidence`, que agrupa los IDs de entrada por clave exacta de evidencia (proyecto, documento, revisión, offsets y excerpt).
- El fallback de cada extremo consulta el mapa en tiempo esperado O(1), en vez de volver a recorrer todas las entradas.
- Si hay entradas con esa evidencia pero ninguna coincide con el ID declarado, se conserva el rechazo por procedencia inconsistente.
- Si no hay coincidencia de evidencia, el checkpoint permanece sin comparar; no se interpreta la falta de evento como ausencia de conocimiento.

## Regresión

La prueba `indexes unmatched checkpoint evidence for large knowledge histories` construye 1.500 entradas y 1.500 checkpoints no enlazados. Comprueba que todos se contabilizan, ninguno se convierte en comparación y las entradas quedan explícitamente sin emparejar.

## Complejidad

Construcción del índice: O(H). Consultas de ambos extremos: O(C) esperado. Ordenación/salida y otros pasos conservan sus costes previos.

## Límites

La optimización no aumenta la fuerza semántica de las anotaciones. La coincidencia exacta de evidencia sigue siendo el único criterio de enlace; no se infieren transmisión, causalidad, identidad ni estados mentales. La prueba usa datos sintéticos y no cuenta como validación humana o gold.
