# OWN-BASE-DISTRIBUTIVE-COLLECTIVE-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-distributive-collective-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base, un ejemplo distributivo y uno colectivo por idioma.

## Contenido creado

- **30 lecturas distributivas** (`distributive-event-reading`): cada miembro de un conjunto participa individualmente en el evento o recibe una asignación separada. Se anotan el grupo participante, el predicado y el marcador distributivo candidato.
- **30 lecturas colectivas** (`collective-event-reading`): el evento se predica del grupo como unidad de acción conjunta. Se anotan el grupo, el predicado y el marcador colectivo candidato.

Esta familia no equivale a cuantificar una cantidad nominal pequeña, a coordinar dos alternativas ni a añadir un acompañante comitativo. El contraste está en cómo se distribuye el evento respecto de los miembros del grupo.

Las oraciones se redactaron específicamente para cada idioma base. No se importó, copió ni tradujo contenido de corpus o textos de terceros.

## Anotación e integridad

Cada fila contiene oración, grupo participante, predicado y un marcador propio de la lectura correspondiente, con offsets UTF-16. Se incluyen idioma/tag base, sistema de escritura, dirección, procedencia, autoría original asistida, estado candidate y controles separados de revisión/derechos/privacidad.

Prevalidación:
- 60 filas JSONL.
- 30/30 idiomas; dos registros por idioma.
- 30 distributivas y 30 colectivas.
- 60 IDs únicos y 60 oraciones distintas.
- 240 spans UTF-16 exactos (cuatro por fila).

## Verificación automatizada

- Verificador: `scripts/verify-own-distributive-collective-60.mjs`.
- Pruebas: `tests/own-distributive-collective-60.test.mjs`.
- Comando: `npm run verify:distributive-collective`.

Cuatro pruebas: conteos/cobertura; rechazo de span distributivo alterado; rechazo de span colectivo alterado; rechazo de IDs duplicados. Estas comprobaciones validan estructura y offsets, no determinan por sí mismas la naturalidad, el alcance ni la aceptabilidad gramatical.

## Estado

Borradores originales asistidos por IA, estado `candidate`; revisión por hablantes competentes pendiente, derechos pendientes de revisión humana y privacidad pendiente. No son corpus empírico humano, gold, recursos aprobados ni paquetes integrados (`packageIntegration=false`). No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI confirmada — workflow #46820129234

Ejecución [Cross-area contract integration #46820129234](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46820129234) sobre el commit `15b1e4a2143d24dc5d9861335935a0e82b8d9299`: **SUCCESS**. Carpeta 1 type-check/build PASS y suite **1240/1240 PASS**, incluidos los cuatro tests de este lote (cobertura 30 idiomas, span distributivo, span colectivo e IDs duplicados). Carpeta 2 **1019/1019 PASS**; Carpeta 3 **1569/1569 PASS**; integración cruzada **23/23 PASS**. También pasaron auditoría de los 30 paquetes, verificación de muestras base, ingesta local, interpretación de borradores de los 30 idiomas y auditoría del corpus QA 30 idiomas/97 variantes.

La CI demuestra build, integridad estructural y regresión automatizada; no sustituye la revisión lingüística competente. Los registros se mantienen como borradores IA `candidate`, con revisión nativa, derechos y privacidad pendientes; no son corpus empírico humano, gold, recursos aprobados ni paquetes integrados. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.
