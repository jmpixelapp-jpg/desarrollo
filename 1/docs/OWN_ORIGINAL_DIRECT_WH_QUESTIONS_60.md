# OWN-BASE-DIRECT-WH-QUESTIONS-60 — preguntas directas de contenido en 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-direct-wh-questions-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Auditoría de novedad

El inventario ya contiene preguntas polares de sí/no y preguntas indirectas. Este lote no las duplica: añade preguntas directas de constituyente en las que la respuesta solicitada es una persona/agente o un lugar/ubicación.

## Contenido incorporado

Se añadieron **60 preguntas originales**, dos por cada uno de los 30 idiomas base:

| Tipo de pregunta directa | Registros | Cobertura |
|---|---:|---:|
| Interrogativo de agente (*quién*) | 30 | 30/30 |
| Interrogativo locativo (*dónde*) | 30 | 30/30 |
| **Total** | **60** | **30/30 idiomas** |

Los ejemplos emplean dos marcos semánticos originales: identificar quién movió un farol e identificar dónde dejó Mira una llave. Cada oración se redactó directamente en el idioma objetivo; no se tradujo en serie desde una frase pivote ni se copió de corpus o datasets de terceros.

## Anotación

Cada fila conserva el perfil canónico del idioma (nombre/tag, escrituras y dirección), el tipo de pregunta, el rol semántico interrogado, el tipo de respuesta esperada, la expresión interrogativa exacta y sus offsets UTF-16.

`whSurfacePosition` describe solo la posición superficial de la expresión en la oración (`initial`, `medial` o `final`). No se toma como afirmación de una regla general de orden ni determina por sí sola la estructura sintáctica. Las expresiones pueden incluir partículas o marcas de caso junto al interrogativo cuando forman parte de la expresión escrita anotada.

El lote no presupone que todas las lenguas formen preguntas mediante inversión, que todos los interrogativos deban aparecer al inicio ni que la puntuación interrogativa sea uniforme. La posición y el análisis sintáctico son candidatos sujetos a revisión competente.

## Verificación reproducible

- Verificador: `scripts/verify-own-direct-wh-questions-60.mjs`
- Pruebas: `tests/own-direct-wh-questions-60.test.mjs`
- Comando: `npm run verify:direct-wh-questions`
- Filas: 60; cobertura 30/30; una pregunta de agente y una locativa por idioma
- IDs y oraciones únicas: 60 cada uno
- Integridad: offsets UTF-16 exactos para oración y expresión interrogativa
- Pruebas: cobertura, metadatos de escritura/dirección, roles semánticos, posiciones, procedencia, corrupción de offsets y duplicados

## Límites

Son borradores originales asistidos por IA, no corpus empírico humano, no datos gold, no traducciones certificadas ni recursos aprobados/integrados. Requieren revisión de hablantes competentes para confirmar naturalidad, función interrogativa, caso, orden, partículas, puntuación, registro y variación regional. Derechos y privacidad siguen pendientes.

El lote suma únicamente CONTENIDO-30. No incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No se modifican Carpetas 2 o 3.

## Estado de validación

La comprobación previa confirma 60 filas, 30/30 idiomas, 30 preguntas de agente, 30 locativas, IDs/textos únicos y spans UTF-16 calculados sobre las cadenas literales. El resultado remoto de Node.js, type-check, build, suite y GitHub Actions se registrará después de recuperar los archivos y observar la ejecución correspondiente.


## Resultado CI conjunto DATA-71/DATA-72 — 2026-12-02

Workflow [#46838388685](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46838388685), commit probado `191c4be208fc8731a037858e5eb8e423bc18c6e9`:

- Type-check y build independientes de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1400/1400 PASS**, cero fallos.
- Verificador DATA-71: **PASS**, 60 filas, 30/30 idiomas, agente=30, ubicación=30; SHA-256 `0e8733bf2686b39242a2fddb1f853e5b91d1cc7b1aa9cc9f633b47f13f3887a6`.
- Verificador DATA-72: **PASS**, 60 filas, 30/30 idiomas, objeto=30, tiempo=30; SHA-256 `dbbcd9250f1f3ff31e39129efbad4a2731908a56b35460b1f93297f4bcce8378`.

El workflow global terminó en `failure` por el build independiente de Carpeta 3. Esto no cambia los resultados aprobados de Carpeta 1; no se modificaron Carpetas 2 o 3. Los ejemplos siguen siendo borradores pendientes de revisión competente, no datos gold ni paquetes integrados.
