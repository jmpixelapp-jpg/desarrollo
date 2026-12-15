# DATA-30 — auditoría de fuentes para idiomas con menor cobertura

**Fecha de revisión:** 2026-12-15  
**Alcance:** solo `2/`; investigación de fuentes y selección de candidatos. Esta revisión no descarga ni incorpora corpus.

## 1. HPLT v3.0: candidato de escala, no admitido

La publicación HPLT v3.0 ofrece mapas de descarga por idioma, shards JSONL con Zstandard y manifiesto agregado. Aunque la ficha declara CC0 para el empaquetado, aclara que HPLT no es titular del texto subyacente. La licencia del empaquetado no acredita por sí sola los derechos de cada documento.

El manifiesto consultado registra:

| Código | Idioma | Documentos | Tokens | Shards | Bytes comprimidos |
|---|---|---:|---:|---:|---:|
| `ces_Latn` | Checo | 107,802,248 | 126,248,065,449 | 11 | 182,916,484,191 |
| `ukr_Cyrl` | Ucraniano | 80,026,949 | 81,215,575,658 | 8 | 137,162,019,051 |

Son estadísticas publicadas, no datos adquiridos, aceptados, preparados ni consumidos por DATA-30.

- Catálogo: https://hplt-project.org/datasets/v3.0
- Manifiesto: https://data.hplt-project.org/three/sorted/manifest.json
- Mapas: https://data.hplt-project.org/three/sorted/ces_Latn.map y https://data.hplt-project.org/three/sorted/ukr_Cyrl.map

**Decisión:** no admitir los shards HPLT como entrenamiento hasta que los derechos del texto subyacente puedan verificarse por documento. No asignar variantes regionales a partir de la etiqueta base.

## 2. Fuentes de dominio público más específicas

### 2.1 PleIAs/Czech-PD — checo

La ficha declara 1,585 títulos y 259,435,959 palabras, recuperadas de Internet Archive y bibliotecas patrimoniales europeas. La política de curación retiene títulos publicados antes de 1884 para limitar la verificación de derechos; la ficha describe el corpus como dominio público en todos los territorios.

- Ficha y descripción: https://huggingface.co/datasets/PleIAs/Czech-PD
- Manifiesto/README: https://huggingface.co/datasets/PleIAs/Czech-PD/blob/main/README.md
- Archivo `czech_pd_1.parquet`: 1.29 GB; SHA-256 publicado: `3dc0d0f2d914d44852276bf6d38aab7e0014652e7866101e7490da08233b3600`.
- Archivo `czech_pd_2.parquet`: 7.94 MB; SHA-256 publicado: `7b263f8031155ce33b02d4f01ec8e2c4705ef7c63d9065b09b9241d4162a2991`.

La disponibilidad de un shard pequeño facilita una futura inspección técnica, pero no prueba que haya sido descargado o validado por DATA-30. Antes de importarlo hay que inspeccionar los campos reales del Parquet, comprobar idioma/texto/identificador/fuente/licencia por fila, recuperar título y procedencia original cuando estén disponibles y validar hashes contra el artefacto descargado.

### 2.2 PleIAs/Ukrainian-CulturalHeritage-Books — ucraniano

La ficha describe 19,574 archivos digitalizados de Internet Archive y 462 millones de palabras. Indica que la colección se limita a títulos publicados antes de 1884 para reducir la incertidumbre de derechos y declara dominio público en todas las regiones.

- Ficha: https://huggingface.co/datasets/PleIAs/Ukrainian-CulturalHeritage-Books

La propia ficha indica que la colección contiene obras culturales digitalizadas y que la calidad OCR puede variar. El volumen anunciado no equivale a registros validados por DATA-30. La importación debe conservar el identificador del objeto, la URL de origen, título, autor, fecha, licencia/estado de derechos y hash; los registros sin metadatos suficientes se rechazan o quedan en cuarentena.

### 2.3 BYOB Public-Domain Book Corpus — fuente secundaria multilingüe

La ficha declara CC0-1.0 y textos procedentes de Project Gutenberg, Standard Ebooks, Internet Archive y Wikisource. Declara cobertura de checo y ucraniano, pero también advierte que el aparato editorial de Wikisource puede tener CC-BY-SA y que el dominio público debe comprobarse en la jurisdicción aplicable.

