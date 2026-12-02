# OWN-BASE-POSSESSION-EXISTENTIAL-60 — predicación posesiva y existencial

**Fecha:** 2026-12-02  
**Lote:** `OWN-BASE-POSSESSION-EXISTENTIAL-60-2026-12-02` · **Versión:** 0.1.0  
**Archivo:** `data/own-language-packs/drafts/own-original-possession-existential-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA; revisión competente pendiente.

## Auditoría de novedad

Antes de crear el lote se revisaron los inventarios JSONL y las fichas de las familias existentes, incluidas las muestras base de morfología/sintaxis, modalidad, voz, espacialidad, comparación/cantidad, negación, relativas/completivas, aspecto/temporalidad, coordinación, directivas, evidencialidad, reflexividad, causación y las familias discursivas. No se encontró un lote dedicado a la predicación posesiva ni a la predicación existencial.

La predicación existencial se distingue del lote de relaciones espaciales estáticas: aquel describe la posición de una entidad respecto de un punto de referencia; este introduce la presencia/existencia de una entidad en una escena temporal y locativa.

## Contenido añadido

Se crearon **60 registros nuevos**, dos por cada uno de los 30 idiomas base:

| Fenómeno | Registros | Cobertura |
|---|---:|---:|
| Predicación posesiva | 30 | 30/30 idiomas |
| Predicación existencial | 30 | 30/30 idiomas |
| **Total** | **60** | **30/30 idiomas** |

Las oraciones se compusieron directamente en cada lengua objetivo, sin traducir una frase pivote en serie ni copiar textos/datasets de terceros.

## Anotación

Cada registro incluye tag/código del idioma, nombre alineado con el perfil de muestra base, escritura, dirección, ID, oración, familia, clase y estados de procedencia/revisión.

- **Posesión:** se anotan poseedor, entidad poseída, marcador posesivo y predicado. Se registran estrategias verbales, locativas, genitivas o existenciales según la forma de la oración; el tipo concreto queda como candidato.
- **Existencia:** se anotan marco temporal, marcador existencial, tema introducido y localización. Las estrategias incluyen partículas, copulas, construcciones existenciales, verbos de existencia y predicados locativos con verbo de postura.

Los spans se calculan y verifican con offsets UTF-16 sobre la oración literal. La dirección RTL se conserva en árabe, urdu, persa y hebreo; las etiquetas de escritura/dirección se alinean con los perfiles de `own-original-language-samples-30-v0.1.0.jsonl`.

## Verificación reproducible

- Verificador: `scripts/verify-own-possession-existential-60.mjs`
- Pruebas: `tests/own-possession-existential-60.test.mjs`
- Comando: `npm run verify:possession-existential`
- Filas JSONL: **60**
- IDs únicos: **60**
- Oraciones únicas: **60**
- Idiomas: **30/30**, dos filas por idioma
- Predicaciones posesivas/existenciales: **30/30**
- Spans UTF-16 inconsistentes en la recuperación final: **0**
- Tamaño UTF-8 recuperado desde `main`: **99.448 bytes**

El verificador comprueba parseo JSONL, distribución exacta, IDs/oraciones únicas, tags, escritura/dirección, procedencia, estados, clases y todos los spans UTF-16. Las pruebas automatizadas incluyen cobertura, offset posesivo alterado, offset de ubicación existencial alterado e ID duplicado.

## Límites y revisión necesaria

La validación estructural no certifica naturalidad ni que el análisis teórico sea universal. Algunas lenguas expresan posesión mediante estructuras locativas/genitivas o predicados existenciales; otras usan verbos posesivos. En la familia existencial, neerlandés, polaco, checo, danés y noruego incluyen predicados locativos de postura que pueden tener restricciones discursivas. Deben revisarse la definitud, el foco presentacional, el orden de palabras, la selección de verbos y las lecturas posesivas/existenciales con hablantes competentes.

Todos los registros permanecen como `candidate`, `assistant-authored-original-draft`, `writtenDirectlyInTargetLanguage=true`, `translatedFrom=null`, `externalTextCopied=false`, `no-third-party-dataset-used`, revisión nativa/derechos/privacidad pendientes, `not-gold`, `not-empirical-corpus` y `packageIntegration=false`.

Este lote no es corpus humano/empírico, gold ni un recurso aprobado/integrado. No aumenta DATA-30, RUNTIME-30 ni COMPRENSIÓN-30; su contribución es CONTENIDO-30.

## Estado de CI

La creación del archivo, verificador, pruebas y registro npm se publicaron en `main`. El workflow de CI debe observarse antes de declarar typecheck/build/suite aprobados. No se presenta una prevalidación estructural de generación como ejecución de Node.js o CI.

## Evidencia CI — 2026-12-02

Workflow [Cross-area contract integration #46809041509](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46809041509), sobre el commit de continuidad `3812bd0de55bdcb5c54c662d19b85c79447cab74`:

- Type-check y build independiente de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1200/1200 PASS**, cero fallos y cero omitidas.
- Los cuatro tests nuevos de este lote aparecen aprobados como tests 881–884: cobertura posesiva/existencial 30/30, rechazo de span posesivo alterado, rechazo de ubicación existencial alterada y rechazo de ID duplicado.
- El benchmark de Carpeta 1 se ejecutó como parte del comando de suite.
- El workflow global terminó en **FAILURE** por dos incidencias fuera de `1/`:
  1. Type-check de Carpeta 3: `3/src/narrative-event-entity-linking.ts:38`, TS1127 (carácter inválido) y errores sintácticos derivados.
  2. Suite de Carpeta 2: 979/980 PASS; falla el test `prepara y audita los 194 slots por defecto con el catálogo local de Área 2` en `2/tests/original-source-intake-workspace.test.mjs:599`, por `undefined !== 97` (aserción en la línea 614).
- Los pasos posteriores de interpretación/integración cruzada quedaron omitidos por las incidencias anteriores.

Conclusión: el lote y el paquete de Carpeta 1 están validados por CI. El workflow global no está verde; sus fallos identificados pertenecen a Carpeta 2 y Carpeta 3 y no se modificaron desde esta área.
