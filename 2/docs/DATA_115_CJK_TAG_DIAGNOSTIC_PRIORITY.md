# DATA-115 — cola de prioridad diagnóstica CJK por tag

**Fecha:** 3 de diciembre de 2026  
**Área:** `2/` — adquisición, segmentación y revisión CJK  
**Estado:** implementación y pruebas en rama aislada; pendiente de CI.

## Objetivo

Combinar los informes agregados DATA-113 (densidad de residuos por tag) y DATA-114 (candidatos que superan mínimos de train/holdout por tag) para ordenar el trabajo de revisión lingüística CJK. No se mezclan superficies ni se calculan puntuaciones de calidad.

## Regla de prioridad

El orden es determinista y legible:

1. Mayor número de grafemas no resueltos por cada 1.000 grafemas, primero.
2. Si dos tags tienen la misma densidad, menor número de menciones de candidatos elegibles en sus canales regionales, primero.
3. Desempate final por código de tag.

No es un score de calidad, una probabilidad de error ni un ranking de idiomas. La densidad de residuos mide el comportamiento del segmentador actual; los candidatos elegibles son señales de recurrencia bajo sus umbrales. Ninguna de las dos cosas certifica morfología o validez léxica.

## Implementación

`scripts/build-cjk-tag-diagnostic-priority.mjs` une por tag los informes `data113-variant-and-cjk-by-tag-ci.json` y `data114-cjk-candidate-review-by-tag-ci.json`. Comprueba:

- 13 tags sin duplicados y correspondencia exacta entre ambos informes;
- 415 documentos en total, 337 train y 78 holdout, 0 parciales;
- suma por idioma base: zh 283, ja 66, th 66;
- igualdad de documentos entre los reportes DATA-113 y DATA-114 para cada tag;
- campos de métricas finitos y contadores no negativos.

El informe resultante conserva por tag los residuos, densidad, runs, formas residuales repetidas y elegibilidad n-grama/ICU. No contiene superficies residuales, frases fuente, IDs, rutas ni hashes.

## Ejecución

```bash
npm --prefix 2 run report:cjk-tag-diagnostic-priority
npm --prefix 2 test
```

Se puede validar sin escribir el destino con:

```bash
npm --prefix 2 run report:cjk-tag-diagnostic-priority -- --no-write
```

## Pruebas

`tests/cjk-tag-diagnostic-priority.test.mjs` verifica la conciliación de los dos informes, el orden por densidad y desempate por evidencia, rechazos ante discrepancias de documentos/particiones/tags y exclusión de valores de texto fuente, superficies, IDs y hashes.

## Límites

- La prioridad ordena una revisión técnica; no establece que los grafemas residuales sean errores lingüísticos.
- La ausencia de candidatos elegibles dentro de un tag no prueba ausencia de vocabulario; indica que el corpus/partición/umbrales actuales no aportan recurrencia suficiente.
- Ningún candidato se inserta automáticamente al léxico. Se requiere revisión humana competente y evidencia adicional.
- DATA-115 no cambia DATA-30, las fuentes externas ni G-DATA-30/G-EXTRACT-30. La interpretación del producto permanece bloqueada.