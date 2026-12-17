# DATA-30 — incorporación de corpus propio suplementario al entrenador BPE nativo (2026-12-17)

## Cambio implementado en 2/

El entrenador nativo `train-data30-native-wikisource-subword.mjs` incorpora ahora los 18 suplementos escritos originales que ya estaban inventariados en Área 2 y que hasta ahora se consumían en otro flujo de entrenamiento.

El nuevo módulo `scripts/data30-owned-training-supplements.mjs` aplica una lista explícita de fuentes, cantidades esperadas, tags exactos y particiones. Reutiliza el validador `owned-original-supplement-intake.mjs` para comprobar por registro:

- Identidad de dataset, documento y registro de origen.
- Idioma y variante exacta del catálogo 30/97.
- Procedencia de escritura original del proyecto, asistida por IA y no humana.
- Ausencia de texto de terceros, traducción compartida y clasificación gold.
- Unicidad de IDs y deduplicación por SHA-256 del texto NFC contra el corpus base y entre suplementos.

## Inventario fijado

Los 18 shards contienen **1.136 registros preparados**. La distribución declarada en los manifiestos es:

| Partición original | Registros |
|---|---:|
| development — elegibles para train | 1.065 |
| validation — excluidos del optimizador | 4 |
| test — excluidos del optimizador | 67 |
| **Total** | **1.136** |

La lista exacta de shards y sus conteos queda fijada en el módulo. El cargador falla si los archivos, cantidades o metadatos dejan de coincidir. Los registros duplicados se excluyen por hash normalizado y se contabilizan. Cada shard conserva además su tamaño en bytes y SHA-256 exacto del archivo; cada fila admitida lleva `sourceVersion: 1.0.0` y `sourceLicense: project-original-no-third-party`.

## Aislamiento de evaluación

Solo los registros `development` de estos suplementos se agregan al feed de entrenamiento. Los registros `validation` y `test` suplementarios no se promueven ni se incorporan al optimizador.

El conjunto held-out continúa siendo el split `test` del corpus propio base de 1.940 documentos. Por tanto, la huella de evaluación se calcula sobre los mismos documentos, IDs, tags y hashes que la versión anterior del entrenador; los datos suplementarios no se mezclan en la prueba retenida. Las fuentes públicas licenciadas siguen siendo train-only y tienen recibos separados.

## Entrenamiento y recuperación

MLP y Transformer BPE reciben el corpus propio base más los nuevos registros originales admitidos y las fuentes externas permitidas. La selección equilibrada del tokenizador y los recibos de consumo por idioma, tag, fuente y familia se mantienen activos.

Se versionaron los IDs de checkpoints de época con el sufijo `owned-supplements-v1`. Así, un checkpoint anterior entrenado sin estos suplementos no puede reanudarse por accidente como si su feed fuera idéntico. Los nuevos artefactos permanecen fuera del repositorio y con permisos privados.

El reporte distingue:
- registros suplementarios preparados;
- registros `development` realmente admitidos para train;
- validación y test suplementarios excluidos;
- duplicados excluidos;
- inventario por shard con tamaño en bytes y SHA-256 del archivo;
- total de corpus propio combinado;
- muestras que MLP y Transformer realmente consumieron, separadas por fuente/shard.

## Validación y límites

Se añade una prueba de integración que carga los 18 archivos reales, valida el inventario de 1.136 registros, comprueba la separación de particiones y confirma que el corpus propio combinado conserva 30 idiomas y 97 variantes antes de sumar fuentes externas.

**Este cambio de código no es por sí solo evidencia de un entrenamiento nuevo ni de una mejora en bits por byte.** La aceptación requiere que CI ejecute las pruebas nuevas y que un entrenamiento BPE real publique un recibo privado con muestras positivas de los suplementos para ambos optimizadores, el mismo fingerprint held-out que el baseline y métricas por 30/97. No se declara comprensión humana, fluidez nativa ni preparación de producción.
