# DATA-187 — descubrimiento de fuentes web y límites de licencia (2026-12-05)

> **Actualización de política — 2026-12-06:** esta investigación es un snapshot histórico del 5 de diciembre y no debe interpretarse como la política vigente. La autorización transversal posterior [DATA-159](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md) permite adquisición, preparación y entrenamiento cuando la licencia/condiciones de cada recurso lo permitan. El estado operativo actualizado está en [DATA-188](DATA_188_CURRENT_EXTERNAL_CORPUS_EXECUTION_PLAN_2026-12-06.md). Las referencias históricas a importadores suspendidos o a política `reference-only` describen el estado anterior y no revocan la autorización actual. La revisión de derechos por obra/documento y las limitaciones técnicas de adquisición siguen vigentes.

**Área:** DATA-30 (carpeta 2)  
**Estado:** investigación de fuentes oficiales; no es recibo de adquisición ni aprobación de derechos por obra.  
**Finalidad:** identificar fuentes que pueden acelerar la preparación y validación de datos multilingües, conservando separadas las fuentes externas, los escritos propios humanos y los escritos originales asistidos por IA.

## 1. Resultado ejecutivo

Se localizaron cuatro vías de alto valor y una vía de API reproducible:

1. **NBdigital / Språkbanken:** catálogo oficial de 26.344 libros y otros materiales escritos, de 10.756 autores/productores. El catálogo declara CC0, formatos TXT/HTML UTF-8 y contenidos en bokmål, nynorsk y otros idiomas. Advierte que la calidad OCR varía. La colección completa indicada se distribuye en archivos TAR de varios GB; no se ha descargado ni inspeccionado su contenido en esta tanda. Fuente oficial: https://www.nb.no/sprakbanken/ressurskatalog/en/oai-nb-no-sbr-34/
2. **Aozora Bunko:** su sitio informa 17.840 obras registradas, de las cuales 17.352 son de derechos expirados y 488 mantienen derechos. Su norma para los archivos de obras cuyos derechos expiraron permite descarga, copia, redistribución y transformación de formato. Se debe comprobar la ficha de cada obra, edición y transcripción; el conteo global del portal no aprueba automáticamente ninguna obra individual. Fuentes: https://www.aozora.gr.jp/ y https://www.aozora.gr.jp/guide/kijyunn.html
3. **Wikisource:** los textos del portal pueden estar en dominio público o bajo CC BY-SA 4.0. La transcripción o contribución editorial puede tener derechos distintos de la obra subyacente. Es obligatorio revisar la licencia de la página y la obra, y preservar atribución/ShareAlike cuando corresponda. La documentación MediaWiki expone licencia, página y revisión; existe ruta HTML por ID de revisión. Fuentes: https://wikisource.org/wiki/Wikisource:Copyright_policy y https://www.mediawiki.org/wiki/API:REST_API/Reference
4. **PleIAs Common Corpus:** la ficha oficial actual describe un conjunto multilingüe con licencia y procedencia a nivel de documento, y separa colecciones como OpenCulture. La página consultada informa 69.907 filas y 4,49 TB en el Hub; el README indica que cada registro incluye, entre otros campos, colección, tipo de apertura, licencia, fecha, título, creador, idioma y texto. Esto no equivale a que todos los documentos sean PD/CC0 ni a cobertura verificada de los 30 idiomas/97 tags. Se requiere filtrar documento por documento y conservar la subcolección exacta. Fuentes: https://huggingface.co/datasets/PleIAs/common_corpus y https://huggingface.co/datasets/PleIAs/common_corpus/blob/main/README.md
5. **Project Gutenberg:** la mayoría de sus ebooks se declara de dominio público en EE. UU., pero el propio proveedor advierte que fuera de EE. UU. se debe verificar la jurisdicción local. El sitio principal está destinado a usuarios humanos y prohíbe el uso automatizado percibido; para descargas de muchos libros indica usar sus mirrors. Debe revisarse el aviso de derechos de cada ebook. Fuentes: https://www.gutenberg.org/policy/terms_of_use y https://www.gutenberg.org/policy/permission.html

## 2. Controles de selección por fuente

