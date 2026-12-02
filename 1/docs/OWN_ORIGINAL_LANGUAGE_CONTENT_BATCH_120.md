# Lote original de contenido lingüístico — 120 textos / 30 idiomas

**ID:** OWN-CONTENT-120-2026-12-01 · **Versión:** 0.2.0  
**Área:** 1 · **Estado:** publicado como borrador original, pendiente de revisión competente, derechos y privacidad.  
**Ubicación:** `data/own-language-packs/drafts/own-original-language-content-120-v0.2.0.jsonl`

## Entrega de contenido

Se incorporaron **120 textos nuevos**: cuatro redactados directamente en cada uno de los 30 idiomas base. Cada grupo contiene una descripción, una micro-narración, instrucciones procedimentales y un diálogo de varios turnos. Los IDs van de `{code}-004` a `{code}-007`, a continuación del lote preliminar anterior (`001`–`003`); no sustituyen ni duplican sus IDs.

Los textos se compusieron individualmente en la lengua indicada; no se tradujeron desde una versión maestra ni se copiaron corpus, diccionarios o ejemplos de terceros. Los temas incluyen espacios portuarios y rurales, archivos, mapas, talleres, rutas, registros, avisos y servicios cotidianos.

## Reparto exacto

| Código | Idioma | Nuevos textos |
|---|---|---:|
| en | Inglés | 4 |
| zh | Chino mandarín | 4 |
| es | Español | 4 |
| fr | Francés | 4 |
| de | Alemán | 4 |
| ru | Ruso | 4 |
| ja | Japonés | 4 |
| pt | Portugués | 4 |
| it | Italiano | 4 |
| ar | Árabe | 4 |
| ko | Coreano | 4 |
| nl | Neerlandés | 4 |
| hi | Hindi | 4 |
| bn | Bengalí | 4 |
| ur | Urdu | 4 |
| tr | Turco | 4 |
| pl | Polaco | 4 |
| sv | Sueco | 4 |
| fa | Persa | 4 |
| id | Indonesio | 4 |
| vi | Vietnamita | 4 |
| el | Griego | 4 |
| he | Hebreo | 4 |
| uk | Ucraniano | 4 |
| ro | Rumano | 4 |
| cs | Checo | 4 |
| th | Tailandés | 4 |
| da | Danés | 4 |
| no | Noruego | 4 |
| ta | Tamil | 4 |
| **Total** | **30 idiomas base** | **120** |

## Estados y límites

- **Contenido original producido:** 120 nuevos registros. Junto con los 90 del lote anterior, quedan 210 borradores, siete por idioma base.
- **Revisión por hablante competente:** pendiente en los 30 idiomas.
- **Derechos y privacidad:** pendientes de revisión; no se declara aprobación automática.
- **Corpus humano empírico:** 0 documentos aportados por este lote.
- **Gold adjudicado:** 0.
- **Recursos activos aprobados / READY_OFFLINE:** este lote no promueve ni modifica manifiestos activos.
- **RUNTIME-30:** este lote no cambia el contador de aceptación del runtime.
- **Variantes regionales:** no cubiertas; cada texto usa el tag base.

No se presentan estos borradores como material nativo certificado, corpus auténtico ni recurso aprobado. Las correcciones de hablantes competentes deberán quedar vinculadas a una nueva versión, sin borrar la autoría y el historial del borrador.

## Verificación reproducible

Verificador: `scripts/verify-own-language-content-batch-120.mjs`  
Prueba: `tests/own-language-content-batch-120.test.mjs`  
Comando: `npm --prefix 1 run verify:content-batch-120`

El verificador exige UTF-8 válido, 120 filas JSONL, 30 códigos exactos, cuatro IDs únicos por idioma, las cuatro clases de contenido, escritura y dirección declaradas, texto no vacío, autoría asistida original y estados de revisión pendientes. También comprueba que las propiedades Unicode de escritura declaradas aparezcan en el conjunto de textos de cada idioma y calcula byteLength/SHA-256 desde los bytes del archivo. La validación es estructural; no sustituye lectura nativa.

## Siguiente tanda

Continuar con datos base nuevos por idioma: léxico contextual, formas y ejemplos morfológicos, ejemplos sintácticos anotados y registros de uso, sin repetir IDs. Después producir contenido específico para variantes adicionales. Mantener revisión lingüística, derechos, privacidad, corpus humano y gold como contadores independientes.

## Ajuste de longitud verificado

La primera CI que ejecutó la suite detectó seis registros chinos/japoneses por debajo del mínimo estructural de 70 unidades UTF-16. Esos seis textos se ampliaron directamente en sus idiomas sin rebajar el umbral. Comprobación estructural posterior al ajuste: **120 registros, 30 idiomas, 4 textos y 4 clases por idioma; longitud mínima 73**. La validación automática completa queda pendiente de la CI de repetición.

## Validación CI del lote — 2026-12-02

CI [Cross-area contract integration #46781343951](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46781343951), commit de contenido corregido `3de83f85ae96253b770e4d17ef1fbfa6a13d091d`:

- Type-check/build Áreas 1, 2 y 3: PASS.
- Suite Área 1: **1127/1127 PASS** (incluye los cuatro tests nuevos del lote).
- Suite Área 2: **936/936 PASS**.
- Auditoría QA de 30 idiomas / 97 variantes: PASS.
- Integración real 1→2→3: **23/23 PASS**.
- Suite Área 3: **1412/1413**; único fallo en `3/tests/narrative-temporal-relation-candidates.test.mjs:59`, test de marcadores de simultaneidad para ruso (`ru`, esperado 1, observado 0). Es un archivo y una capacidad de Área 3, ajenos a los archivos del lote.
- Conclusión del workflow global: **FAILURE** por ese fallo de Área 3; no presentar la CI completa como verde.

**Conclusión para esta entrega:** los datos, verificador y pruebas de Área 1 están aprobados por CI. La integración real también pasó. El estado de Área 3 queda documentado sin tocar su carpeta.
