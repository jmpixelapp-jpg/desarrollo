# Integración de marcos predicativos y operadores proposicionales — 0.1.0

Fecha: 2026-12-02. Ámbito: carpeta `3/`, COMPRENSIÓN-30.

## API
`integrateMultilingualPredicateFrames({ snapshot, frames })` combina marcos predicativos anotados explícitamente con los candidatos de negación y modalidad de los detectores existentes.

## Regla de enlace
Se exige un `propositionId` único por marco dentro del snapshot. El enlace usa el tramo de proposición exacto validado en el snapshot. Se conservan predicado, participantes, roles, estados de expresión y parejas de operadores.

## Interpretación
La salida distingue presencia de una pareja de operadores y ausencia de pareja detectada. Esta última no demuestra ausencia lingüística: los inventarios son iniciales. El alcance semántico permanece sin resolver. La coocurrencia no demuestra que un operador modifique al predicado ni a otro operador.

## Pruebas
10 grupos de fixtures originales `synthetic_test`; no ejecutados.

## Procedencia
No incorpora corpus ni contenido de terceros. No se declara comprensión validada para ningún idioma.
