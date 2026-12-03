# DATA-108 — Common Voice: corpus textual validado y variantes exactas

**Área:** 2 — adquisición y preparación de datos en 30 idiomas  
**Release:** Common Voice Scripted Speech v27.0 / `cv-corpus-27.0-2026-09-11`  
**Licencia declarada:** CC0-1.0  
**Estado:** parser, scanner, registro y pruebas implementados; descarga e ingestión de los paquetes reales pendientes de ejecutar en un entorno autorizado con red.

## Por qué se añade una ruta específica

El importador anterior solo leía `validated.tsv`, una tabla de clips que combina la frase con campos relativos al audio y, potencialmente, a quien lo grabó. La ficha de Common Voice documenta además un fichero separado `validated_sentences.tsv`, con una fila por cada frase validada y estos campos:

- `sentence_id`
- `sentence`
- `variant`
- `sentence_domain`
- `source`
- `is_used`
- `clips_count`

Ese archivo es mejor fuente para esta tarea: trae frases validadas sin necesitar el audio, y expone un campo `variant` que puede aportar evidencia regional cuando su valor coincide exactamente con uno de los 97 tags admitidos.

## Cambio del importador

En `scripts/prepare-external-training-corpus.mjs`:

1. `parseCommonVoiceValidatedSentencesTsv` comprueba las columnas `sentence_id` y `sentence`, rechaza IDs repetidos, conserva solo la frase y su ID de fuente, y filtra mediante la licencia CC0.
2. La carpeta locale establece el idioma base. El campo `variant` solo establece una variante cuando coincide exactamente con un tag del catálogo y pertenece al mismo idioma base.
3. Un valor libre como `Pakistan Urdu`, `Brazilian Portuguese` o `English` no se convierte automáticamente en `ur-PK`, `pt-BR` o `en-US`. Si no coincide exactamente, se registra únicamente el idioma del locale.
4. El scanner reconoce ambos archivos. Por cada locale prefiere `validated_sentences.tsv`; usa `validated.tsv` únicamente cuando no hay corpus textual validado dedicado para ese locale. Así evita contar dos veces la misma publicación y evita preferir filas de clips frente al fichero textual de frases validadas.
5. Si solo existe `validated.tsv`, el fallback sigue conservando exclusivamente `sentence`; no copia IDs de hablante, rutas de audio ni metadatos demográficos.
6. Los informes privados conservan tamaño, SHA-256, tipo de fichero y cobertura por idioma/tag, nunca las superficies de texto.

## Datos de catálogo publicados — muestra verificable

Las fichas de Mozilla Data Collective para la release v27.0 publican estas cifras de frases validadas:

| Locale | Frases validadas publicadas | Total de frases | Archivo completo publicado |
|---|---:|---:|---:|
| Urdu (`ur`) | 21.834 | 73.617 | 5,79 GB |
| Tamil (`ta`) | 118.292 | 118.842 | 8,58 GB |
| Persa (`fa`) | 58.854 | 354.991 | 10,46 GB |
| Tailandés (`th`) | 64.491 | 186.193 | 8,38 GB |
| Griego (`el`) | 8.950 | 11.746 | 772,78 MB |

