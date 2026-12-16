# DATA-30 — corte de aceleración y continuidad verificable (2026-12-16)

## Alcance

Revisión ejecutada sobre `jmpixelapp-jpg/desarrollo`, rama `main`, exclusivamente dentro de `2/`. No se modificaron `1/`, `3/` ni archivos de configuración raíz.

## Estado comprobado en el repositorio

- El motor standalone `scripts/train-data30-neural-motor.mjs` carga 1.940 escritos originales del proyecto, valida su registro contra el catálogo exacto y construye particiones estratificadas train/validation/test con cobertura de 30 idiomas y 97 tags.
- El mismo conjunto de tokens codificados se reutiliza entre MLP, Transformer y evaluación agrupada, evitando volver a tokenizar cada split.
- El entrenador conserva checkpoints por época y pesos/tokenizador en un directorio privado fuera del repositorio.
- El Transformer incorpora clipping de gradiente global, rechazo de gradientes no finitos y telemetría persistida por época.
- Existen puertas de admisión train-only con hashes y procedencia para IndicCorpV2 CC0 y Tatoeba CC0. El código exige recibos verificables y no infiere variantes regionales.
- El comparador `scripts/compare-data30-neural-runs.mjs` exige la misma huella SHA-256 del conjunto retenido, la misma arquitectura y métricas completas por 30 idiomas y 97 variantes antes de aceptar una comparación pareada.

## Última referencia de entrenamiento documentada

El informe `DATA30_NEURAL_MOTOR_CI_TRAINING_2026-12-16.md` registra una ejecución completa del motor en CI:

| Métrica | Resultado |
|---|---:|
| Corpus original | 1.940 documentos |
| Train / validation / test | 1.164 / 194 / 582 |
| Cobertura retenida | 30 idiomas / 97 variantes |
| Muestras MLP | 1.920 |
| Muestras Transformer | 1.920 |
| Bits por byte retenidos | 5,5600068632 |
| Perplejidad retenida | 262,6345119762 |
| Suite de Área 2 | 1.616 aprobadas / 0 fallidas |

La ejecución usó únicamente el corpus original del proyecto. No consumió IndicCorpV2 ni Tatoeba. Los checkpoints de ese job fueron temporales y se eliminaron al terminar CI.

## Cambios técnicos recientes que requieren medición, no suposición

1. El clipping global ahora registra norma media/máxima y pasos recortados, incluso después de reanudar checkpoints compatibles.
2. IndicCorpV2 5K (CC0) puede habilitarse con `DATA30_INCLUDE_INDICCORP_V2=true`.
3. Tatoeba CC0 puede habilitarse con `DATA30_INCLUDE_TATOEBA_CC0=true` y una fecha exacta de adquisición en `DATA30_TATOEBA_CC0_VERSION`.
4. Ambas fuentes externas permanecen desactivadas por defecto. Su presencia en el código o en staging no se cuenta como aprendizaje: el recibo debe confirmar documentos admitidos y muestras realmente consumidas por MLP y Transformer.

## Siguiente tanda ejecutable

En un runner con Node 22, dependencias instaladas y espacio temporal privado suficiente:

1. Ejecutar el entrenamiento baseline con `DATA30_NEURAL_ARTIFACT_DIR` apuntando fuera del repositorio.
2. Preparar y verificar Tatoeba CC0 con una recuperación oficial nueva; preparar IndicCorpV2 CC0 con el manifiesto fijado.
3. Ejecutar el motor con las fuentes externas habilitadas, manteniendo intactos los splits propios de validación y test.
4. Conservar ambos recibos privados y comparar mediante `npm --prefix 2 run compare:data30-neural-runs -- <baseline-report> <candidate-report>`.
5. Revisar las 30 métricas lingüísticas y 97 métricas de variante; no aceptar una mejora global si aparecen regresiones graves en grupos de baja cobertura.
6. Ejecutar la ablación de contexto 4/8 con idénticos datos, particiones, semilla y presupuesto antes de cambiar el valor predeterminado.

## Bloqueo operativo explícito

Esta revisión del repositorio no ejecuta procesos Node ni descarga los datasets en el entorno de GitHub. Por tanto, este corte no añade muestras entrenadas, no produce un checkpoint nuevo y no declara una mejora de bits/byte. El siguiente avance medible requiere ejecutar el pipeline en el runner autorizado y conservar su recibo; no se deben sustituir esos resultados por fixtures sintéticos o por conteos de adquisición.

## Criterio de finalización DATA-30

DATA-30 no está terminado por el mero hecho de tener cobertura nominal de etiquetas o un motor entrenable. La aceptación requiere: corpus y procedencia auditables; preparación y deduplicación; incorporación efectiva de fuentes autorizadas; checkpoints recuperables; comparación pareada sobre el mismo holdout; resultados por 30 idiomas y 97 variantes; y evidencia de generación evaluada sin presentar un smoke técnico como comprensión general.

## Verificación adicional de la rama principal

Después de registrar este corte, se consultó el HEAD de `main`:

- Commit: `c1882b64e5367ad080ca517b5fe9b8b84c4f9310`.
- Workflow [Area 2-3 narrative integration #49828374127](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49828374127): `success`; job `Verify Folder 2 producers and Folder 3 consumers`.
- Workflow [Cross-area contract integration #49828374268](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49828374268): `success`; job `Build areas 1-2-3 and verify shared contracts`.

Estos resultados validan el estado de código de ese HEAD en CI. No sustituyen la ejecución externa del entrenamiento IndicCorpV2/Tatoeba ni una comparación pareada nueva; tampoco significan que se hayan ejecutado los pasos opcionales que aparezcan como omitidos en esos workflows.
