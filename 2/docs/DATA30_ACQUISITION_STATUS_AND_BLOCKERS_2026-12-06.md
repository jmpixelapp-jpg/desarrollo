# DATA-30 — estado real de adquisición, derechos y entrenamiento (2026-12-06)

## Decisión obligatoria del propietario: no utilizar Mozilla

El propietario ha indicado expresamente que no hará nada con Mozilla. Por tanto, **Mozilla Common Voice y Mozilla Data Collective quedan descartados**. No solicitar, generar ni utilizar `MDC_API_KEY`; no pedir aceptación de condiciones, creación de cuenta ni intervención del propietario en servicios Mozilla. Sus tres workflows de adquisición/descubrimiento y sus tres scripts fueron retirados de la rama de trabajo; tampoco quedan como dependencias de validación. No se volverán a ejecutar.

La selección activa ahora incorpora cinco familias no Mozilla: ONU Parallel Corpus v1.0 (dominio público), Wikidata estructurado y Lexemes (CC0-1.0), etiquetas RDF de Wikidata con tags BCP-47 exactos (CC0-1.0) y un shard fijado de PleIAs Common Corpus filtrado exclusivamente a documentos con licencia individual CC0-1.0. Se añadieron importadores y workflows sin credenciales. PleIAs evita el límite de Dataset Viewer descargando el shard completo, comprobando SHA-256 contra el Git-LFS OID y leyendo Parquet localmente. Los datos de texto generan objetivos débiles etiquetados `machine-derived`; nunca se presentan como gold.


## Validación posterior a retirar Mozilla

- Commit de limpieza de código/workflow: `bca63c8b118074073de95a1f23d0ae07fa683e67`.
- Ejecución GitHub Actions `47646946844`: **SUCCESS**. Comprobación sintáctica JavaScript: SUCCESS; `npm test --prefix 2`: SUCCESS; limpieza final: SUCCESS.
- Se verificó además que el PR #395 ya no contiene archivos con nombres `mozilla`, `mcv-lid` ni `mcd-cc0`.
- La limpieza de documentación quedó registrada en el commit `0e3b3044fc9f67d3af088f138cf6136ec654678d`.
- Validación estricta tras sustituir las fuentes y corregir la política: ejecución `47648231019` **SUCCESS**; `npm test --prefix 2`: 1.330 PASS, 0 FAIL; sintaxis de los nuevos módulos y limpieza: SUCCESS.
- Se añadieron `2/scripts/acquire-pleias-cc0-parquet-shard.mjs` y `.github/workflows/data30-acquire-pleias-cc0-parquet.yml`: adquisición de shard Parquet con SHA completo, filtrado individual CC0 y objetivos de reconocimiento, sintaxis débil, contexto, cloze y generación.
- Se añadieron `2/scripts/acquire-wikidata-exact-language-tags.mjs` y `.github/workflows/data30-acquire-wikidata-language-tags.yml`: etiquetas con `xml:lang` exacto para reconocimiento y variantes; no infiere tags regionales.
- El constructor mixto y el workflow de entrenamiento ahora reciben los dos nuevos artefactos. El registro de fuentes elimina Mozilla y selecciona las nuevas fuentes no Mozilla.
- Ejecución de adquisición PleIAs `47647456554`: primera prueba falló por un import incorrecto de constantes; corregido en `77264b5564f26d527f47da4e85127edd52e6a6e6`; repetición en curso `47647567686`.
- Adquisición exacta de tags Wikidata: ejecución `47647538395` en curso.
- El workflow mixto fue actualizado para esperar cinco fuentes y consumir los nuevos artefactos; todavía no se declara entrenamiento conjunto hasta que la auditoría confirme las nueve tareas.


## Ampliación de adquisición: Tatoeba CC0 y búsqueda de shards PleIAs

