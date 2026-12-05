# Política operativa de textos externos — RUNTIME-30

**Política vigente:** `OWNER-CC0-PD-TEST-VALIDATION-2026-12-05`.

La autoridad es [`PROJECT_PERMISSIONS.md`](../../PROJECT_PERMISSIONS.md) junto con [`AGENTS.md`](../../AGENTS.md). Este permiso es cerrado y específico para pruebas funcionales y validación del runtime; no es autorización general para utilizar datasets externos.

## Allowlist

Solo pueden descargarse temporalmente las 30 fuentes exactas registradas en `data/external-corpus/authorized-literature-sources-v1.json`:

- 27 obras con contenido CC0 1.0 y evidencia de dominio público por obra.
- Dos obras Project Gutenberg cuya ficha declara dominio público en EE. UU.
- Un escaneo original indonesio de 1918 con prueba de dominio público en Indonesia.

No se amplía por analogía a otras obras del mismo sitio, colección o idioma. CC BY, CC BY-SA, CC BY-NC, CC BY-ND, licencias desconocidas y derechos no verificados se rechazan.

## Uso autorizado, y solo ese uso

Adquirir temporalmente una fuente para ejecutar pruebas funcionales de RUNTIME-30: ingestión UTF-8/Unicode, normalización, segmentación, offsets, reconstrucción exacta, ejecución de las cinco capas y mediciones técnicas de rendimiento/estabilidad. Los textos no anotados sirven como entradas reales de runtime, no como ejemplos gold.

**Prohibido:** entrenar o ajustar modelos, perfiles estadísticos o n-gramas; evaluar modelos con esos textos; crear datasets derivados; incorporar textos, frases, extractos, OCR, anotaciones o perfiles a la biblioteca o al producto.

El entrypoint de validación es `scripts/acquire-train-approved-literature-runtime30.mjs`. El nombre histórico se mantiene por compatibilidad; su implementación actual solo valida el runtime. Rechaza opciones de salida/modelo, procesa el texto en memoria y no crea perfiles ni modelos. Los PDF/imágenes OCR se mantienen en un temporal privado eliminado al terminar cada fuente.

## Privacidad y reportes

No versionar ni subir corpus, extractos, frases u OCR a Git, logs o artefactos CI. La salida del proceso puede conservar únicamente identificadores de fuente, título/autor/idioma, tipo/licencia/jurisdicción, URL de procedencia, SHA-256, número de bytes/codepoints, estado del runtime y métricas técnicas. Nunca imprime ni persiste contenido textual fuente. No crea artefactos derivados ni modelos.

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, CLDR como corpus y cualquier adaptador/colección que no figure en la allowlist permanecen bloqueados. La autorización no se extiende a sus APIs ni a sus repositorios.

## Aceptación lingüística independiente

La prueba de textos reales comprueba el comportamiento técnico del runtime, no comprensión morfológica general, análisis sintáctico abierto, desambiguación correcta, pragmática o adecuación cultural. La aceptación gold permanece 0/30 idiomas y 0/97 variantes hasta contar con casos anotados de calidad, dos revisiones competentes independientes, variante exacta y adjudicación separada autenticadas externamente.
