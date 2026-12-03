# DATA-92 — suplemento de 97 diarios originales en 30 idiomas

**Área:** 2 — obtención y preparación de escritos propios  
**Fecha:** 2026-12-02 (fecha local de trabajo)  
**Dataset:** `AREA2-DATA92-ORIGINAL-DIARY-SUPPLEMENT`  
**Estado:** escritos creados; preparador y pruebas integrales añadidos; CI en curso.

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

## Resultado de CI

Pendiente al crear esta ficha. Se actualizará con los números exactos de documentos completos/parciales, grafemas, unidades y tramos después de la ejecución real. No se infiere éxito del mero hecho de que existan los 97 JSONL.

## Alcance y gates

DATA-92 amplía material original disponible para adquisición; **no acredita** corrección nativa, naturalidad, equivalencia dialectal o interpretación. No cambia RUNTIME-30, G-DATA-30 ni G-EXTRACT-30. La fase de interpretación permanece bloqueada hasta demostrar primero la adquisición funcional requerida en los 30 idiomas.
