# Evaluación de admisión de CommonLingua-Train para DATA-30

**Fecha de revisión:** 2026-12-08  
**Estado:** fuente candidata evaluada; todavía no descargada, incorporada ni utilizada en entrenamiento de este repositorio.  
**Rama:** `research/commonlingua-intake-review-2026-12-08`  
**Alcance:** evaluación independiente de fuente; no modifica `2/`, código de entrenamiento ni ramas de colaboradores.

## 1. Resultado ejecutivo

CommonLingua-Train es una fuente de alta utilidad para reforzar **identificación de idioma (LID), clasificación de texto y detección de confusiones lingüísticas**. No debe tratarse como corpus suficiente para comprensión narrativa, relaciones semánticas, pragmática ni razonamiento.

La ficha consultada declara 2.755.443 registros, aproximadamente 1,2 GB, splits train/validation, texto UTF-8, etiqueta `lang` ISO 639-3 y metadatos por registro (`source`, `identifier`, `title`, `collection`, `license`, `open_type`, `creator`, `date`). El conjunto está publicado bajo licencia **per-source**: los derechos se determinan por fila y no por una licencia uniforme del dataset.

Fuentes:
- Dataset y ficha: https://huggingface.co/datasets/PleIAs/CommonLingua-Train
- Revisión de archivos fijada: https://huggingface.co/datasets/PleIAs/CommonLingua-Train/tree/25f26976e40462559dcdddc1ed4c2fe8919dbc74
- Modelo LID asociado (referencia técnica, no sustituto del corpus): https://huggingface.co/PleIAs/CommonLingua

## 2. Encaje funcional

| Componente | Uso admisible propuesto | No demuestra |
|---|---|---|
| DATA-30 adquisición | Fuente externa multilingüe para selección por idioma y licencia | Cobertura completa de los 30 idiomas o 97 variantes |
| Detector LID | Entrenamiento/evaluación de clasificación ISO 639-3 | Comprensión de significado |
| Enrutamiento lingüístico | Señal auxiliar para seleccionar perfil de idioma | Identificación infalible de dialectos o variantes regionales |
| COMPRENSIÓN-30 | Como metadato auxiliar o prueba de identificación | Comprensión narrativa, inferencia, pragmática o coherencia |
| Motor neuronal RUNTIME-30 | Solo experimento separado de clasificación LID si se diseña y evalúa esa tarea | Mejora del predictor de caracteres o comprensión general sin experimento controlado |

## 3. Hallazgos que requieren control

1. **Discrepancia de inventario:** la ficha describe el modelo CommonLingua como compatible con 334 idiomas, mientras la vista de datos muestra 351 valores distintos en la columna `lang`. No asumir equivalencia. Antes de integrar, extraer el inventario real de etiquetas de la revisión fijada y reconciliarlo con ISO 639-3.
2. **Licencia por registro:** no admitir filas por el mero hecho de estar dentro del dataset. Filtrar explícitamente `open_type` y `license` contra la política aprobada del proyecto. Mantener siempre `license`, `creator`, `identifier`, `source`, `collection` y `date` junto a cada ejemplo.
3. **Atribución:** CC-BY y CC-BY-SA requieren tratamiento de atribución y, cuando corresponda, obligaciones de compartir bajo la misma licencia. Los registros de OpenAlex heredan licencias de publicaciones individuales. No mezclar silenciosamente licencias incompatibles.
4. **Granularidad:** el dataset contiene párrafos; el entrenador del modelo asociado trunca el texto a 512 bytes. Este límite no debe heredarse automáticamente a otras tareas ni ocultar pérdida de contexto.
5. **Sesgo de dominio:** Wikipedia es la fuente principal; el conjunto incluye también fuentes científicas y colecciones adicionales. Medir por fuente y dominio para evitar que el resultado sea solo reconocimiento de estilo enciclopédico.
6. **Variantes:** ISO 639-3 identifica lenguas, no garantiza cobertura de las 97 variantes regionales objetivo. La variante debe quedar como `unknown/not-evaluated` salvo evidencia etiquetada independiente.

## 4. Plan técnico de admisión

### Etapa A — Inventario sin incorporar texto al repositorio
- Fijar la revisión exacta del dataset y registrar commit, nombres de archivos, tamaños y SHA-256.
- Leer esquema y valores únicos de `lang`, `license`, `open_type`, `source` y `collection`.
- Producir un manifiesto de conteos por idioma/licencia/fuente, sin volcar texto ni datos personales.
- Comparar las etiquetas ISO 639-3 con la lista oficial de 30 idiomas base y mantener tabla explícita de alias/códigos.

### Etapa B — Filtro de derechos
- Crear allowlist por combinación de fuente, tipo abierto y licencia; rechazar filas sin licencia identificable.
- Mantener metadatos de atribución por ejemplo y un registro de exclusiones con motivo.
- No redistribuir derivados que no puedan cumplir las obligaciones de la licencia original.
- Separar material de entrenamiento, validación y prueba por documento/origen para evitar fuga entre splits.

### Etapa C — Piloto controlado
- Empezar con una muestra estratificada pequeña de las etiquetas que coincidan con los 30 idiomas objetivo.
- Validar UTF-8, idioma, duplicados, texto vacío, contaminación entre idiomas y distribución por fuente.
- Comparar baseline actual frente a modelo LID separado; medir macro-F1, precisión/recall por idioma, matriz de confusión y calibración.
- Incluir casos difíciles de lenguas cercanas y escrituras compartidas; publicar resultados por idioma, no solo promedio.
- No entrenar el motor de comprensión narrativa con este conjunto como si fueran ejemplos semánticos.

### Etapa D — Ampliación
- Solo ampliar a los registros y licencias aprobados tras superar el piloto.
- Mantener train/validation/test por obra o documento de origen.
- Generar manifiesto reproducible con revisión, hashes, filtros, conteos, semillas, versión de código y métricas.
- Eliminar textos temporales del workspace al completar la ejecución; no guardar texto crudo en logs ni artefactos públicos.

## 5. Criterios de aceptación

- [ ] Revisión exacta del dataset fijada y verificada.
- [ ] Inventario de etiquetas reconciliado (334 frente a 351 valores observados).
- [ ] Correspondencia demostrada para cada idioma base objetivo; no inferir variantes.
- [ ] Cada fila admitida tiene licencia y atribución trazables.
- [ ] Split por documento/origen sin fuga.
- [ ] Piloto reproducible y métricas por idioma publicadas.
- [ ] Datos reales separados de fixtures sintéticos.
- [ ] No se declara comprensión narrativa ni cobertura de 97 variantes a partir de LID.

## 6. Próximos pasos

1. Ejecutar inventario remoto/streaming de metadatos de la revisión fijada, sin descargar ni persistir el corpus completo.
2. Construir la matriz de intersección de etiquetas con los 30 idiomas DATA-30.
3. Preparar un pequeño paquete piloto de filas con licencia permitida y manifiesto de atribución.
4. Ejecutar evaluación LID aislada y comparar con baseline.
5. Tras la admisión, integrar el adaptador en la rama autorizada de Área 2 y documentar el entrenamiento real.

## 7. Límite de custodia

Este documento se ha añadido fuera de `2/` para no interferir con el bloqueo de custodia registrado para esa carpeta. No modifica archivos protegidos, no fusiona PRs de otros colaboradores y no inicia un entrenamiento con datos que aún no han pasado la admisión por fila.


## 8. Verificación paralela de RUNTIME-30 — 2026-12-08

Se inspeccionaron los jobs y logs de las ejecuciones reales existentes, sin lanzar un entrenamiento duplicado:

- Run `47959029025`: job de entrenamiento cancelado durante la etapa de adquisición/reanudación; la limpieza del directorio temporal terminó correctamente.
- Run `47959191464`: job completado con `success`; adquisición, entrenamiento y limpieza finalizaron correctamente.
- El log confirma `neuralModelTrained: true`, `neuralLanguagesTrained: 30`, `neuralTrainingExamples: 1247148`, `neuralNewSourceCount: 144`, `neuralHoldoutMeanNegativeLogLikelihood: 3.5936809515946475` y 30 idiomas evaluados.
- `variantTrainingStatus` permanece explícitamente en `not-trained-separately`; los documentos se asignan a los 30 perfiles base.
- El checkpoint temporal neuronal informa 2.152.936 bytes. El bundle temporal informa 45.853.489 bytes y SHA-256 `ab13b89281340d7b3f61669ad97dd219058f45b8d1ab41096a88d88db0f901cd`.
- La consulta de artefactos del run devolvió una lista vacía. Por ello, el entrenamiento se completó, pero no se conserva un artefacto recuperable desde ese run. La persistencia cifrada sigue siendo un requisito operativo separado.
- El entrenamiento observado es un predictor de siguiente punto Unicode/carácter; estas métricas no prueban comprensión narrativa o razonamiento semántico.

