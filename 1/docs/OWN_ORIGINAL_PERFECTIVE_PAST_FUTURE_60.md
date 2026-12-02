# OWN-BASE-PERFECTIVE-PAST-FUTURE-60 — aspecto perfectivo/resultativo y referencia pasada/futura

**Fecha de publicación:** 2026-12-01 (fecha local de trabajo)  
**Estado:** borrador original asistido por IA; revisión lingüística, derechos y privacidad pendientes.  
**Lote:** `OWN-BASE-PERFECTIVE-PAST-FUTURE-60-2026-12-01`  
**Datos:** `data/own-language-packs/drafts/own-original-perfective-past-future-60-v0.1.0.jsonl`

## Contenido incorporado

Se publicaron **60 registros nuevos**, exactamente dos por cada uno de los 30 idiomas base:

- **30 muestras de aspecto perfectivo/resultativo:** una construcción por idioma, adaptada a recursos morfológicos o perifrásticos de esa lengua.
- **30 muestras de referencia temporal pasada/futura:** cada registro incluye un marcador y evento pasado, además de un marcador y evento futuro.

Los ejemplos son nuevas redacciones para el proyecto, compuestas directamente en la lengua objetivo. No se tradujeron desde una lengua pivote y no se copiaron de corpus ni textos de terceros. El material es asistido por IA y no debe presentarse como corpus humano, traducción profesional ni gold.

## Cobertura

| Código | Idioma | Perfectivo/resultativo | Pasado/futuro |
|---|---|---:|---:|
| en | Inglés | 1 | 1 |
| zh | Chino mandarín (muestra Hans) | 1 | 1 |
| es | Español | 1 | 1 |
| fr | Francés | 1 | 1 |
| de | Alemán | 1 | 1 |
| ru | Ruso | 1 | 1 |
| ja | Japonés | 1 | 1 |
| pt | Portugués | 1 | 1 |
| it | Italiano | 1 | 1 |
| ar | Árabe | 1 | 1 |
| ko | Coreano | 1 | 1 |
| nl | Neerlandés | 1 | 1 |
| hi | Hindi | 1 | 1 |
| bn | Bengalí | 1 | 1 |
| ur | Urdu | 1 | 1 |
| tr | Turco | 1 | 1 |
| pl | Polaco | 1 | 1 |
| sv | Sueco | 1 | 1 |
| fa | Persa (farsi) | 1 | 1 |
| id | Indonesio | 1 | 1 |
| vi | Vietnamita | 1 | 1 |
| el | Griego | 1 | 1 |
| he | Hebreo | 1 | 1 |
| uk | Ucraniano | 1 | 1 |
| ro | Rumano | 1 | 1 |
| cs | Checo | 1 | 1 |
| th | Tailandés | 1 | 1 |
| da | Danés | 1 | 1 |
| no | Noruego | 1 | 1 |
| ta | Tamil | 1 | 1 |
| **Total** | **30 idiomas** | **30** | **30** |

## Anotación y procedencia

Los identificadores nuevos usan el espacio `own-base-ext9-{code}-...`; no reutilizan IDs de los lotes previos. Las filas incluyen tag base, escritura, dirección, familia, clase, oración, notas de análisis en español y spans UTF-16. Los ejemplos temporales separan marcador/evento pasado de marcador/evento futuro; el predicado futuro queda localizado dentro del evento futuro.

La procedencia declara `assistant-authored-original-draft`, `writtenDirectlyInTargetLanguage=true`, `translatedFrom=null`, `externalTextCopied=false` y `no-third-party-dataset-used`. Todos los registros están en estado `candidate`; `nativeSpeakerStatus=pending`, `rightsStatus=pending-human-review`, `privacyStatus=pending`, `goldStatus=not-gold`, `empiricalCorpusStatus=not-empirical-corpus` y `packageIntegration=false`.

## Verificación reproducible

- Script: `scripts/verify-own-perfective-past-future-60.mjs`
- Pruebas: `tests/own-perfective-past-future-60.test.mjs`
- Comando: `npm run verify:perfective-past-future`
- Comprobaciones: 60 filas JSONL; IDs y oraciones únicos; 30/30 idiomas; una muestra de cada clase por idioma; perfiles de escritura/dirección; offsets UTF-16; orden pasado→futuro; predicado incluido en el evento futuro; procedencia y estados de revisión.
- Se incluyen casos negativos para offsets corruptos, fila ausente y marcadores temporales invertidos.

**Límite de ejecución de esta sesión:** se comprobaron en el entorno de generación los 60 registros, la unicidad de IDs, la cobertura por idioma y la correspondencia exacta de los spans. No se ejecutó Node.js/npm ni CI desde este entorno; el comando anterior queda disponible para la verificación automatizada del repositorio.

## Estado y siguiente avance

Este lote amplía el contador de **contenido original en borrador**. No modifica manifiestos activos ni eleva DATA-30, corpus empírico humano, gold, revisión aprobada ni paquetes `READY_OFFLINE`. Los 30 idiomas siguen requiriendo revisión competente por hablantes y evidencia de derechos/privacidad. La siguiente ampliación de contenido debe seleccionar una familia no duplicada —por ejemplo, modalidad epistémica/condicionalidad pragmática avanzada o concordancia y referencia— y mantener el mismo estándar de anotación y procedencia.
