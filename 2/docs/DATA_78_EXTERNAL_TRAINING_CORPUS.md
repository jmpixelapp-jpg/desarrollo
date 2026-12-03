# DATA-78 — corpus externo privado para entrenamiento auxiliar

**Autorización del propietario:** 2026-12-02.  
**Ámbito:** entrenamiento auxiliar separado del corpus original DATA-30.  
**Implementación:** importador y entrenador propios, sin dependencias nuevas.

## Fuentes

- **PleIAs Common Corpus:** material extenso, multilingüe y con licencia/procedencia por documento. Por defecto entran solo Public Domain y CC0. CC-BY-4.0 y ODC-By-1.0 exigen activar `--allow-attribution` y conservar creador, título, URL y licencia. La cobertura real de los 30 idiomas se calcula desde las filas importadas.
- **Mozilla Common Voice Scripted Speech v27.0:** frases CC0 como apoyo de superficie; no es corpus literario. Se importa solo la columna `sentence`; audio, `client_id`, rutas y demografía se descartan. No intentar identificar hablantes.
- **Tatoeba CC0:** export oficial semanal `sentences_CC0.csv`, con cuatro campos `id`, código ISO 639-3, texto y fecha. La descarga programática comprueba host oficial, tamaño, UTF-8 y SHA-256, filtra al catálogo 30 idiomas y entrena perfiles privados. Solo se usa el fichero CC0, nunca el export general CC-BY.
- **FineWeb2:** queda en revisión. Declara ODC-By 1.0 y también está sujeto a CommonCrawl Terms of Use; no se activa hasta resolver derechos/procedencia de las fuentes.

## Comandos

Preparar Common Corpus JSONL con su metadato original:

```bash
npm --prefix 2 run prepare:external-training-corpus -- --format common-corpus-jsonl --dataset-version SNAPSHOT --input ./common-corpus.jsonl
```

Preparar un TSV de frases Common Voice para un idioma/tag:

```bash
npm --prefix 2 run prepare:external-training-corpus -- --format common-voice-tsv --dataset-version v27.0 --language en --input ./validated.tsv
```

Habilitar documentos CC-BY/ODC-By con atribución:

```bash
npm --prefix 2 run prepare:external-training-corpus -- --format common-corpus-jsonl --dataset-version SNAPSHOT --allow-attribution --input ./common-corpus.jsonl
```

Descargar, preparar y entrenar el export CC0 directamente:

```bash
npm --prefix 2 run download:tatoeba-cc0-training -- --dataset-version latest
```

Entrenar perfiles desde el JSONL privado preparado:

```bash
npm --prefix 2 run train:external-language-profiles -- --input ./2/.private-training-corpus/pleias-common-corpus/SNAPSHOT/prepared-training.jsonl
```

## Modelo inicial

El primer entrenador es propio: frecuencias de caracteres n-grama (longitudes 2–4), separadas por idioma base y con holdout determinista del 10 %. Produce una señal superficial provisional de afinidad lingüística; no es un LLM, no genera semántica ni se presenta como modelo de comprensión. Solo etiqueta `trained-provisional` desde 10 documentos y 10.000 puntos de código de entrenamiento; si no alcanza ese volumen, queda como piloto insuficiente.

## Separación y límites

Los textos y modelos externos viven solo en `2/.private-training-corpus/`, excluido de Git. Nunca se fusionan con DATA-30, QA sintético o gold; no aumentan el inventario original ni elevan G-DATA-30/G-EXTRACT-30. No se infiere variante regional desde una etiqueta base. Se conservan licencia, URL y atribución por documento; los informes no contienen texto fuente.


## CI DATA-78 — validación de código confirmada

Workflow Área 2→3 [46870929075](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46870929075), SHA probado `133d08f751b170036e3c71bcc934db3ca2f13648`: typecheck/build de Áreas 2 y 3 success; suite Área 2 **1.047/1.047 pass**; auditoría QA 30/97 success; suite Área 3 **2.235/2.235 pass**; integración real 2→3 **16/16 pass**. La prueba del n-grama propio pasó. Esto verifica implementación y fixtures; la preparación y entrenamiento con archivos de corpus externos reales siguen pendientes de incorporar los archivos de origen licenciados a `2/.private-training-corpus/`.


La descarga directa Tatoeba requiere conexión de red desde el equipo que ejecuta el comando. El contenedor de esta sesión no resuelve DNS externo; por eso se integró la vía ejecutable y sus pruebas, sin afirmar que el corpus real ya fue importado.


## DATA-78.1 — CI de la descarga y parser Tatoeba CC0

