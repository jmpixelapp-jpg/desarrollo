# DATA-30 — MASSIVE 1.1: métricas equilibradas y reentrenamiento (2026-12-11)

## Fuente y uso permitido

- Dataset: Amazon MASSIVE 1.1, release fijado `1.1`.
- Descarga oficial: `https://amazon-massive-nlu-dataset.s3.amazonaws.com/amazon-massive-dataset-1.1.tar.gz`.
- Licencia: CC BY 4.0. Atribución conservada: FitzGerald et al. (2023), *MASSIVE: A 1M-Example Multilingual Natural Language Understanding Dataset with 51 Typologically-Diverse Languages*, ACL 2023; Amazon.com Inc. or its affiliates.
- Uso limitado a clasificación auxiliar de intención y supervisión de escenarios/slots. No se convierte en corpus literario, gold narrativo ni corpus propio DATA-30.
- El flujo descarga sin claves API ni secretos, conserva los splits originales train/validation/test y elimina `worker_id` y `judgments`. Los textos quedan en staging privado efímero; el artefacto publica pesos y métricas, no enunciados.

## Cobertura real y límites

El manifiesto fijado contiene **479.109 registros**, con 333.906 train, 58.957 validation y 86.246 test, distribuidos entre **29 etiquetas regionales y 28 idiomas base**. Los 29 tags tienen registros reales; los idiomas checo (`cs`) y ucraniano (`uk`) no están en MASSIVE 1.1 y no se les inventa cobertura. El dataset tampoco cubre las 97 variantes del proyecto.

La ejecución real de referencia anterior es [GitHub Actions 48055246953](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48055246953), completada correctamente el 2026-12-08. Registró 333.906 ejemplos de entrenamiento, 58.957 de validación y 86.246 de test. Baseline retenido: accuracy 43,44 % y macro-F1 39,30 %; por locale, accuracy desde 37,49 % (`ar-SA`) hasta 52,08 % (`da-DK`). Es una cabeza experimental de intención, no una medición de comprensión narrativa.

## Corrección aplicada en esta iteración

El diagnóstico era que la selección de época y de corrección posterior se guiaba por macro-F1 global, que no garantiza que el mejor checkpoint sea el más equilibrado entre etiquetas regionales y lenguas base.

Se cambió el entrenador para:
1. Publicar precisión macro, recall macro, F1 macro y exactitud balanceada por cada locale y por cada idioma base.
2. Publicar precisión, recall y F1 por clase, con soporte real, en ambas agrupaciones.
3. Calcular `macroF1ByLocale` y `macroF1ByBaseLanguage`.
4. Seleccionar el checkpoint y la corrección posterior mediante el promedio con igual peso de esos dos macro-promedios. La cross-entropy de validación es el desempate.
5. Mantener el test fuera de la selección y del entrenamiento.

La exactitud balanceada equivale al recall macro entre las clases con soporte en ese grupo. Los grupos sin soporte no se promocionan como evidencia positiva. Las nuevas pruebas cubren la agregación de matrices, las métricas por clase y la igualdad entre recall macro y exactitud balanceada.

## Ejecución externa activada

El cambio de pruebas de Área 2 activó el workflow de descarga y entrenamiento público en la rama del PR:

- [MASSIVE 1.1, run 48710754729](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48710754729).
- SHA de código usado al iniciar el job: `14e8391215f5f9b51eb7e23ce212fb1ce8855f93`; el entrenador en el commit posterior quedó con el mismo blob SHA verificado.
- Estado observado: descarga, verificación de la fuente y preparación de los 29 locales terminaron en success; el job avanzó al entrenamiento neuronal real con el split train.
- Evaluación/test y publicación agregada aún pendientes en el último chequeo. No se atribuyen todavía nuevos valores de accuracy, macro-F1 o recall al cambio.

La ejecución paralela anterior de la misma solicitud fue cancelada por GitHub después de una actualización del PR; no se cuenta como resultado. El run 48710754729 es la ejecución que se sigue auditando.

## Límites y siguiente paso

- No se afirma cobertura 30/30 o 97/97 a partir de MASSIVE.
- No se entrena el LM narrativo con estas utterances de intención.
- No se afirma que el clasificador entienda personajes, eventos, referencias o causalidad.
- Este modelo no sustituye al Transformer ni al baseline generativo.
- Al completar el run, anexar cifras retenidas por los 29 locales y 28 idiomas base, comparar con el baseline 48055246953 y comprobar que el selector equilibrado no perjudica de forma importante los locales débiles.
- La siguiente ampliación de cobertura debe buscar fuentes autorizadas para `cs` y `uk`, y seguir priorizando las escrituras CJK con fallback alto.
