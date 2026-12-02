# OWN-BASE-TESTIMONIAL-OBSERVATION-METALINGUISTIC-60 — 30 idiomas

**Fecha de producción:** 2026-12-01  
**Rama:** `main`  
**Batch ID:** `OWN-BASE-TESTIMONIAL-OBSERVATION-METALINGUISTIC-60-2026-12-01`  
**Commit de datos:** `c58d8091cde5606420c7b2e88cc41c91c8a8ae42`  
**Archivo:** `data/own-language-packs/drafts/own-original-testimonial-observation-metalinguistic-reformulation-60-v0.1.0.jsonl`

## Contenido

Se incorporaron 60 oraciones originales candidatas, dos por cada idioma base:

- **30 ejemplos de testimonio/observación directa:** cada oración identifica a una persona testigo por nombre, incluye su función o rol, un predicado de percepción y el acontecimiento percibido. Esta tanda usa percepción auditiva directa; no usa inferencia visual ni atribución a registros documentales. La persona nombrada es el origen de la observación.
- **30 reformulaciones metalingüísticas:** cada oración señala que una palabra o etiqueta es demasiado amplia/imprecisa y propone un término más exacto para el mismo referente. No se corrigen fechas, personas, entidades ni hechos narrativos.

## Cobertura

Códigos base: `en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `ko`, `nl`, `hi`, `bn`, `ur`, `tr`, `pl`, `sv`, `fa`, `id`, `vi`, `el`, `he`, `uk`, `ro`, `cs`, `th`, `da`, `no` y `ta`. Cada fila declara tag base, escritura ISO 15924 y dirección. Árabe, persa, urdu y hebreo se marcan RTL; los demás, LTR. Esta entrega no acredita por sí sola cobertura de variantes regionales.

## Anotaciones

Las filas de observación usan `evidentiality` con:
- `type: testimonial-observational`
- spans de persona testigo, rol, predicado de percepción y acontecimiento observado
- `sensoryModality: auditory`
- `evidenceAccess: direct-personal-perception`

Las reformulaciones usan `discourseRepair` con:
- `type: metalinguistic-reformulation`
- spans del término inicial, marcador metalingüístico y término corregido
- `repairStrategy: replace-imprecise-lexical-label`
- `relation: lexical-precision`

Todos los registros tienen ID, versión, lote, metadatos lingüísticos, familia `syntax`, oración y offsets UTF-16. La procedencia declara `assistant-authored-original-draft`, redacción directa para Motor Literario, `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`.

## Prevalidación de generación

- 60 registros JSONL.
- 30/30 códigos base y dos filas por idioma.
- 30 observaciones testimoniales + 30 reformulaciones metalingüísticas.
- 60 IDs únicos.
- 0 errores de spans al comparar cada subcadena anotada con sus offsets UTF-16.
- Tamaño UTF-8: 109.418 bytes.

Se añaden verificador Node.js y pruebas automatizadas para repetir estas comprobaciones. Node/npm, typecheck, build, suite y CI de esta nueva revisión todavía están pendientes; no se afirma PASS hasta que la ejecución real lo confirme.

## Estado y límites

Son borradores originales asistidos por IA. La revisión por hablantes competentes, los matices regionales, los derechos y la privacidad están pendientes. No son corpus empírico humano, no son gold, no son recursos aprobados y no se integran a manifiestos ni paquetes funcionales. Un testigo o acontecimiento descrito en una oración inventada no constituye una declaración real ni evidencia empírica.

## Continuidad

Inspeccionar el inventario después de esta tanda y continuar con otra familia original no duplicada. Este lote amplía CONTENIDO-30; no cambia por sí solo DATA-30, RUNTIME-30, COMPRENSIÓN-30 ni READY_OFFLINE.



## Validación CI — ejecución #46806089532

[Workflow de GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46806089532), sobre la revisión que incluye estos datos, confirmó:

- Typecheck/build de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1.184/1.184 PASS**, 0 fallos y 0 omitidas.
- Los cuatro tests añadidos por este lote aparecen aprobados: cobertura 30 idiomas (test 900), identidad del testigo con span desplazado (901), ID duplicado (902) y término corregido con span desplazado (903).

La integración general encontró un error independiente en el typecheck de Carpeta 3: `src/narrative-event-entity-linking.ts:36`, TS1127 (carácter inválido), junto con errores sintácticos derivados. En el momento de registrar esta nota, el workflow seguía en curso en otros pasos. No se modificó Carpeta 3.
