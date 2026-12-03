# Escalabilidad de continuidad de identidad

## Problema

La consolidación de decisiones humanas `same-entity` utiliza una estructura union-find. La búsqueda de la raíz era recursiva y, con una secuencia adversa de uniones lexicográficamente descendentes, podía formar una cadena profunda de padres y agotar la pila de JavaScript al materializar los grupos.

## Cambio

La búsqueda de raíz y la compresión de caminos ahora son iterativas. Se mantiene la regla determinista de unir la raíz lexicográficamente mayor bajo la menor, sin alterar las decisiones, los estados de conflicto ni los IDs fuente.

## Regresión

Se incorpora una cadena descendente de 12.000 personajes conectados por 11.999 decisiones humanas declaradas. La prueba verifica que se produce un único grupo completo sin recurrencia profunda.

## Límites

El módulo consolida las decisiones recibidas; no autentica revisores ni infiere identidad por similitud textual. Los conflictos explícitos siguen marcados y requieren revisión humana.