CI Área 2→3 [46873251214](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873251214), SHA `8401b7a7466d59b7ceaf5b5f6bec8556fa6a7c48`: success; typecheck/build Área 2/3; Área 2 **1.049/1.049 pass**; auditoría QA 30/97 success; Área 3 **2.241/2.241 pass**; integración 2→3 **16/16 pass**. Se validó parser CC0 en en/cmn/ben, licencia, mapeo y rechazos. El archivo CC0 completo no se descargó desde esta sesión por bloqueo DNS; su descarga/entrenamiento real siguen pendientes en un equipo con red.


## Importación Common Voice multilingüe (v27.0)

Descarga en Mozilla Data Collective los paquetes CC0 Scripted Speech v27.0 para los locales objetivo y extrae sus carpetas en un directorio común. Conserva el layout estándar `.../<locale>/validated.tsv` (no necesitas copiar los MP3). Ejecuta:

```bash
npm --prefix 2 run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root
```

El escáner recorre directorios sin seguir enlaces simbólicos, toma solo `validated.tsv` bajo carpetas cuyo locale coincide con el catálogo de Área 2, conserva exclusivamente `sentence` y descarta IDs, rutas de audio y datos demográficos. Informa los idiomas y tags realmente presentes y los faltantes entre 30 idiomas/97 tags; no infiere regionales. El JSONL y los perfiles resultantes quedan privados en `.private-training-corpus/mozilla-common-voice/v27.0-multi/`.


## DATA-78.2 — CI del importador Common Voice multiidioma

CI Área 2→3 [46874863456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46874863456), SHA `f93e095a18eff1bb10301854a1b25fcdcc6386c5`: success. Typecheck/build Área 2/3; Área 2 **1.051/1.051 pass**; QA 30/97 success; Área 3 **2.243/2.243 pass**; integración 2→3 **16/16 pass**. La suite valida scanner multi-locale, filtro de locale desconocido y deduplicación independiente por tag. No se declara descarga/entrenamiento con corpus real; requiere colocar los paquetes oficiales CC0 en la carpeta local indicada.


## DATA-102 — fijación verificable de versión del export CC0

La descarga ya no acepta una etiqueta de versión sin contrastarla con el índice oficial. Lee `https://downloads.tatoeba.org/exports/`, exige exactamente una entrada `sentences_CC0.csv`, obtiene su fecha y byteLength, comprueba los bytes recibidos y vuelve a leer el índice tras la transferencia. `--dataset-version latest` adopta la fecha real observada; una versión fechada solo se acepta si coincide con el archivo que sirve el host.

El informe privado incluye tamaño esperado y recibido, hora de la fila del índice, `Last-Modified`, `ETag`, SHA-256 y cobertura fuente demostrada para los 30 idiomas/97 tags. Las variantes regionales solo se cuentan cuando existe un tag exacto y explícito; no se heredan del idioma base.

En la consulta oficial del 2026-12-03, el índice mostraba `28-Nov-2026 06:13` y 41.873.338 bytes para `sentences_CC0.csv`. Es un dato de publicación, no una descarga ejecutada por esta sesión. Los datos importados y el modelo siguen siendo locales en `2/.private-training-corpus/`; no se incluyen en Git. Ficha detallada: [DATA-102](DATA_102_TATOEBA_CC0_RELEASE_VERIFICATION.md).


## DATA-102.1 — complementar los diez idiomas que no aparecen en Tatoeba CC0

El catálogo de Mozilla Data Collective v27.0 publica locales CC0-1.0 para coreano (`ko`), urdu (`ur`), turco (`tr`), persa (`fa`), indonesio (`id`), vietnamita (`vi`), griego (`el`), rumano (`ro`), tailandés (`th`) y tamil (`ta`). Son los diez idiomas base que no aparecen en el listado de frases Tatoeba CC0 cotejado contra los 30 objetivos.

El paquete de audio no se integra. Descarga los locales necesarios, conserva solo `validated.tsv` y ejecuta el comando multidioma ya implementado. El importador retiene solo `sentence`, rechaza/omite filas sin licencia CC0 o idioma admitido, y mide cobertura real. La tabla de locales y tamaños publicados es evidencia de disponibilidad en el catálogo, no de importación completada. Véase [DATA-102](DATA_102_TATOEBA_CC0_RELEASE_VERIFICATION.md).


## DATA-103 — corpus textual validado y variantes exactas Common Voice

El importador ahora reconoce `validated_sentences.tsv`, que contiene una fila por frase validada con los campos `sentence_id`, `sentence` y `variant`. Por locale, prefiere este fichero textual y omite el `validated.tsv` de clips; solo usa el segundo como fallback cuando no existe el primero. Una variante se acredita solo si su valor coincide exactamente con un tag del catálogo y con el idioma base del locale. La ficha [DATA-103](DATA_103_COMMON_VOICE_VALIDATED_SENTENCE_CORPUS.md) registra las cifras publicadas por cinco datasheets (ur/ta/fa/th/el), separadas explícitamente de cualquier conteo ingerido localmente.
