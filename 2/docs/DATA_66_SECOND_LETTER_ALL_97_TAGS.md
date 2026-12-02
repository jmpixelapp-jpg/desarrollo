# DATA-66 — segunda carta original en los 97 tags

**Fecha:** 2026-12-02  
**Área propietaria:** 2/  
**Paquete:** 0.31.0  
**Prioridad:** P0 — producción y adquisición original de datos

## Objetivo

Ampliar las muestras epistolares del corpus con una segunda carta original, directamente compuesta para cada uno de los 97 tags (30 códigos base y 67 variantes regionales), sin traducir una carta común ni incorporar textos de terceros.

## Contenido incorporado

- 30 cartas base con género `original-letter-2`.
- 67 cartas regionales con género `original-variant-letter-2`.
- 97 textos nuevos y únicos, uno por tag.
- Longitud del lote: 46–185 puntos de código.
- IDs de documento y source IDs exclusivos; idioma base, tag, script y dirección heredados del catálogo local validado.

El corpus combinado pasa a 873 escritos: 270 para los tags base y 603 regionales, nueve por tag. La estructura por tag queda en dos narraciones cortas, dos descripciones, dos diálogos, dos cartas y una narración larga de tres párrafos. La familia literaria suma 679 registros y la dialogal 194.

## Ejecución técnica

Se añade el cuarto shard JSONL `data/original-written-corpus-30/written-corpus-30-data66.jsonl`. El preparador carga los cuatro shards, exige nueve documentos por tag y expone `letterStructure`: 194 cartas, mínimo/máximo/promedio de dos por tag y cobertura 97/97. Cada una de las 873 entradas pasa por `acquireSourceText`.

```sh
npm --prefix 2 run prepare:written-corpus-30
npm --prefix 2 run test
```

## Procedencia y límites

Todo el contenido DATA-66 es original y asistido por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. No se usó material de terceros. Las variantes regionales son borradores propios, no certificación dialectal, revisión de hablante nativo ni corpus gold.

DATA-66 no eleva RUNTIME-30, G-DATA-30 ni G-EXTRACT-30. La interpretación permanece bloqueada. No se modificó ninguna ruta fuera de `2/`.

## Pruebas añadidas o ampliadas

- Cobertura de nueve documentos en 30/30 tags base y 67/67 regionales.
- Unicidad de 873 IDs de documento, source IDs y textos.
- Segunda carta original en 97/97 tags, con géneros base/regionales comprobados.
- Métrica `letterStructure`: 194 documentos y dos cartas por tag.
- Lectura de cuatro shards en las pruebas de corpus, adquisición y regresiones de presupuestos.
- Recorrido completo de las 873 entradas por el observador de adquisición.

## Resultado de CI

**CI confirmada:** run [46837540784](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46837540784) procesó 873/873 documentos completos (270 base + 603 regionales), 0 parciales, 201.338 unidades, 0 discrepancias de escritura/dirección y 97/97 tags con dos cartas (194 documentos). El informe también confirma 194 narraciones cortas y 194 descripciones. Suite Área 2 **1.026/1.026 pass**; typecheck/build de Área 2 y auditoría QA 30 idiomas / 97 variantes: success. El workflow global terminó failure por el build independiente de Área 3; sus pruebas e integración fueron omitidas. No se modificó esa carpeta.