- Ficha: https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus

Es un candidato de respaldo, no una autorización automática de cada obra. Preferir registros fuente-tagged y manifiestos por obra; no consumir cachés pretokenizadas ni textos consolidados sin poder recuperar la procedencia individual.



## 2.4 PluG / PluG2 — corpus histórico ucraniano con metadatos regionales

**Candidato nuevo prioritario para evaluación técnica; no importado ni admitido todavía.** El artículo de datos de Shvedova y Lukashevskyi (2026) describe 42.000 textos y 58,1 millones de tokens, con metadatos por documento para autor, fecha, estilo, género, ortografía, región, fuente y publicación. El artículo informa que PluG cubre textos ucranianos publicados entre 1816 y 1954, revisados manualmente para identificar autores cuyas obras son de dominio público; advierte además de casos de autores rehabilitados póstumamente que requieren comprobación específica. PluG2 incorpora aproximadamente 15 millones de tokens adicionales en ortografía occidental Zhelekhivka, útil como evidencia histórica/ortográfica específica, no como variante BCP 47 moderna inferida.

- Artículo y descripción metodológica: https://openhumanitiesdata.metajnl.com/articles/552
- Repositorio de datos: https://github.com/Dandellionv/pluperfect_grac
- Depósito Zenodo: https://doi.org/10.5281/zenodo.19482961
- Licencia declarada del conjunto: **CC BY 4.0**; la importación requeriría habilitar atribución explícita y conservar cita, autor, título, URL, licencia y aviso de modificaciones.
- Formatos descritos: textos UTF-8 individuales, metadatos PSV y XML.

**Puerta de admisión propuesta:** fijar versión/revisión y hashes de archivos; leer primero solo metadatos; verificar consistencia texto↔registro; comprobar los campos de derechos/autor y excluir/quarantinar autores o registros con excepciones legales; separar PluG de PluG2 por sistema ortográfico; conservar la atribución CC BY 4.0 en cada registro; ejecutar deduplicación y partición por obra/autor antes del entrenamiento. No convertir el año de publicación por sí solo en prueba suficiente de dominio público ni equiparar Zhelekhivka a una variante regional actual.

**Estado de esta revisión:** paper y ficha de repositorio consultados; **cero documentos descargados por DATA-30**, cero registros admitidos y cero muestras del optimizador. La descripción y los recuentos son datos publicados por los autores, no cobertura efectiva del proyecto.

## 3. OPUS SUMMA — auxiliar paralelo ucraniano

La ficha OPUS declara CC0 y publica un corpus inglés–ucraniano.

- Ficha: https://opus.nlpl.eu/datasets/SUMMA

Puede ayudar a preparar/evaluar tareas paralelas, pero no reemplaza corpus monolingüe narrativo ni demuestra dominio de variantes regionales. Antes de incorporarlo se debe fijar una versión, verificar los archivos y licencias, preservar IDs de segmentos/documentos y separar train/validation/test por documento fuente para evitar fuga entre particiones.

## 4. Plan de implementación DATA-30

1. **Inspección de artefactos:** consultar metadatos y esquema de Parquet de Czech-PD y Ukrainian-CulturalHeritage-Books; fijar revisión/commit, nombres, tamaños y hashes.
2. **Importación acotada:** empezar por una muestra reproducible pequeña, sin API keys, con límite de bytes y documentos configurable. No descargar los shards HPLT completos.
3. **Derechos y trazabilidad:** guardar dataset, revisión, identificador de obra, URL fuente, autor, fecha, estado de derechos, jurisdicción declarada, licencia, idioma detectado, hash del texto y hash del artefacto. No convertir automáticamente el estado del dataset en licencia individual cuando el registro no lo sustente.
4. **Preparación:** normalización Unicode NFC, conservación del texto original, validación de idioma/script, deduplicación por hash, detección de OCR defectuoso y cuarentena de registros incompletos.
5. **Particiones:** dividir por obra/autor antes de crear ventanas de entrenamiento; impedir que fragmentos de la misma obra crucen train/validation/test.
6. **Entrenamiento:** incorporar solo registros elegibles según la política externa de `2/`; medir recibidos, aceptados, rechazados, preparados, elegibles y realmente seleccionados por el optimizador, por idioma y variante.
7. **Evaluación:** holdout independiente para checo y ucraniano; reportar métricas separadas. No inferir 97 variantes regionales a partir de corpus que solo declaran idioma base.