- Tatoeba vuelve a admitirse únicamente mediante una ruta nueva y cerrada: `sentences_CC0.tar.bz2`, el export oficial CC0-only de frases originales. La política bloquea el importador genérico/histórico; solo permite `training-cc0-export`.
- El importador `2/scripts/acquire-tatoeba-cc0-original-sentences.mjs` valida el índice oficial, el host HTTPS, el tamaño del archivo, el contenido del tar y el hash SHA-256; extrae solo `sentences_CC0.csv`. No lee traducciones, audio, nombres de colaboradores ni datos demográficos.
- Convierte ISO 639-3 a tags base DATA-30 mediante una tabla explícita; no crea tags regionales. Genera reconocimiento lingüístico, reconstrucción débil de orden, cloze y continuación; el contexto, cuando existe, es continuación entre cláusulas dentro de la misma frase.
- La exportación oficial documenta que las frases CC0 son originales y no traducciones. El importador registra hash del archivo, fecha Last-Modified, ID por frase, hash por texto, licencia y splits.
- Workflow: `.github/workflows/data30-acquire-tatoeba-cc0.yml`; artefacto privado con train/dev/test y manifiesto. La ejecución inicial falló únicamente por una aserción de test antigua que esperaba el bloqueo histórico; se corrigió para conservar el bloqueo genérico y admitir solo el export oficial. Reejecución en cola.
- PleIAs: el primer shard Parquet completo se descargó y verificó correctamente, pero sus filas Open Culture no contenían documentos CC0 elegibles. No se aceptaron sus filas Public Domain (US). Se añadió `scan-pleias-cc0-shard-candidates.mjs`, que consulta solo columnas de metadatos mediante HTTP Range, sin leer ni descargar el texto, para encontrar shards con CC0 individual y tags exactos. Workflow de escaneo: `data30-scan-pleias-cc0-shards.yml`.
- El constructor mixto ahora acepta Tatoeba CC0 y seis familias no Mozilla en total. El workflow requiere cinco artefactos centrales (ONU, Wikidata, Lexemes, tags exactos y Tatoeba) y consume PleIAs solo si existe un artefacto de shard CC0 verificado. Mantiene el gate de nueve objetivos y 30 idiomas base por objetivo; los 97 tags exactos siguen como referencia regional complementaria y no se infieren.


### Tatoeba CC0: adquisición verificada

- Workflow `47649303019`: **SUCCESS**, suite de pruebas, descarga, extracción, validación de derechos/splits y publicación del artefacto completadas.
- Archivo oficial: `sentences_CC0.tar.bz2`, 7.964.404 bytes, Last-Modified `Sat, 05 Dec 2026 06:27:15 GMT`, SHA-256 `483274b89de5ffde1c82cfbb97ffed41cbd9372effaf2cb12ca57334e41e0537`.
- 86.963 frases originales CC0 aceptadas; 20 tags base representados. Diez tags base todavía ausentes: `el, fa, id, ko, ro, ta, th, tr, ur, vi`. La distribución está muy desequilibrada: solo `en, bn, fr, ru, sv, uk` superan 100 frases.
- Supervisión creada: language-recognition 78.145; syntax 66.278; comprehension 66.278; generation 66.278; context 18.350. Las tareas derivadas son débiles y están etiquetadas como machine-derived; no se afirma que sean anotaciones expertas.
- Este artefacto ya está integrado en el constructor mixto. Tatoeba no se usa para traducción ni para regional-variant.


### PleIAs: ampliación correcta a Public Domain + CC0

- La ficha oficial de Common Corpus declara que la colección incluye contenido no sujeto a copyright y libremente licenciado; identifica `Public Domain`, `US federal public domain` y `CC0` como categorías distintas. La política de DATA-30 acepta solo etiquetas exactas por documento `Public Domain` o `CC0-1.0`; excluye explícitamente `Public Domain (US)`, `US federal public domain`, etiquetas mal escritas como `Publc Domain` y licencias desconocidas.
- El primer shard fijado ya fue descargado y verificado por SHA-256 completo. Su metadato muestra 9.301 filas `Public Domain` exactas y 30 etiquetas mal escritas `Publc Domain`; tras los filtros de texto y procedencia solo se admitieron 18 documentos, todos alemanes. El artefacto aporta language-recognition, syntax, context, comprehension y generation, pero no amplía de forma material la cobertura de los 30 idiomas.
- La política, el registro externo, las pruebas y el workflow fueron actualizados para el alcance Public Domain/CC0. La adquisición se volverá a ejecutar; no se usa el Dataset Viewer ni Mozilla.
- El escáner metadata-only se amplió para buscar tanto Public Domain como CC0, excluir PD federal estadounidense y tolerar variantes de esquema sin leer el campo `text`.

## Estado actual y límites

