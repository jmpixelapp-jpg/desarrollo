# DATA-184 — ejecución reproducible de adquisición CC0 y entrenamiento neuronal

**Estado:** implementación preparada; ejecución real pendiente de correr en un runner con Node.js 22.13+ y dependencias del proyecto instaladas.

## Objetivo

Conectar la fuente externa autorizada Tatoeba CC0 al entrenador neuronal autoregresivo existente, sin secretos, sin introducir datos externos en el corpus original DATA-30 y sin publicar textos fuente.

## Fuente y derechos

- Fuente oficial: https://downloads.tatoeba.org/exports/sentences_CC0.csv
- Registro de autorización: `data/external-training-sources/registry.json`, fuente `tatoeba-cc0`.
- Licencia admitida: CC0-1.0.
- Snapshot fijado por el entrenador: `2026-12-08`.
- Uso: entrenamiento auxiliar; nunca se etiqueta como autoría propia, cobertura original ni gold.
- El importador valida HTTPS, host oficial, UTF-8, límite de tamaño, SHA-256, licencia y mapeo lingüístico. El entrenador vuelve a validar el recibo, el hash y el número de registros antes de usar el corpus.

## Ejecución

Desde la raíz del repositorio:

```bash
npm --prefix 2 run train:data30:external-cc0 -- --run-id local-cc0-01
```

Para inspeccionar los comandos y rutas sin descargar ni entrenar:

```bash
npm --prefix 2 run train:data30:external-cc0 -- --plan
```

No requiere `MDC_API_KEY`, token de Hugging Face ni otro secreto. Common Voice autenticado no es requisito de este flujo.

## Seguridad y reproducibilidad

- El corpus preparado y el recibo permanecen en un directorio privado del sistema temporal, fuera del repositorio. Se puede cambiar mediante `AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT`.
- Los checkpoints y reportes neuronales se guardan fuera del repositorio, bajo `DATA30_PRIVATE_ARTIFACT_ROOT` o el directorio temporal del sistema. El orquestador rechaza rutas privadas dentro del checkout porque el entrenador valida esa separación.
- Si el export oficial ya no coincide con el snapshot esperado por el entrenador, la ejecución falla cerrada; no actualiza automáticamente el pin ni acepta una versión distinta.\n- Si solo existe el JSONL preparado o solo el recibo agregado, el orquestador detiene la ejecución y exige aislar/eliminar manualmente el directorio parcial; nunca mezcla ni sobrescribe una adquisición incompleta.
- La adquisición omite el perfil n-grama auxiliar para reservar cómputo al entrenador neuronal.
- El entrenador mantiene separados entrenamiento, calibración y test de DATA-77; los datos externos solo entran como entrenamiento.
- El modelo experimental no se declara productivo ni competente por el mero hecho de terminar el proceso.

## Límites actuales

Tatoeba aporta principalmente frases y no sustituye obras largas ni evidencia de las 97 variantes regionales. El pipeline informa los idiomas efectivamente presentes; no infiere variantes regionales desde una etiqueta de idioma base. La comparación de calidad debe seguir usando los 30 idiomas y 97 tags del conjunto de evaluación independiente.

## Validación

La prueba unitaria verifica el plan de ejecución, el pin de dataset, la separación de rutas privadas, la conexión de variables de entorno y el rechazo de estados parciales del corpus. La ejecución integral debe producir un informe con estado de entrenamiento, fuentes usadas, cobertura, pérdida, perplejidad, precisión, bits por byte y resultados por idioma/tag.
