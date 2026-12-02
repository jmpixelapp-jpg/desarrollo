# OWN-BASE-ALTERNATIVE-COORDINATION-RESULTATIVE-CLAUSES-60 — 30 idiomas

**Fecha de producción:** 2026-12-01  
**Rama:** `main`  
**Batch ID:** `OWN-BASE-ALTERNATIVE-COORDINATION-RESULTATIVE-CLAUSES-60-2026-12-01`  
**Commit de datos:** `14c46eed42fbcd8f08865c528c76ea6852e56a4c`  
**Archivo:** `data/own-language-packs/drafts/own-original-alternative-coordination-resultative-clauses-60-v0.1.0.jsonl`

## Contenido incorporado

60 oraciones originales candidatas, dos por idioma base:

- **30 construcciones de coordinación alternativa/disyuntiva:** se anotan alternativa A, coordinante y alternativa B. El fenómeno es la presentación de opciones coordinadas, no una pregunta polar, una condición ni una secuencia temporal.
- **30 cláusulas consecutivas/resultativas:** se anotan el marcador de grado, el conector resultativo, la cláusula matriz y la cláusula que expresa el resultado. Se propone una relación de grado-resultado, que deberá confirmarse según el sistema de cada lengua.

Se eligieron estas familias tras revisar el inventario existente. Se evitaron las condicionales ya registradas, las cláusulas de propósito/concesión, las relativas/completivas, las interrogativas, las relaciones causales ya incluidas y las familias de modalidad/evidencialidad previas.

## Cobertura

Los 30 códigos base incluidos son `en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `ko`, `nl`, `hi`, `bn`, `ur`, `tr`, `pl`, `sv`, `fa`, `id`, `vi`, `el`, `he`, `uk`, `ro`, `cs`, `th`, `da`, `no` y `ta`. Cada fila declara tag base, escritura ISO 15924 y dirección. Árabe, persa, urdu y hebreo están marcados RTL; los demás LTR. Esta tanda no acredita cobertura de todas las variantes regionales.

## Anotación y trazabilidad

Las filas de disyunción usan `coordination` con relación `alternative-disjunction`, alternativas A/B y coordinante explícito.

Las filas resultativas usan `subordination` con relación `degree-result`, marcador de grado, conector resultativo, cláusula matriz y cláusula de resultado.

Todos los registros declaran familia `syntax`, spans UTF-16, `annotationStatus: candidate`, procedencia `assistant-authored-original-draft`, redacción directa en la lengua objetivo, `translatedFrom: null`, `externalTextCopied: false`, y `no-third-party-dataset-used`. La revisión nativa, derechos y privacidad están pendientes; no se integran en paquetes.

## Prevalidación de generación

- 60 filas JSONL.
- 30/30 idiomas base, dos filas por idioma.
- 30 disyunciones y 30 construcciones resultativas.
- 60 IDs únicos y 60 oraciones distintas.
- 0 errores de spans al reconstruir todas las subcadenas con offsets UTF-16.
- Tamaño: 103.789 bytes UTF-8.

Se agregan verificador Node.js y pruebas automatizadas para repetir las comprobaciones. No se declara Node/npm, build, suite ni CI como PASS hasta contar con ejecución real de esta revisión.

## Estado y límites

Material original asistido por IA, solo borrador candidato. Requiere revisión lingüística competente por idioma y región, además de revisión de derechos y privacidad. No es corpus empírico humano, no es gold, no es recurso aprobado y no está integrado. Las clasificaciones resultativas son hipótesis de anotación y deben contrastarse con cada lengua.

## Continuidad

Inspeccionar de nuevo el inventario tras esta tanda y continuar con otros fenómenos originales no duplicados. Este lote amplía CONTENIDO-30 solamente; no aumenta por sí mismo DATA-30, RUNTIME-30, COMPRENSIÓN-30 ni READY_OFFLINE.



## Validación CI — ejecución #46806604951

[Workflow de GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46806604951), correspondiente al commit que registra el verificador npm de esta tanda:

- Typecheck/build independientes de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1.188/1.188 PASS**, 0 fallos.
- Los cuatro tests nuevos aparecen aprobados: cobertura de disyunción/resultativas (821), coordinante desplazado (822), ID duplicado (823) y cláusula resultativa desplazada (824).

El workflow global terminó en `failure` por errores independientes en Carpeta 2: `src/source-acquisition-batch.ts:172` y `src/source-acquisition-gold-evaluation.ts:180`, ambos TS1002 (`Unterminated string literal`). No se modificó Carpeta 2. La suite y compilación de Carpeta 1 sí finalizaron satisfactoriamente.