- ONU Parallel Corpus v1.0: adquisición completada; seis idiomas base y datos paralelos para traducción.
- Wikidata Lexeme CC0: adquisición completada; 10.280 train, 657 dev y 642 test; filas en 27/30 códigos base.
- Wikidata estructurado CC0: adquisición de relaciones para semántica; requiere artefacto reciente validado.
- Wikidata exact-language-tags CC0: workflow nuevo en ejecución; los regionales se aceptan solo si el literal RDF trae exactamente el BCP-47 esperado.
- PleIAs Common Corpus: workflow nuevo en ejecución; shard de 388.062.153 bytes fijado por revisión y SHA-256, únicamente filas Open Culture con licencia individual CC0-1.0. Los registros `Public Domain (US)` se excluyen hasta revisar jurisdicción.
- PleIAs produce reconocimiento por metadatos, reconstrucción débil del orden de palabras, predicción de segmentos adyacentes, cloze y continuación; estas cuatro tareas derivadas quedan marcadas `machine-derived`.
- Universal Dependencies 2.19: no aporta actualmente un treebank PD/CC0 compatible con los tags DATA-30.
- Mozilla Common Voice y Mozilla Data Collective: rechazados por instrucción del propietario; no hay workflows, scripts ni secreto requerido.

## Consecuencia para las nueve capacidades

| Capacidad | Estado honesto |
|---|---|
| Reconocimiento de idiomas | Falta fuente PD/CC0 independiente y adecuada |
| Morfología | Hay datos Wikidata Lexeme, cobertura parcial |
| Sintaxis | Falta fuente PD/CC0 independiente con anotaciones o datos adecuados |
| Semántica | Wikidata estructurado en adquisición; cobertura limitada a relaciones |
| Contexto | Falta corpus PD/CC0 independiente de texto contextual |
| Comprensión | Falta datos PD/CC0 independientes y evaluación fiable |
| Generación | Hay textos fuente limitados, pero falta cobertura multilingüe/contextual suficiente |
| Traducción | ONU aporta seis idiomas base; no cubre por sí solo los 30 idiomas |
| Variante regional | Falta evidencia exacta por tag regional; no inferir variantes desde idioma base |

## Regla de entrenamiento

No iniciar ni declarar entrenamiento conjunto de las nueve capacidades hasta que cada objetivo tenga datos PD/CC0 válidos, train/dev/test separados, hashes y procedencia comprobables. Los proxies derivados automáticamente deben etiquetarse como `machine-derived`, nunca como anotaciones expertas. El motor actual no demuestra por sí solo comprensión ni razonamiento.

## Próximos pasos

1. COMPLETADO: retirar Mozilla del plan activo, eliminar los tres workflows y los tres scripts, y quitar sus comprobaciones del workflow de validación. No existe dependencia operativa de `MDC_API_KEY`.
2. Buscar y verificar fuentes alternativas no Mozilla: dominio público o CC0 explícito para el contenido subyacente y, cuando aplique, para las anotaciones.
3. Priorizar adquisición multilingüe auténtica y etiquetas regionales exactas; no inventar ni extrapolar tags.
4. Completar Wikidata estructurado y auditar el artefacto.
5. Actualizar el constructor y el workflow de entrenamiento para que solo dependan de fuentes activas no Mozilla.
6. Entrenar conjuntamente las nueve tareas únicamente cuando el gate de datos y evaluación independiente se cumpla.
7. Documentar cada adquisición, exclusión, hash, cobertura, ejecución y limitación.

---

## Registro histórico

El texto histórico detallado de auditorías y fuentes anteriores se conserva abajo como rastro técnico. Cualquier mención a Mozilla en esa sección describe intentos pasados y queda supersedida por la decisión de exclusión. Los scripts/workflows Mozilla fueron eliminados de la rama activa; no deben restaurarse.

# DATA-30 — estado real de adquisición, derechos y entrenamiento (2026-12-06)

## Política de admisión vigente

**Solo se incorpora contenido cuyo material fuente esté acreditado como dominio público o CC0 verificable.** No se admite CC BY, CC BY-SA, NC/ND, C-UDA, Apache, GPL, licencias personalizadas ni material con derechos ambiguos. La licencia del empaquetado o de las anotaciones no sustituye los derechos del texto subyacente.

El clasificador reutilizable está en `2/scripts/data30-rights-policy.mjs`; sus regresiones están en `2/tests/data30-rights-policy.test.mjs`. UD y la auditoría del conjunto mixto aceptan únicamente `public-domain` y `CC0-1.0`.

## Fuentes y estado comprobado

## Selección definitiva de manifiestos para el entrenamiento conjunto

