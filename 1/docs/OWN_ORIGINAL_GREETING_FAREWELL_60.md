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


## CI confirmada — workflow #46818641557

La ejecución [Cross-area contract integration #46818641557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46818641557), sobre el commit `6efb7a55ca5bbaa111f0c5c7678b35e5c972238e`, terminó en **failure global**, pero la carpeta 1 quedó verde: type-check/build PASS y suite **1232/1232 PASS**. Las cuatro pruebas nuevas de este lote pasaron como tests **864–867**: cobertura de saludos/despedidas en los 30 idiomas, offsets de la fórmula de saludo, offsets de contacto futuro y rechazo de IDs duplicados. También pasaron type-check/build de las tres áreas, auditoría de paquetes propios, verificación de muestras base, ingesta local, interpretación de borradores de 30 idiomas, auditoría del corpus de QA, suite de Área 3 (**1558/1558**) e integración cruzada (**23/23**).

El workflow global falló exclusivamente en la suite de Área 2: **1008/1019 PASS, 11 fallos** en archivos bajo `2/tests/`. Entre los errores aparecen expectativas de versión `0.11.0` frente a `0.12.0` en handlers de Área 2, además de una aserción que esperaba un objeto de rango simple y recibió un objeto con prototipo nulo en la prueba DATA-52. No se modificó Área 2 ni Área 3 desde Carpeta 1; no corregir sus fallos dentro de esta carpeta.

El resultado confirma integridad automatizada y regresión de Carpeta 1, no naturalidad lingüística humana. Los 60 registros siguen como borradores IA `candidate`, sin revisión nativa, derechos ni privacidad aprobados, sin gold, sin corpus empírico y sin integración de paquetes. No incrementan DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
