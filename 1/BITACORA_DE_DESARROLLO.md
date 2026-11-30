undefined

## 2026-11-30 — LNG-003A: preclasificador de evidencia por bloque

- **Propósito:** crear una capa de señales de idioma reproducible sin convertir escrituras compartidas en identificaciones.
- **Módulo/API:** `src/language-evidence-candidates.ts`, `collectLanguageEvidenceCandidates(input)`, exportado desde `src/index.ts`.
- **Señales:** compatibilidad de scripts según LNG-001 y una lista inicial de marcadores léxicos curados internamente para las 30 lenguas.
- **Evidencia:** token literal, token normalizado solo para comparación, offsets UTF-16 absolutos, identidad y revisión de origen.
- **Abstención:** idioma siempre `und`; variantes `not-evaluated`; sin score probabilístico ni confianza no calibrada.
- **Protecciones:** límite de texto 256 Ki UTF-16; tokens, candidatos y spans limitados; estados parciales y errores explícitos.
- **Pruebas/documentación:** `tests/language-evidence-candidates.test.mjs`, `docs/LANGUAGE_EVIDENCE_CANDIDATES.md`, actualización de backlog y estado.
- **Validación:** typecheck/build/CI pendientes sobre un mismo snapshot.


### LNG-003A — primera CI y corrección de expectativa

- CI #46361213848, commit inicial de implementación b4918db9ccf2f86e9ab4c7b65ffb989f90c3a10c.
- Typecheck/build: áreas 1/2/3 aprobadas.
- Suites: Área 1 476/477; Área 2 473/473; Área 3 841/841; integración 18/18.
- Única falla: rankea marcadores léxicos sin convertir el conteo en confianza; esperaba al menos cinco marcadores españoles distintos, pero la lista curada y la frase de fixture contienen cuatro (la, está, el, noche).
- Cambio: la prueba ahora exige exactamente cuatro marcadores para ese fixture. El módulo y su política de abstención no cambian.
- Validación: nueva CI pendiente. No se eleva el estado a validado hasta que Área 1 apruebe el total.