La selección queda cerrada en el registro ejecutable `2/data/source-manifests/DATA30_SELECTED_PD_CC0_TRAINING_SOURCES_2026-12-06.json`. Se requieren exactamente **cinco fuentes**:

1. **ONU Parallel Corpus v1.0 — dominio público:** traducción paralela, seis idiomas base.
2. **Wikidata Lexeme — CC0-1.0:** morfología y rasgos gramaticales; artefacto adquirido, 27/30 códigos base con filas.
3. **Wikidata estructurado — CC0-1.0:** relaciones semánticas estructuradas; adquisición aún en curso.
4. **Mozilla Common Voice Text Language Identification — CC0-1.0:** reconocimiento lingüístico; además proxies machine-derived de sintaxis, cloze/comprensión, continuación/generación y variante regional solo para tags exactos presentes en el origen.
5. **Tres corpus MDC seleccionados — CC0-1.0/dominio público según ficha individual:** pares adyacentes para contexto/generación y relaciones estructuradas del World Factbook para semántica.

**UD 2.19 no forma parte de los cinco manifiestos de entrenamiento.** Se conserva como inventario de auditoría, pero su único treebank PD/CC0 no coincide con ningún tag DATA-30; no aporta filas utilizables.

El constructor necesita las cinco fuentes porque su combinación cubre los nueve objetivos. No se admite sustituir una fuente ausente con texto sintético, corpus del proyecto ni licencias no aprobadas. El workflow actualizado ya no espera ni descarga UD como fuente de entrenamiento.

**Bloqueo operativo actual:** ONU y Wikidata Lexeme ya tienen artefactos; Wikidata estructurado sigue consultando; Common Voice y los tres corpus MDC no han publicado datos porque falta el secreto GitHub `MDC_API_KEY`. Sin ese secreto no existen los manifiestos descargables de esas dos fuentes y no se puede completar la cobertura de los nueve objetivos. Aceptar las condiciones del proveedor y guardar el token en GitHub Actions Secrets es el único paso manual; nunca compartirlo en el chat.


### ONU Parallel Corpus v1.0 — dominio público

- Fuente oficial: https://www.un.org/dgacm/en/content/uncorpus
- Run completado: `47642274267`.
- Adquisición, extracción, hash e importación completadas.
- Muestra: 2.000 alineaciones 6-way expandidas a las 30 direcciones entre ar, zh, en, fr, ru y es: **60.000 ejemplos fuente-anotados**.
- Artefacto: `data30-un-parallel-corpus-v1-47642274267`, 5.627.295 bytes; SHA-256 ZIP `1071ec7a30a843070ea7d3b2dbdc58edd256c8965d27a7212a2bba19a64e8e7d`.
- El test/dev oficial se conserva fuera del train. Esta fuente supervisa traducción, no comprensión general ni los 97 tags regionales.

### Wikidata estructurado — CC0

- Política oficial: https://www.wikidata.org/wiki/Wikidata:Licensing
- Los namespaces de datos estructurados main, Property, Lexeme y EntitySchema son CC0.
- Run anterior de relaciones estructuradas `47642435156` fue cancelado por atasco; la ejecución optimizada `47644011528` está consultando con límites y reintentos reducidos, sin artefacto todavía.
- Run de Lexeme y formas gramaticales `47643566602`: completado con éxito; 10.280 train, 657 dev y 642 test. Hubo filas en 27 de los 30 códigos base; hi, ur y no quedaron sin filas. Artefacto `data30-wikidata-lexemes-cc0-47643566602` (603.418 bytes; SHA-256 `dff0146b54292385d6950e7263143c8b06ddd285b56a7430be7cc51c3d994ab8`). El importador `2/scripts/acquire-wikidata-lexemes-cc0.mjs` guarda shards por idioma, formas y rasgos gramaticales, y separa por ID de lexema para evitar fuga entre splits.
- Workflow: `.github/workflows/data30-acquire-wikidata-lexemes.yml`.
- Los triples sirven para relaciones semánticas estructuradas; los Lexemes pueden supervisar morfología. Ninguno prueba por sí solo semántica contextual, discurso o QA.

### Mozilla Common Voice Text Language Identification — CC0