## 5. Estado verificable de esta auditoría

- HPLT: manifiesto/mapas consultados; **cero documentos adquiridos por esta revisión**; no admitido aún por incertidumbre de derechos del contenido.
- Czech-PD: ficha y metadatos de archivos consultados; **cero archivos descargados por DATA-30**.
- Ukrainian-CulturalHeritage-Books: ficha consultada; **cero documentos descargados por DATA-30**.
- BYOB: ficha consultada; **cero documentos descargados por DATA-30**.
- OPUS SUMMA: ficha consultada; **cero segmentos descargados por DATA-30**.
- No se modifica la allowlist/política de entrenamiento: ninguna fuente nueva queda autorizada por este informe.
- No se declara aumento de cobertura entrenable, aprendizaje ni mejora de calidad.

## Fuentes consultadas

- https://hplt-project.org/datasets/v3.0
- https://huggingface.co/datasets/PleIAs/Czech-PD
- https://huggingface.co/datasets/PleIAs/Ukrainian-CulturalHeritage-Books
- https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus
- https://opus.nlpl.eu/datasets/SUMMA

## 2.5 PluG: inspección técnica de metadatos, sin descarga de textos — 2026-12-15

Se verificó directamente el repositorio público `Dandelliony/pluperfect_grac` y se fijó la revisión `27e503ecc2b553d52bfc121b8320144bb25294d8`. El árbol GitHub consultado devolvió 59.013 entradas y marcó `truncated=true`; por ello no se afirma que el inventario completo de archivos haya sido recorrido. Sí se identificaron dos archivos raíz de metadatos con blobs Git verificables:

- `PluG_metadata.psv`: 18.513.955 bytes; Git blob SHA-1 `d3d4303030b5a0ddb0f5f42b519e8f1660daee67`.
- `PluG2_metadata.psv`: 17.473.448 bytes; Git blob SHA-1 `ba51dcc47c0ca5cda9cc6926ae5f32a6d62cb1d2`.

Se incorporó `scripts/inspect-plug-metadata.mjs` y el comando `npm run inspect:plug-metadata`. El inspector descarga únicamente esos metadatos desde la revisión fijada, aplica límite de 20 MiB por archivo, valida el Git blob SHA-1 antes de analizarlos y emite agregados sin rutas/textos de obras. No descarga archivos de texto ni genera recibos de adquisición. La prueba `tests/inspect-plug-metadata.test.mjs` cubre PSV con delimitadores y saltos de línea entrecomillados, columnas duplicadas, filas malformadas, separación de fechas y hashes fijados.

**Hallazgo importante de esquema:** los metadatos contienen columnas separadas `Date` y `Publication Year`. Una fila observada tiene `Date=1816` y `Publication Year=1969`; por tanto no deben tratarse como el mismo concepto ni usarse indistintamente para justificar dominio público. También existe `Author 1 Birthday`, pero no es una fecha de fallecimiento. El artículo describe excepciones para autores nacidos después de 1900 solo cuando murieron antes de 1954 y no fueron víctimas de represión política; los campos de metadatos por sí solos no prueban ambas condiciones. Los registros anónimos o con autoría/fechas incompletas deben quedar en cuarentena.

PluG y PluG2 se registraron en `data/external-training-sources/registry.json` como `candidate-metadata-only-pinned-inspection-pending`: licencia declarada CC BY 4.0, atribución obligatoria, importación de textos deshabilitada, entrenamiento deshabilitado y efecto nulo sobre inventario DATA-30. PluG2 conserva ortografía Zhelekhivka separada; no se transforma en una variante regional moderna por inferencia.

**Ejecución pendiente:** el inspector aún no se ha ejecutado en el runner del proyecto contra ambos archivos completos. Hasta que esa ejecución valide ambos blobs y produzca agregados, no se informan conteos reales de filas ni documentos elegibles. No se ha descargado ni admitido ningún texto PluG.

Fuentes: artículo de datos y método de PluG (Shvedova y Lukashevskyi, 2026), repositorio público fijado y sus metadatos PSV. La licencia del conjunto no sustituye el control de derechos por obra y autor.
