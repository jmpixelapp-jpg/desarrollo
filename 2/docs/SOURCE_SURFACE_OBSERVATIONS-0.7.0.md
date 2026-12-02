# DATA-42 — observador de superficie 0.7.0

**Módulo:** `src/source-surface-observations.ts`  
**API:** `observeNarrativeSourceSurface(snapshot, options?)`

La versión 0.7.0 integra el resultado de unidades textuales 0.6.0, que ahora distingue `eojeol-candidate` en documentos con idioma declarado `ko`. El nuevo campo `textUnits.eojeolCandidates` y su contador `textUnits.counts.eojeolCandidates` quedan disponibles a través de la ruta conjunta.

Se conservan los offsets UTF-16, los fragmentos literales y el estado parcial por presupuesto. La familia es candidata y ortográfica, no morfológica ni semántica. No se activa para otros códigos y no afecta a las puertas empíricas.

Los fixtures propios de las pruebas no constituyen corpus humano ni gold. El cambio no incrementa RUNTIME-30, G-DATA-30 ni G-EXTRACT-30.
