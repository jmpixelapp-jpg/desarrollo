# DATA-30 — descubrimiento internacional de corpus y límites de uso

**Fecha:** 2026-12-08  
**Área:** DATA-30, carpeta `2/`  
**Alcance:** investigación de fuentes globales; no implica descarga ni admisión automática.

## Resultado 1 — BYOB Public-Domain Book Corpus (candidato de preentrenamiento)

Ficha pública: https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus

La ficha declara CC0-1.0, corpus de literatura/filosofía/ciencia de dominio público y uso para preentrenamiento de modelos de lenguaje. Declara fuentes Project Gutenberg, Standard Ebooks, Internet Archive y Wikisource; indica 252.391.613 filas, tamaño publicado de 36,3 GB y tiers desde 523 millones hasta 10.184 millones de caracteres. Entre los idiomas mencionados aparecen inglés, francés, alemán, italiano, español, portugués, neerlandés, sueco, danés, noruego, finés, polaco, húngaro, checo, latín, griego y ucraniano.

**Decisión:** candidato global de alta prioridad para auditoría por obra, no aprobado todavía para ingestión. La ficha declara CC0 para el conjunto, pero también advierte que el aparato editorial de Wikisource puede ser CC BY-SA y que el texto fue normalizado NFKD. Antes de importar deben verificarse los manifiestos por autor/obra, la fuente concreta, la edición, la licencia de cada transcripción y las jurisdicciones relevantes. El propio curador declara una exclusión deliberada de todo contenido ruso, por lo que no resuelve la cobertura rusa ni cubre por sí solo los 30 idiomas. El corpus es descrito como English-dominant y no tiene etiquetas narrativas supervisadas.

No descargar los 36,3 GB completos como primer paso. Primero obtener el inventario/índices de autores y obras, medir qué títulos y tags del proyecto coinciden y descargar únicamente unidades exactas que superen revisión de procedencia y derechos. No mezclar sus datos con el corpus original del proyecto.

## Resultado 2 — FLORES+ (evaluación, no entrenamiento)

Ficha oficial: https://huggingface.co/datasets/openlanguagedata/flores_plus

FLORES+ versión 5.0 declara licencia CC BY-SA 4.0, 231 variedades lingüísticas y 997 frases dev + 1.012 devtest por variedad. La ficha oficial especifica expresamente que su finalidad es evaluar NLP multilingüe y que **no debe usarse como datos de entrenamiento**. El acceso a los ficheros exige aceptar condiciones y autenticarse en Hugging Face; la ficha también solicita no redistribuir públicamente los archivos.

**Decisión:** no incorporar a entrenamiento ni descargar mediante credenciales. Conservar como candidato de evaluación externa futura, sujeto a sus condiciones de acceso y a una política de no contaminar el holdout. Sus tags ISO 639-3/script/glottocode pueden ayudar a mapear cobertura, pero no se deben equiparar automáticamente a las 97 variantes DATA-30.

## Resultado 3 — CommonLingua-Train (candidato para identificación lingüística auxiliar)

Ficha pública: https://huggingface.co/datasets/PleIAs/CommonLingua-Train

La ficha consultada declara 2,48 millones de párrafos, 351 valores de idioma, 120 fuentes y 14 valores de licencia. Incluye ejemplos de filas de dominio público y también muchas filas CC-BY-SA. Su propósito es entrenar identificación de idioma, no comprensión narrativa.

**Decisión:** candidato de alta prioridad para un clasificador auxiliar de identificación/ruteo de idioma, especialmente para descubrir muestras en lenguas de menor disponibilidad. No admitir el conjunto completo. La ingestión debe filtrar por licencia de cada fila y fuente original: aceptar únicamente Public Domain/CC0 y licencias de atribución que el registro y el importador puedan conservar con creador, título, URL e identificador; excluir CC-BY-SA, NC, ND, desconocidas y registros sin URL/procedencia verificable. Debe fijarse el SHA de la revisión y de los shards, comprobar el esquema Parquet y medir por separado los 30 idiomas del catálogo. Los 351 valores de idioma no equivalen a las 97 variantes objetivo.

No se debe usar como corpus de comprensión narrativa ni convertir las etiquetas de identificación de idioma en etiquetas narrativas.

## Resultado 4 — PleIAs Common Corpus (candidato prioritario, ingestión bloqueada hasta auditoría)

Ficha oficial: https://huggingface.co/datasets/PleIAs/common_corpus

La ficha consultada declara 2.267.302.720.836 tokens, múltiples familias documentales (libros, prensa, artículos científicos, documentos gubernamentales y legales, código y patrimonio cultural), metadatos de procedencia por documento y 33 idiomas con más de mil millones de tokens. La colección contiene documentos de dominio público y licencias abiertas variadas; la licencia no debe tratarse como uniforme para todo el conjunto. La ficha indica que para la mayoría de documentos está disponible la URL de origen y que los campos incluyen licencia, fecha, título, creador, idioma y texto.

