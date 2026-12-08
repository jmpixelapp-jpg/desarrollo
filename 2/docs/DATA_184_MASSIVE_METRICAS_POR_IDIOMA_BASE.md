# DATA-184 — métricas de evaluación MASSIVE por idioma base

**Fecha:** 2026-12-08  
**Área:** DATA-30  
**Alcance:** evaluación del clasificador neuronal auxiliar MASSIVE 1.1; no modifica el inventario DATA-30 ni declara comprensión narrativa.

## Cambio implementado

El evaluador de `train-massive-intent-neural-head.mjs` ya informaba métricas por locale exacto. Ahora agrega también las matrices de confusión de los locales que pertenecen al mismo idioma base y calcula las métricas sobre la matriz conjunta:

- ejemplos evaluados;
- accuracy agregada;
- macro-F1 agregada;
- cantidad de clases con soporte;
- lista exacta de locales que contribuyen.

Se suman conteos de las matrices antes de calcular precision, recall y F1. No se promedian las métricas de locales, evitando que un locale pequeño tenga el mismo peso que uno con muchos ejemplos. Se valida el mapeo locale→idioma base y se detectan matrices incompatibles y desbordamientos.

El contador de idiomas base del informe deja de estar fijado manualmente en 28 y se deriva del conjunto exacto de locales observados y su mapa aprobado.

## Pruebas añadidas

`tests/massive-base-language-metrics.test.mjs` comprueba:

1. agregación de zh-CN y zh-TW en zh mediante conteos conjuntos;
2. conservación de métricas independientes para en-US;
3. rechazo de locales sin mapeo;
4. rechazo de entradas con longitudes inconsistentes.

## Límites

- MASSIVE 1.1 solo aporta 29 locales para 28 idiomas base; no representa los 30 idiomas ni las 97 variantes objetivo.
- Estas métricas miden clasificación supervisada de intención, no generación, razonamiento, comprensión literaria ni cobertura lingüística general.
- El conjunto de test sigue siendo holdout de MASSIVE, no gold independiente.
- Los artefactos del entrenamiento continúan en staging privado; no se publican textos, etiquetas por fila ni pesos.
- No se ejecutó aquí un entrenamiento nuevo ni se afirma una mejora de accuracy. El nuevo informe se verificará en la siguiente ejecución del pipeline.

## Próximo paso

Ejecutar las pruebas y el entrenamiento MASSIVE desde el workflow privado; comparar métricas por idioma base con el informe anterior y, en paralelo, seguir adquiriendo fuentes compatibles que amplíen la cobertura de los idiomas y variantes ausentes.
