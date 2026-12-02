# Auditoría conjunta de pistas en fragmentos multilingües 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Objetivo
Combinar candidatos verbales, de negación y de modalidad con las hipótesis de fragmentación existentes. La salida permite inspeccionar si esas pistas aparecen en los mismos tramos de texto.

## API
`auditMultilingualFragmentCues(snapshot)` devuelve relaciones de co-localización, clases de pistas presentes, spans exactos y candidatos que no cayeron en ningún tramo generado.

## Interpretación prohibida
El estado `co-location-only-no-structure-or-scope` es deliberado. La co-presencia no prueba que el tramo sea una cláusula, que la forma sea un predicado, que la negación afecte al verbo ni que la modalidad tenga un alcance determinado. No se infieren relaciones sintácticas, semánticas, agencia o causalidad.

## Límites
Los inventarios son pequeños, originales, incompletos y sin validación humana. Las hipótesis pueden solaparse y los candidatos repetirse entre relaciones. Los textos de prueba son sintéticos.

## Pruebas
8 pruebas sintéticas originales escritas; no ejecutadas.