- Ficha oficial: https://mozilladatacollective.com/datasets/cmj8ddapc02c8mb07l6wyr882
- Declara CC0-1.0 y 19 millones de frases etiquetadas de más de 300 lenguas.
- Runs `47642961798` y `47643558408` completaron los controles técnicos, pero el log confirma que `MDC_API_KEY` está vacío y **no descargaron datos ni publicaron artefacto**.
- El workflow ahora intenta adquirirlo automáticamente cuando existe el secreto, y omite sin bloquear si falta.
- Bloqueo concreto: añadir el secreto `MDC_API_KEY` en https://github.com/jmpixelapp-jpg/desarrollo/settings/secrets/actions después de aceptar los términos de Mozilla Data Collective. No pegar el token en el chat ni subirlo al repositorio.
- El script conserva solo coincidencias exactas con los 97 tags DATA-30 y mantiene train/dev/test separados. Supervisa reconocimiento lingüístico, no dialecto ni calidad semántica.

### Universal Dependencies 2.19 — no hay todavía subset admisible para DATA-30

- Fuente oficial: https://universaldependencies.org/download.html
- UD contiene licencias heterogéneas por treebank; su propia guía indica revisar README y LICENSE individuales y considerar los derechos del texto original.
- La ejecución estricta `47643072407` descargó el archivo oficial (693.380.762 bytes; SHA-256 `f1f1f4974df9cc9bbe05d90004f80396ee1819d6a8479c51e8a598ef1ebac346`) y clasificó 402 treebanks: 1 PD/CC0, 3 en revisión y 398 excluidos.
- El único treebank admisible fue Old Turkish; no corresponde a un tag base actual del registro DATA-30. El inventario tiene languageLabelCount=0 y cero filas de train/dev/test importadas. La auditoría informó `NO_DATA30_TAG_MATCHING_PD_CC0_TREEBANKS`; el workflow publicó el inventario y archivos JSONL vacíos. No se importó ni se entrenó con ellos.
- Artefactos UD anteriores `47641839390` y `47642177050` quedan invalidados: el clasificador previo admitió incorrectamente material CC BY 4.0 y treebanks NC/SA. No usar esos artefactos ni sus checkpoints. El entrenamiento UD antiguo `47641106870` fue cancelado antes de publicar un checkpoint.
- Se creó una política estricta y pruebas; el run `47643072407` completó la repetición estricta y publicó un inventario de 970.636 bytes; los JSONL de importación quedaron vacíos y no se incorporó ningún ejemplo UD.
- Conclusión: UD 2.19 no aporta actualmente datos PD/CC0 compatibles para los idiomas modernos de DATA-30. Buscar treebanks alternativos únicamente si el texto y las anotaciones están ambos en PD/CC0.

### Tres corpus CC0 adicionales seleccionados del catálogo MDC

- El descubridor público `2/scripts/discover-mozilla-cc0-nlp-sources.py` completó el run `47643162995`: 57 resultados catalogados y 47 candidatos CC0 NLP relacionados con las lenguas base/tags DATA-30. Artefacto `data30-mozilla-cc0-nlp-candidates-47643162995`, 9.060 bytes, SHA-256 `ced231bfc1f434cb74b9f1c82a405b0f10983e04516f553dcf6e3c31cc9b517c`.
- Se seleccionaron tres corpus sin datos personales aparentes y con ficha que confirma derechos del contenido: Finance Sentences North American Spanish (79.655 frases limpias, locale original es-US, solo base es); Polish Public Domain 20th Century Literature (54 obras/4,22M palabras, dominio público polaco y CC0); World Factbook JSON (más de 260 entidades, datos del Gobierno de EE. UU. en dominio público y CC0).
- Script `2/scripts/acquire-mcd-cc0-text-corpora.py` y workflow `.github/workflows/data30-acquire-mcd-cc0-text.yml` creados. Producen pares machine-derived para generación/contexto y relaciones estructuradas para semántica, preservando splits por documento. No son gold.
- Descarga pendiente: requiere `MDC_API_KEY`. El run Common Voice `47642961798` comprobó que el secreto no existe; por ello no hay artefacto de estos tres corpus todavía.

### HPLT v2.0 — excluido preventivamente

- Página oficial: https://hplt-project.org/datasets/v2.0
- HPLT dice que CC0 cubre el empaquetado, pero que no posee los textos fuente y que el usuario debe verificar la legalidad del uso.
- Como no demuestra PD/CC0 para cada texto subyacente, no se incorpora ni se descarga para entrenamiento.

### Wikipedia/Wikimedia — excluido

- Los artículos y dumps no se incorporan porque sus licencias habituales CC BY-SA no satisfacen la regla PD/CC0.
- Wikidata estructurado sí se admite por separado bajo CC0.