**Acción para evitar trabajo repetido:** no volver a ejecutar el mismo entrenamiento de 144 fuentes solo para recrear métricas. La siguiente ejecución debe priorizar persistencia cifrada y reanudación verificable, con hashes y prueba de restauración, antes de ampliar el corpus.


### Métricas adicionales extraídas del log del job 147116865478

- Evento de inicio: 30 idiomas, 1.728 documentos de entrenamiento, 12 secuencias contiguas por idioma y ventana contextual de 8 puntos de código.
- Muestreo neuronal: 144 fuentes, 1.248.866 puntos de código utilizados, política equilibrada por fuente y límites de bloques preservados.
- Entrenamiento: 1.247.148 ejemplos, 2 épocas, pérdida final 3,4786407450150145.
- Holdout: 415.766 ejemplos, NLL 3,5936809515946475.
- Cobertura del vocabulario en holdout: 415.694 de 416.342 puntos de código (99,844%); cobertura de puntos distintos: 6.572 de 7.058 (93,114%).
- Tamaño de vocabulario: 6.125 de un límite de 8.192.
- El log indica explícitamente `independentGoldValidation: false`. La cobertura de caracteres y el NLL son métricas predictivas, no validación independiente de comprensión.
- El workflow ejecutó entrenamiento desde cero (`neuralTrainingMode: initial-training`). El log muestra `CONFIGURED=0` para el almacenamiento privado: no se restauró ni guardó checkpoint remoto.

**Lectura técnica:** el entrenamiento de 144 fuentes es real y reproducible a nivel de ejecución, pero aún no existe ciclo de continuidad de pesos. Antes de incrementar el tamaño del corpus o repetir el entrenamiento completo, deben configurarse los tres secretos de almacenamiento privado, ejecutar pull/train/push y comprobar restauración del bundle en una ejecución posterior.


## 9. Nuevas fuentes públicas candidatas examinadas — 2026-12-08

La búsqueda amplió el inventario más allá de CommonLingua. Estos recursos NO se incorporan todavía a la allowlist RUNTIME-30: se documentan como candidatos para admisión técnica, hash y prueba de calidad antes de cualquier entrenamiento.

### Japanese-PD — candidato de alta prioridad para japonés

- Dataset: https://huggingface.co/datasets/PleIAs/Japanese-PD
- La ficha declara 1.376.358 filas y 57,2 GB; su descripción declara 1.410 títulos y 21.072.188 palabras.
- La política publicada indica obras cuyo autor falleció hace más de 70 años y, para limitar la verificación de derechos, títulos publicados antes de 1884; la colección declara dominio público en todas las regiones.
- La muestra de Data Studio muestra campos de identificador, colección, licencia, fecha, título, creador, idioma, conteos y texto; la muestra indica `Public Domain` y `Japanese`.
- Un archivo de ejemplo localizado: `japan_pd_029.parquet`, 571 MB, SHA-256 publicado `948b94fd631983b544ab8251f9f925d583a2b561747580d9e6a0baddb49c671c`, Xet hash `3511f43d94af30498f2914c721847aff6b030902e02394e041c3774e6b655afe`. La muestra es evidencia de integridad para ese archivo, no admisión de todo el dataset.
- Calidad pendiente: la propia ficha advierte que el texto fue transcrito automáticamente por OCR y puede contener errores, encabezados, paginación y estructuras mal formateadas. Se requiere medir ruido OCR, duplicados, segmentación, idioma y distribución por obra antes de usarlo.
- Decisión: candidato para piloto de japonés en un adaptador Parquet con lectura por lotes; no descargar los 57,2 GB completos. Fijar commit, archivo exacto, licencia, SHA-256 y partición antes de procesar.

### Arabic-PD — candidato para árabe, requiere auditoría reforzada

- Dataset: https://huggingface.co/datasets/PleIAs/Arabic-PD
- Vista de dataset: 221.442 filas, 11,2 GB; los registros visibles contienen `license=Public Domain`, `language=Arabic`, identificadores a Internet Archive, títulos, autores, fechas y texto.
- La vista muestra dos colecciones, pero no encontramos una ficha de dataset con explicación completa de los criterios de derechos. La etiqueta `Public Domain` por fila es evidencia inicial, no prueba suficiente por sí sola.
- Decisión: no admitir aún. Exigir ficha/licencia y metodología de selección, revisión de la situación de derechos por obra/territorio, identificadores de origen, hashes de archivos y muestra manual de OCR/calidad. Filtrar cualquier fila con licencia ausente o distinta de la allowlist.

### Common Corpus — reserva para expansión por metadatos

- Dataset: https://huggingface.co/datasets/PleIAs/common_corpus
- La ficha pública declara 2,27 billones de tokens y metadatos documentales que incluyen identificador, colección, tipo de apertura, licencia, fecha, título, creador, idioma y texto. El README indica que puede filtrarse por dominio público o subconjuntos de licencias libres.
- No se debe tratar el conjunto completo como una única licencia ni descargarlo íntegro (la ficha actual muestra tamaño total de varios TB). El uso requiere lectura por particiones, filtrado de metadatos antes del texto y admisión individual por documento.
- Priorizar OpenCulture y solo documentos con evidencia inequívoca de dominio público/CC0; no mezclar automáticamente OpenScience/OpenWeb/OpenGovernment ni licencias con condiciones diferentes.

### Acciones de ingeniería necesarias antes de entrenar estos candidatos

1. Crear un adaptador Parquet en streaming/lotes con límite de bytes, filas y memoria; no cargar tablas completas.
2. Validar campos requeridos, licencias, idioma, identificador y procedencia por registro; bloquear valores nulos/desconocidos.
3. Fijar revisión de dataset, ruta de archivo, SHA-256 y metadatos de origen en un manifiesto versionado.
4. Deduplicar por identificador y hash de texto en memoria; separar train/validation/holdout por obra, nunca por fragmento aleatorio.
5. Medir OCR/ruido, cobertura de caracteres, distribución por obra y contaminación entre splits.
6. Integrar únicamente después de pasar pruebas de licencia e integridad. No convertir una etiqueta de idioma en una etiqueta semántica ni entrenar comprensión con LID.

