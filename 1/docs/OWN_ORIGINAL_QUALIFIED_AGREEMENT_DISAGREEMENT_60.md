# DATA-82 — Acuerdo matizado y desacuerdo respetuoso

Fecha: 2026-12-02. Lote: `OWN-BASE-QUALIFIED-AGREEMENT-DISAGREEMENT-60-2026-12-02`.

## Contenido
60 borradores originales asistidos por IA en los 30 idiomas base: 30 intervenciones de acuerdo matizado y 30 de desacuerdo respetuoso. Cada idioma contiene una intervención de cada tipo. El escenario común es una conversación editorial sobre si el desenlace de una narración debe quedar abierto o resolverse.

Archivo: `data/own-language-packs/drafts/own-original-qualified-agreement-disagreement-60-v0.1.0.jsonl`.

## Anotación
Cada registro incluye el acto pragmático candidato, escenario compartido, oración completa, span de pista de postura con offsets UTF-16, autoría, política de no uso de datasets de terceros y estado de revisión. La etiqueta de acto no demuestra equivalencia pragmática ni naturalidad.

## Verificación
Ejecutar desde `1/`:
`npm run verify:qualified-agreement-disagreement`

El verificador comprueba 60 filas, 30 idiomas, dos actos por idioma, IDs y oraciones únicas, spans UTF-16, procedencia y exclusión de integración. La prueba específica contiene siete casos.

## Límites y seguridad
Todo el contenido es `assistant-authored-original-draft`, redactado directamente como borrador en la lengua objetivo; no se afirma traducción desde un corpus ni copia externa. No es corpus humano/empírico, no es gold y no está integrado en manifiestos o paquetes activos. Revisión nativa, pragmática regional, cultural, derechos y privacidad pendientes. No inferir que una fórmula de acuerdo/desacuerdo tiene la misma cortesía o fuerza en todas las variedades.

No modificar DATA-30, RUNTIME-30, COMPRENSIÓN-30 ni las carpetas 2/3.
