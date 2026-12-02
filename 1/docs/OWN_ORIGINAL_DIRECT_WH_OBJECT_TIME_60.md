# OWN-BASE-DIRECT-WH-OBJECT-TIME-60 — preguntas directas de objeto y tiempo en 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-direct-wh-object-time-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Continuidad y no duplicación

Este lote amplía la cobertura de preguntas directas de contenido iniciada en DATA-71, pero no repite sus roles de agente (*quién*) o ubicación (*dónde*). Añade interrogativos de objeto (*qué*) y de tiempo (*cuándo*). Tampoco sustituye ni duplica las preguntas polares de sí/no o las preguntas indirectas ya presentes en otras familias.

## Contenido incorporado

Se añadieron **60 preguntas directas originales**, dos por cada uno de los 30 idiomas base:

| Tipo de pregunta directa | Registros | Cobertura |
|---|---:|---:|
| Interrogativo de objeto (*qué*) | 30 | 30/30 |
| Interrogativo temporal (*cuándo*) | 30 | 30/30 |
| **Total** | **60** | **30/30 idiomas** |

Las preguntas usan dos marcos semánticos: qué llevó Mira y cuándo se marchó la persona referida. Cada una se redactó directamente en su idioma objetivo, sin traducción serial desde una frase pivote ni copia de datasets o textos de terceros.

## Anotación

Cada fila contiene el perfil canónico del idioma, clase de pregunta, rol semántico, tipo de respuesta esperada, frase completa, expresión interrogativa y offsets UTF-16.

`whSurfacePosition` solo describe la posición superficial de la expresión en la oración concreta (`initial`, `medial`, `final`). No debe elevarse a regla general del idioma. En interrogativos compuestos se anota la expresión completa seleccionada; sus límites morfológicos requieren revisión competente.

## Verificación reproducible

- Verificador: `scripts/verify-own-direct-wh-object-time-60.mjs`
- Pruebas: `tests/own-direct-wh-object-time-60.test.mjs`
- Comando: `npm run verify:direct-wh-object-time`
- Filas: 60; cobertura 30/30; 30 preguntas de objeto y 30 temporales
- IDs y oraciones únicas: 60 cada uno
- Integridad: offsets UTF-16 exactos para oración y expresión interrogativa
- Pruebas: cobertura, escrituras/direcciones, roles, posiciones, procedencia, corrupción de offsets y duplicados

## Límites

Son borradores originales asistidos por IA, no corpus empírico humano, no datos gold, no traducciones certificadas ni recursos aprobados/integrados. La naturalidad, segmentación, rol, orden, partículas, registro y variación regional requieren revisión por hablantes competentes. Derechos y privacidad siguen pendientes.

El lote suma únicamente CONTENIDO-30. No incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No se modifican Carpetas 2 o 3.

## Estado de validación

La generación previa confirmó 60 filas, 30/30 idiomas, 30 preguntas de objeto, 30 temporales, IDs/oraciones únicas y spans UTF-16 calculados sobre los textos literales. Verificación remota, Node.js, type-check, build, suite y GitHub Actions se registrarán solo tras recuperar los archivos y observar las ejecuciones correspondientes.


## Resultado CI conjunto DATA-71/DATA-72 — 2026-12-02

Workflow [#46838388685](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46838388685), commit probado `191c4be208fc8731a037858e5eb8e423bc18c6e9`:

- Type-check y build independientes de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1400/1400 PASS**, cero fallos.
- Verificador DATA-71: **PASS**, 60 filas, 30/30 idiomas, agente=30, ubicación=30; SHA-256 `0e8733bf2686b39242a2fddb1f853e5b91d1cc7b1aa9cc9f633b47f13f3887a6`.
- Verificador DATA-72: **PASS**, 60 filas, 30/30 idiomas, objeto=30, tiempo=30; SHA-256 `dbbcd9250f1f3ff31e39129efbad4a2731908a56b35460b1f93297f4bcce8378`.

El workflow global terminó en `failure` por el build independiente de Carpeta 3. Esto no cambia los resultados aprobados de Carpeta 1; no se modificaron Carpetas 2 o 3. Los ejemplos siguen siendo borradores pendientes de revisión competente, no datos gold ni paquetes integrados.
