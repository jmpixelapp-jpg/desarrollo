# DATA-92 — suplemento de 97 diarios originales en 30 idiomas

**Área:** 2 — obtención y preparación de escritos propios  
**Fecha:** 2026-12-02 (fecha local de trabajo)  
**Dataset:** `AREA2-DATA92-ORIGINAL-DIARY-SUPPLEMENT`  
**Estado:** ESCRITOS CREADOS Y PROCESADOS; 97/97 completos por `acquireSourceText` y por el handler DAG real, CI success.

## Objetivo

Aumentar la entrada textual verificable en los 30 idiomas y 97 tags sin alterar retroactivamente el inventario DATA-30 ni cambiar sus controles. DATA-92 es un suplemento separado: incorpora **97 diarios originales**, uno por cada tag, con dos párrafos cada uno.

## Cobertura y contenido

- 30 idiomas base y 67 variantes regionales.
- Un texto por tag: 30 documentos base y 67 documentos regionales.
- Géneros: `original-diary-entry-3` y `original-variant-diary-entry-3`.
- 97 IDs de documento, 97 IDs de fuente y 97 superficies únicas.
- Cada texto se compuso directamente para el tag declarado; no se utilizó una fuente común ni una cadena de traducción.
- Tema de los diarios: clasificación de semillas comunitarias, etiquetas parcialmente ilegibles, custodia de los datos faltantes y traspaso entre voluntarios. Los escritos preservan explícitamente la incertidumbre y no inventan la información que falta.

Los textos se generaron con asistencia de IA dentro del proyecto. **No son escritura humana certificada, traducciones validadas por hablantes ni gold.** El metadato deja `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold` y `productIntakeEligible:false`.

## Archivos

- Corpus: `data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl`.
- Registro: `data/original-written-supplement-30/registry.json`.
- Preparador: `scripts/prepare-original-diary-supplement-30.mjs`.
- Pruebas: `tests/original-diary-supplement-30.test.mjs`.
- Comando local/CI: `npm run prepare:original-diary-supplement-30`.

## Controles de adquisición

El preparador no modifica ni reescribe DATA-30. Comprueba:
1. UTF-8 estricto, ausencia de BOM y líneas JSONL vacías.
2. Exactamente 97 tags del catálogo local: 30 idiomas, 30 base y 67 regionales.
3. IDs y textos únicos, sin coincidencias exactas con los 1.940 escritos DATA-30.
4. Género, dos párrafos, esquema y procedencia de cada registro.
5. Ejecución de los 97 documentos mediante `acquireSourceText`.
6. Estado completo y ausencia de discrepancia de escritura o dirección.
7. Informe de métricas sin texto fuente, superficies ni IDs.

La suite de Área 2 descubrirá la prueba DATA-92 mediante `tests/*.test.mjs`. El preparador opcional genera `reports/data92-original-diary-supplement-acquisition.json` con totales y agregados por idioma/tag, sin conservar superficies ni textos.

## Resultado de CI confirmado

CI [Área 2→3 run 47004086765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086765) y [integración conjunta 47004086873](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086873): ambos success.

- Suite Área 2 en la ejecución reforzada del DAG: **1.078/1.078** pruebas, 0 fallos (incluye las pruebas concurrentes del repositorio); Área 3 **2.243/2.243**; integración **16/16**.
- Suite Área 3: **2.243/2.243** pruebas, 0 fallos.
- Integración 2→3: **16/16**, 0 fallos.
- Cobertura: 30/30 idiomas y 97/97 tags; 30 textos base + 67 variantes.
- Adquisición: **97/97 completos**, 0 parciales.
- Entrada: 25.832 puntos de código y 24.649 grafemas.
- Salida: 8.809 unidades, 1.012 grafemas desconocidos (41,06/1.000) y 193 tramos sin resolver.
- Ajuste de escritura y dirección: **0 discrepancias**.
- Los controles de privacidad verificaron ausencia de texto fuente, superficies e IDs en el informe.

### Paso adicional por el DAG real de adquisición

Después del preparador, los 97 diarios fueron enviados también al handler real `source-surface-acquisition` desde la prueba `DATA-92 procesa los 97 escritos originales de los 30 idiomas por el DAG real en lotes acotados`. Para respetar el límite de 250.000 nodos JSON por ejecución, se procesaron en **7 lotes** de hasta 16 documentos (16, 16, 16, 16, 16, 16 y 1), sin elevar el límite global.

CI final [Área 2→3 run 47005849456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849456) y [workflow conjunto 47005849381](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849381): ambos success. Área 2 **1.078/1.078**, Área 3 **2.243/2.243**, integración 2→3 **16/16**. La prueba `DATA-92 procesa los 97 escritos originales de los 30 idiomas por el DAG real en lotes acotados` pasó (`ok 961`, 440 ms). La regresión comprueba conjuntamente 97/97 IDs únicos procesados una sola vez, 30/30 idiomas base, 97/97 tags, cada documento completo y cero mismatch de idioma/escritura/dirección. También exige perfil y versión presentes, estados completos de segmentación de grafemas, estructura, unidades, límites de citas, secuencias numéricas y puntuación; valida que los spans de todos esos extractores correspondan al texto original, y que las unidades reconstruyan literalmente cada documento.

Para respetar el límite de 250.000 nodos JSON, se usaron siete lotes de hasta 16 documentos, sin elevar ningún límite. Esta prueba demuestra cobertura por muestras del handler y de sus extractores para los 30 idiomas y 97 tags. No cambia por sí sola RUNTIME-30 ni G-EXTRACT-30: estos gates conservan sus criterios propios de cobertura funcional exhaustiva y evidencia lingüística humana.

Estos valores describen el suplemento DATA-92, no reemplazan ni se suman automáticamente a la medición canónica del corpus base DATA-30 de 1.940 escritos. El estado completo significa que cada carácter de los 97 textos atravesó el extractor; no significa que cada unidad léxica esté reconocida o validada por hablantes.


## Alcance y gates

DATA-92 amplía material original disponible para adquisición; **no acredita** corrección nativa, naturalidad, equivalencia dialectal o interpretación. No cambia RUNTIME-30, G-DATA-30 ni G-EXTRACT-30. La fase de interpretación permanece bloqueada hasta demostrar primero la adquisición funcional requerida en los 30 idiomas.