**Decisión:** fuente de máxima prioridad para ampliar escala multilingüe, pero no importar en bloque ni saltar el control de derechos. Solo admitir documentos con licencia exacta permitida por la política DATA-30 y metadatos suficientes para conservar atribución, origen, título, creador, fecha, idioma e identificador. Excluir licencias NC/ND/SA no aprobadas, desconocidas, metadatos incompletos y documentos sin procedencia verificable. La autorización declarada a nivel de dataset no sustituye la comprobación por documento. El importador existente de Common Corpus permanece sujeto a su bloqueo de política; esta nota no lo elude ni modifica reglas de la carpeta 1.

La colección puede servir para adquisición de texto multilingüe y, tras segmentación conservadora, para preentrenamiento/continuación de modelos de superficie. No convierte automáticamente sus documentos en ejemplos supervisados de comprensión narrativa. Mantener evaluación por documento y por idioma; no inferir las 97 variantes desde etiquetas de idioma base.

## Impacto y siguiente acción

- La búsqueda internacional no se limita a Brasil ni a una sola plataforma.
- BYOB se deriva a auditoría de manifiestos/obras antes de cualquier descarga o entrenamiento.\n- Common Corpus queda como candidato de alta prioridad, pero sin ingestión masiva hasta superar la auditoría documental y el control de política ya existente.
- FLORES+ queda restringido a evaluación; no se utiliza para entrenar.\n- CommonLingua queda como candidato de identificación lingüística auxiliar sujeto a filtrado de licencia por fila; no se usa como gold narrativo.
- MASSIVE continúa como fuente auxiliar CC BY 4.0 para intención/escenario/slots en sus 29 locales exactos.
- Wikisource continúa con pin de revisión y evaluación de derechos por obra y jurisdicción; la preparación en staging no equivale a certificación legal independiente.
- Priorizar nuevas fuentes que cubran checo, ucraniano y los idiomas con volumen más bajo; no inferir cobertura de variante desde el idioma base.

## Fuentes consultadas

- PleIAs Common Corpus, ficha, escala y procedencia documental: https://huggingface.co/datasets/PleIAs/common_corpus\n- BYOB Public-Domain Book Corpus, ficha y licencia: https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus
- FLORES+ Dataset Card, versión, cobertura, licencia y usos: https://huggingface.co/datasets/openlanguagedata/flores_plus
- Wikisource API y licencia dual de las transcripciones: https://enterprise.wikimedia.com/project-data/wikisource-api/

## Global Voices — candidato multilingüe de alta prioridad (pendiente de auditoría por artículo)

Fuentes oficiales:
- Política de republicación: https://globalvoices.org/about/global-voices-attribution-policy/
- Política editorial de IA: https://globalvoices.org/about/global-voices-policy-on-ai/
- Lista de ediciones y subdominios: https://globalvoices.org/

La política de republicación indica que, salvo indicación contraria, el contenido creado por Global Voices se publica bajo CC BY 3.0, permite compartir y adaptar con atribución, enlace a la licencia e indicación de cambios. Exige acreditar tanto al autor como a Global Voices y enlazar el artículo original. Advierte que fotos, videos y audio de terceros pueden tener licencias diferentes; la ingestión propuesta se limita al texto del artículo y excluye medios.

La lista oficial de ediciones incluye 26 idiomas base del catálogo DATA-30: ar, bn, cs, da, de, el, en, es, fa, fr, he, hi, id, it, ja, ko, nl, pl, pt, ro, ru, sv, tr, uk, ur y zh. Además existen ediciones explícitas en chino simplificado (zhs) y tradicional (zht); solo podrán mapearse a zh-Hans y zh-Hant si el subdominio y el idioma declarado en cada artículo lo confirman. No hay edición listada para vi, th, no ni ta. Esta lista demuestra disponibilidad editorial, no volumen ni cobertura de corpus.

La política de IA de Global Voices (actualizada el 9 de septiembre de 2026) enfatiza la escritura y traducción humanas y expresa preocupaciones sobre el uso de obras sin permiso. No se interpreta como una prohibición expresa de la reutilización licenciada: CC BY 3.0 sigue siendo la licencia declarada para el contenido creado por Global Voices. Sin embargo, no se afirma respaldo de Global Voices al entrenamiento de DATA-30. La admisión requiere conservar atribución y comprobar que cada artículo no indique una excepción de licencia.

**Estado:** candidato de alta prioridad; todavía no descargado, preparado ni contado como entrenamiento.

**Plan de ingestión propio:** sondear RSS público por subdominio; comprobar HTTP, dominio, idioma, autor, fecha y URL; recuperar el artículo completo; validar que no exista una licencia o aviso de excepción; extraer únicamente texto editorial, excluyendo imágenes, captions de terceros, audio, video, embeds y scripts; conservar autor, título, URL original, subdominio, fecha, licencia CC BY 3.0, URL de evidencia y declaración de cambios; almacenar el texto solo en staging privado; publicar métricas agregadas. No asignar variantes regionales a partir de la mera existencia de una edición.

