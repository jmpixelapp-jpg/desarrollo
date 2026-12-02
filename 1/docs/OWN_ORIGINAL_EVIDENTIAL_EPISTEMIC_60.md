# OWN-BASE-EVIDENTIAL-EPISTEMIC-60 — evidencialidad y modalidad epistémica

**Fecha:** 2026-12-01  
**Estado:** borrador original asistido por IA; revisión por hablantes competentes, derechos y privacidad pendientes.  
**Lote:** `OWN-BASE-EVIDENTIAL-EPISTEMIC-60-2026-12-01`  
**Datos:** `data/own-language-packs/drafts/own-original-evidential-epistemic-60-v0.1.0.jsonl`

## Contenido incorporado

Se añadieron 60 registros nuevos para los 30 idiomas base, dos por idioma: 30 ejemplos evidenciales inferenciales visuales y 30 ejemplos de modalidad epistémica de posibilidad/incertidumbre. Los primeros anotan una señal observacional y la proposición inferida; los segundos anotan el marcador modal y el alcance de la proposición.

Las frases se redactaron para cada lengua como borradores propios. No se tradujeron desde una lengua pivote ni se copiaron de corpus de terceros. La selección de marcadores y su naturalidad requiere revisión competente por hablantes.

## Cobertura

| Código | Idioma | Evidencialidad | Modalidad epistémica |
|---|---|---:|---:|
| en | Inglés | 1 | 1 |
| zh | Chino mandarín | 1 | 1 |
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

## Procedencia y estados

Los IDs usan `own-base-ext10-{code}-...`. Cada fila incluye tag, escritura, dirección, familia/clase, oración y offsets UTF-16. Procedencia: `assistant-authored-original-draft`, `writtenDirectlyInTargetLanguage=true`, `translatedFrom=null`, `externalTextCopied=false` y `no-third-party-dataset-used`.

Todos los registros siguen como candidatos con revisión nativa, derechos y privacidad pendientes; no son corpus empírico humano, no son gold y no se integran en paquetes o manifiestos.

## Verificación reproducible

- Verificador: `scripts/verify-own-evidential-epistemic-60.mjs`.
- Pruebas: `tests/own-evidential-epistemic-60.test.mjs`.
- Comando: `npm run verify:evidential-epistemic`.
- Controles: JSONL, 60 filas, IDs y oraciones únicas, cobertura 30/30, dos clases por idioma, metadatos de procedencia, spans UTF-16, orden señal→proposición y contención marcador→alcance.
- Casos negativos: offset alterado, fila ausente y alcance epistémico inválido.

La prevalidación durante generación comprobó IDs, cobertura y todos los spans UTF-16. Node.js/npm y CI para este lote no se han ejecutado desde el entorno de edición.

## Próximo trabajo

Crear 60 ejemplos originales de gradación comparativa/superlativa y cuantificación escalar, dos por idioma base. No repetir los datos anteriores ni sustituir la producción por kits o auditorías.