**Fuentes de referencia consultadas:** fichas oficiales de Hugging Face para [Japanese-PD](https://huggingface.co/datasets/PleIAs/Japanese-PD), [archivo japonés de muestra](https://huggingface.co/datasets/PleIAs/Japanese-PD/blob/main/japan_pd_029.parquet), [Arabic-PD](https://huggingface.co/datasets/PleIAs/Arabic-PD) y [Common Corpus](https://huggingface.co/datasets/PleIAs/common_corpus). Los recuentos son los mostrados por las fichas al momento de la consulta y pueden cambiar.


## 10. Verificación directa adicional de Japanese-PD — 2026-12-08

Se abrió la ficha oficial del dataset y se verificó directamente su sección descriptiva y la vista de datos:

- La vista declara 1.376.358 filas; el esquema expone `identifier`, `collection`, `open_type`, `curator`, `license`, `date`, `title`, `creator`, `language`, `language_type`, `word_count`, `token_count`, `text` y `bucket`.
- Los registros de muestra visibles indican `collection=Open Culture`, `license=Public Domain`, `language=Japanese`, y procedencia identificable de la National Diet Library of Japan.
- La ficha afirma 1.410 títulos y 21.072.188 palabras; su método de curación indica obras de autores fallecidos hace más de 70 años y, para limitar la revisión de derechos, títulos publicados antes de 1884.
- La ficha afirma que la colección completa es de dominio público en todas las regiones y que puede utilizarse para entrenamiento y republicación.
- La ficha reconoce expresamente OCR automático, errores de transcripción, encabezados, paginación y estructuras tabulares/multicolumna mal formadas.

**Decisión actualizada:** la documentación de derechos del conjunto es suficientemente explícita para avanzar a una admisión técnica controlada de Japanese-PD, condicionada a fijar el commit completo del dataset y el SHA-256 del archivo elegido, validar los metadatos de cada fila y ejecutar controles de calidad. No se autoriza inferir que un archivo parcial representa todos los títulos ni se incorpora todavía a la allowlist de entrenamiento.

**Archivo de piloto visible:** `japan_pd_029.parquet`, 571 MB, SHA-256 `948b94fd631983b544ab8251f9f925d583a2b561747580d9e6a0baddb49c671c`. La ficha de archivo muestra el puntero Xet `3511f43d94af30498f2914c721847aff6b030902e02394e041c3774e6b655afe`. La revisión visible del repositorio se muestra abreviada como `5e660ae`; antes de descargar/entrenar se debe resolver y registrar el commit SHA completo.

**Criterios de admisión del piloto:** exigir en cada fila idioma Japanese, licencia Public Domain, identificador no vacío, texto no vacío, fecha compatible con el corte de 1884, y procedencia/obra rastreable. Rechazar filas fuera de esos criterios. Segregar por obra original (no por fragmento), preservar hashes y métricas de OCR, eliminar duplicados, y limitar el texto transitorio a memoria/workspace privado borrado al terminar. Un control automático de metadatos no reemplaza la verificación de derechos ni la evaluación de calidad del texto.

Fuentes oficiales consultadas:
- Ficha y README: https://huggingface.co/datasets/PleIAs/Japanese-PD
- Vista de archivo: https://huggingface.co/datasets/PleIAs/Japanese-PD/blob/main/japan_pd_029.parquet
- Búsqueda del dataset y archivos: https://huggingface.co/datasets/PleIAs/Japanese-PD/tree/main


## 11. Adaptador Japanese-PD: corrección CI verificada — 2026-12-08

La PR #512 (`DATA-30: add streaming Japanese-PD Parquet admission adapter`) recibió una corrección después de que su primer workflow fallara al importar `scripts.audit_japanese_pd_parquet` durante `unittest discover`. El problema era que el runner ejecutaba desde la raíz del repositorio y no tenía `1/` en `sys.path`.

- Corrección: añadir explícitamente `Path(__file__).resolve().parents[1]` al inicio de `1/tests/test_japanese_pd_parquet.py`.
- Commit correctivo: `f9ee798e42a31bb8e8aeeafeefe402079176251c`.
- Workflow `DATA-30 Japanese-PD adapter tests`, run `47967237218`, job `parquet-adapter`: **completed / success**.
- Instalación fijada `pyarrow==23.0.1`: correcta.
- Pruebas sintéticas del adaptador: correctas; cubren filtros de idioma/licencia, agrupación de fragmentos por obra, hash incorrecto y rechazo de revisión abreviada.
- La PR #512 permanece abierta y en draft. El CI valida el código y fixtures sintéticos, no valida el corpus real.

**Límite operativo sin cambios:** no se descargó `japan_pd_029.parquet`, no se incorporó Japanese-PD a la allowlist y no se ejecutó entrenamiento con ese corpus. Sigue pendiente obtener el SHA completo de la revisión Hugging Face, descargar solo el shard aprobado, verificar SHA-256 real y calidad OCR/duplicados/procedencia por obra, y conectar el texto validado al pipeline de entrenamiento privado.


## 12. QA integral y entrenamiento real RUNTIME-30 — 2026-12-08

Se verificó el workflow 47967237220 asociado al trabajo de Área 1. Todos los jobs terminaron en éxito:

- Node.js 26 y conformidad Unicode en Ubuntu (147144151844), macOS (147144152316) y Windows (147144152519).
- QA ampliado (147144152319): compilación y suite completa correctas; 2.445 pruebas pasaron, 0 fallaron.
- Auditoría de paquetes: 30/30 paquetes base registrados y alcance del manifiesto completo. Para 97 variantes y 14 familias se requieren 1.358 pares familia-variante; 90 están declarados y con integridad verificada, 1.268 faltan/no están verificados y 0 están aprobados por revisión. Los 30 paquetes siguen en estado PARTIAL, readyOffline=0, gateGData30=BLOCKED.
- Muestras originales del proyecto: 90 muestras (3 por idioma: prosa descriptiva, micro-narrativa y diálogo de dos turnos), pero allNativeReviewsPending=true y empiricalCorpusCount=0. No contarlas como corpus empírico revisado.
- Los pasos de adquisición externa en vivo de este workflow de QA figuran como SKIPPED; este workflow fue de QA, no una ejecución de adquisición. No atribuirle descargas ni entrenamiento.

### Confirmación separada de entrenamiento real

Se volvió a inspeccionar el log del job 147116865478, run 47959191464, que sí adquirió y entrenó textos reales desde la allowlist RUNTIME-30. Confirmación explícita en logs:

- 144 fuentes adquiridas, validadas y consumidas; los tres nuevos libros Gutenberg también aparecen en eventos source-acquired-and-validated y source-runtime-validation-completed:
  - Portugués, A escrava Isaura #74475: SHA-256 b6d2b54ed8fed44044d6c0a4c4f4306f38b7b0cb579e927aedfc3a12b1c444fc.
  - Rumano, Povești #62916: SHA-256 2f49a227139ef99c4997b757071e7665cb367a1d8fe31fbbca7001ee9fbb07ed.
  - Noruego, Den engelske Lods #12844: SHA-256 1276e240addd5832ebe045fd38cdf0ac2eb3747532c34a7362ae4b843a374490.
- Los tres libros aportaron 9.000 puntos de código de entrenamiento y 3.000 de holdout cada uno; los logs muestran validación de runtime para los 30 idiomas.
- Resultado neuronal del run: neuralModelTrained=true, 30 idiomas base, 1.247.148 ejemplos, 2 épocas, pérdida final 3,4786407450150145 y holdout NLL 3,5936809515946475.
- independentGoldValidation=false; esto demuestra entrenamiento del predictor de puntos de código, no comprensión narrativa general ni entrenamiento separado de 97 variantes.
- El checkpoint y bundle fueron temporales; el run no publicó artefactos recuperables. La persistencia cifrada sigue pendiente.

### Próximas acciones prioritarias

1. Resolver el bloqueo de persistencia cifrada del checkpoint y probar pull/train/push/restauración; no repetir el mismo ciclo de 144 fuentes sin aportar mejora.
2. Continuar ampliando la allowlist solo con obras verificadas por fuente/obra y comprobar que aparecen en los eventos de adquisición y en los contadores de entrenamiento.
3. Completar las 1.268 parejas familia-variante ausentes/no verificadas, y obtener revisión/aprobación de las 90 declaradas antes de desbloquear los paquetes offline.
4. Mantener el adaptador Japanese-PD en preflight hasta obtener la revisión completa inmutable; sus pruebas sintéticas no sustituyen la adquisición real.

Separación de evidencia: el run 47959191464 es la prueba de entrenamiento real. El run 47967237220 es la prueba de QA y auditoría de cobertura; sus pasos de adquisición en vivo fueron omitidos. Ambos se documentan por separado para evitar inflar el progreso.

## 13. Nuevas fuentes multilingües de gran cobertura — decisión de admisión — 2026-12-08

### Common Corpus (PleIAs): candidato prioritario para un intake metadata-first

La ficha oficial consultada el 8 de diciembre describe Common Corpus como una colección de 2.267.302.720.836 tokens, con 33 idiomas que superan 1.000 millones de tokens, y documentos de libros, prensa, ciencia, administración/gobierno y patrimonio cultural. Declara que cada documento dispone de metadatos contextuales y de licencia, incluyendo identifier, collection, license, date, title, creator, language, word_count, token_count y text. La ficha describe categorías de derechos que incluyen dominio público, dominio público federal estadounidense, CC0 y otras licencias abiertas.

**Decisión:** priorizar un intake metadata-first y por documento, no descargar el corpus completo (escala de varios TB) ni heredar una licencia global. Para RUNTIME-30 solo admitir filas cuya licencia y procedencia exactas satisfagan la allowlist vigente CC0/dominio público verificable; separar o rechazar CC BY, CC BY-SA, NC, ND, licencia desconocida y metadatos incompletos. El identifier debe resolver al recurso fuente cuando esté disponible. Registrar revisión del dataset, shard, hash, identificador, idioma, fecha, título, creador, licencia, fuente original, filtros de privacidad y decisión. Dividir train/holdout por documento/obra y fuente, no por fragmentos aleatorios. Los idiomas declarados por un clasificador automático necesitan comprobación de idioma/script y calidad.

**Estado:** candidato identificado y estrategia documentada; no se ha descargado ni admitido Common Corpus, no hay registros nuevos ni entrenamiento atribuible a esta fuente. No contar los tokens anunciados por el proveedor como datos adquiridos por DATA-30/RUNTIME-30.

Fuentes oficiales:
- https://huggingface.co/datasets/PleIAs/common_corpus
- https://huggingface.co/datasets/PleIAs/common_corpus/blob/main/README.md

### Universal Dependencies v2.19: cobertura útil para evaluación morfosintáctica, pero licencias heterogéneas

La página oficial de descarga informa que UD v2.19 contiene 402 treebanks en 226 idiomas (release del 15 de noviembre de 2026). Es una colección de anotaciones morfosintácticas, no un corpus narrativo general. La propia política oficial indica que cada treebank tiene sus términos particulares; algunas licencias son no comerciales. La licencia de anotaciones no demuestra por sí sola los derechos del texto subyacente.

**Decisión:** no incorporar UD en bloque ni reutilizar sus 226 idiomas como si fueran 226 corpus aprobados. Para cada treebank, revisar LICENSE.txt, README, procedencia del texto, permiso para entrenamiento, condiciones ShareAlike/atribución, particiones y versión exacta. Excluir NC/ND y derechos subyacentes no resueltos del entrenamiento general. Mantener los splits train, dev y test separados y no mezclar anotaciones de evaluación con entrenamiento. Los cinco treebanks de segmentación ya catalogados en el proyecto siguen catalogued-not-acquired y su adaptador conserva el hard-stop operativo; no se ha descargado ni entrenado con ellos en este trabajo.

Fuentes oficiales:
- https://universaldependencies.org/download.html
- https://universaldependencies.org/contributing/licensing.html
- https://huggingface.co/datasets/universal-dependencies/universal_dependencies

### Prioridad de ejecución actualizada

1. Common Corpus: inspección de metadatos/shards y selección de filas CC0/PD verificables para los idiomas con déficit; no descargar el conjunto completo.
2. RUNTIME-30: incorporar únicamente fuentes que pasen la allowlist individual y verificar eventos de adquisición, hash, split y consumo por trainer.
3. UD: conservarlo como recurso especializado de anotación/segmentación; desbloquear solo treebanks cuya licencia y derechos subyacentes estén revisados, sin alterar el hard-stop actual.
4. Japanese-PD: mantener preflight hasta resolver SHA completo de revisión y probar shard real.
5. Checkpoint: almacenamiento remoto cifrado requiere configurar los tres secretos del workflow; sin ellos no se puede afirmar continuidad/restauración.

**Separación de estado:** fuente identificada ≠ licencia admitida ≠ descargada ≠ preparada ≠ entrenada ≠ validada. Solo los eventos de ejecución de cada etapa permiten incrementar esos contadores.

## 14. Integración existente de Common Corpus en Área 2: bloqueo operativo hallado — 2026-12-08

Se inspeccionaron los archivos actuales de Área 2 sin modificarlos:

- `2/scripts/acquire-pleias-common-corpus.mjs` ya implementa un intake específico para Common Corpus, fija el dataset en revisión `307910e4c5d040d6f318e6edf2a2b97849155771`, pagina metadatos, filtra licencias por fila, idioma y Open Culture, y escribe únicamente bajo `2/.private-training-corpus/`. Por defecto permite Public Domain/CC0; la opción de atribución habilita CC-BY-4.0/ODC-By-1.0 con controles explícitos.
- `2/scripts/inspect-pleias-common-corpus-layout.mjs` y `2/scripts/inspect-pleias-pinned-parquet-shard.mjs` ya inspeccionan el layout y metadatos Parquet con límites de rangos, sin pedir la columna de texto. El shard fijado para el sondeo tiene tamaño 388.062.153 bytes y LFS OID `ca6e32a445a4004f246ce03a8d2cc4a64573ed4fb1da7512af822ee92b620055`.
- El workflow `.github/workflows/area2-pleias-common-corpus-intake.yml` tiene el job principal deshabilitado explícitamente con `if: false` y una justificación de política de referencia-only del 3 de diciembre.
- El script de adquisición importa `assertExternalCorpusOperationDisabled` desde Área 1, por lo que la ejecución directa también se detiene antes de adquirir.

**Diagnóstico:** el adaptador técnico existe, pero la ruta de ejecución está bloqueada por dos guardas heredadas. La autorización transversal del propietario en `PROJECT_PERMISSIONS.md` vigente al 6 de diciembre ya permite desarrollo y uso de corpus externos sujeto a derechos individuales; sin embargo, eso no sustituye la revisión de cada fila, la política de licencia ni la custodia de Área 2. Antes de retirar guardas se debe alinear formalmente la política específica de DATA-30 y el workflow con la autorización vigente y el responsable de la carpeta.

**Acción tomada en esta continuación:** solo lectura y documentación en esta rama de investigación; no se modificó `2/`, no se ejecutó el intake, no se descargó texto y no se contó ningún documento nuevo. La corrección operativa de esas guardas queda pendiente de la custodia/handoff de Área 2; no se debe sortear el hard-stop mediante otro script o llamada directa.

**Ruta más rápida una vez resuelta la custodia:** revalidar el manifiesto/licencia por fila, ejecutar el workflow de metadatos ya existente, seleccionar únicamente filas elegibles, ejecutar adquisición privada acotada, verificar hashes y calidad, y conectar el lote validado al pipeline de entrenamiento autorizado.

## 15. Verificación de CI del adaptador Japanese-PD y estado del intake — 2026-12-08

Se verificó el HEAD actual de PR #512: `a8c28d322a4d046d3459a0cedd4001587fe3e02d`. Los tres workflows asociados terminaron correctamente:

- DATA-30 Japanese-PD adapter tests — run `47967592921`, job `147145195247`: SUCCESS.
- Area 1 runtime and corpus preparation — run `47967592900`: TypeScript/30-language corpus preflight, macOS, Ubuntu y Windows: SUCCESS.
- Cross-area contract integration — run `47967592856`, job `147145450066`: SUCCESS.

Esto valida el código del adaptador, sus pruebas y los contratos de integración. **No demuestra adquisición del shard Japanese-PD, incorporación a la allowlist, entrenamiento ni cobertura lingüística nueva.** Las pruebas del adaptador utilizan fixtures sintéticos.

### Revisión actual de la ficha Common Corpus

La ficha pública consultada el 2026-12-08 mantiene la cifra editorial de 2.267.302.720.836 tokens y declara metadatos por documento, seis colecciones y licencias diversas. Sin embargo, la vista pública de datasets-server muestra actualmente un split train de 69,9 mil filas y no puede abrirlo: informa que un row group requiere 808.219.040 bytes, por encima del límite de 300.000.000 bytes. Por tanto, el visor no es una vía viable para extraer documentos de esa partición en su estado actual. La ficha también indica que el campo de idioma es automáticamente identificado y que la licencia por documento puede ser dominio público o distintas licencias abiertas.

**Decisión técnica:** no usar el contador agregado de tokens como tamaño de la partición accesible ni como corpus disponible para DATA-30. Continuar con el snapshot exacto fijado por el adaptador y su lector Parquet de rangos acotados; inspeccionar metadatos por fila y no solicitar la columna text durante el preflight. Si el row group no admite lectura segura bajo los límites de memoria/rango, detener ese shard y elegir otro; no ampliar límites indiscriminadamente ni descargar TB completos.

Fuentes verificadas:
- https://huggingface.co/datasets/PleIAs/common_corpus
- https://universaldependencies.org/download.html
- https://universaldependencies.org/contributing/licensing.html

### Estado acumulado sin inflar contadores

- Japanese-PD: adaptador y CI aprobados; shard aún no adquirido ni entrenado.
- Common Corpus: adaptador existente; workflow y ejecución siguen bloqueados por hard-stop heredado de Área 2; no se ha realizado adquisición nueva.
- UD v2.19: catálogo candidato, no corpus aprobado; cada treebank y texto subyacente necesita revisión individual.
- RUNTIME-30: el último entrenamiento real documentado sigue siendo el run 47959191464 (144 fuentes). No hay una ejecución posterior de entrenamiento atribuible a las fuentes investigadas en este informe.
- Checkpoint: el mecanismo de cifrado AES-256-GCM está implementado; la persistencia remota efectiva continúa sin demostrar mientras no estén configurados y verificados endpoint privado, token y clave.

**Próximo paso de menor coste:** mantener los adaptadores en CI y resolver el hard-stop/custodia de Área 2 para que el workflow Common Corpus existente pueda ejecutar primero el escaneo de metadatos. En paralelo, resolver la revisión completa inmutable de Japanese-PD antes de transferir el shard de 571 MB al preflight privado.

## 16. Hallazgo de integración: el adaptador de adquisición depende del visor que está fallando — 2026-12-08

La inspección de solo lectura del código de `main` confirma una diferencia operativa importante:

1. `2/scripts/acquire-pleias-common-corpus.mjs` consulta la API `https://datasets-server.huggingface.co/rows` (`PLEIAS_ROWS_API_URL`) para paginar registros y después aplica el filtro por idioma/licencia.
2. La ficha pública actual del mismo dataset informa que el split train tiene 69,9k filas, pero que el viewer no puede abrirlo porque un row group de 808.219.040 bytes supera el límite de 300.000.000 bytes.
3. Ya existen inspectores separados que trabajan sobre un shard Parquet fijado mediante peticiones HTTP Range acotadas y leen metadatos sin solicitar la columna `text`; el workflow correspondiente también contempla un máximo de 32 MiB por rango.
4. El workflow de escaneo y verificación en Área 2 continúa con `if: false`; el script de adquisición importa además `assertExternalCorpusOperationDisabled`. No se intentó ejecutar ni eludir esas guardas.

**Conclusión:** no basta con reactivar el job ni repetir la llamada a `/rows`. La primera etapa debe ser comprobar si el endpoint `/rows` falla con el mismo límite. Si falla, la ruta técnica correcta es unificar el intake con el lector Parquet de rangos acotados ya existente: footer/schema → row-group metadata → columnas de identidad/licencia/idioma → selección exacta de filas elegibles → extracción de texto limitada por documento → SHA-256 y recibo de procedencia. El preflight no debe descargar texto ni tratar el tamaño agregado del dataset como tamaño de un lote. Esta integración requiere cambio dentro de Área 2 y por eso queda pendiente del handoff/custodia; no se ha duplicado ni parcheado desde esta rama de investigación.

### Contraste de escala del repositorio público

La página de archivos muestra directorios de colección individuales de cientos de GB (por ejemplo, `common_corpus_1` y `common_corpus_2`), mientras que el viewer presenta solo la vista tabular de 69,9k filas y falla al cargar el row group. Son representaciones distintas: ni el número de filas del viewer ni el tamaño de un directorio equivalen a documentos admitidos por DATA-30. La allowlist y el conteo operativo solo deben crecer después de la extracción exacta, revisión de derechos por fila, validación de idioma/calidad, checksum y registro del recibo.

Fuente pública observada el 2026-12-08:
- Dataset card y error del viewer: https://huggingface.co/datasets/PleIAs/common_corpus
- Árbol de archivos de la colección 1: https://huggingface.co/datasets/PleIAs/common_corpus/tree/main/common_corpus_1
- Árbol de archivos de la colección 2: https://huggingface.co/datasets/PleIAs/common_corpus/tree/main/common_corpus_2

### Acción de esta revisión

- Inspeccionados en solo lectura el adaptador `acquire-pleias-common-corpus.mjs` y el workflow `.github/workflows/area2-pleias-common-corpus-intake.yml` en `main`.
- Confirmado que el adaptador usa la API `/rows` y el workflow tiene hard-stop explícito.
- No se ejecutó endpoint de filas, no se descargó contenido, no se cambió la carpeta `2/`, no se modificó la política de otro equipo y no se contaron documentos nuevos.
- La corrección queda especificada para la persona que reciba la custodia de Área 2: probar la API con un único registro de metadatos, comparar su respuesta con el lector Parquet acotado y reutilizar el segundo si el primero no sirve.

**Próximo paso paralelo que sí puede ejecutarse fuera de Área 2:** mantener CI del adaptador Japanese-PD y completar la revisión de revisión inmutable/identidad/metadata del shard sin descargarlo; mantener el checkpoint cifrado preparado y solicitar la configuración del endpoint privado, token y clave mediante el administrador del repositorio.

## 17. Auditoría cruzada de la allowlist real y la ejecución neuronal — 2026-12-08

Se comparó el registro público de Área 1 en `main` con la allowlist de la rama de PR #505 que alimentó la ejecución RUNTIME-30:

- Registro en `main`: 141 entradas de fuente, 30 idiomas base.
- Allowlist de PR #505: 144 entradas de fuente, 30 idiomas base.
- Las tres entradas adicionales son obras originales de Project Gutenberg: portugués *A escrava Isaura* (74475), rumano *Povești* (62916) y noruego *Den engelske Lods* (12844).
- El registro de PR #505 contiene 31 entradas Common Voice CC0, 102 archivos CC0 de repositorio y 11 entradas de libros/escaneos PD/Gutenberg; la suma total es 144. Los 30 idiomas están representados, pero los tamaños por idioma son muy desiguales (2 a 15 entradas por idioma).

El log de entrenamiento previamente verificado para el run `47959191464` registró 144 fuentes nuevas adquiridas/procesadas, 1.247.148 ejemplos de entrenamiento, 30 perfiles de idioma base y entrenamiento neuronal real. La métrica de holdout fue NLL 3.59368; el indicador `independentGoldValidation` fue `false`. La ejecución no acredita por sí misma comprensión semántica independiente ni entrenamiento separado de 97 variantes.

### Implicación para cerrar la cobertura

La cifra "30 idiomas" significa que cada perfil base recibió datos; no significa balance de volumen, cobertura regional ni suficiencia estadística por idioma. La distribución de 2–15 fuentes por idioma exige una siguiente fase de expansión estratificada: priorizar idiomas con 2–3 fuentes, añadir textos independientes y de géneros distintos, y reservar conjuntos de evaluación por obra/fuente no vistos durante entrenamiento. No mezclar automáticamente alias base con variantes regionales ni asignar una variante a partir de un clasificador de idioma no validado.

### Próxima iteración de entrenamiento (sin repetir el ciclo idéntico)

1. Mantener el checkpoint privado anterior como punto de partida solo si se configura y verifica su restauración cifrada; en caso contrario declarar explícitamente entrenamiento desde cero.
2. Incorporar nuevas obras individualmente aprobadas, dando prioridad a los idiomas con menor número de fuentes y evitando duplicados/ediciones de la misma obra.
3. Separar train/calibration/test por obra canónica y fuente; no por fragmentos aleatorios del mismo libro.
4. Ejecutar entrenamiento y evaluación por idioma y variante, con métricas desglosadas y gold independiente; publicar solo hashes, recibos y métricas agregadas.
5. No contar una obra como adquirida hasta que el texto real se haya recuperado, validado, hasheado y consumido por el trainer.

### Acción y límites de esta revisión

Se hizo una comparación de manifiestos y logs ya existentes; no se descargó texto nuevo ni se lanzó otro entrenamiento. Se mantiene la cifra de 144 como resultado histórico de la ejecución verificada, no como adquisición de este turno. La rama de PR #505 sigue abierta y no fusionada; los nuevos tres títulos no se consideran parte del registro de `main` hasta que se integre la PR.

## 18. Ampliación de literatura pública para los perfiles con menor diversidad — 2026-12-08

Se realizó una búsqueda focalizada en el catálogo oficial de Project Gutenberg para reducir el déficit de fuentes en griego, danés y sueco. Se añadieron cinco registros a la allowlist de la rama de PR #505 (commit `d3c65f5483fce4447f449ebbc1652c3b9b2c1862`), que pasa de 144 a 149 registros:

| Idioma | Obra | eBook | Autor / fallecimiento | Evidencia oficial |
|---|---|---:|---|---|
| Griego | Ο Πεντάρφανος | 35978 | Alexandros Papadiamantes / 1911 | [Ficha](https://www.gutenberg.org/ebooks/35978) |
| Griego | Διηγήματα, Νέα Σειρά | 36300 | Pan. Axiotes / 1918 | [Ficha](https://www.gutenberg.org/ebooks/36300), [texto UTF-8](https://www.gutenberg.org/cache/epub/36300/pg36300.txt) |
| Danés | Stuk | 12698 | Herman Bang / 1912 | [Ficha](https://www.gutenberg.org/ebooks/12698), [texto UTF-8](https://www.gutenberg.org/cache/epub/12698/pg12698.txt) |
| Sueco | Samlade arbeten I | 13100 | Johan Ludvig Runeberg / 1877 | [Ficha](https://www.gutenberg.org/ebooks/13100), [texto UTF-8](https://www.gutenberg.org/ebooks/13100.txt.utf-8) |
| Sueco | Skärkarlsliv | 30079 | August Strindberg / 1912 | [Ficha](https://www.gutenberg.org/ebooks/30079), [texto UTF-8](https://www.gutenberg.org/cache/epub/30079/pg30079.txt) |

Las fichas oficiales identifican idioma y autores; todas muestran “Public domain in the USA”. Para cuatro de los cinco registros se pudo seguir el enlace de texto plano desde la ficha y verificar el endpoint UTF-8. El endpoint de texto de `35978` no pudo confirmarse con la herramienta de lectura en esta revisión; se conserva como candidato de allowlist sujeto a que el adaptador runtime verifique URL, encabezado, marcadores, idioma y contenido antes de contarlo como adquirido o entrenado.

**Límite de derechos:** la ficha de Project Gutenberg declara dominio público estadounidense y advierte que fuera de EE. UU. debe revisarse la ley local. Los autores citados fallecieron entre 1877 y 1918, pero la admisión final sigue sujeta a los controles de derechos del proyecto y a la validación de edición/obra subyacente. No se ha descargado ni entrenado ninguno de estos cinco textos en esta revisión.

**Impacto esperado, no resultado todavía:** si los cinco pasan la validación runtime, griego pasa de 2 a 4 registros, danés de 2 a 3 y sueco de 3 a 5. Esto mejora diversidad de fuentes en esos perfiles, pero no valida variantes regionales ni comprensión semántica. La allowlist de 149 existe en la rama de PR #505; no se cuenta como parte de `main` ni como corpus adquirido hasta que la PR se integre y la ejecución real deje recibos de adquisición/consumo.

## 19. Corrección de regresión del contrato de allowlist y revalidación — 2026-12-08

La ampliación de la familia Project Gutenberg de 10 a 15 entradas activó una aserción de conteo fijo obsoleta en `1/tests/project-external-corpus-authorization.test.mjs`. El primer CI del nuevo HEAD falló únicamente en esa aserción: esperaba 10 y encontró 15; las otras ocho pruebas de ese job pasaron. Se corrigió el valor esperado a 15 en la rama de PR #505, commit `2ff21e2b3f21860d18b38b3dca7ce1462a6d1864`.

Esta es una corrección de test de inventario, no una relajación de controles de derechos: siguen exigiéndose coincidencia exacta con la allowlist, política de licencia y validación de fuente. El CI nuevo se disparó automáticamente por el commit correctivo; queda pendiente verificar su conclusión. El workflow de entrenamiento del HEAD anterior seguía en ejecución al momento de esta nota, por lo que no se atribuyen resultados de adquisición/entrenamiento a las cinco nuevas obras todavía.

## 20. Corrección de admisión por obra en el guard de entrenamiento — 2026-12-08

El entrenamiento bloqueó correctamente las cinco nuevas obras: el guard `GUTENBERG` mantiene una lista explícita de identidad/ISBN electrónico, título, autor, idioma, año de fallecimiento, licencia, jurisdicción y URL exacta. Añadir solo el registro al manifiesto no es suficiente, como debe ser. El run `47968610038` no descargó ni entrenó estas obras: falló en preflight de tests con `SOURCE_NOT_ALLOWLISTED` para `project-gutenberg-el-o-pentarphanos-35978`; los pasos de adquisición/entrenamiento quedaron omitidos.

Se añadió la identidad exacta de las cinco obras al guard de Área 1 en commit `b85a21ad8f298c35093cf0c54dc375b3329e870e`, conservando los controles estrictos de coincidencia y URL. Se corrigió también la aserción de conteo de familia Gutenberg (10→15). El commit correctivo debe volver a pasar las pruebas antes de que el trainer pueda ejecutarse; no se afirma todavía que la adquisición de los cinco textos haya ocurrido. Los nuevos workflows automáticos quedan como verificación pendiente.

## 21. Verificación de endpoints de texto y ampliación de smoke test a las cinco nuevas obras — 2026-12-08

Se revisaron las cinco fichas oficiales de Project Gutenberg y se siguieron los enlaces "Plain Text" publicados por cada ficha. Los cinco endpoints devuelven texto plano y los metadatos oficiales confirman título, autor, idioma y "Public domain in the USA":

- Griego, *Ο Πεντάρφανος* (#35978): `https://www.gutenberg.org/cache/epub/35978/pg35978.txt`; ficha oficial y autor Alexandros Papadiamantes (1851–1911). <https://www.gutenberg.org/ebooks/35978>
- Griego, *Διηγήματα, Νέα Σειρά* (#36300): `https://www.gutenberg.org/cache/epub/36300/pg36300.txt`; ficha oficial y autor Pan. Axiotes (1840–1918). <https://www.gutenberg.org/ebooks/36300>
- Danés, *Stuk* (#12698): `https://www.gutenberg.org/cache/epub/12698/pg12698.txt`; ficha oficial y autor Herman Bang (1857–1912). <https://www.gutenberg.org/ebooks/12698>
- Sueco, *Samlade arbeten I* (#13100): `https://www.gutenberg.org/cache/epub/13100/pg13100.txt`; ficha oficial y autor Johan Ludvig Runeberg (1804–1877). <https://www.gutenberg.org/ebooks/13100>
- Sueco, *Skärkarlsliv* (#30079): `https://www.gutenberg.org/cache/epub/30079/pg30079.txt`; ficha oficial y autor August Strindberg (1849–1912). <https://www.gutenberg.org/ebooks/30079>

Se amplió `.github/workflows/runtime30-single-source-verification.yml` en PR #505 (commit `72a5860bd35a5d059c09808f83ad70f35cc7009c`) para ejecutar el verificador en memoria también sobre estas cinco obras, además de las tres verificaciones anteriores. Así se corrige una laguna detectada: el workflow inicial comprobaba PT/RO/NO, pero no ejecutaba el smoke test de los cinco nuevos IDs aunque ya estuvieran admitidos por el guard.

La revisión web confirma la existencia de los endpoints y los metadatos, pero **no equivale** a la ejecución del verificador del proyecto. El workflow nuevo debe completar con éxito antes de contar estas cinco obras como adquiridas. El verificador imprime únicamente metadatos y hashes; no conserva texto crudo y no entrena modelo. Además, las declaraciones de dominio público de Gutenberg son para EE. UU.; la jurisdicción aplicable debe seguir evaluándose para el uso previsto.

## 22. Verificación automática ampliada y entrenamiento disparado por el HEAD de PR #505 — 2026-12-08

Tras ampliar el workflow de verificación individual, GitHub Actions generó los checks para HEAD `72a5860bd35a5d059c09808f83ad70f35cc7009c`:

- Verificación de obras Gutenberg individuales: run `47968945597`; incluye las tres obras PT/RO/NO previamente verificadas y las cinco nuevas EL/DA/SV. En el momento de esta nota seguía en ejecución; no se atribuyen aún resultados a las cinco nuevas obras.
- Entrenamiento RUNTIME-30 de la allowlist completa: run `47968945743`; el job inició instalación de OCR para el escaneo indonesio. El workflow está configurado para compilar y verificar la allowlist, adquirir fuentes aprobadas en almacenamiento temporal privado, entrenar motores estadístico, neuronal y especialistas, verificar perfiles de 30 idiomas y eliminar los datos temporales. Si los tres secretos de checkpoint no están configurados, informa que entrena desde cero y no declara persistencia incremental; si la configuración está incompleta, falla de forma segura.
- Checks multiplataforma Node 26, políticas de hard-stop y fixtures también se han iniciado para el nuevo HEAD.

**Estado al documentar:** workflows activos, sin resultado terminal. No declarar todavía que las cinco obras fueron adquiridas, que el nuevo entrenamiento terminó ni que se guardó checkpoint. La última ejecución real anterior de 144 fuentes sigue siendo el último resultado de entrenamiento completado y verificado.

## 23. Resultado de adquisición de las ocho obras y corrección del bloqueo de entrenamiento — 2026-12-08

El workflow `47968945597` terminó SUCCESS. Pasaron todos los pasos de verificación individual de las ocho obras Gutenberg registradas para esta tanda: portugués (#74475), rumano (#62916), noruego (#12844), griego (#35978 y #36300), danés (#12698) y sueco (#13100 y #30079). El proceso ejecuta el verificador en memoria, informa hashes/metadatos, no devuelve ni persiste texto crudo y no entrena por sí mismo.

El entrenamiento completo `47968945743` falló antes de adquisición/entrenamiento en `npm run verify:approved-literature-runtime30`: una aserción en `1/tests/acquire-train-approved-literature-runtime30.test.mjs:140` esperaba 10 registros Gutenberg, mientras la allowlist ya contiene 15. Resultado de esa suite: 47 aprobadas, 1 fallida. El fallo es una expectativa fija obsoleta, no una denegación de licencia ni un error de descarga. Se actualizó únicamente el conteo esperado de 10 a 15 en PR #505, commit `120695c77c4d03adc1503d6171b47204743d5d9a`. Los controles de admisión y las pruebas de rechazo de fuentes no aprobadas permanecen intactos.

El nuevo commit debe volver a disparar los checks y el workflow de entrenamiento. No se debe contar entrenamiento nuevo hasta que el workflow de entrenamiento completo termine SUCCESS y su log confirme la adquisición y el entrenamiento con la allowlist actualizada. El job fallido limpió el directorio temporal; los pasos de entrenamiento se omitieron por el fallo de preflight.

## 24. Auditoría de CI posterior a la corrección y diagnóstico del QA de Área 1 — 2026-12-08

Se consultaron los workflows disparados por el commit 120695c77c4d03adc1503d6171b47204743d5d9a:

- **Entrenamiento RUNTIME-30**, run 47969112719: preflight, compilación y creación del directorio temporal privado pasaron. La etapa de adquisición/entrenamiento seguía en curso al consultar. No se declara todavía que haya terminado ni que las 149 entradas de la allowlist hayan sido procesadas.
- **Verificación individual**, run 47969112704: SUCCESS para las ocho obras PT/RO/NO/EL/DA/SV. Es una verificación de adquisición en memoria; no entrena ni persiste textos.
- **RUNTIME-30 Node 26**, run 47969112839: Ubuntu, macOS y Windows pasaron compilación, normalización Unicode, tablas generadas y pruebas de conformidad multilingüe. El job de suite completa de Área 1 falló.
- **Hard-stop de lanzadores Windows**, run 47969112853: SUCCESS.
- **Guard de Common Voice heredado**, run 47969112747: SUCCESS.

### Diagnóstico concreto del fallo

El log del job 147150365179 (QA de Área 1) termina con 2.446 pruebas: 2.443 aprobadas y 3 fallidas, todas en 1/tests/runtime30-language-specialist-engine.test.mjs:

1. consumes private corpus pretraining as provisional distributional evidence only: esperaba 9 evidencias de distribución, obtuvo 0.
2. regional variants use an exact base-language profile, never a sibling regional profile: no recibió el metadato base-language-fallback.
3. resolves Norwegian Bokmål and Nynorsk aliases to the catalogued Norwegian base profile: esperaba 2 señales para nb y recibió 0.

Las tres incidencias se concentran en la ruta de integración de preentrenamiento especialista/normalización de etiquetas regionales; no son fallos de las pruebas Unicode ni de los lanzadores. La inspección de código detectó que analyze() exige que canonicalTag === request.languageTag antes de procesar, mientras que las pruebas pretenden comprobar alias regionales, y que la evidencia de preentrenamiento se agrega después de obtener un resultado completo del runtime. Esto es una pista de diagnóstico, no una corrección aplicada ni una causa raíz confirmada. No se cambiaron expectativas ni se relajó la política de etiquetas.

### Próxima corrección segura

- Corregir la resolución de alias únicamente para etiquetas explícitamente mapeadas en el catálogo; mantener rechazo de variantes no registradas y no usar perfiles regionales hermanos.
- Garantizar que la evidencia de coocurrencia del checkpoint pueda reportarse como señal provisional aunque el parser especialista se abstenga, sin convertirla en análisis revisado ni en evidencia gold.
- Añadir pruebas específicas de pt-BR → pt, nb/nb-NO/nn/nn-NO → no, de rechazo de variantes no registradas y de ausencia de contaminación entre perfiles.
- Reejecutar la suite completa y verificar las tres pruebas; no cambiar los umbrales ni reducir controles para hacer pasar CI.

**Derechos:** Project Gutenberg indica que sus determinaciones de dominio público se basan en la legislación de EE. UU. y aconseja a las personas fuera de EE. UU. revisar la ley local. Las ocho obras verificadas no se deben tratar como autorización universal por el mero hecho de estar en Gutenberg; la revisión jurisdiccional por obra sigue siendo requisito para el uso previsto. Referencias oficiales: https://www.gutenberg.org/policy/terms_of_use.html y https://www.gutenberg.org/policy/permission.html.

**Límite de cobertura:** que pasen pruebas de catálogo para 30 idiomas/97 variantes no significa que las 97 variantes tengan corpus o entrenamiento separado. El estado de entrenamiento por variante debe informarse desde los resultados reales del trainer, no inferirse del catálogo.


## 25. Corrección de pérdida de señales provisionales ante abstención del parser — 2026-12-08

Se confirmó en las pruebas de 1/tests/runtime30-language-specialist-engine.test.mjs que la ruta de retorno temprano del adaptador especialista descartaba todas las evidencias cuando language-document-runtime respondía rejected o unavailable. Esto también descartaba señales de coocurrencia que podían calcularse de forma independiente desde el checkpoint privado y hash-matched.

Se aplicó la corrección en la rama de entrenamiento RUNTIME-30 (commit 4c794f816e7e93ab6fd875d42d42abbaf531b52d): al abstenerse el parser, el adaptador ahora conserva únicamente las observaciones de distribución del corpus, informa el código estable del error y añade un diagnóstico explícito de que el análisis lingüístico revisado no se realizó. Las observaciones siguen etiquetadas como runtime-observation, no calibradas y provisionales; no se promueven a análisis morfológico, sintáctico o semántico ni a evidencia gold. No se cambió el catálogo, no se relajó el rechazo de variantes y no se permite tomar un perfil regional hermano.

La corrección está propuesta de forma aislada en PR #513 (stack sobre PR #505): https://github.com/jmpixelapp-jpg/desarrollo/pull/513. También se aplicó directamente a la rama de PR #505 para que sus workflows completos puedan validarla. En el momento de esta nota aún no se había observado un resultado terminal de CI para el nuevo commit; no se declara que las tres pruebas estén corregidas hasta que el workflow lo confirme.

El entrenamiento RUNTIME-30 run 47969112719 seguía ejecutando el paso de adquisición/entrenamiento; no había artefactos públicos y el paso final de limpieza aún estaba pendiente. No se declara checkpoint persistente ni entrenamiento terminado. Carpeta 2 continúa protegida y sin cambios.


## 26. Verificación paralela de COMPRENSIÓN-30 y adaptador Japanese-PD — 2026-12-08

Se revisaron también los checks de PR #506 y PR #512 para mantener el trabajo paralelo:

- PR #506 (CoNSSA/TextGrid, integración COMPRENSIÓN-30): build TypeScript y pruebas de Área 3 SUCCESS; contrato compartido Áreas 1–2–3 SUCCESS; integración productores Folder 2 → consumidores Folder 3 SUCCESS. Los dos audits de derechos/bytes exactos permanecen SKIPPED, por lo que no se afirma que el corpus CoNSSA o StorySparkQA haya sido adquirido ni entrenado. Esta PR sigue siendo infraestructura y fixtures; no demuestra comprensión narrativa real.
- PR #512 (adaptador streaming Japanese-PD): tests del adaptador Parquet SUCCESS; QA RUNTIME-30 Ubuntu/macOS/Windows SUCCESS; corpus preflight SUCCESS; contrato compartido SUCCESS. El adaptador sigue sin descargar el shard grande, sin admitir filas a la allowlist y sin alimentar al trainer. El SHA completo de revisión y la revisión OCR/derechos siguen siendo bloqueantes.

Estas verificaciones paralelas no modifican ni autorizan cambios en la carpeta 2. El foco inmediato continúa siendo terminar la ejecución de entrenamiento de PR #505 y comprobar el nuevo QA de Área 1 con la corrección de abstención del parser.


## 27. Segunda corrección de alias regionales y revalidación — 2026-12-08

La suite completa del commit 4c794f816e7e93ab6fd875d42d42abbaf531b52d confirmó que la primera corrección no bastaba: persistieron tres fallos en los casos de preentrenamiento provisional, fallback pt-BR → pt y alias noruegos nb/nn. El hard-stop de perfil regional hermano sí pasó. No se alteraron las expectativas ni se desactivó el control.

Se inspeccionó el flujo y se aplicó una segunda corrección en el mismo archivo `1/src/runtime30-language-specialist-engine.ts`, commit c0381e88451c6ba51317df8fa36db983567b56a1: la secuencia de solicitud se asigna antes de la validación de etiqueta; las etiquetas explícitamente registradas se normalizan mediante `resolveLanguageTag` y se pasa el tag canónico al runtime y a la comparación de perfiles; se conserva el rechazo de cualquier tag no catalogado. Las observaciones de corpus continúan separadas de los resultados del parser y solo se emiten para perfiles exactos o base-language permitidos, nunca desde un perfil regional hermano.

Checks del nuevo commit: QA de Área 1 run 47970025204 está ejecutando type-check/build y después la suite completa; verificación individual Gutenberg run 47970025110 está ejecutando; entrenamiento completo run 47970025267 está en cola. Aún no hay resultados terminales para esta segunda corrección ni para el entrenamiento. La ejecución anterior 47969741026 todavía aparecía en curso en el último sondeo; se comprobará si el sistema de concurrencia la cancela al iniciar la nueva ejecución.


## 28. Estado de revalidación posterior al segundo fix — 2026-12-08

Para el commit c0381e88451c6ba51317df8fa36db983567b56a1, el job de QA Área 1 run 47970025204 completó type-check/build, auditoría de normalización Unicode y verificación de tablas generadas; la suite completa sigue en ejecución. Los tres jobs Node 26 de Ubuntu/macOS/Windows están en ejecución. La verificación individual Gutenberg run 47970025110 pasó adquisición/verificación en memoria de PT, RO, NO y las dos obras EL; DA estaba en curso y SV pendiente en el último sondeo. El nuevo entrenamiento completo run 47970025267 empezó instalación de OCR y dependencias; la adquisición y entrenamiento aún no comenzaron. No se declara todavía ninguna de estas etapas como terminada.


## 29. Tercer ajuste del motor especialista y nueva ejecución — 2026-12-08

La suite del commit c0381e88451c6ba51317df8fa36db983567b56a1 terminó con 2.442/2.446 pruebas aprobadas y cuatro fallos concretos en el adaptador especialista: (1) texto de diagnóstico no compatible con el contrato; (2) nueve señales provisionales no emitidas en el caso de checkpoint; (3) metadato de fallback base ausente para pt-BR; (4) alias nb/nb-NO/nn/nn-NO no resueltos.

Se aplicaron correcciones en dos commits sucesivos de PR #505: 9db737bbd4181805d486fc0af45d1f23292b93ab y c1a4a12f982f53fda5a4b767cdd782740edda726. El código ahora: (a) restaura el mensaje de abstención contractual para tags no canónicos; (b) calcula señales hash-matched de corpus antes de invocar el parser, para no depender de que el parser complete; (c) mapea explícitamente nb, nb-NO, nn y nn-NO al perfil base no; (d) conserva la etiqueta original para que la evidencia indique base-language-fallback y mantiene el tag canónico no para el runtime; (e) no habilita fallback regional genérico ni perfiles hermanos.

Los checks del commit c1a4a12f982f53fda5a4b767cdd782740edda726 se están iniciando: entrenamiento run 47970444194 (en instalación de OCR al consultar), verificación individual run 47970444303 (en preparación), y suites/contratos de Área 1 en cola. La ejecución anterior 47970025267 se canceló al actualizar el commit antes de llegar a adquisición/entrenamiento; no hay que contarla como entrenamiento real completado. La ejecución de entrenamiento anterior 47969112719 también fue sustituida antes de concluir. El estado real se medirá desde el nuevo run.

**Próxima validación obligatoria:** comprobar las cuatro pruebas específicas y el conjunto completo de Área 1; comprobar que la evidencia provisional conserva provenance SHA-256 y que perfiles regionales hermanos siguen bloqueados; dejar que el entrenamiento complete adquisición, entrenamiento, validación y limpieza privada. No declarar entrenamiento nuevo ni cobertura de 97 variantes antes de tener el log terminal.


## 30. Revisión de QA y endurecimiento de etiquetas — 2026-12-08

El run 47970444176 terminó con 2.442/2.446 pruebas: los cuatro fallos siguen concentrados en el motor especialista. Los logs precisan que `resolveLanguageTag` acepta etiquetas con capitalización no canónica (`EN-us`) por su lookup case-insensitive, mientras el contrato de este adaptador exige la grafía canónica exacta; también siguen ausentes las señales de checkpoint en tres pruebas (en, pt-BR y aliases noruegos). No se modificaron las expectativas.

Se añadió un nuevo endurecimiento en commit aa8bf94a1a1d42ff7602f580b3ca3ed1f9c387a3: se exige igualdad con `canonicalTag` para las etiquetas normales y solo se exceptúan los cuatro alias noruegos expresamente listados. El resolvedor estadístico conserva la búsqueda por etiqueta exacta y perfil base; nunca toma un perfil regional hermano. Nueva tanda CI iniciada para ese commit: entrenamiento run 47970820397, Área 1 run 47970820379 y verificación individual run 47970820430. El run previo de entrenamiento 47970444194 seguía activo en adquisición/entrenamiento al actualizarse; no se cuenta como finalizado.

**Investigación pendiente del fallo de señales:** el log confirma 0 señales para el fixture inglés y ausencia de `profileResolution` para pt-BR, aunque el trainer produce un perfil `languages[]`. El siguiente paso es inspeccionar la ejecución del método de selección del perfil y su objeto de checkpoint con una prueba de diagnóstico dirigida; no se debe forzar evidencia ni debilitar la procedencia para hacer pasar los tests.


## 31. Control de ejecuciones y congelación temporal de la rama — 2026-12-08

El run de entrenamiento 47970444194 terminó como `cancelled`, no por un error del trainer: la actualización de código a aa8bf94a1a1d42ff7602f580b3ca3ed1f9c387a3 canceló automáticamente el workflow del commit anterior. Su job había llegado a la fase de adquisición/entrenamiento, pero no completó; no hay artefactos ni métricas nuevas que contabilizar.

La ejecución sustituta 47970820397 está activa sobre aa8bf94a1a1d42ff7602f580b3ca3ed1f9c387a3. En la última consulta se encontraba instalando OCR, antes de verificar allowlist, adquirir corpus y entrenar. Se congela temporalmente la rama de código #505 durante esta ejecución para evitar volver a cancelar el entrenamiento por cambios consecutivos. Las mejoras adicionales se harán después de recopilar el resultado completo y revisar los logs; documentación separada en esta PR no modifica la rama de entrenamiento.

El QA 47970444176 permanece registrado como 2442/2446, cuatro fallos del adaptador especialista; el commit aa8bf94a1a1d42ff7602f580b3ca3ed1f9c387a3 endurece la validación canónica. La nueva suite de este commit debe confirmar el arreglo antes de considerar cerrado el defecto. Las ocho obras Gutenberg siguen verificadas individualmente en run 47970444303 SUCCESS, pero aún no se consideran entrenadas por el run cancelado.
