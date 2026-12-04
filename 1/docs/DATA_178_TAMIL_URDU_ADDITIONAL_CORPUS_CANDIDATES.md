# DATA-178 — fuentes adicionales para Tamil y Urdu: metadatos y puertas de derechos

> **HISTÓRICO / REFERENCIA-ONLY — NO EJECUTAR:** los candidatos Tamil/Urdu enumerados aquí son referencias bibliográficas anteriores, no una lista de fuentes autorizadas para descarga, importación, análisis, entrenamiento o integración. No intentar completar los volúmenes a partir de esos datasets bajo la política vigente. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md).


**Fecha de revisión:** 2026-12-03  
**Área:** 1 — adquisición lingüística  
**Estado:** cuatro candidatos registrados; cero descargas, cero importaciones y cero registros añadidos.

## Motivo

La última captura Tatoeba sigue siendo de 115.414 registros: Urdu 2.840 y Tamil 574. La cobertura 30/30 indica presencia, no suficiencia. Esta revisión localizó fuentes adicionales para estudiar un top-up real, pero no las habilita automáticamente.

## Candidatos registrados

| ID | Idioma | Fuente | Información publicada | Estado |
|---|---|---|---|---|
| `indiccorp-v2-ta` | Tamil | AI4Bharat IndicCorpV2 | `data/ta.txt`, aprox. 11,8 GB; hash publicado | Bloqueado por derechos/procedencia por documento |
| `indiccorp-v2-ur` | Urdu | AI4Bharat IndicCorpV2 | `data/ur.txt`, aprox. 5,59 GB; hash publicado | Bloqueado por derechos/procedencia por documento |
| `mozhi-ai-tamil-corpus` | Tamil | mozhi-ai Tamil Corpus | 8.682 documentos, aprox. 547K filas y 554.078 palabras; fuente, URL y licencia por fila declaradas | Bloqueado por revisión de licencias por fila y share-alike del agregado |
| `alif-urdu-preview` | Urdu | ALIF Urdu Corpus AUC | Preview de 5.000 filas; campos Data, Category y Source; CC BY-SA 4.0 | Bloqueado por auditoría de derechos y procedencia de cada fuente |

### AI4Bharat IndicCorpV2

La ficha del dataset declara CC0-1.0 para el conjunto creado por AI4Bharat. Las páginas de archivo consultadas informan los tamaños y SHA-256 que ahora se registran en `source-candidate-review.json`. La ficha y el artículo describen, sin embargo, una colección construida principalmente mediante recopilación/crawl de artículos de noticias de sitios indios. Los ficheros de texto publicados no proporcionan en su esquema un URL/licencia por línea.

**Decisión:** la declaración CC0 del conjunto no se convierte automáticamente en prueba de derechos de cada texto subyacente. Antes de importar hay que fijar el commit para ambos archivos, descargar y verificar bytes/hash, y resolver derechos, privacidad, takedown y origen de las páginas. Hasta entonces sigue bloqueado.

### mozhi-ai Tamil Corpus

La ficha del agregado publica CC BY-SA 4.0 y declara campos por fila para `source`, `url`, `license`, fecha, score de idioma/calidad, dominio y registro. Sus estadísticas separan 8.155 documentos CC0 atribuidos a IndicCorpV2, 488 CC BY-SA atribuidos a Wikipedia y 39 de dominio público atribuidos a Project Madurai.

**Decisión:** no importar el Parquet completo como si tuviera una sola licencia CC0. Primero hay que validar el URL y licencia de cada fila elegible, decidir si el subconjunto CC0 puede extraerse sin incumplir la licencia/share-alike del agregado y excluir filas con derechos, origen, PII o calidad no verificables. Los 547K registros mostrados por el visor no son 547K documentos independientes ni un volumen adquirido por Motor Literario.

### ALIF Urdu Corpus AUC

