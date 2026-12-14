# DATA-30: activación de evaluación externa v1.5 en pull requests — 2026-12-13

## Cambio implementado

Se actualizó `.github/workflows/comprension30-external-narrative-training.yml` en la rama `data30/external-dose-capped-v1-4` para que la ejecución de entrenamiento real también se active en PR cuando cambian componentes críticos de DATA-30:

- entrenador autoregresivo y modelo de caracteres;
- importador IndicCorpV2 CC0 y modo de activación;
- política de candidatos y política de admisión externa;
- pruebas del modelo e importador;
- adaptadores y motor narrativo existentes.

El cambio evita que una modificación del sampler o de los límites de datos externos llegue a main sin que el workflow de adquisición/entrenamiento sea activado por los cambios de código correspondientes.

## Nuevas comprobaciones obligatorias

El paso de verificación del entrenamiento ahora exige:
- IndicCorpV2 con licencia CC0-1.0 y cuatro idiomas admitidos: bn, hi, ta y ur;
- al menos 128 documentos admitidos por cada uno de esos idiomas;
- consumo efectivo de muestras IndicCorpV2 por el modelo de caracteres en los cuatro idiomas;
- presencia del candidato `family-balanced-external-feed-external-ceiling-v1.5`;
- `maxLicensedExternalSamplesPerLanguage = 64`;
- consumo real tanto de Tatoeba CC0 como de IndicCorpV2 por el candidato v1.5;
- métricas de calibración en las 97 variantes para ese candidato;
- evaluación held-out 30/97, cobertura, privacidad y límites de no-producción ya exigidos por el workflow.

Si cualquiera de estas condiciones falla, la ejecución falla cerrada y no se publica el resultado como evaluación válida.

## Ejecución disparada

El commit `588c83eadef1c9628830042161f9c43b970daa87` activó automáticamente el workflow:

- Run: [49093612714 — COMPRENSIÓN-30 Wikisource rights gate and neural training](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49093612714)
- Estado al documentar: en progreso, job creado; todavía no hay resultado de adquisición, entrenamiento o evaluación.
- También se activaron los workflows de integración de áreas 2→3, transversal y smoke DATA-30. El smoke separado sigue siendo DATA-77-only y no sustituye la ejecución con fuentes externas.

## Criterio de interpretación

La presencia de este workflow en ejecución no prueba adquisición ni aprendizaje. Solo si el run termina y su reporte demuestra documentos y muestras realmente consumidos, integridad de fuentes, licencia, train-only, calibración 30/97 y held-out se podrá valorar v1.5. La comparación debe conservar los mismos datos, arquitectura, seed y calendario, y reportar retrocesos por variante. No se declara mejora anticipadamente.

## Alcance

Los cambios de código de esta tanda se limitan a `.github/workflows/comprension30-external-narrative-training.yml` y a este informe bajo `2/`. No se modificaron carpetas 1 ni 3.
