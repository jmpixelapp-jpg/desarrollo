# DATA-30 — ejecución reproducible del entrenamiento neuronal nativo (2026-12-16)

## Cambio

Se añade el workflow `.github/workflows/data30-native-subword-training.yml` para ejecutar el circuito DATA-30 nativo, separado del workflow de línea base DATA-77 y del entrenador de caracteres legado.

El workflow:

1. instala las dependencias de `2/` y ejecuta las pruebas de admisión, fallback y reanudación de checkpoints;
2. descarga una exportación oficial fresca de Tatoeba CC0 en un directorio temporal privado;
3. ejecuta `train-wikisource-native-multisource.mjs`, que adquiere Wikisource público fijado y prepara IndicCorpV2 con sus hashes/licencia verificados;
4. invoca los optimizadores nativos BPE MLP y Transformer;
5. verifica que ambos optimizadores consumieron muestras reales de IndicCorpV2, Tatoeba y Wikisource, que la cobertura consumida incluye los 30 idiomas y 97 locales, y que la evaluación held-out usa exclusivamente el test propio;
6. exige métricas finitas de bits-per-byte y perplejidad, y conserva explícitamente `humanGold=false`, `comprehensionProven=false` y `productionEligible=false`.

Los artefactos y checkpoints se escriben en `runner.temp`, fuera del repositorio. No se publican textos originales ni documentos de entrenamiento. No se requieren secretos ni claves de API.

## Por qué era necesario

El workflow anterior `area2-external-corpus-intake.yml` ejecuta `train-neural-character-language-model.mjs`, que pertenece al circuito de caracteres / DATA-77 y no prueba por sí mismo que los nuevos modelos BPE nativos de DATA-30 hayan consumido los feeds externos. El nuevo workflow cierra esa brecha de ejecución y medición sin desactivar ni reinterpretar la línea base anterior.

## Límites de la evidencia

La creación de este workflow no equivale a una ejecución satisfactoria. La adquisición, el entrenamiento, el consumo de fuentes y las métricas solo se consideran demostrados cuando una ejecución del workflow termina correctamente y su informe privado supera todas las comprobaciones. Una fuente externa ausente, vacía o no consumida hace fallar la verificación. La evaluación no demuestra comprensión humana ni aptitud de producción.

## Parámetros de ejecución

- `dataset_version`: etiqueta de recuperación Tatoeba CC0, predeterminada a `2026-12-12`.
- `target_epochs`: objetivo acumulado de 1 a 4 épocas; el almacén de checkpoints permite continuar una ejecución compatible sin reiniciar las épocas completadas.
- Los checkpoints son temporales por ejecución de GitHub Actions; la reanudación entre ejecuciones requiere conservar y restaurar el directorio privado de artefactos con un mecanismo seguro, no configurado por este workflow.

## Estado

Implementación del circuito automatizado añadida; ejecución de entrenamiento aún pendiente de CI. No se atribuye mejora de pérdida, bits-per-byte, perplejidad, calidad ni comprensión hasta disponer de un informe de ejecución válido.