## Motor y nueve objetivos

El workflow `.github/workflows/data30-mixed-nine-objective-training.yml` prepara un único conjunto y un modelo con nueve objetivos intercalados:

1. reconocimiento lingüístico;
2. morfología;
3. sintaxis;
4. semántica;
5. contexto;
6. comprensión;
7. generación;
8. traducción;
9. variante regional.

Fuentes auténticas verificadas actualmente:
- traducción: ONU, 60.000 ejemplos;
- semántica estructurada: Wikidata CC0, pendiente de que termine la consulta;
- morfología: Wikidata Lexeme CC0, 10.280 train / 657 dev / 642 test en 27 de 30 idiomas base;
- reconocimiento: Common Voice CC0, pendiente de credencial MDC;
- sintaxis y comprensión: objetivos débiles `machine-derived` derivados exclusivamente de frases CC0 de Common Voice;
- contexto y generación: pares derivados de fuentes CC0 (Common Voice, frases financieras en español y literatura polaca de dominio público);
- variante regional: etiqueta de idioma/variante proporcionada por Common Voice, solo cuando coincide exactamente con un tag no base del registro DATA-30.

**El corpus original generado para el proyecto queda excluido del entrenamiento** porque no tiene una dedicación PD/CC0 verificable. El constructor nuevo rechaza cualquier registro que no sea `public-domain` o `CC0-1.0`, incluso si es machine-derived.

El constructor ya no usa el corpus original ni proxies derivados de ese corpus. Requiere cinco manifiestos de adquisición: UD (inventario aunque sea vacío), ONU, Wikidata estructurado, Wikidata Lexeme, Common Voice y los tres corpus MDC CC0 seleccionados. La puerta de auditoría rechaza cualquier registro cuya base de derechos no sea PD o CC0, sea source-annotated o machine-derived. Si falta Common Voice o MDC, el entrenamiento se detiene; no degrada silenciosamente a datos no autorizados. El entrenamiento compartido no debe considerarse evidencia de dominio real mientras no existan evaluación independiente y cobertura por tag.

## Ejecuciones relevantes

- ONU `47642274267`: success, artefacto publicado.
- Common Voice `47642961798`: success técnico, sin artefacto por falta de `MDC_API_KEY`.
- Wikidata relaciones `47644011528`: in progress, sin artefacto; las dos consultas antiguas se cancelaron.
- Wikidata Lexemes `47643566602`: success, 10.280/657/642 filas train/dev/test, 27/30 idiomas con datos, artefacto CC0 publicado.
- UD estricta `47643072407`: success; 1 treebank PD/CC0 (Old Turkish), sin tag DATA-30 y cero filas importadas.
- Las ejecuciones antiguas `47641775063` y `47643857085` del entrenamiento mixto fueron canceladas antes del paso de entrenamiento; `47641744127` también fue cancelado. Los runs antiguos `47641106870`, `47641775063`, `47641744127` y `47643857085` fueron cancelados antes de producir un checkpoint utilizable. El run mixto `47644343572` superó sintaxis y tests, pero sigue esperando los seis artefactos; el paso de entrenamiento aún no ha comenzado. La validación independiente `47644343528` terminó success: `node --check`, `python -m py_compile` y `npm test` pasaron. No hay checkpoint de nueve objetivos válido en esta actualización.

## Próximos pasos bloqueantes

1. Completar la adquisición de Wikidata estructurado; el corpus Lexeme CC0 ya está adquirido, con cobertura parcial 27/30 idiomas base.
2. Mantener el inventario UD estricto publicado; no hay treebanks PD/CC0 mapeables a DATA-30 en UD 2.19.
3. Configurar `MDC_API_KEY` para descargar Common Voice CC0 y los tres corpus MDC CC0; ejecutar manualmente los workflows de Common Voice (con `enable_download=true`) y de MCD CC0.
4. Buscar corpus de sintaxis, comprensión, contexto y variantes con evidencia PD/CC0 del texto y las anotaciones.
5. Integrar solo artefactos que pasen la auditoría de derechos, integridad, splits y procedencia.
6. Cuando estén los seis artefactos verificados, ejecutar el entrenamiento conjunto de las nueve tareas y publicar checkpoint, pérdidas por tarea, manifiesto y evaluación.
7. No declarar cobertura 30/30 por objetivo hasta pasar la auditoría; tampoco declarar cobertura regional 97/97 ni competencia completa sin muestras válidas y evaluación independiente.
