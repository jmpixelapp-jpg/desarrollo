# Candidatos de conectores multilingües 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Objetivo
Detectar formas superficiales iniciales de coordinación, causalidad, temporalidad, condición, concesión, finalidad, relativos y complementación en los 30 códigos lingüísticos objetivo.

## API
`scanMultilingualConnectiveCandidates(snapshot)` devuelve coincidencias literales, categoría candidata, contexto izquierdo/derecho y evidencia exacta ligada a proyecto, documento y revisión. Admite expresiones de varias palabras y evita coincidencias dentro de palabras mayores.

## Criterio conservador
Las categorías son índices de búsqueda, no análisis sintácticos. Una forma puede ser homógrafa, ambigua o desempeñar otra función en contexto. El módulo no delimita cláusulas, no crea proposiciones y no afirma causalidad, temporalidad ni subordinación. Las categorías superpuestas se conservan.

## Cobertura
Hay inventarios iniciales originales para 30 códigos. Son pequeños, incompletos y no validados por hablantes ni corpus humanos. Esta cobertura no se contabiliza como comprensión validada.

## Pruebas
10 pruebas sintéticas originales escritas en `tests/multilingual-connective-candidates.test.mjs`; no ejecutadas.
