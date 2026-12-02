# OWN-BASE-GREETING-FAREWELL-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-greeting-farewell-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base × 2 actos fáticos = 60 registros.

## Contenido incorporado

- **30 aperturas de contacto social / saludos** (`greeting-contact-opening`): fórmula inicial y contexto que sitúa el encuentro.
- **30 despedidas** (`farewell-leave-taking`): fórmula de salida o buen deseo y referencia explícita a un contacto posterior.

Cada uno de los 30 idiomas base tiene exactamente un saludo y una despedida. Los textos se redactaron individualmente en la lengua objetivo, no mediante traducción de una frase pivote ni copiando contenido externo. El contexto narrativo de biblioteca/puesto de libros facilita comparar las funciones sin convertir las expresiones en traducciones palabra por palabra.

## Integridad y anotación

Cada fila conserva autoría asistida original, procedencia sin dataset de terceros, estado `candidate`, código/etiqueta de idioma, escritura, dirección, oración y offsets UTF-16. Los saludos anotan `greetingFormulaSpan` y `socialOpeningContextSpan`; las despedidas anotan `leaveTakingFormulaSpan` y `futureContactSpan`. Todas las oraciones incluyen `sentenceSpan`.

Prevalidación: **60 registros**, **30/30 idiomas**, **60 IDs únicos**, **60 oraciones únicas** y **180 spans UTF-16 exactos** (tres por fila, comprobados con `String.prototype.slice`).

## Verificación automatizada

- Verificador: `scripts/verify-own-greeting-farewell-60.mjs`.
- Pruebas: `tests/own-greeting-farewell-60.test.mjs`.
- Comando: `npm run verify:greeting-farewell`.

La suite contiene cuatro casos: cobertura/conteos, offset de fórmula de saludo, offset de referencia futura y rechazo de IDs duplicados. El runner del área descubre automáticamente `tests/*.test.mjs`.

## Estado y límites

Son borradores originales asistidos por IA: `candidate`, revisión por hablantes competentes pendiente, derechos pendientes de revisión humana y privacidad pendiente. No son corpus empírico humano, datos `gold`, recursos aprobados ni paquetes integrados (`packageIntegration=false`). Los tests verifican estructura, cobertura y offsets, no naturalidad, adecuación regional, tratamiento, dialecto ni fuerza pragmática certificada.

Este lote amplía únicamente CONTENIDO-30. No incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
