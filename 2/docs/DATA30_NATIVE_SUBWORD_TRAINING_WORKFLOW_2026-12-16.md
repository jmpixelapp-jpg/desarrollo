# DATA-30 — workflow de entrenamiento neuronal nativo (2026-12-16)

## Cambio y corrección

Se preparó y revisó un workflow de entrenamiento BPE nativo, pero se retiró su archivo de configuración de GitHub Actions porque vive fuera de `2/` y el alcance autorizado de este trabajo es exclusivamente esa carpeta. El entrenador y sus validaciones permanecen dentro de `2/` y pueden ejecutarse mediante el comando documentado; la automatización de GitHub Actions requiere una autorización separada para modificar `.github/workflows/`.

La primera versión del workflow terminó sin crear trabajos. La revisión del circuito detectó dos errores concretos en su configuración:

- configuraba `DATA30_NATIVE_ARTIFACT_DIRECTORY`, pero el entrenador obtiene la salida privada desde `DATA30_INDICCORP_ARTIFACT_DIR`;
- exigía muestras de Wikisource aunque el workflow no adquiría ni proporcionaba un archivo preparado de Wikisource.

La configuración se corrigió para apuntar a la variable de salida que realmente consume el entrenador y para exigir una fuente que sí descarga y entrega al proceso: Tatoeba CC0. IndicCorpV2 se intenta como fuente adicional opcional; solo un fallo transitorio de disponibilidad puede omitirse cuando Tatoeba ya está disponible. Los errores de integridad, manifiesto, derechos, hash o calidad siguen siendo fatales.

## Circuito automatizado

1. instala dependencias de `2/` y ejecuta las pruebas de admisión, fallback y reanudación;
2. determina la fecha UTC de la ejecución y descarga el export oficial Tatoeba CC0;
3. exige que existan el JSONL preparado y el informe de adquisición en el directorio privado temporal;
4. pasa explícitamente `DATA30_TATOEBA_PREPARED` al entrenador nativo y configura `DATA30_INDICCORP_ARTIFACT_DIR` como salida privada;
5. ejecuta los optimizadores BPE MLP y Transformer;
6. comprueba que ambos consumieron muestras de Tatoeba y de la familia externa licenciada, cubren 30 idiomas y 97 variantes, y conservan evaluación held-out exclusiva del corpus propio;
7. exige métricas finitas de bits-per-byte y perplejidad, y mantiene `humanGold=false`, `comprehensionProven=false` y `productionEligible=false`.

La fuente Wikisource no se declara como adquirida por este workflow. Puede incorporarse al entrenador cuando se proporcione explícitamente su corpus preparado y manifiesto; no forma parte de la afirmación de ejecución de este job.

## Privacidad y derechos

Los textos y artefactos se escriben en directorios temporales privados del runner, fuera del repositorio. No se publican frases, documentos ni corpus. No se requieren secretos ni claves de API. La descarga Tatoeba se valida mediante el preparador y las políticas de fuente existentes.

## Límites de evidencia

La presencia del workflow o una ejecución iniciada no demuestra entrenamiento. Solo una ejecución completada correctamente, con informe privado que supera todas las comprobaciones, demuestra adquisición y consumo de Tatoeba por ambos optimizadores y evaluación independiente en el inventario disponible. La cobertura técnica de 30 idiomas y 97 variantes no equivale a comprensión humana ni certificación de calidad lingüística.

Los checkpoints se conservan en el directorio temporal privado de esa ejecución. La reanudación entre ejecuciones distintas requiere restaurar de forma segura el directorio privado compatible; este workflow no configura persistencia entre ejecuciones.

## Estado

El entrenador y los controles de ejecución están implementados dentro de `2/`; la definición de GitHub Actions no se conserva por el límite de alcance. La ejecución DATA-30 nativa sigue pendiente de validación. No se atribuye mejora de pérdida, bits-per-byte, perplejidad, calidad ni comprensión hasta disponer de un informe real.
