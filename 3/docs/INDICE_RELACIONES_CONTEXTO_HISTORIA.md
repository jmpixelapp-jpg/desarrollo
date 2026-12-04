# Indexación de relaciones en el contexto global de la historia

## Problema

`buildNarrativeStorylineContext` reunía relaciones temporales, causales e impactos de personajes para cada acontecimiento. La versión anterior filtraba las colecciones globales por cada evento. En manuscritos con E eventos y R relaciones, la fase de asociación podía costar O(E × R), aunque los vínculos ya tenían IDs y extremos validados.

## Implementación

Después de validar las relaciones y su evidencia, se construyen índices de adyacencia:

- evento de origen → relaciones temporales salientes;
- evento de destino → relaciones temporales entrantes;
- evento causa → vínculos causales salientes;
- evento efecto → vínculos causales entrantes;
- evento → impactos de personajes.

Cada relación/impacto se inserta en los buckets correspondientes una sola vez. La creación de cada nodo consulta sus buckets en lugar de filtrar todas las colecciones globales.

## Complejidad

La indexación y ensamblaje cuestan O(E + R + I), donde I es el número de impactos, más las ordenaciones de cada lista local. La memoria adicional es O(R + I).

## Prueba

Se añadió un escenario sintético de 1.400 acontecimientos, 1.399 vínculos causales y 1.400 impactos. Comprueba la entrada/salida de enlaces en el primer, intermedio y último evento, así como la asociación de impactos.

## Semántica preservada

- Relaciones temporales siguen siendo candidatas o ambiguas.
- Causalidad sigue separada de correlación.
- La coaparición de personajes no asigna roles semánticos.
- Los impactos conservan estado y evidencia.
- Los IDs de personaje siguen sin equivaler a identidad verificada.
- El reporte requiere revisión humana; esta optimización no crea comprensión ni nuevas inferencias.

## Política de CI

El workflow de integración Área 2–3 se ajustó para que no ejecute preparación/minería de corpus CJK, adquisición DATA-110, exportación de la cola DATA-149 ni publicación de artefactos de adquisición. Las pruebas y auditorías de materiales propios siguen separadas de cualquier adquisición externa. La auditoría de solapamiento de corpus externo permanece deshabilitada.

## Orden de lectura independiente de cronología

El nodo de acontecimiento expone además `sourceOrder`, `sourceDocumentOrder`, `previousSourceEventId` y `nextSourceEventId`. Se calculan exclusivamente a partir del documento y los offsets de evidencia. Este orden representa la posición de las anotaciones en el texto, no el orden en que suceden los hechos dentro de la historia. No sustituye ni modifica las relaciones temporales/causales. La regresión invierte el orden de entrada del grafo y verifica un resultado determinista, además de comprobar que los vínculos temporales y causales permanecen separados.
