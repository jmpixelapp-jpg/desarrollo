# OWN-BASE-INSTRUMENTAL-COMITATIVE-60 — instrumento y acompañamiento

**Fecha:** 2026-12-02  
**Lote:** `OWN-BASE-INSTRUMENTAL-COMITATIVE-60-2026-12-02` · **Versión:** 0.1.0  
**Archivo:** `data/own-language-packs/drafts/own-original-instrumental-comitative-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA; revisión competente pendiente.

## Auditoría de novedad y separación de funciones

Se inspeccionaron los JSONL base y regionales disponibles, incluidos los lotes de voz/diátesis, sintaxis y morfología, relaciones espaciales, posesión/existencia y el léxico contextual.

El inventario anterior menciona casos instrumentales en algunas oraciones pasivas, pero estos identifican al **agente de la pasiva**. Eso no equivale a identificar un instrumento inanimado usado por un agente en una oración activa. Los nuevos ejemplos instrumentales mantienen un agente activo y separan el medio/herramienta de ese agente.

No se encontró una clase dedicada de acompañamiento comitativo. Los ejemplos nuevos distinguen al participante humano que acompaña al agente de un instrumento usado para ejecutar una acción.

## Contenido añadido

Se crearon **60 registros**, dos por cada uno de los 30 idiomas base:

| Fenómeno | Registros | Cobertura |
|---|---:|---:|
| Instrumental inanimado / medio | 30 | 30/30 idiomas |
| Acompañamiento comitativo humano | 30 | 30/30 idiomas |
| **Total** | **60** | **30/30 idiomas** |

Las frases fueron redactadas directamente en cada idioma objetivo. No se tradujo una oración pivote en serie ni se copiaron datos o textos de terceros.

## Anotación

Cada registro contiene idioma/tag, nombre, escritura, dirección, ID, oración literal, familia/clase, estrategia candidata, estados y nota de análisis en español.

- **Instrumental:** agente, predicado, sintagma instrumental y entidad instrumental. La relación representa un objeto/medio inanimado empleado por el agente.
- **Comitativo:** agente, predicado, frase comitativa y participante acompañante. La relación representa a una persona que comparte el marco de actividad, no a una herramienta.

Los offsets de todos los spans se calculan y verifican como UTF-16 respecto a la oración literal. La escritura y dirección se alinean con `own-original-language-samples-30-v0.1.0.jsonl`, incluidos RTL para árabe, urdu, persa y hebreo.

## Verificación reproducible

- Verificador: `scripts/verify-own-instrumental-comitative-60.mjs`
- Pruebas: `tests/own-instrumental-comitative-60.test.mjs`
- Comando: `npm run verify:instrumental-comitative`
- Filas JSONL: **60**
- IDs únicos: **60**
- Oraciones únicas: **60**
- Idiomas: **30/30**, dos filas por idioma
- Instrumentales/comitativas: **30/30**
- Errores de spans UTF-16 en recuperación desde `main`: **0**
- Perfiles discordantes frente a la muestra base: **0**

El verificador comprueba parseo JSONL, distribución, IDs y oraciones únicas, metadatos, procedencia, estado candidato, tipos semánticos y spans. Las cuatro pruebas cubren la distribución, un instrumento con offset malformado, un acompañante comitativo con offset malformado y un ID duplicado.

## Límites y revisión necesaria

La equivalencia semántica no garantiza que cada frase sea la opción más natural en todas las variantes. Algunas lenguas expresan instrumental mediante caso, otras mediante adposiciones, partículas o construcciones analíticas. Los marcadores comitativos pueden coincidir formalmente con marcadores instrumentales; la interpretación depende de la animacidad, el papel semántico y el contexto. Deben revisarse orden, caso, concordancia, elección léxica, marcación y naturalidad con hablantes competentes por idioma/variante.

Todos los registros continúan como `candidate`, `assistant-authored-original-draft`, `writtenDirectlyInTargetLanguage=true`, `translatedFrom=null`, `externalTextCopied=false`, revisión nativa/derechos/privacidad pendientes, `not-gold`, `not-empirical-corpus` y `packageIntegration=false`.

Este lote aumenta únicamente **CONTENIDO-30**. No aumenta DATA-30, RUNTIME-30 ni COMPRENSIÓN-30; no es corpus humano/empírico, gold ni recurso aprobado/integrado.

## CI

La verificación estructural remota de los 60 registros pasó. El workflow de GitHub Actions del commit final debe confirmarse antes de declarar typecheck/build/suite aprobados.

## Validación CI — ejecución #46810182436

[Workflow GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46810182436), sobre `main` en la revisión `14ff6dcee9406b4b7e72cb461277cc8ea8081b22`:

- Type-check/build de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1204/1204 PASS**, cero fallos y cero omitidas. Los cuatro tests del lote instrumental/comitativo aparecen aprobados como 860–863.
- Type-check/build de Carpeta 2: **PASS**; suite de Carpeta 2: **986/986 PASS**.
- Auditoría de los paquetes lingüísticos propios, verificación de muestras base de 30 idiomas, ingesta de recursos a Área 2 y auditoría del corpus de QA: **PASS**.
- El workflow global terminó en **FAILURE** exclusivamente por el type-check de Carpeta 3: `3/src/narrative-event-entity-linking.ts:38`, TS1127 (carácter inválido), con errores sintácticos derivados. Los pasos dependientes de interpretación e integración cruzada se omitieron.
- Carpeta 1 no modificó archivos de Carpeta 3 ni de Carpeta 2.

Conclusión: el lote instrumental/comitativo y la suite de Carpeta 1 están validados. La integración global no queda declarada completa mientras persista el error de Carpeta 3.
