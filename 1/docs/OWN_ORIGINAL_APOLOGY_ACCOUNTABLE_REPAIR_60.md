# DATA-83 — Disculpa responsable y compromiso concreto de reparación

Fecha: 2026-12-02. Lote: `OWN-BASE-APOLOGY-ACCOUNTABLE-REPAIR-60-2026-12-02`.

## Contenido
60 borradores originales asistidos por IA en los 30 idiomas base: 30 disculpas que reconocen no haber cumplido un plazo acordado y 30 compromisos concretos para corregir la situación. Cada idioma incluye ambos actos dentro del mismo escenario: una revisión de archivo entregada tarde.

Archivo: `data/own-language-packs/drafts/own-original-apology-accountable-repair-60-v0.1.0.jsonl`.

## Anotación y verificación
Cada registro contiene acto pragmático candidato, escenario compartido, oración y spans UTF-16, procedencia y estado de revisión. Ejecutar desde `1/`:
`npm run verify:apology-accountable-repair`

El verificador comprueba 60 filas, cobertura de los 30 idiomas, dos actos por idioma, unicidad, spans, procedencia y exclusión de integración. Se incluyen siete pruebas específicas.

## Límites
Contenido `assistant-authored-original-draft`, no corpus humano ni empírico, no gold y no integrado en paquetes activos. La responsabilidad expresada, cortesía, tratamiento, género gramatical, formulación de disculpa y promesa temporal requieren revisión nativa y regional; no se presume equivalencia pragmática entre idiomas. Derechos y privacidad pendientes de revisión humana. No modificar DATA-30, RUNTIME-30, COMPRENSIÓN-30 ni carpetas 2/3.
