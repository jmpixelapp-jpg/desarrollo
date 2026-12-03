# Escalabilidad de distribución de facetas por continuidad

## Problema

La evolución interdocumental resolvía los grupos de continuidad elegibles recorriendo la lista completa de grupos para cada ID asociado a una faceta. Con miles de grupos y facetas, la asignación podía crecer como el producto de ambos tamaños, aunque cada faceta apuntara a un solo grupo.

## Cambio

El módulo ahora materializa una vez un `Set` con los IDs de grupos elegibles y enruta cada faceta mediante consulta de pertenencia. La asignación pasa de búsqueda lineal por faceta a consulta promedio constante, después de construir el índice.

No cambian los criterios de elegibilidad: solo grupos `reviewed-continuity` con más de un personaje documental reciben facetas. Los grupos singleton, no vinculados y con conflicto siguen excluidos.

## Regresión

Prueba con 6.000 grupos elegibles y 6.000 facetas, una por grupo, verificando que todas las facetas llegan al grupo esperado.

## Límites

El módulo sigue organizando anotaciones upstream; no deduce continuidad, identidad, cronología ni evolución psicológica.
