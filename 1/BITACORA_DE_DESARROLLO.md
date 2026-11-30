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
