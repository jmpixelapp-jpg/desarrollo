# OWN-BASE-MERONYMY-MATERIAL-COMPOSITION-60 — parte–todo y composición material

**Fecha:** 2026-12-02  
**Lote:** `OWN-BASE-MERONYMY-MATERIAL-COMPOSITION-60-2026-12-02` · **Versión:** 0.1.0  
**Archivo:** `data/own-language-packs/drafts/own-original-meronymy-material-composition-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA; revisión competente pendiente.

## Auditoría de novedad

Se revisó el inventario JSONL de borradores de los 30 idiomas y las fichas existentes. No se encontró un lote específico que contraste:
- **Relación parte–todo (meronimia):** un componente estructural que constituye una parte de un objeto completo.
- **Composición material:** el material físico del que se forma un artefacto.

Estas relaciones no se equiparan a posesión/existencia, ubicación/trayectoria, instrumento/medio ni acompañamiento. Una bisagra forma parte de una puerta; no es por ello algo que el propietario simplemente posee en el sentido de la relación posesiva. La arcilla es la materia constitutiva del cuenco; no es una herramienta que un agente utiliza para fabricar algo.

## Contenido incorporado

Se añadieron **60 oraciones originales**, exactamente dos en cada idioma base:
| Fenómeno | Registros | Cobertura |
|---|---:|---:|
| Parte–todo / componente de un artefacto | 30 | 30/30 idiomas |
| Composición a partir de un material | 30 | 30/30 idiomas |
| **Total** | **60** | **30/30 idiomas** |

Las oraciones se redactaron directamente en la lengua objetivo, adaptando la estrategia de expresión a cada idioma. No se utilizó texto externo, traducción desde una lengua pivote ni un dataset de terceros.

## Contrato de anotación

- Cada fila contiene un ID distinto, idioma/tag, escritura, dirección, estado candidato y procedencia propia.
- Parte–todo: `partSpan`, `wholeSpan` y `relationMarkerSpan`.
- Composición material: `artifactSpan`, `materialSpan` y `compositionMarkerSpan`.
- Todas las anotaciones usan offsets UTF-16 y se comparan con `sentence.slice(startUtf16, endUtf16)`.
- Estados: revisión nativa pendiente, derechos pendientes, privacidad pendiente, no gold, no corpus empírico y sin integración en paquetes.

## Verificación reproducible

- Verificador: `scripts/verify-own-meronymy-material-composition-60.mjs`
- Pruebas: `tests/own-meronymy-material-composition-60.test.mjs`
- Comando: `npm run verify:meronymy-material-composition`
- Prevalidación durante la construcción: 60 filas; 30/30 idiomas; 60 IDs y 60 oraciones únicas; 30 filas de cada clase; 240 spans UTF-16 comprobados sin desajustes.
- CI de GitHub Actions: validado en workflow #46811116354 sobre el commit `c5e13f60bf9ba99da0ef183ff3ebc8733a89ea1c`. Type-check/build de Carpeta 1: PASS; suite completa de Carpeta 1: 1208/1208 PASS, incluidos los cuatro tests de este lote (874–877). Type-check/build y suite de Carpeta 2: PASS, 992/992. Auditoría de paquetes, verificación de las muestras base e ingesta local a Área 2: PASS. El workflow global no quedó verde porque la compilación de Carpeta 3 falló en `3/src/narrative-event-entity-linking.ts:40` con TS1127 (carácter inválido) y errores sintácticos derivados. No se modificó Carpeta 3.

## Límites

Las equivalencias semánticas no prueban que cada forma sea idiomática en todas las regiones ni que la estrategia analítica sea la preferida por sus hablantes. Deben revisarse la terminología de herrajes, la naturalidad de las construcciones parte–todo, las expresiones de materia/composición y las segmentaciones por personas competentes de cada idioma y variante.

Este lote aumenta únicamente **CONTENIDO-30**. No aumenta DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No es corpus humano/empírico, gold, recurso aprobado ni paquete READY_OFFLINE.


## Resultado de CI y corrección del verificador — 2026-12-02

La primera ejecución del lote detectó que el separador de líneas del verificador/pruebas estaba doblemente escapado. Se corrigió en commits `229914a6a2cad5e09476febca2ebcbdd37b5dbbf` (verificador) y `c5e13f60bf9ba99da0ef183ff3ebc8733a89ea1c` (pruebas).

La ejecución posterior #46811116354 verificó la versión corregida:
- Carpeta 1: type-check/build PASS; suite completa **1208/1208 PASS**, sin fallos ni omitidas.
- Tests de este lote: 874–877 PASS.
- Carpeta 2: type-check/build PASS; suite **992/992 PASS**.
- Auditoría de paquetes propios, muestras base de 30 idiomas e ingesta local: PASS.
- Workflow global: FAILURE por un problema ajeno en Carpeta 3, `3/src/narrative-event-entity-linking.ts:40`, TS1127 (carácter inválido). La compilación de esa carpeta falló; no se modificó.

El workflow posterior #46811151387, ejecutado sobre una revisión más reciente de `main`, volvió a informar el mismo bloqueo de Carpeta 3. La validación de datos y pruebas de Carpeta 1 permanece aprobada en la ejecución #46811116354.
