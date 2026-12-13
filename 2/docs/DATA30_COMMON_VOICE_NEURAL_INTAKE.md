# DATA-30 — Common Voice v27.0 en el entrenamiento neuronal

## Cambio

El importador de Common Voice ya preparaba texto CC0 y perfiles auxiliares, pero ese resultado no entraba en el alimentador del modelo autoregresivo de caracteres/subpalabras. Se añade un adaptador privado que transforma los registros preparados en documentos `train` y los incorpora al mismo conjunto usado por el tokenizador, BPE-MLP, Transformer y LM autoregresivo.

## Activación

La adquisición sigue siendo independiente. Para que el entrenador acepte los archivos, el staging debe quedar **fuera del repositorio** y conservar permisos privados. El importador permite fijar su raíz mediante `DATA30_COMMON_VOICE_PRIVATE_ROOT`. Ejemplo de adquisición (la credencial es necesaria únicamente para el endpoint autenticado de Mozilla Data Collective):

```bash
DATA30_COMMON_VOICE_PRIVATE_ROOT="$RUNNER_TEMP/data30-common-voice-private" \
MDC_API_KEY="$MDC_API_KEY" \
node 2/scripts/acquire-common-voice-v27-private-batch.mjs --tags nn-NO,nb-NO,he,ko,da,vi,hi --run-id batch-01
```

Una vez que el importador haya producido el JSONL y su recibo agregado en esa raíz, ejecutar el entrenador con ambas rutas:

```bash
DATA30_COMMON_VOICE_PREPARED="$RUNNER_TEMP/data30-common-voice-private/mozilla-common-voice/v27.0-batch-01/prepared-training.jsonl" \
DATA30_COMMON_VOICE_REPORT="$RUNNER_TEMP/data30-common-voice-private/mozilla-common-voice/v27.0-batch-01/preparation-report.json" \
COMPRENSION30_PRIVATE_ARTIFACT_DIR="/ruta/privada/de/artefactos" \
node 2/scripts/train-neural-character-language-model.mjs
```

Si se usa otro directorio privado, se deben pasar las rutas reales producidas por el importador. Las dos variables Common Voice son opcionales, pero deben suministrarse juntas. El entrenador no descarga Common Voice ni confía en el catálogo por sí solo.

## Controles en la frontera de entrenamiento

- Política de fuente: `mozilla-common-voice`, release exacto `v27.0`, texto CC0-1.0.
- Recibo obligatorio: importación train-only, manifiesto de licencias validado, cantidad de filas conciliada y manifiestos por locale.
- Cada fila vuelve a validar URL oficial del Mozilla Data Collective, licencia, ausencia de audio/metadatos de hablante, y SHA-256 del texto.
- Idioma base y etiqueta exacta deben existir en el catálogo 30/97; no se infieren variantes regionales.
- Se rechazan IDs duplicados y duplicados de texto dentro del locale.
- Antes de unirlo al feed, el entrenador elimina coincidencias exactas normalizadas con el train propio, suplementos y Tatoeba, y excluye cualquier coincidencia con calibración/test; el reporte distingue preparado, admitido, duplicados y solapamientos.
- Cada documento admitido se marca con `sourceId=mozilla-common-voice` y `split=train`; no se mezcla con calibración ni test.
- El reporte del entrenador registra documentos, idiomas, etiquetas, release y licencia; el control posterior exige que la fuente aporte muestras reales al modelo autoregresivo.

## Pruebas

```bash
node --test 2/tests/external-training-source-policy.test.mjs
```

La prueba está además dentro del descubrimiento normal de `npm --prefix 2 test` porque el ejecutor del proyecto recoge los archivos `*.test.mjs` bajo `2/tests`.

## Alcance y límites

La incorporación solo ocurre cuando se suministran un preparado privado y un recibo válidos. El cambio no convierte el catálogo de Common Voice en evidencia de adquisición, no declara cobertura 30/97 a partir de un subconjunto de locales y no usa Common Voice como evaluación independiente. La evaluación del modelo continúa usando las particiones de validación y test ya separadas del corpus propio. El adaptador y el entrenador no requieren claves ni secretos si el preparado y el recibo ya existen. **La adquisición masiva de Common Voice v27.0 actualmente sí exige `MDC_API_KEY`** en el importador upstream; por tanto, Common Voice no forma parte del camino básico sin secretos y no debe declararse como adquirido hasta completar ese paso. Tatoeba CC0 mantiene un flujo independiente sin esa credencial.
