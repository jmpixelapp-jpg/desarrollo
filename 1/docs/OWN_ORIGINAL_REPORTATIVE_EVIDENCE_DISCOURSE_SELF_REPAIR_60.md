# OWN-BASE-REPORTATIVE-EVIDENCE-DISCOURSE-SELF-REPAIR-60 — 30 idiomas

**Fecha:** 2026-12-01  
**Rama:** `main`  
**Batch ID:** `OWN-BASE-REPORTATIVE-EVIDENCE-DISCOURSE-SELF-REPAIR-60-2026-12-01`  
**Commit de datos:** `3fc2c56d1b516585eb31e38f71c6732e3885cc7c`  
**Archivo:** `data/own-language-packs/drafts/own-original-reportative-evidence-discourse-self-repair-60-v0.1.0.jsonl`

## Contenido incorporado

Se crearon 60 oraciones originales candidatas, dos por cada idioma base:

- **30 ejemplos de evidencialidad reportativa:** se atribuye una proposición a un registro documental identificado. La anotación separa fuente, marcador de atribución y proposición. No se presenta como inferencia visual ni como modalidad epistémica.
- **30 ejemplos de reformulación/eco correctivo:** el hablante retira o ajusta una expresión previa y ofrece una forma corregida. Se anotan la expresión inicial, el marcador correctivo y la forma corregida.

Este lote es distinto de los ejemplos de inferencia visual/modalidad epistémica, de discurso indirecto genérico y de preguntas subordinadas ya incorporados.

## Cobertura

30 códigos base: `en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `ko`, `nl`, `hi`, `bn`, `ur`, `tr`, `pl`, `sv`, `fa`, `id`, `vi`, `el`, `he`, `uk`, `ro`, `cs`, `th`, `da`, `no` y `ta`. Cada fila declara tag base, escritura ISO 15924 y dirección. Árabe, persa, urdu y hebreo se marcan RTL; los demás, LTR. No se afirma cobertura regional.

## Trazabilidad y estructura

Las filas reportativas usan `evidentiality` con tipo, fuente, marcador, proposición y `sourceKind: document-record`. Las filas de autocorrección usan `discourseRepair` con expresión inicial, marcador correctivo, expresión corregida y estrategia `replace-prior-expression`.

Todas las filas contienen ID, versión, lote, idioma, familia `syntax`, oración y offsets UTF-16. La procedencia declara `assistant-authored-original-draft`, redacción directa para Motor Literario, `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`.

## Prevalidación de generación

- 60 filas JSONL, 30/30 idiomas, dos filas por idioma.
- 30 evidenciales reportativos y 30 autocorrecciones.
- 60 IDs únicos.
- 0 spans inconsistentes tras comparar cada subcadena con sus offsets UTF-16.
- Tamaño: 104.191 bytes UTF-8.

Se añadieron un verificador y cuatro pruebas automatizadas. Node.js/npm, typecheck, build, suite y CI no se ejecutaron durante la generación; el resultado anterior es la prevalidación estructural del contenido.

## Estado y límites

Borradores originales asistidos por IA. Revisión nativa/regional, derechos y privacidad pendientes; no corpus empírico humano, no gold, no recurso aprobado y sin integración en manifiestos/paquetes. La referencia a un registro dentro de una oración inventada no convierte ese registro en fuente real ni evidencia empírica.

## Continuidad

Inspeccionar el inventario vigente y continuar con otra familia original no duplicada. Este lote no cambia DATA-30, RUNTIME-30, COMPRENSIÓN-30 ni READY_OFFLINE.



## Anexo de validación CI — 2026-12-02 UTC

El workflow [Cross-area contract integration #46805262186](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46805262186), ejecutado sobre el commit `7edda6ad8ae70691c8aa5e392bfcbb8223fab00c`, confirmó para Carpeta 1:

- Typecheck/build independientes: **PASS**.
- Suite completa de Carpeta 1: **1.180/1.180 PASS**, 0 fallos y 0 omitidas.
- Los cuatro casos de este lote aparecen como `ok`: cobertura reportativa/autocorrección en 30 idiomas (test 887), rechazo de fuente con span desplazado (888), rechazo de IDs duplicados (test 889 dentro de la secuencia; el registro general de duplicados también se mantiene) y rechazo de expresión corregida con span desplazado (890).

El workflow global terminó en `failure` por el typecheck de Carpeta 3: `src/narrative-event-entity-linking.ts:36` informa TS1127 (carácter inválido) y errores sintácticos derivados. Carpeta 1 no presenta fallos en esta ejecución; no se modificó la carpeta de otra área. La integración cruzada permanece pendiente.
