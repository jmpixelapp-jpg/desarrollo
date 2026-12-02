# OWN-BASE-DURATION-DEADLINE-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-duration-deadline-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; un ejemplo de duración de evento y uno de plazo máximo por idioma.

## Contenido creado

- **30 adverbiales de duración de evento** (`event-duration-adverbial`): expresan cuánto tiempo se prolonga una actividad, con un intervalo explícito (tres horas). Se anotan el predicado y la expresión temporal.
- **30 adverbiales de plazo límite** (`temporal-deadline-adverbial`): fijan el último momento en que una acción debe quedar completada (antes del anochecer / para la puesta de sol). Se anotan el predicado y la expresión de deadline.

La duración no es la frecuencia de repetición, el aspecto progresivo ni la secuencia entre dos eventos. El plazo límite no indica el inicio de una acción ni equivale simplemente a mencionar una fecha pasada/futura: marca la frontera temporal de cumplimiento.

Las oraciones se compusieron específicamente para cada lengua objetivo; no se copiaron ni tradujeron textos o corpus de terceros.

## Anotación e integridad

Cada fila contiene oración, predicado y expresión temporal marcada, con offsets UTF-16. Se conserva el código del idioma/tag, script, dirección, autoría original asistida, procedencia y estado candidate.

Prevalidación y recuperación de main:
- 60 filas JSONL.
- 30/30 idiomas, dos registros por idioma.
- 30 registros de duración y 30 de plazo límite.
- 60 IDs únicos y 60 oraciones distintas.
- 240 spans UTF-16 exactos (cuatro campos por fila).

## Verificación automatizada

- Verificador: `scripts/verify-own-duration-deadline-60.mjs`.
- Pruebas: `tests/own-duration-deadline-60.test.mjs`.
- Comando: `npm run verify:duration-deadline`.

Cuatro pruebas: cobertura/conteos; offset de duración; offset de plazo límite; rechazo de IDs duplicados. Estas comprobaciones garantizan estructura y alineación, no certifican naturalidad lingüística, aspecto, valencia ni interpretación pragmática.

## Estado

Borradores originales asistidos por IA (`candidate`); revisión por hablantes competentes pendiente; derechos pendientes de revisión humana; privacidad pendiente. No son corpus empírico humano, gold, recursos aprobados ni paquetes integrados. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.
