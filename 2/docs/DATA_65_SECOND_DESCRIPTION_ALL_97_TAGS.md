# DATA-65 — segunda descripción original en los 97 tags

**Fecha:** 2026-12-02  
**Área propietaria:** 2/  
**Paquete:** 0.30.0  
**Prioridad:** P0 — producción y adquisición original de datos

## Objetivo

Ampliar la variedad descriptiva del corpus creando una segunda descripción independiente para cada uno de los 97 tags de los 30 idiomas base y sus 67 variantes regionales. Cada muestra se redactó directamente para el tag declarado, sin traducción de una semilla común ni contenido de terceros.

## Contenido incorporado

- 30 descripciones base con género `original-description-2`.
- 67 descripciones regionales con género `original-variant-description-2`.
- 97 textos nuevos y únicos, uno por tag.
- Longitud comprobada al generar el lote: 50–225 puntos de código.
- El registro de cada texto conserva su idioma base, tag, script, dirección, familia y partición del catálogo local.

El conjunto completo queda en 776 documentos: 240 de tags base y 536 regionales, ocho por tag. La distribución es de dos narraciones cortas, dos descripciones, dos diálogos, una carta y una narración larga de tres párrafos. La familia literaria pasa a 582 escritos y la dialogal permanece en 194.

## Ejecución técnica

Se añade un tercer shard JSONL: `data/original-written-corpus-30/written-corpus-30-data65.jsonl`. Los shards DATA-30, DATA-64 y DATA-65 son leídos en conjunto por `scripts/prepare-written-corpus-30.mjs`. El preparador exige ocho documentos por tag y emite `descriptionStructure` con 194 documentos, mínimo/máximo/promedio de dos descripciones y cobertura 97/97.

Comandos:

```sh
npm --prefix 2 run prepare:written-corpus-30
npm --prefix 2 run test
```

## Procedencia y límites

Todo el contenido nuevo es creación original asistida por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. No se usó material de terceros. Las muestras para tags regionales son borradores propios, no certificación de dialecto, validación nativa ni corpus empírico.

El lote no incrementa G-DATA-30, G-EXTRACT-30 ni RUNTIME-30. La interpretación continúa bloqueada. No se modificó código ni datos fuera de la carpeta 2.

## Pruebas añadidas o ampliadas

- Cobertura de ocho documentos en 30/30 tags base y 67/67 regionales.
- Unicidad de 776 IDs de documento, source IDs y textos.
- Cobertura de la segunda descripción en 97/97 tags.
- Dos descripciones por tag y 194 registros en `descriptionStructure`.
- Recorrido completo de las 776 entradas por `acquireSourceText`.
- Lectura de los tres shards en las regresiones DATA-62, DATA-63 y DATA-64.

## Resultado de CI

**CI confirmada:** run [46836175508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46836175508) procesó 776/776 documentos completos (240 base + 536 regionales), 0 parciales, 188.640 unidades, 0 discrepancias de escritura/dirección y 97/97 tags con dos descripciones (194 documentos). La métrica de relatos cortos también registra 194/194, dos por tag; diálogos: 194. Suite Área 2 **1.025/1.025 pass**; typecheck/build de Área 2 y auditoría QA 30 idiomas / 97 variantes: success. El workflow global concluyó failure por el build independiente de Área 3; no se modificó esa carpeta.
