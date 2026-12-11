# DATA-30 — reparación de adquisición y verificación del entrenamiento

**Fecha:** 11 de diciembre de 2026  
**Ámbito:** exclusivamente carpeta `2/`  
**Última revisión de código recogida:** `a5c29d543e432b633f4164c977eced2a6ec83402`

## Cambios implementados

### 1. Reparación de la adquisición MOT v1.11

El flujo fallaba en `audit-mot-v1-11-public-corpus.mjs`: cinco llamadas utilizaban `sha256()` sin que existiera esa función. Eso interrumpía la auditoría de artículos antes de que el corpus pudiera llegar al entrenamiento.

Se incorporó `sha256MotValue()`, basada en `node:crypto`, con entrada UTF-8 validada. Se sustituyeron las cinco llamadas y se añadió una prueba con el vector SHA-256 conocido de `abc`, determinismo y rechazo de valores que no sean cadenas.

No se relajaron los controles de release, SHA-256 de los nueve archivos, idioma de sitio, tipo de contenido, URL HTTPS, integridad UTF-8, deduplicación, separación train-only, atribución CC BY 4.0 ni privacidad del staging.

### 2. Verificación de muestras que realmente llegan al optimizador

Se añadió `summarizeTrainingSampleSourceCoverage()` en `training-source-coverage.mjs` y se conectó a los dos candidatos subléxicos del entrenador: BPE-MLP y BPE-Transformer.

La verificación deriva las parejas fuente/idioma de los documentos que fueron seleccionados para el lote de entrenamiento y las contrasta con `samplesByLocaleAndSource`, `samplesBySource` y `training.samples` devueltos por el modelo. Rechaza:
- una fuente/idioma presente en los documentos pero sin muestras consumidas por el optimizador;
- muestras atribuidas a una fuente/idioma ausente del lote seleccionado;
- recuentos por locale/fuente que no concilian con los totales por fuente o con el total de muestras.

El recibo agregado se incorpora a la evidencia de cada candidato. Mantiene separados idioma base y locale exacto; no infiere variantes regionales que una fuente no declara. No publica texto ni IDs de documentos.

Se añadieron tres pruebas: conciliación correcta de fuentes/idiomas, rechazo de un idioma sin muestras reales y rechazo de recibos con totales incoherentes.

### 3. Evitar descargas pesadas en el smoke del corpus propio

El entrenador ejecutaba la adquisición MOT incluso en el trabajo llamado DATA-77-only, que no recibía ningún paquete externo. Ahora MOT solo se adquiere cuando existe una entrada externa de Tatoeba o un paquete externo de entrenamiento, o cuando se establece explícitamente `DATA30_INCLUDE_MOT_TRAINING=true`.

Así, el entrenamiento externo con Tatoeba/Wikisource sigue incorporando MOT automáticamente; el smoke sin corpus externo no debe descargar los nueve archivos MOT. El informe mantiene los contadores MOT en cero/nulos cuando no se solicitó esta fuente, en vez de fingir que fue adquirida o entrenada.

Esta última separación está en la revisión `a5c29d5`; al cerrar este informe, las nuevas ejecuciones Actions para esa revisión todavía no habían finalizado.

## Validación ejecutada

La revisión `8274166` terminó satisfactoriamente en los flujos de integración:

| Validación | Resultado observado |
|---|---:|
| Compilación/type-check de carpeta 2 | Correcto |
| Auditoría de unión de corpus externos | Correcta |
| Compilación/type-check de carpeta 3 | Correcto |
| Pruebas de carpeta 2 | 1.455 pasaron; 0 fallaron |
| Pruebas de carpeta 3 | 3.060 pasaron; 0 fallaron |
| Integración real 2 → 3 | 19 pasaron; 0 fallaron |

La revisión de integración transversal `8274166` también terminó en éxito:
- suite de carpeta 1: 2.445 pasaron;
- prueba adicional del contrato de carpetas: 9 pasaron;
- suite de carpeta 2: 1.455 pasaron;
- suite de carpeta 3: 3.060 pasaron;
- integración entre áreas: 34 pasaron;
- cero fallos en esas suites.

Ejecuciones:
- [Integración Área 2–3, revisión 8274166](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48764778929)
- [Integración transversal, revisión 8274166](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48764778882)

## Estado del entrenamiento y límites de las conclusiones

En la ejecución externa anterior, la adquisición de Tatoeba CC0 y de las obras Wikisource con derechos revisados había pasado los pasos de adquisición, preparación, manifiesto train-only y controles de privacidad. Sin embargo, el paso de entrenamiento seguía en ejecución al momento de la inspección. No se contabiliza esa adquisición como ejemplos ya consumidos por el optimizador.

El smoke autoregresivo también seguía entrenando, sin reporte final descargable. La revisión `a5c29d5` disparó nuevas ejecuciones para validar la separación entre smoke y corpus externos. Por tanto, este cambio **no afirma una mejora de pérdida, bits por byte, perplejidad ni calidad de generación**. Esas afirmaciones requieren el reporte final y comparación sobre la misma partición independiente.

La cobertura de un corpus registrado, descargado o preparado no equivale a muestras de entrenamiento. Para cada candidato BPE, la nueva verificación exige evidencia explícita de las parejas fuente/idioma que llegaron al optimizador.

## Revisiones de código

- `25cbe10` — reparar el helper SHA-256 de MOT.
- `df31b4e` — añadir la prueba de regresión del hash MOT.
- `36e258b` — crear la comprobación de muestras por fuente e idioma.
- `7adebef` — añadir pruebas de conciliación de muestras.
- `8274166` — exigir la comprobación en BPE-MLP y BPE-Transformer.
- `a5c29d5` — evitar descargar MOT en un smoke sin corpus externos.

Todos los cambios de código de este ciclo y este informe están dentro de `2/`. No se modificaron los archivos de otras carpetas ni se publicaron textos fuente, manifiestos privados, hashes de documentos individuales o checkpoints.
