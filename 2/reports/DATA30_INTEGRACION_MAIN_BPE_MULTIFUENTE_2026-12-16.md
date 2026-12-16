# DATA-30 — integración en main del intake Wikisource y entrenador BPE multifuente (2026-12-16)

## Resultado de integración

Se integraron en la rama `main`, respetando la secuencia de dependencia y sin alterar archivos fuera de `2/`:

1. [PR #875 — intake nativo Wikisource](https://github.com/jmpixelapp-jpg/desarrollo/pull/875), merge commit `73af65b70f4dc4bef1b0d1c3134635b9816e578e`.
2. [PR #904 — optimizador BPE nativo multifuente](https://github.com/jmpixelapp-jpg/desarrollo/pull/904), merge commit `5e641a4758ff359e969f8e8102615f16f1cf2b0e`.

HEAD de `main` verificado después de la integración: `5e641a4758ff359e969f8e8102615f16f1cf2b0e`.

La verificación remota confirmó que `2/scripts/train-data30-native-wikisource-subword.mjs` ya existe en `main`. La ruta queda disponible mediante `npm --prefix 2 run train:wikisource-native`.

## Qué queda integrado

- Intake Wikisource train-only con manifiesto, edición, página/revisión, licencia, evidencia de derechos, NFC, SHA-256, calidad y deduplicación.
- Preparación y validación separadas del entrenamiento.
- Runner nativo Área 2: tokenizador subword/BPE, MLP y Transformer propios, sin importar `3/dist` ni usar el puente textual de Área 3.
- Admisión opcional de Tatoeba CC0 e IndicCorpV2 CC0, además de Wikisource autorizado.
- Continuidad ante indisponibilidad de una fuente cuando otra fuente externa admitida permanece disponible; falla explícitamente si no queda ninguna.
- Recibos de muestras realmente consumidas por optimizador, fuente y locale.
- Holdout basado únicamente en el split propio DATA-30; datos externos quedan en train.
- Checkpoints privados por época, validación de fingerprint/configuración/tokenizador y reanudación tras interrupciones.
- Descubrimiento de Tatoeba limitado al snapshot del día UTC actual, salvo ruta exacta explícita.

## Validación disponible

En los heads revisados antes de fusionar:

- PR #875: los workflows `Area 2-3 narrative integration` y `Cross-area contract integration` terminaron `success`.
- PR #904: [Area 2-3 narrative integration #49838001813](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49838001813) y [Cross-area contract integration #49838001692](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49838001692) terminaron `success`.
- Las pruebas añadidas ejercitan el runner BPE real con fixtures deterministas y demuestran consumo positivo por MLP y Transformer de Tatoeba + Wikisource simultáneamente, recibo persistido, recuperación de checkpoints y holdout propio 30/97.
- Estas pruebas son fixtures herméticos; no son adquisición pública ni entrenamiento con snapshots reales.

Después de los merges, se comprobó que `main` apunta al merge commit #904 y contiene el runner nativo. La consulta de Actions para el merge commit no devolvió workflows `push` nuevos en ese momento; por ello no se afirma una CI post-merge adicional.

## Ejecución real pendiente — puerta de aceptación

El siguiente comando ejecuta el pipeline integrado desde el directorio `2/`:

```bash
npm run train:wikisource-native
```

El proceso prepara Wikisource desde el manifiesto fijado, descubre Tatoeba preparado del día UTC si existe y consulta IndicCorpV2 CC0. Los artefactos/checkpoints se guardan fuera del repositorio. Se puede proporcionar una exportación exacta Tatoeba con `DATA30_TATOEBA_PREPARED`, y un directorio de artefactos privado con `DATA30_NATIVE_ARTIFACT_DIRECTORY`.

Para aceptar una ejecución real hay que conservar el recibo privado y verificar:
- MLP y Transformer con muestras positivas de cada fuente realmente admitida.
- `samplesByLocaleAndSource` por idioma/tag.
- Documentos preparados, admitidos, duplicados y excluidos por calidad.
- Versiones, licencias, hashes y pins de procedencia.
- Fingerprint held-out propio sin contaminación de datos externos.
- Checkpoints recuperables y evaluación por 30 idiomas/97 tags.

No se publicó ningún corpus privado, checkpoint ni texto fuente en Git.

## Estado honesto

**Integración del código nativo en main: completada.**  
**Pruebas de integración con fixtures: aprobadas en los heads de PR.**  
**Entrenamiento con corpus públicos reales usando el runner BPE: todavía no acreditado por recibo.**  
**Mejora pareada de bits/byte/perplejidad por idioma y variante: pendiente.**  
**Comprensión, fluidez y finalización DATA-30: no demostradas todavía.**

La siguiente tanda debe producir el primer recibo privado de entrenamiento BPE con fuentes reales y compararlo con el baseline bajo el mismo fingerprint held-out, sin utilizar el test para seleccionar hiperparámetros.