El preview de Orature declara CC BY-SA 4.0 y 5.000 ejemplos. Sus campos incluyen categoría y fuente. La descripción indica contenido relacionado con Common Crawl, traducciones de FineWeb, sitios de noticias, corpus preexistentes, libros procesados por OCR y blogs.

**Decisión:** el permiso publicado para el preview no sustituye una auditoría de derechos de cada fuente subyacente, en particular textos web, traducciones y libros. No usar como gold ni mezclar fuentes heterogéneas hasta tener trazabilidad y revisión jurídica/privacidad por documento.

## Fuentes descartadas para entrenamiento general

- Los corpus USTRC, CLEU y COUNTER de UCREL/Lancaster se publican con CC BY-NC-SA 4.0. No se incorporan al entrenamiento general; pueden estudiarse por separado como evaluación de reutilización de texto, respetando su licencia no comercial y evitando entrenamiento con benchmarks.
- Tamil Literature Corpus del Mozilla Data Collective declara CC BY-NC-SA 4.0. No se habilita para entrenamiento general sin confirmar que el uso previsto del producto no sea comercial y revisar el alcance de la licencia.
- Los corpus Urdu de Rana Printers y Kaleem también declaran CC BY-NC-4.0; se mantienen fuera de la lista de entrenamiento general mientras la compatibilidad de uso no comercial no esté resuelta.

## Reglas de admisión

1. No descargar ni entrenar un candidato con derechos subyacentes desconocidos.
2. Conservar fuente, versión/commit, locale/script, URL de procedencia, licencia, hash y fecha para cada unidad importada cuando la fuente proporcione esos datos.
3. Separar por licencia; no tratar un agregado mixto como CC0.
4. Aplicar filtros de PII/contacto, calidad, idioma/script, duplicados y takedown antes de admitir registros.
5. Persistir únicamente en almacenamiento privado excluido de Git.
6. No convertir los contadores de proveedor en registros adquiridos, ni los borradores generados en corpus empírico o gold.

## Efecto contabilizado

| Indicador | Cambio por DATA-178 |
|---|---:|
| Candidatos metadata-only registrados | +4 |
| Fuentes nuevas descargadas | 0 |
| Registros nuevos importados | 0 |
| Entrenamiento adicional | No |
| Aumento de Tamil/Urdu en el corpus | 0 |

La ampliación de candidatos acelera la siguiente decisión de adquisición sin debilitar la puerta de derechos. La distribución Tatoeba anterior permanece sin cambios.

## Referencias consultadas

- AI4Bharat IndicCorpV2: https://huggingface.co/datasets/ai4bharat/IndicCorpV2
- IndicCorpV2 Tamil file: https://huggingface.co/datasets/ai4bharat/IndicCorpV2/blob/main/data/ta.txt
- IndicCorpV2 Urdu file (pinned revision): https://huggingface.co/datasets/ai4bharat/IndicCorpV2/blob/2d7285e6ce14fdb3fb2449c9f89427b9f582ac3f/data/ur.txt
- AI4Bharat ACL paper: https://aclanthology.org/2023.acl-long.693/
- mozhi-ai Tamil Corpus: https://huggingface.co/datasets/mozhi-ai/tamil-corpus
- ALIF Urdu Corpus AUC: https://huggingface.co/datasets/orature/ALIF_Urdu_Corpus_AUC
- USTRC: https://ucrel.lancs.ac.uk/textreuse/ustrc.php
- COUNTER: https://ucrel.lancs.ac.uk/textreuse/counter.php
- Tamil Literature Corpus: https://mozilladatacollective.com/datasets/cmq822h8z011mmk075b4mxi6t
- Rana Printers Urdu Literature Corpus: https://mozilladatacollective.com/datasets/cmiq9pmmx0050ns07s0vgvobm
- Kaleem Art Press Urdu Literature Corpus: https://mozilladatacollective.com/datasets/cmiq9o5rn004wns07zry0skak
