# OWN-BASE-REFLEXIVE-CAUSATIVE-60 — reflexividad y causación

**Fecha:** 2026-12-02  
**Lote:** `OWN-BASE-REFLEXIVE-CAUSATIVE-60-2026-12-02` · **Versión:** 0.1.0  
**Archivo:** `data/own-language-packs/drafts/own-original-reflexive-causative-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA; revisión competente pendiente.

## Contenido incorporado

Se añadieron 60 registros nuevos, dos por cada uno de los 30 idiomas base:

| Fenómeno | Registros | Cobertura |
|---|---:|---:|
| Eventos reflexivos (sujeto y objeto correferentes) | 30 | 30/30 idiomas |
| Construcciones causativas (causante, ejecutor y evento causado) | 30 | 30/30 idiomas |
| **Total** | **60** | **30/30 idiomas** |

Los ejemplos se compusieron individualmente en cada lengua objetivo. No se generaron mediante traducción en serie desde una oración pivote. Se eligieron estrategias tipológicamente diferentes: pronombres y clíticos reflexivos, construcciones con pronombre enfático y formas causativas léxicas, analíticas, auxiliares o afijales.

## Estructura de los registros

Cada fila contiene idioma/tag, escritura, dirección, ID único, texto, familia, clase, metadatos de procedencia y estados independientes. En las reflexivas se anotan sujeto, marcador reflexivo y predicado. En las causativas se anotan causante, ejecutor/causee, marcador causativo y predicado del evento causado. Todos los spans se expresan en unidades UTF-16 sobre la oración exacta.

Todos los registros se mantienen en estado `candidate`: `assistant-authored-original-draft`, `writtenDirectlyInTargetLanguage=true`, `translatedFrom=null`, `externalTextCopied=false`, `no-third-party-dataset-used`, revisión nativa/derechos/privacidad pendientes, `not-gold`, `not-empirical-corpus` y `packageIntegration=false`.

## Verificación reproducible

- Verificador: `scripts/verify-own-reflexive-causative-60.mjs`
- Pruebas: `tests/own-reflexive-causative-60.test.mjs`
- Comando: `npm run verify:reflexive-causative`
- Filas JSONL: 60
- IDs únicos: 60
- Cobertura: 30/30 idiomas
- Tamaño UTF-8: 87.253 bytes

El verificador comprueba parseo JSONL, unicidad, distribución exacta, procedencia, estados, clases, oraciones distintas y todos los spans UTF-16. Las pruebas negativas modifican un offset reflexivo, uno causativo y un ID para confirmar que el verificador los rechaza.

## Límites

La integridad de las filas y los offsets no demuestra por sí sola naturalidad, precisión gramatical ni cobertura completa de cada estrategia en las lenguas. Las construcciones causativas pueden tener lecturas permisivas, factitivas o coercitivas y los reflexivos pueden ser clíticos, pronombres enfáticos o formas morfológicas; cada lectura requiere revisión competente. Las notas analíticas describen muestras candidatas, no reglas lingüísticas adjudicadas.

Este lote no es corpus humano/empírico, gold, recurso aprobado ni contenido integrado en paquetes. No incrementa DATA-30 aprobado, G-DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. La revisión por hablantes competentes, derechos y privacidad sigue pendiente.

## Resultado de la generación

La prevalidación estructural de las 60 filas y todos los spans UTF-16 pasó antes de publicar. Node.js, pruebas, typecheck, build y CI deben observarse en GitHub Actions; no se declaran aprobados hasta recuperar sus resultados.