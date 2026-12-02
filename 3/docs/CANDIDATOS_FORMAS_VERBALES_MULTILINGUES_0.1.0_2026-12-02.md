# Candidatos de formas verbales multilingües 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Objetivo
Añadir una primera capa de búsqueda de formas superficiales asociadas a cópulas, auxiliares y verbos léxicos en los 30 códigos objetivo. Es una capa de recuperación de candidatos para inspección, no un parser.

## API
`scanMultilingualVerbalFormCandidates(snapshot)` devuelve coincidencias literales, clase de inventario, evidencia exacta y contexto local. Los offsets se expresan en unidades UTF-16.

## Restricción interpretativa
La clase describe cómo se catalogó la forma en el inventario, no su función gramatical en la ocurrencia. No se afirma que una coincidencia sea un predicado, ni se infieren lema, flexión, tiempo, aspecto, voz, sujeto o argumentos.

## Cobertura y calidad
Los inventarios son pequeños, originales y explícitos. No son exhaustivos, no han sido validados por hablantes ni corpus humanos y su cobertura es desigual. Para chino, japonés y tailandés se buscan subcadenas, con riesgo adicional de coincidencias internas.

## Pruebas
11 pruebas sintéticas originales escritas en `tests/multilingual-verbal-form-candidates.test.mjs`; no ejecutadas.
