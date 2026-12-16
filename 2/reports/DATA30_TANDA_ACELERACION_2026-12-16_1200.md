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


## Auditoría de trabajo paralelo nativo — actualización de esta tanda

Se localizó el PR [#904 — route Wikisource into the native Area 2 subword optimizer](https://github.com/jmpixelapp-jpg/desarrollo/pull/904), cuyo diff está confinado a `2/`. Es una integración relevante para DATA-30 y se deja intacta para no sobrescribir trabajo colaborativo.

Evidencia de su head `918d06d8e313c6433581dd256663fa27db5d5e99`:

- [Area 2-3 narrative integration #49838001813](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49838001813): `success`; el job de verificación Folder 2 producers / Folder 3 consumers terminó correctamente.
- [Cross-area contract integration #49838001692](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49838001692): `success`.
- El test de integración nativo incluido en el PR usa feeds deterministas y prueba que MLP y Transformer consuman Tatoeba/Wikisource, que los recibos desglosen fuente/locale y que el holdout propio permanezca separado. Esto valida el cableado del optimizador, no una descarga o entrenamiento con corpus público real.
- La auditoría del manifiesto real encuentra 50 páginas / 39 obras en 30 idiomas base; 20 idiomas tienen menos de dos páginas, 22 menos de dos obras; 49 páginas no tienen estado de calidad registrado y una está marcada como no corregida. El snapshot no cubre las 97 variantes.

### Bloqueo para integrar

El PR #904 declara que depende de [PR #875](https://github.com/jmpixelapp-jpg/desarrollo/pull/875), que sigue abierto y sin fusionar. Ambos muestran `mergeable=false`; no se forzó un merge ni se modificó la rama colaborativa. El PR #904 continúa abierto.

### No confundir workflows

La ejecución [DATA-30 autoregressive neural LM smoke #49838001510](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49838001510) sigue en curso en el registro consultado, pero su paso ejecuta el entrenador legacy de caracteres con DATA-77 y dependencias de Área 3. El propio workflow lo declara `train-and-evaluate-data77-only`. **No** es ejecución del entrenador BPE nativo DATA-30 y no se contabiliza como consumo de Tatoeba, Wikisource o IndicCorpV2.

La ejecución nativa real continúa pendiente del comando `npm run train:wikisource-native` desde `2/`, con feeds privados oficiales preparados, y de un recibo privado que muestre muestras efectivas por fuente en ambos optimizadores. No se publican textos, checkpoints ni identificadores privados.


## Reconciliación de estado GitHub — consulta posterior (16-12-2026)

Esta sección sustituye la fotografía anterior de mergeabilidad, que ya había quedado desactualizada:

- PR [#875](https://github.com/jmpixelapp-jpg/desarrollo/pull/875): sigue `open` y `merged=false`, pero GitHub informa ahora `mergeable=true`. Su head es la rama `data30/audit-native-training-boundary-20261215`.
- PR [#904](https://github.com/jmpixelapp-jpg/desarrollo/pull/904): sigue `open` y `merged=false`, y GitHub informa `mergeable=true`. Su descripción mantiene la dependencia de secuencia: integrar #875 antes de #904. No se ejecutó ningún merge.
- En el head exacto de #904 (`918d06d8e313c6433581dd256663fa27db5d5e99`), los workflows [Area 2-3 narrative integration #49838001813](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49838001813) y [Cross-area contract integration #49838001692](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49838001692) terminaron `completed/success`. El estado combinado de commit no ofrece checks adicionales (`total_count=0`); la evidencia concreta son esos dos workflows.
- La rama `main` consultada conserva el entrenador standalone de DATA-30 para IndicCorpV2/Tatoeba, pero el archivo `2/scripts/train-data30-native-wikisource-subword.mjs` no existe en `main` (404). La integración BPE nativa Wikisource/Tatoeba descrita en #904 todavía no está incorporada a la rama principal.
- El PR #904 añade pruebas de integración con fixtures deterministas para consumo multifuente, reanudación y trazabilidad por locale. Esas pruebas no equivalen a descarga oficial ni a entrenamiento con snapshots públicos reales.

### Estado de aprendizaje y adquisición

No se encontró en esta consulta un recibo privado de una ejecución real del nuevo trainer BPE con Tatoeba/Wikisource/IndicCorpV2. Por tanto, los valores de consumo externo real, épocas, checkpoints nuevos y mejora pareada siguen **sin medir**. La referencia previa de 1.920 muestras por optimizador continúa siendo el baseline documentado con corpus propio, no un resultado externo nuevo.

### Acción técnica segura

Se conserva intacta la rama colaborativa y no se fuerza la integración. La secuencia de integración sigue siendo #875 y luego #904, tras revisar la dependencia y la CI del head que se vaya a fusionar. La siguiente evidencia que cierra la brecha no es otro fixture: es una ejecución con exportaciones oficiales preparadas en almacenamiento privado y recibos MLP/Transformer con `samplesBySource` y `samplesByLocaleAndSource` no nulos, seguida de comparación contra el mismo fingerprint held-out.


## Corrección funcional del selector de snapshot Tatoeba — 16-12-2026

La revisión del entrenador standalone encontró que la expresión regular que validaba DATA30_TATOEBA_CC0_VERSION estaba sobre-escapada. El patrón buscaba una secuencia literal de barra invertida y letra `d`, en lugar de dígitos, por lo que podía bloquear una fecha válida antes de abrir el staging de Tatoeba.

Cambios publicados exclusivamente en `2/`:

- Commit `4ff44b1244c346724843ffcf0f9cbe5b217be8f9`: añade `validateData30TatoebaDatasetVersion`, que valida el formato YYYY-MM-DD y confirma que el día existe realmente en el calendario UTC; sustituye la comprobación defectuosa de la entrada CLI.
- Commit `124856b75ab063cf4f4552fe34bdcd08e10bbf2d`: añade pruebas de regresión para fecha válida, año bisiesto válido, día imposible, mes fuera de rango, formato no canónico y patrón literal mal formado.
- La consulta de Actions para el commit de pruebas encontró el workflow `Cross-area contract integration` #49842399714 creado para ese SHA, todavía `pending` y sin jobs publicados en la última lectura. No se declara la corrección validada por CI hasta que concluya.

La corrección desbloquea la validación del identificador de snapshot, pero no descarga Tatoeba ni inicia entrenamiento por sí sola. La adquisición real y el recibo de consumo de ambos optimizadores siguen siendo el siguiente criterio de evidencia.


## Resultado final de CI de la corrección Tatoeba — 16-12-2026

La última consulta confirmó que ambos workflows del commit `055059c77d23dbe5059cb7182df6151c4f49f6e7` terminaron correctamente:

- [Cross-area contract integration #49842504041](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49842504041): `completed / success`. Incluyó build independiente de `2/`, verificación de paquetes y muestras de los 30 idiomas, auditoría de 30 idiomas/97 variantes, suite de `2/` y contratos de integración.
- [Area 2-3 narrative integration #49842504128](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49842504128): `completed / success`. Incluyó build y suite de `2/`, auditoría del intake externo, control de calidad del corpus propio y pruebas de integración.

La regresión de fecha quedó integrada en CI y los dos workflows finalizaron en éxito. Esto valida código, pruebas y contratos; **no** demuestra una descarga nueva de Tatoeba ni consumo de sus sentencias por MLP/Transformer.

### Reconciliación de PRs tras la CI

En la consulta más reciente, PR #875 y PR #904 siguen abiertos y sin merge; GitHub informa `mergeable=true` para ambos. #875 continúa siendo el primer paso de la secuencia y #904 depende de él. No se ejecutó ningún merge ni se modificó ninguna rama colaborativa. Antes de integrar, revisar de nuevo los heads y sus checks, porque `mergeable` es un estado dinámico.
