# Enlace de candidatos lingüísticos con alcances proposicionales — 0.1.0

Fecha: 2026-12-02. Ámbito: exclusivamente `3/`, COMPRENSIÓN-30.

## API
`linkMultilingualCuesToPropositionScopes({ snapshot, scopes })` combina los candidatos de negación y modalidad con alcances proposicionales anotados explícitamente por un consumidor. No crea las proposiciones ni los alcances.

## Estados geométricos
- `contained-in-scope`: el tramo del candidato está contenido en el tramo declarado.
- `intersects-scope-boundary`: existe intersección, pero el candidato cruza un límite.
- Los candidatos fuera de todos los alcances se cuentan como `unmatchedCandidates` y no se asignan.

## Salvaguardas
- Toda evidencia se valida contra proyecto, documento, revisión, offsets y excerpt exactos.
- Un candidato puede vincularse a varios alcances solapados; no se escoge uno automáticamente.
- La etiqueta `not-interpreted` es obligatoria: geometría de offsets no equivale a alcance sintáctico o semántico.
- No infiere polaridad, verdad, atribución, intención ni causalidad.
- No promueve resultados léxicos a `supported`.

## Pruebas
8 grupos de pruebas sintéticas originales, todos con procedencia `synthetic_test`. No ejecutadas.

## Procedencia
No incorpora corpus, textos ni anotaciones de terceros.