Fuentes originales de las fichas:
- [Urdu — Mozilla Data Collective](https://mozilladatacollective.com/datasets/cmu5x1w3400cyo107st8cgsoq)
- [Tamil — Mozilla Data Collective](https://mozilladatacollective.com/datasets/cmu5x7cbc00dqo1071wdidlpf)
- [Persian — Mozilla Data Collective](https://mozilladatacollective.com/datasets/cmu5xazgy00finq074vaqo1b3)
- [Thai — Mozilla Data Collective](https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5)
- [Greek — Mozilla Data Collective](https://mozilladatacollective.com/datasets/cmu62fru800nko107kvyi4hrc)

**Importante:** esos números son estadísticas publicadas por el catálogo/datasheet, no resultados de ingestión local. No se suman todavía a DATA-30 ni al corpus externo privado. Las páginas de catálogo muestran paquetes comprimidos completos que contienen audio; para este proyecto se debe extraer únicamente `validated_sentences.tsv`, no conservar MP3, `validated.tsv`, IDs de hablantes o demografía. El Data Collective requiere aceptar sus términos de descarga y prohíbe identificar a los hablantes o re-alojar/re-distribuir los datasets.

## Extracción privada sin guardar audio

Para no conservar el archivo completo del paquete de varios GB, se añade un extractor en streaming que lee el tar.gz secuencialmente y escribe únicamente el miembro `validated_sentences.tsv` del locale solicitado. Los miembros de audio y demás archivos se descartan mientras se leen; no se extraen a disco ni se suben al repositorio.

Comando:

```bash
npm --prefix 2 run extract:common-voice-text -- --archive ./common-voice-ur.tar.gz --language ur --dataset-version v27.0
```

El TSV resultante y su manifiesto privado quedan bajo:

```
2/.private-training-corpus/mozilla-common-voice/source-v27.0/ur/validated_sentences.tsv
2/.private-training-corpus/mozilla-common-voice/source-v27.0/ur/extraction-report.json
```

El manifiesto conserva hash SHA-256 del paquete original y del TSV extraído, byte lengths, entrada tar seleccionada, locale y release, y estados `audioExtracted:false` y `speakerMetadataExtracted:false`. No guarda la ruta original completa del paquete.

Repite la operación por cada locale exacto que vayas a incorporar. No cambies el nombre del locale para representar una variante regional que el archive no declare. El extractor registra el hash SHA-256 y exige que la entrada tar sea un archivo regular bajo la carpeta del locale; rechaza symlinks/rutas inseguras, archivos duplicados y sobrescrituras. El extractor no descarga paquetes ni evita la aceptación de términos requerida por Mozilla Data Collective.

Después de extraer uno o varios locales, prepara el lote privado:

```bash
npm --prefix 2 run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir 2/.private-training-corpus/mozilla-common-voice/source-v27.0
```

## Procedimiento de importación

Descargar los paquetes v27.0 de los locales que se vayan a incorporar, extraer únicamente el árbol que contiene `<locale>/validated_sentences.tsv` y ejecutar:

```bash
npm --prefix 2 run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root
```

El informe resultante debe determinar las cantidades reales aceptadas por idioma y tag, las frases duplicadas y los idiomas/tags que faltan. No se debe copiar al registro el número publicado de la ficha como si fuese una importación ya ejecutada.

## Pruebas

La suite `tests/external-training-corpus.test.mjs` cubre:
- lectura de `sentence_id`, `sentence` y `variant`;
- promoción a tag regional solo para un valor BCP 47 exacto y registrado;
- fallback a idioma base ante etiquetas libres;
- rechazo de IDs de frase duplicados;
- preferencia de `validated_sentences.tsv` sobre `validated.tsv` por locale;
- exclusión de metadatos de hablantes/audio/demografía.

## Límites invariables

- Common Voice es una fuente auxiliar de frases validadas, no un corpus literario extenso.
- CC0 solo; los archivos permanecen en el workspace privado `2/.private-training-corpus/`.
- No re-alojar ni redistribuir el dataset de Mozilla.
- No elevar G-DATA-30/G-EXTRACT-30, no modificar DATA-30, no iniciar interpretación y no tocar las carpetas 1/ o 3/.


El extractor streaming `scripts/extract-common-voice-text-archive.mjs` tiene pruebas en `tests/common-voice-text-archive-extractor.test.mjs`: conserva solo el TSV y un manifiesto privado, descarta un miembro de audio de fixture, rechaza locales equivocados y path traversal, y comprueba hashes de entrada/salida. Los archivos de entrada quedan a cargo del operador y no se copian a Git.
