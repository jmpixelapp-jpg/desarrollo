# Detector inicial de candidatos de modalidad en 30 idiomas — 0.1.0

Fecha: 2026-12-02. Ámbito: exclusivamente `3/`, COMPRENSIÓN-30.

## API
`scanMultilingualModalityCandidates(snapshot)` busca pistas superficiales asociadas a posibilidad, obligación y permiso. Devuelve categoría candidata, offsets UTF-16, evidencia exacta y contexto local delimitado por puntuación o salto de línea.

## Límites
- Las categorías describen la lista de búsqueda; no son análisis sintáctico ni interpretación semántica.
- Una forma puede pertenecer a varias categorías o tener usos no modales.
- No resuelve alcance, fuerza modal, negación modal, tiempo, aspecto, evidencialidad, ironía ni dependencia sintáctica.
- El inventario es inicial y no exhaustivo; no cubre de forma general la morfología productiva.
- Las formas turcas con guion se tratan como cadenas literales y no como reconocimiento morfológico.
- No afirma comprensión validada de ninguno de los 30 idiomas.

## Pruebas
30 fixtures originales marcados `synthetic_test`, uno por código de idioma, y controles de evidencia/contexto, límites de palabra, no-promoción semántica, recuentos y rechazo de idioma indeterminado. No ejecutadas.

## Procedencia
Todos los ejemplos son sintéticos y originales. No se incorpora corpus ni texto de terceros.
