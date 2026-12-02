# Procedencia de extremos en relaciones indirectas

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## Cambio
El informe de continuidad de referencias indirectas conserva ahora `sourceEvidence` y `targetEvidence` en cada afirmación, además de la marca de verificación de pareja.

## Garantías
- Cada evidencia se contrasta con el snapshot exacto de proyecto, documento y revisión.
- Los offsets y el fragmento deben coincidir exactamente con el texto suministrado.
- La salida conserva ambos fragmentos, sus offsets y su procedencia para auditorías posteriores.
- Los bindings de entidad a personaje siguen siendo explícitos.
- Las anotaciones `supported` y `ambiguous` no se modifican; toda relación mantiene `not-confirmed`.
- Las relaciones no fusionan identidades ni alteran grupos de continuidad.

## Pruebas
Se añadió un grupo sintético original para comprobar la conservación de los dos extremos y se amplió la prueba principal. La suite contiene 9 grupos; no se ha ejecutado.

## Límites
La verificación de procedencia no demuestra que la relación semántica sea verdadera, causal o temporal. No se infieren relaciones no anotadas ni se incorporan datos de terceros.