| Fuente | Evidencia útil | Filtro obligatorio antes de adquirir | Estado en esta tanda |
|---|---|---|---|
| NBdigital | CC0 declarado para la colección; TXT/HTML UTF-8; metadatos de idioma y autor/productor | comprobar la obra y el registro exactos, idioma original, autoría, edición, OCR y jurisdicción; excluir cualquier registro con duda | candidata; no descargada |
| Aozora | política expresa para obras con derechos expirados y distinción de las que siguen protegidas | comprobar ficha de autor y obra, base japonesa de expiración, edición/transcripción y estado concreto | candidata; no descargada |
| Wikisource | política del portal y API con licencia y revisión | revisión por obra/edición/jurisdicción; separar obra de transcripción; pageId, revisionId y licencia fijados; atribución cuando corresponda | adaptador y pin de revisión documentados; adquisición nueva bloqueada por la política raíz actual |
| PleIAs | metadatos por documento y licencia, idioma y fuente original | fijar snapshot; verificar documento, licencia y tipo de apertura exacto; conservar colección; validar hash de shard y procedencia | lector completo bloqueado por límite del visor; no adquirido |
| Project Gutenberg | aviso por ebook y licencia del proveedor | verificación de jurisdicción, derechos del ebook y restricciones de acceso; no automatizar el sitio principal ni eludir condiciones | candidata; no descargada |

## 3. Cómo se mantiene la separación DATA-30

- Un texto de Internet nunca se declara escrito original del proyecto ni se introduce como si fuera una obra de un autor interno.
- Los corpus externos se registran en un manifiesto propio con proveedor, identificador, obra/edición, URL, licencia, jurisdicción, fecha, idioma y variante exactos, autoría, transformación, finalidad, partición y SHA-256.
- Una etiqueta general del idioma no prueba variante regional. No se infiere en-US, es-MX, zh-Hant-TW u otro tag sin evidencia de la edición y revisión competente de esa variante.
- Los datos externos y OCR deben conservar su fuente y advertencias. Las métricas de escritura, puntuación y estructura no certifican naturalidad, exactitud de transcripción ni calidad nativa.
- Los escritos propios actualmente registrados como asistidos por IA siguen clasificados como no humanos/no gold; no se convierten en corpus humano por el hecho de ser originales del proyecto.
- Los originales humanos solo se incorporan por el intake privado firmado y revisado. No se fabrican autores, firmas, titulares, revisores ni adjudicaciones.

## 4. Bloqueo normativo y de ejecución que debe resolverse

En el HEAD examinado el 2026-12-05 existen instrucciones incompatibles:

- AGENTS.md y PROJECT_PERMISSIONS.md fijan el trabajo externo a una allowlist de RUNTIME-30 (1/) y niegan adquisición/uso externo general en DATA-30.
- 2/INSTRUCCIONES_IA.md conserva DATA-159 como autorización amplia de material lingüístico externo para desarrollo DATA-30.
- 2/INDICE_OPERATIVO.md declara la política reference-only y mantiene suspendidos los importadores externos.

**No se ha eludido el hard-stop de adquisición.** Esta ficha es investigación documental de fuentes oficiales, no descarga ni procesamiento de corpus. Para convertir una candidata en adquisición ejecutable, la autorización vigente de raíz, el registro de fuentes y las pruebas de los guards/workflows deben concordar primero. La autorización de un propietario no sustituye la licencia de la obra o transcripción ni las condiciones legales de acceso del proveedor.

## 5. Próximos pasos ejecutables cuando el permiso raíz y los guards estén alineados

1. Elegir una obra y un idioma base de NBdigital/Aozora/Wikisource con derechos comprobados para esa obra, edición y transcripción.
2. Crear un manifiesto por obra con URL, revisión/edición fijada, licencia, jurisdicción, autoría, idioma exacto, fecha y SHA-256.
3. Adquirir una sola obra en staging privado, aplicar presupuesto de bytes y verificar integridad antes de extraer.
4. Ejecutar preparación UTF-8/Unicode, párrafos, diálogo, puntuación, segmentación, diagnóstico de escritura/dirección y reconstrucción literal.
5. Emitir un informe agregado sin texto, fragmentos, IDs privados ni hashes individuales; mantenerlo separado del inventario author-owned.
6. Repetir por idioma y después por variante con revisión lingüística competente. Un recurso por idioma no prueba cobertura de las 97 variantes.

## 6. Evidencia y límites

La investigación se efectuó el 2026-12-05 sobre las páginas oficiales enlazadas arriba. El descubrimiento de una fuente y la declaración de licencia del catálogo no sustituyen la revisión jurídica y bibliográfica por obra. No se descargaron corpus, libros, HTML, OCR, Parquet o transcripciones; no se generaron datos externos de prueba y no cambian los contadores DATA-30 ni sus gates.
