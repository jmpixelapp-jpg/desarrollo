# OWN-BASE-MANNER-EVENT-FREQUENCY-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-manner-frequency-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base × 2 fenómenos = 60 registros.

## Contenido incorporado

- **30 modificadores adverbiales de manera** (`manner-adverbial-modification`): precisan cómo se ejecuta una acción. Se anotan por separado el predicado y el constituyente de manera. No se confunden con los instrumentos o medios usados.
- **30 adverbiales de frecuencia de eventos** (`event-frequency-adverbial`): expresan la recurrencia de un evento en ocasiones repetidas. Se distinguen de la progresividad aspectual y de la cuantificación de entidades nominales.

Cada idioma base tiene exactamente una muestra de cada clase. Los ejemplos se compusieron individualmente en cada lengua objetivo; no se tradujeron desde una oración pivote ni se copiaron textos de terceros.

## Integridad y anotación

Cada fila incluye autoría original asistida, procedencia, estado `candidate`, idioma/variante base, sistema de escritura, dirección, oración completa, predicado y span del fenómeno. Todos los offsets usan unidades UTF-16.

Prevalidación: **60 registros**, **30/30 idiomas**, **60 IDs únicos**, **60 oraciones únicas** y **180 spans UTF-16 exactos** (tres por fila), comprobados con `String.prototype.slice`.

## Verificación automatizada

- Verificador: `scripts/verify-own-manner-frequency-60.mjs`.
- Pruebas: `tests/own-manner-frequency-60.test.mjs`.
- Comando: `npm run verify:manner-frequency`.

Cuatro pruebas: cobertura/conteos; offset de manera; offset de frecuencia; rechazo de IDs duplicados. El runner de Área 1 descubre `tests/*.test.mjs`.

## Estado y límites

Borradores originales asistidos por IA, estado `candidate`, revisión por hablantes competentes pendiente, derechos pendientes de revisión humana y privacidad pendiente. No son corpus empírico humano, datos `gold`, recursos aprobados ni paquetes integrados (`packageIntegration=false`). Las pruebas validan estructura, cobertura y offsets; no certifican naturalidad, adecuación dialectal, morfología adverbial ni alcance semántico.

Este lote amplía únicamente CONTENIDO-30. No incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
