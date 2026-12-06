# DATA-187 — descubrimiento de fuentes web y límites de licencia (2026-12-05)

**Área:** DATA-30 (carpeta 2)  
**Estado:** investigación de fuentes oficiales, actualizada con la implementación DATA-189; no es por sí misma un recibo de adquisición. La autorización se mantiene por fuente, operación y recurso exacto.  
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
| Wikisource | política del portal y API con licencia y revisión | revisión por obra/edición/jurisdicción; separar obra de transcripción; pageId, revisionId y licencia fijados; atribución cuando corresponda | adaptador específico habilitado con revisión por obra; cada página requiere expediente exacto y las variantes una revisión independiente |
| PleIAs | metadatos por documento y licencia, idioma y fuente original | fijar snapshot; verificar documento, licencia y tipo de apertura exacto; conservar colección; validar hash de shard y procedencia | lector completo bloqueado por límite del visor; no adquirido |
| Project Gutenberg | aviso por ebook y licencia del proveedor | verificación de jurisdicción, derechos del ebook y restricciones de acceso; no automatizar el sitio principal ni eludir condiciones | candidata; no descargada |

## 3. Cómo se mantiene la separación DATA-30

- Un texto de Internet nunca se declara escrito original del proyecto ni se introduce como si fuera una obra de un autor interno.
- Los corpus externos se registran en un manifiesto propio con proveedor, identificador, obra/edición, URL, licencia, jurisdicción, fecha, idioma y variante exactos, autoría, transformación, finalidad, partición y SHA-256.
- Una etiqueta general del idioma no prueba variante regional. No se infiere en-US, es-MX, zh-Hant-TW u otro tag sin evidencia de la edición y revisión competente de esa variante.
- Los datos externos y OCR deben conservar su fuente y advertencias. Las métricas de escritura, puntuación y estructura no certifican naturalidad, exactitud de transcripción ni calidad nativa.
- Los escritos propios actualmente registrados como asistidos por IA siguen clasificados como no humanos/no gold; no se convierten en corpus humano por el hecho de ser originales del proyecto.
- Los originales humanos solo se incorporan por el intake privado firmado y revisado. No se fabrican autores, firmas, titulares, revisores ni adjudicaciones.

## 4. Estado normativo y de ejecución actualizado — 2026-12-06

La contradicción descrita en el corte del 2026-12-05 quedó resuelta por la autorización explícita DATA-159 y su sincronización en `PROJECT_PERMISSIONS.md`, `AGENTS.md` y `2/INSTRUCCIONES_IA.md`. El límite especial de RUNTIME-30 (carpeta 1) no se puede aplicar como prohibición general de adquisición en DATA-30. La autorización vigente sigue siendo por operación y por fuente: no elimina verificaciones de derechos, jurisdicción, privacidad, atribución, acceso ni condiciones anti-rehosting.

Estado ejecutable según el registro de fuentes de Área 2:

- **Common Voice Scripted Speech v27.0:** el adaptador DATA-189 usa la REST API oficial MDC con aceptación de términos previa, API key local, verificación de metadatos y checksum, y extracción texto-only por locale. `nn-NO` ya tiene ID oficial individual; `th` también, aunque su paquete supera el límite predeterminado; `nb-NO` sigue siendo solo ficha de catálogo hasta fijar ID individual. No se importan audio/IDs/demografía, no se intenta identificar hablantes ni re-hospedar/recompartir el dataset. No se descargó ni importó ningún paquete en este corte por ausencia de credencial/API acceptance del titular.
- **Wikisource:** adaptador específico habilitado en modo privado, con revisión humana por obra/jurisdicción y pin exacto de `pageId`, `revisionId` y licencia de transcripción. La variante regional exige revisión independiente. No se incorporó una obra nueva en este corte.
- **PleIAs Common Corpus:** full-text continúa bloqueado por el límite de lectura de row-group; la inspección de footer no cuenta como texto adquirido.
- **Tatoeba CC0:** los imports/perfiles de la ejecución histórica permanecen en cuarentena; la autorización general no los reactiva ni permite reutilizar ese artefacto.
- **NBdigital, Aozora y Project Gutenberg:** siguen siendo candidatos que requieren expediente de obra/edición y verificación de condiciones antes de adquirir.

La ficha anterior [DATA-159 de referencia-only](DATA_159_EXTERNAL_MATERIALS_REFERENCE_ONLY_AND_INDEPENDENT_DEVELOPMENT.md) y los cortes genéricos de hard-stop de diciembre 3–5 son históricos, no la norma vigente. El documento normativo actual es [DATA-159 — autorización expresa](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md).


La implementación ejecutable y la guía de descarga autenticada quedan documentadas en [DATA-189](DATA_189_COMMON_VOICE_MDC_API_ACQUISITION_2026-12-06.md). La comprobación del API path y las pruebas TAR se encuentran añadidas, pero requieren CI en el HEAD actualizado.

## 5. Próximos pasos ejecutables

1. Fijar el catálogo 30/97 y descubrir, desde la página oficial MDC, qué releases v27 y locales coinciden exactamente con los tags objetivo; no inferir una variante a partir del idioma base.
2. Obtener el paquete de una locale objetivo con acceso autorizado, verificar el manifiesto/licencia y extraer solo `validated_sentences.tsv` / `sentence` al staging privado; excluir los demás campos y cumplir la prohibición de redistribución.
3. Emitir hash SHA-256 privado del archivo/texto y recibo agregado sin texto, IDs ni hashes individuales; pasar el lote por UTF-8, Unicode, grafemas, deduplicación y auditoría.
4. Ejecutar la auditoría de solapamiento de solo lectura después de la preparación privada; un resultado `not-run` no es un resultado limpio.
5. Repetir por cada tag con evidencia exacta y mantener separados los externos, los escritos asistidos por IA, los originales humanos y gold.

## 6. Evidencia y límites

La investigación se efectuó el 2026-12-05 sobre las páginas oficiales enlazadas arriba. El descubrimiento de una fuente y la declaración de licencia del catálogo no sustituyen la revisión jurídica y bibliográfica por obra. No se descargaron corpus, libros, HTML, OCR, Parquet o transcripciones; no se generaron datos externos de prueba y no cambian los contadores DATA-30 ni sus gates.
