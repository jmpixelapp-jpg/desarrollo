# Auditoría ampliada de fuentes externas — RUNTIME-30
**Fecha:** 2026-12-06  
**Ámbito:** `1/`, adquisición y entrenamiento privado de los 30 idiomas  
**Criterio obligatorio:** incorporar únicamente textos, frases, grabaciones o recursos cuyo contenido concreto esté dedicado a CC0 1.0 o sea de dominio público verificable. Una licencia del contenedor, catálogo o índice no se extiende automáticamente al contenido.

## 1. Hallazgo prioritario: Mozilla Common Voice

**Estado:** fuente candidata con licencia CC0 explícita a nivel de dataset lingüístico; pendiente de integración/adquisición técnica por versión e idioma.

Evidencia oficial:
- Dataset y documentación de derechos: https://common-voice.github.io/common-voice-docs/en/datasets/
- Derechos y CC0 de las frases y grabaciones: https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/
- Términos de contribución: https://commonvoice.mozilla.org/terms/en.html
- Acceso a datasets: Mozilla Data Collective (MDC), según documentación oficial.

La documentación oficial indica que los datasets de idioma de Common Voice se publican bajo CC0-1.0; que tanto las frases como las grabaciones de los conjuntos lingüísticos están cubiertas por CC0; y que quien aporta frases debe asegurar que son de su propia creación y que no infringen derechos de terceros. La documentación también indica que las descargas se realizan a través de Mozilla Data Collective y que no se deben publicar, redistribuir ni espejar datasets de Common Voice en otras plataformas.

### Condiciones antes de admitir cualquier release
1. Descargar/obtener el recurso desde el canal oficial MDC, no desde espejos o copias de terceros.
2. Registrar el identificador exacto del dataset, idioma/variante, versión/release, fecha de descarga y metadatos de licencia mostrados por MDC.
3. Verificar que el recurso concreto es un dataset lingüístico CC0-1.0 y no un dataset de dominio específico que tenga otra licencia.
4. Conservar evidencia versionada de la declaración CC0, los términos aplicables y el registro del release; registrar SHA-256 de los archivos recibidos sin subir el contenido.
5. Respetar la prohibición de redistribuir/espejar el dataset; texto/audio solo transitorio en entorno privado y eliminación tras procesamiento.
6. No inferir cobertura de los 30 idiomas a partir de la existencia del proyecto: consultar el catálogo MDC por cada idioma y registrar los releases que realmente existan.
7. Para entrenamiento de texto, usar solo el campo de frase del dataset validado. Para entrenamiento acústico, tratar audio y texto como modalidades separadas, con sus propias métricas y controles de privacidad.
8. Excluir datasets de dominio específico con licencia distinta, releases sin metadatos verificables y cualquier frase con procedencia o derecho dudoso.

### Integración técnica pendiente
El validador actual `1/scripts/external-corpus-policy.mjs` solo admite tres familias codificadas (repositorio MCM fijado, títulos Gutenberg específicos y escaneo indonesio específico). El adquiridor `1/scripts/acquire-train-approved-literature-runtime30.mjs` tampoco tiene adaptador MDC/Common Voice. Por tanto, Common Voice **no se considera todavía adquirido ni entrenado** y no debe añadirse al registro ejecutable hasta:
- implementar un adaptador MDC explícito, con host/flujo oficial y validación de versión;
- añadir esquema de fuente con ID de dataset, release, locale, declaración CC0 y evidencia de derechos;
- validar que el dataset no sea domain-specific con licencia diferente;
- implementar eliminación segura de temporales y prohibición de publicar/mirror;
- añadir pruebas unitarias con fixtures sintéticos (sin incluir frases reales), pruebas de integración y CI;
- registrar únicamente hashes, contadores y métricas agregadas.

## 2. Fuentes de literatura y repositorios

### Project Gutenberg — candidato por obra, nunca aprobación global
- Licencia y condiciones: https://www.gutenberg.org/policy/license
- Copyright How-To: https://www.gutenberg.org/help/copyright
- Submission How-To: https://www.gutenberg.org/help/public_domain_ebook_submission

Project Gutenberg indica que su colección incluye mayoritariamente obras de dominio público en EE. UU., pero también reconoce excepciones y recomienda revisar la licencia dentro de cada ebook. Su declaración de derechos es principalmente bajo la legislación estadounidense. Cada título necesita comprobación individual de autor, fecha de muerte, publicación, traducción, edición y jurisdicción relevante. No se autoriza descargar masivamente el catálogo bajo una presunción global.

### Wikisource — solo obra y capa textual de dominio público
- Política: https://wikisource.org/wiki/Wikisource:Copyright_policy
- Reutilización: https://en.wikisource.org/wiki/Wikisource:Reusing_Wikisource_content

Wikisource aloja tanto obras de dominio público como contenido licenciado CC BY-SA. Solo se podrá extraer la obra concreta si su ficha acredita dominio público; excluir contribuciones editoriales originales, notas, comentarios, traducciones o aparato crítico sujetos a CC BY-SA/GFDL u otra licencia no permitida. La política advierte que la determinación puede basarse en EE. UU.; verificar jurisdicción por obra.

### BYOB Public Domain Book Corpus — índice de descubrimiento, no corpus aprobado
- https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus

Aunque declara CC0 para el dataset y curación public-domain-only, mezcla material de Gutenberg, Standard Ebooks, Internet Archive y Wikisource; la propia ficha advierte que el aparato editorial de Wikisource puede ser CC BY-SA. Usar únicamente su manifiesto como pista de títulos. No entrenar desde los archivos consolidados ni asumir que CC0 del empaquetado libera cada obra.

### HPLT — no admitir en bloque
- https://hplt-project.org/datasets/v2.0
- https://huggingface.co/datasets/HPLT/HPLT3.0

La etiqueta CC0 del empaquetado no demuestra que todos los documentos subyacentes estén en dominio público o hayan sido dedicados a CC0. Las procedencias incluyen fuentes heterogéneas (p. ej., CC/Internet Archive); se requiere licencia y derechos por documento. No descargar ni entrenar en bloque.

## 3. Colecciones de manuscritos y bibliotecas regionales

### Library of Congress — South Asian Digital Collection
- https://guides.loc.gov/south-asian-collection/digital-collections

La colección ofrece acceso libre a materiales en bengalí, hindi, sánscrito, tamil, urdu y otros idiomas. “Acceso libre” no equivale a dominio público ni CC0. Cada ítem requiere ficha de derechos y comprobación de la edición/escaneo; solo admitir los ítems con evidencia suficiente.

### Makteb — biblioteca de textos islámicos
- https://shia.makteb.org/disclaimer

La declaración de la biblioteca describe textos clásicos como obras antiguas, pero una afirmación general del repositorio no basta para demostrar derechos de cada transcripción, traducción, edición o comentario. Mantener bloqueado hasta obtener evidencia individual y jurisdiccional para cada recurso.

## 4. Estado de los idiomas y adquisición

Los 30 idiomas objetivo permanecen: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta.

No marcar un idioma como cubierto por una nueva fuente hasta tener un release/obra exacto y evidencia CC0/PD individual. Common Voice puede aportar frases y audio en algunos idiomas, pero la cobertura efectiva de los 30 debe medirse en el catálogo MDC, no inferirse. Los huecos de idiomas deben resolverse con búsquedas específicas de bibliotecas y obras, no con colecciones masivas de licencia ambigua.

## 5. Campos mínimos del registro canónico

Cada nuevo registro deberá incluir:
- `sourceId`, `sourceType`, `languageBase`, `locale`, `title`, `author`/contributor y variante/guion;
- titular de derechos o declaración del contribuyente y tipo de derecho (CC0-1.0 o public domain);
- URL exacta de obra/recurso y URL de evidencia de derechos;
- jurisdicción, fundamento legal, fechas de publicación y muerte cuando aplique;
- edición, traductor, editor, transcriptor y OCR si aplica;
- repositorio, release/tag/commit, fecha de adquisición y SHA-256;
- evaluación de capas editoriales, anotaciones, imágenes y metadatos;
- estado: `candidate`, `verified`, `acquired`, `trained`, `rejected`; nunca colapsar estos estados.

## 6. Decisión de esta auditoría

- **Elegible para integración tras adaptación:** Common Voice, solo datasets lingüísticos CC0-1.0 y releases verificados en MDC.
- **Candidatos de descubrimiento por obra:** Project Gutenberg, Wikisource, Library of Congress South Asian Digital Collection.
- **No aprobados en bloque:** BYOB y HPLT.
- **Bloqueado hasta prueba individual:** Makteb y cualquier colección de libre acceso sin declaración CC0/dominio público por ítem.
- **No se afirma nueva adquisición ni entrenamiento** en esta auditoría. Se identificó evidencia de licencia y trabajo de integración pendiente; no se ha descargado ni entrenado ningún release adicional.

## 7. Referencias oficiales consultadas
- Mozilla Common Voice: https://common-voice.github.io/common-voice-docs/en/datasets/
- Mozilla Common Voice data rights: https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/
- Mozilla Common Voice terms: https://commonvoice.mozilla.org/terms/en.html
- Project Gutenberg license: https://www.gutenberg.org/policy/license
- Project Gutenberg copyright rules: https://www.gutenberg.org/help/copyright
- Wikisource copyright policy: https://wikisource.org/wiki/Wikisource:Copyright_policy
- Wikisource reuse: https://en.wikisource.org/wiki/Wikisource:Reusing_Wikisource_content
- Library of Congress South Asian collections: https://guides.loc.gov/south-asian-collection/digital-collections


## 8. Catálogo Common Voice Scripted Speech v27.0: cobertura observada

La página pública del catálogo Mozilla Data Collective muestra releases Scripted Speech v27.0 etiquetados CC0-1.0. La revisión de resultados indexados localizó candidatos para **28/30 idiomas objetivo**. Esto es una lectura del catálogo, no una descarga ni una verificación independiente de cada archivo; antes de adquisición, volver a consultar el registro exacto en MDC y capturar su ID, locale, licencia, versión, restricciones, checksum y tamaño.

| Idioma objetivo | Locale MDC v27.0 | Estado en esta revisión |
|---|---|---|
| Inglés | en | listado CC0-1.0 |
| Chino mandarín | zh-CN | listado CC0-1.0 (Chinese China; no confundir con zh-HK/zh-TW) |
| Español | es | listado CC0-1.0 |
| Francés | fr | listado CC0-1.0 |
| Alemán | de | listado CC0-1.0 |
| Ruso | ru | listado CC0-1.0 |
| Japonés | ja | listado CC0-1.0 |
| Portugués | pt | listado CC0-1.0 |
| Italiano | it | listado CC0-1.0 |
| Árabe | ar | listado CC0-1.0 |
| Coreano | ko | no localizado en esta revisión; buscar en catálogo/API MDC |
| Neerlandés | nl | listado CC0-1.0 |
| Hindi | hi | listado CC0-1.0 |
| Bengalí | bn | listado CC0-1.0 |
| Urdu | ur | listado CC0-1.0 |
| Turco | tr | listado CC0-1.0 |
| Polaco | pl | listado CC0-1.0 |
| Sueco | sv-SE | listado CC0-1.0 |
| Persa (farsi) | fa | listado CC0-1.0 |
| Indonesio | id | listado CC0-1.0 |
| Vietnamita | vi | listado CC0-1.0 |
| Griego | el | listado CC0-1.0 |
| Hebreo | he | listado CC0-1.0 |
| Ucraniano | uk | listado CC0-1.0 |
| Rumano | ro | listado CC0-1.0 |
| Checo | cs | listado CC0-1.0 |
| Tailandés | th | listado CC0-1.0 |
| Danés | da | listado CC0-1.0 |
| Noruego | no | no localizado en esta revisión; buscar en catálogo/API MDC |
| Tamil | ta | listado CC0-1.0 |

**Cobertura de catálogo preliminar: 28/30 (93,3 %).** Este porcentaje no es cobertura de adquisición, corpus textual literario, cantidad de frases útiles ni entrenamiento. Los conjuntos Scripted Speech se publican principalmente como recursos ASR de audio y metadatos de transcripción; para RUNTIME-30 se deberá separar la ingestión de texto de la de audio y no presentar un corpus de frases de voz como sustituto de prosa narrativa.

La versión v27.0 fue anunciada el 18-09-2026 con datasets de 295 idiomas y 32.349.999 clips; el anuncio confirma la escala de la versión, pero no implica que los 30 idiomas objetivo estén todos disponibles en ella. Fuente: https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490

## 9. Próxima adquisición técnica obligatoria

1. Consultar el catálogo/API pública de MDC y recuperar los IDs exactos de los 28 locales candidatos, junto con los registros de coreano y noruego para buscar otras versiones/tipos de dataset.
2. Inspeccionar metadatos Croissant y página de cada dataset: licencia CC0-1.0, versión, restricciones, términos adicionales, task, locale, fecha y checksum. Rechazar cualquier dataset domain-specific con licencia diferente o condiciones incompatibles.
3. Implementar el adaptador MDC en una familia nueva y explícita; no relajar el validador actual a URLs genéricas. La API documenta catálogo/metadatos públicos y endpoints autenticados para descarga; el acceso depende de términos, perfil, autorizaciones y, si aplica, pago.
4. Ingerir primero solo TSV/frases para el motor lingüístico; audio se mantiene en un pipeline especializado y separado. Aplicar deduplicación, normalización Unicode conservadora, detección de idioma/variante, calidad y filtros de datos personales.
5. Ejecutar pruebas con fixtures sintéticos y después adquisición controlada; registrar hashes/contadores, nunca frases ni audio en Git/CI/artifacts.
6. La adquisición solo se cuenta como tal cuando el recurso se descarga realmente desde MDC, pasa la validación de licencia/identidad/checksum y se procesa correctamente. El entrenamiento solo se cuenta después de ejecutar y verificar el entrenador correspondiente.


## 10. Corrección de cobertura y condiciones de acceso MDC (revisión posterior del 2026-12-06)

La revisión ampliada del catálogo público corrige el apartado 8: **Common Voice Scripted Speech v27.0 muestra candidatos para los 30 idiomas objetivo**, no 28/30. Coreano `ko` sí aparece (208.48 MB en el catálogo) y noruego aparece en dos variantes: Bokmål `nb-NO` (52.40 MB) y Nynorsk `nn-NO` (38.95 MB). La tabla anterior debe interpretarse con esta corrección; los 30/30 son presencia de candidatos en catálogo, no adquisición ni cobertura lingüística completa.

| Idioma objetivo | Locale candidato v27.0 | Observación |
|---|---|---|
| Inglés | en | candidato CC0-1.0 |
| Chino mandarín | zh-CN | Chinese (China); no sustituir por yue/zh-HK/zh-TW |
| Español | es | candidato CC0-1.0 |
| Francés | fr | candidato CC0-1.0 |
| Alemán | de | candidato CC0-1.0 |
| Ruso | ru | candidato CC0-1.0 |
| Japonés | ja | candidato CC0-1.0 |
| Portugués | pt | candidato CC0-1.0 |
| Italiano | it | candidato CC0-1.0 |
| Árabe | ar | candidato CC0-1.0 |
| Coreano | ko | localizado en catálogo; 208.48 MB |
| Neerlandés | nl | candidato CC0-1.0 |
| Hindi | hi | candidato CC0-1.0 |
| Bengalí | bn | candidato CC0-1.0 |
| Urdu | ur | candidato CC0-1.0 |
| Turco | tr | candidato CC0-1.0 |
| Polaco | pl | candidato CC0-1.0 |
| Sueco | sv-SE | candidato CC0-1.0 |
| Persa | fa | candidato CC0-1.0 |
| Indonesio | id | candidato CC0-1.0 |
| Vietnamita | vi | candidato CC0-1.0 |
| Griego | el | candidato CC0-1.0 |
| Hebreo | he | candidato CC0-1.0 |
| Ucraniano | uk | candidato CC0-1.0 |
| Rumano | ro | candidato CC0-1.0 |
| Checo | cs | candidato CC0-1.0 |
| Tailandés | th | candidato CC0-1.0 |
| Danés | da | candidato CC0-1.0 |
| Noruego | nb-NO, nn-NO | Bokmål y Nynorsk; ambos localizados |
| Tamil | ta | candidato CC0-1.0 |

### Contenido de los archivos y distinción de modalidades

La documentación oficial Common Voice describe cada entrada como un MP3 único y una fila TSV con el texto y la ruta del audio. En páginas de datasets MDC se documentan archivos como `validated_sentences.tsv` y `unvalidated_sentences.tsv`, con columnas de texto, variante, dominio de frase, fuente, validación y clips asociados. Por tanto, el contenido textual puede ser una fuente para el motor estadístico/lingüístico y el audio un recurso separado para ASR/fonética. No asumir que todas las releases ofrecen exactamente los mismos nombres de archivo: comprobar el manifiesto de cada release.

### Verificación de licencia y condiciones de acceso

- La documentación Common Voice declara que las frases y grabaciones de los datasets lingüísticos se publican bajo CC0; advierte que un dataset domain-specific puede tener otra licencia, por lo que se debe comprobar la licencia del conjunto concreto.
- El catálogo/API pública de MDC permite buscar datasets, filtrar por locale/licencia/formato, recuperar el detalle y obtener metadatos Croissant sin autenticación. Registrar para cada release: ID/slug, locale, nombre, versión, licencia y URL CC0, task, formato, checksum, tamaño, fecha, restrictions, forbiddenUsage y additionalConditions si aparecen.
- La descarga completa es un endpoint autenticado y exige que la cuenta haya completado perfil, aceptado términos, recibido aprobación si procede y pagado si el dataset es de pago. La licencia CC0 no implica descarga gratuita ni elimina requisitos de acceso de la plataforma. No almacenar API keys en Git ni logs.
- Respetar la condición de Common Voice de no intentar identificar a los hablantes. Excluir del pipeline RUNTIME-30 cualquier metadato demográfico opcional (edad, sexo/género, acento) por no ser necesario para la adquisición textual y por privacidad.
- La documentación Common Voice también indica que no se deben redistribuir ni espejar datasets en otras plataformas; no subir archivos, transcripciones, frases, audio ni muestras a GitHub, CI o artefactos.

### Estado operativo tras la corrección

- Catálogo v27.0: candidatos observados para 30/30 idiomas objetivo.
- Derechos: la política general de Common Voice documenta CC0 para datasets lingüísticos y frases/grabaciones; aún debe validarse el detalle Croissant y las condiciones del release exacto de cada locale antes de marcarlo como verificado en el registro del proyecto.
- IDs MDC, checksums, tamaño, terms/restrictions por release: pendientes de captura desde la API pública para los 30 locales.
- Descarga: no ejecutada; requiere acceso MDC y credenciales autorizadas.
- Adquisición textual: no ejecutada.
- Entrenamiento nuevo a partir de Common Voice: no ejecutado.
- Integración de adaptador: pendiente; el validador de fuente del proyecto aún no admite esta familia.

### Endpoints públicos de descubrimiento (sin credenciales)

Base: `https://mozilladatacollective.com/api`
- `GET /datasets?locale={locale}&license=CC0-1.0&limit={n}&page={p}` — buscar catálogo filtrado.
- `GET /datasets/{datasetId}` — detalle público.
- `GET /datasets/{datasetId}/metadata` — Croissant JSON-LD público con licencia, idioma, versión y formato.
- `GET /datasets/filters` — filtros disponibles.

El endpoint de descarga `POST /datasets/{datasetId}/download` requiere API key y acceso aprobado. No intentar automatizar la descarga hasta que el usuario complete los requisitos de acceso en MDC y proporcione el mecanismo de credenciales de forma segura; nunca pedir ni registrar el secreto en el repositorio.

Referencias oficiales:
- https://common-voice.github.io/common-voice-docs/en/datasets/
- https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/
- https://mozilladatacollective.com/api-reference/docs
- https://commonvoice.mozilla.org/ko/datasets (catálogo coreano)
- https://commonvoice.mozilla.org/dav/datasets (catálogo noruego y otros idiomas)


## 11. Automatización de descubrimiento de metadatos

Se añadió `1/scripts/discover-common-voice-cc0-candidates.mjs` y el comando `npm run discover:common-voice-cc0`. El script consulta el catálogo público MDC, filtra únicamente Common Voice Scripted Speech 27.0 con licencia CC0-1.0, y contrasta cada candidato con el detalle del dataset y su metadato Croissant: ID, locale, versión 27.0, URL CC0 exacta, tarea ASR y formato de audio. El resultado se etiqueta expresamente como `discovery-candidates-not-training-allowlist`, `not-acquired` y `not-trained`; no lo agrega al registro de entrenamiento.

Se añadieron pruebas de guardarraíles en `1/tests/common-voice-discovery.test.mjs` y workflow `.github/workflows/runtime30-common-voice-cc0-catalog.yml`. El workflow consulta solo metadatos públicos y puede conservar durante siete días un artefacto con metadatos públicos (sin frases, transcripciones, audio, datos demográficos ni claves). La descarga de archivos de Common Voice no está implementada por este script.

**Estado:** el workflow de catálogo terminó correctamente (run #9, 2026-12-06); las dos suites de pruebas de metadatos pasaron. El artefacto público se revisó y confirmó 30/30 locales para Scripted Speech v27.0 y 10/30 idiomas para Spontaneous Speech v5.0. No se descargaron ni entrenaron estos datasets.


## 12. Ampliación efectiva del registro literario — 2026-12-06

Se revisó el manifiesto fijado del repositorio multilingüe (144 obras en 53 idiomas) frente al registro canónico. De las 103 obras del manifiesto cuyo idioma pertenece a los 30 objetivos, 88 ya estaban registradas. Se identificaron 15 no registradas: una obra (*Los de abajo*, es-MX) se excluyó porque el propio manifiesto advierte que sigue protegida en México; las otras 14 se contrastaron contra el frontmatter de cada archivo fijado, verificando igualdad de título, autor, idioma y declaración `Public domain in the United States`, además de la licencia CC0 del repositorio y el commit exacto. Las 14 se incorporaron al registro con sus rutas, autores, locales, año/contador del manifiesto y prueba CC0/PD.

**Resultado del inventario:** 105 fuentes totales = 102 archivos del repositorio multilingüe CC0/PD, dos obras Project Gutenberg y un escaneo indonesio. Se añadieron 4 obras japonesas, 1 coreana, 2 tailandesas y 7 chinas. No se añadió la obra mexicana por la salvedad de derechos. Las fuentes añadidas están autorizadas por registro, pero su adquisición y entrenamiento no se cuentan hasta la ejecución satisfactoria del pipeline.

La comprobación de frontmatter se realizó sobre las primeras líneas de los 14 archivos; no se copiaron sus textos al repositorio RUNTIME-30. Las fuentes mantienen la calificación de dominio público en EE. UU. más la dedicación CC0 de la colección; esto no debe describirse como dominio público universal por jurisdicción.


## 13. Resultado comprobado de los catálogos Common Voice — 2026-12-06

El workflow [RUNTIME-30 Common Voice CC0 catalog discovery, run #9](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47642723318) terminó `success`. Pasaron las pruebas de guardarraíles para ambos descubridores y se publicó el artefacto `runtime30-common-voice-public-metadata` durante siete días. El artefacto contiene IDs MDC, locales, versión, licencia SPDX, URLs de dataset/metadata, tamaño y SHA-256; no contiene textos, transcripciones, audio ni datos de hablantes.

### Scripted Speech v27.0

- **30/30 idiomas objetivo verificados en catálogo**, con 31 datasets porque noruego tiene dos variantes (Bokmål `nb-NO` y Nynorsk `nn-NO`); sueco está publicado como `sv-SE`, chino como `zh-CN`.
- Los 31 detalles MDC coinciden con la versión 27.0, tarea ASR, licencia `CC0-1.0` y Croissant metadata con licencia SPDX `https://spdx.org/licenses/CC0-1.0.html` y formato `audio/mpeg`.
- Tamaño combinado anunciado: **368.790.324.805 bytes (~368,79 GB)**. No se debe descargar todo el audio para un objetivo de entrenamiento textual sin evaluar primero si el archivo de distribución permite extraer solo los TSV; el dataset inglés muestra un archivo tar.gz de 88,43 GB.

### Spontaneous Speech v5.0

- **10/30 idiomas objetivo** con metadata CC0 comprobada: inglés, chino mandarín (China), español, francés, alemán, ruso, neerlandés, turco, tailandés y danés.
- No localizados en esta release: japonés, portugués, italiano, árabe, coreano, hindi, bengalí, urdu, polaco, sueco, persa, indonesio, vietnamita, griego, hebreo, ucraniano, rumano, checo, noruego y tamil.
- Diez datasets; tamaño combinado anunciado: **778.426.186 bytes (~778,43 MB)**. Es una fuente complementaria de habla espontánea y puede aportar muestras más conversacionales que Scripted Speech.

### Revisión de derechos y uso admisible

La página de cada release y la política oficial declaran CC0-1.0 para datasets lingüísticos, frases y grabaciones. La guía de contribución exige que cada frase sea de dominio público/CC0, incluya cita pertinente y haya sido revisada antes de entrar en el conjunto; los propietarios pueden firmar una renuncia CC0. Referencias: https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/ y https://common-voice.github.io/common-voice-docs/en/contribute/guidelines/sentences/ y términos legales: https://commonvoice.mozilla.org/terms/en.html.

La ficha inglesa expone 1.682.617 frases validadas y distribuye la procedencia agregada como `wiki`, `sentence-collector`, `covost2-xx_en` y `other`. Aunque la política Common Voice afirma que las frases incorporadas deben ser CC0/PD, el TSV público no expone por sí solo una cita individual completa por fila. Para la primera ingesta se debe conservar la columna `source`, excluir cualquier fila con fuente no documentada o incompatible y no inferir que la licencia de un paquete libera material ajeno. Si la distribución no permite verificar la procedencia de una fila concreta, esa fila se descarta.

Condiciones operativas de las fichas MDC: no intentar identificar hablantes y no re-alojar ni redistribuir los datasets. No incorporar metadatos demográficos (edad, género, acento) al runtime RUNTIME-30. Mantener audio y texto en canales separados y usar solo el texto validado que supere los controles de procedencia.

### Estado real

- Catálogo/metadata: **verificado** para 31 datasets Scripted y 10 datasets Spontaneous.
- Descarga: **no ejecutada** (MDC requiere cuenta/perfil, aceptación de términos y acceso aprobado; los archivos completos pueden ser grandes).
- Adquisición y filtrado de transcripciones: **no ejecutados**.
- Entrenamiento con Common Voice: **no ejecutado**.
- No se añaden todavía al registro de entrenamiento; el adaptador MDC, la extracción selectiva de TSV, la auditoría de procedencia por fila y la limpieza segura siguen pendientes.


## 14. Common Voice text-only sentence-collector — CC0 verificable

Se inspeccionó el repositorio oficial `common-voice/common-voice` y su carpeta `server/data`. La licencia `server/data/LICENSE` es CC0 1.0 Universal. El README oficial identifica las frases de `/server/data` como texto CC0 aportado por usuarios o extraído mediante el proceso Common Voice y separa explícitamente los archivos `europarl-VERSION-LANG.txt`, que no se admiten por esta ruta. La política de contribución de Common Voice exige frases PD/CC0, cita pertinente y revisión antes de incorporarlas al conjunto.

Se encontró el archivo exacto `sentence-collector.txt` en **30/30 idiomas objetivo**, con 31 archivos por las dos variantes noruegas. Los archivos se fijaron al commit `f7f266927a264bdaa0b4c9e495f8ab0bb4aba4b8`; la suma de tamaños del Git tree es **108.035.184 bytes (~108,0 MB)**. Se registraron para cada archivo locale, ruta, blob SHA-1 de Git, tamaño, commit, licencia CC0 y enlaces a la prueba de licencia, README y política de frases.

Se implementó una familia explícita `common-voice-sentence-collector` en el validador y en el adquiridor RUNTIME-30. La adquisición comprueba los documentos CC0 fijados, descarga solo el archivo de frases de cada locale, verifica el tamaño y Git blob SHA-1, decodifica UTF-8 y mantiene el texto transitorio. El muestreador se optimizó para recorrer archivos grandes sin materializar una matriz de todos los puntos de código. Se excluyen Europarl y cualquier archivo distinto de `sentence-collector.txt`; no se incorpora código del repositorio Common Voice.

**Estado de esta nueva familia:** 31 fuentes incorporadas a la allowlist (no son aún 31 adquisiciones completadas). El pipeline de CI iniciado con la nueva allowlist debe terminar con éxito antes de contar los textos como adquiridos/validados. No se publican frases, texto bruto, OCR ni archivos de audio.

Fuentes oficiales:
- CC0 de datos: https://github.com/common-voice/common-voice/blob/f7f266927a264bdaa0b4c9e495f8ab0bb4aba4b8/server/data/LICENSE
- README de procedencia y excepción Europarl: https://github.com/common-voice/common-voice/blob/f7f266927a264bdaa0b4c9e495f8ab0bb4aba4b8/README.md
- Guía de frases: https://common-voice.github.io/common-voice-docs/en/contribute/guidelines/sentences/


## 15. Aclaración sobre ejecuciones MDC en la rama DATA-30

Se revisaron los logs de los workflows de adquisición MDC que corren en la rama separada `work/data30-neural-engine-main-20261206`: los runs #3 (corpus CC0) y #9 (Common Voice LID) terminaron `success` únicamente porque detectaron que `MDC_API_KEY` no estaba configurada y salieron sin ejecutar la descarga. Los pasos de artefactos confirmaron que no había archivos que publicar. Por tanto, **no se cuentan como adquisiciones ni como entrenamiento** y no se han incorporado a la allowlist de RUNTIME-30 en `main`. El acceso MDC, si se necesita para audio o corpus adicional, requiere una cuenta con acceso aprobado y un secreto configurado de forma segura en GitHub Actions; nunca enviar la clave por chat ni versionarla.


## Addendum de corrección — 2026-12-07

Este addendum prevalece sobre los estados operativos anteriores de este documento que describían Common Voice como candidato no integrado.

La revisión del registro y del validador vigentes en `main` confirma que la allowlist `authorized-literature-sources-v1.json` contiene 136 entradas para 30 idiomas base, incluidas 31 entradas de tipo `common-voice-sentence-collector`. El adaptador dedicado ya está implementado en `external-corpus-policy.mjs`: exige repositorio y commit fijados, ruta exacta `server/data/{locale}/sentence-collector.txt`, locale mapeado al idioma base, declaración CC0-1.0, identificadores y enlaces de prueba de derechos/política de frases. No admite otros archivos de Common Voice ni colecciones genéricas.

La ejecución [#47723769826](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723769826) adquirió y validó las 136 entradas del registro y completó el entrenamiento privado de los motores para 30/30 idiomas base. El log de la ejecución registra 136 fuentes estadísticas y neuronales nuevas, 1.632 documentos/secuencias especialistas y eliminación de los datos temporales. Por tanto, Common Voice no debe seguir descrito como «pendiente de integración» en el estado actual de RUNTIME-30; su alcance sigue estrictamente limitado al recolector de frases CC0 fijado y validado.

**No confundir estos hitos:** las 136 entradas son recursos del registro, no 136 libros; 31 son recolectores de frases y una entrada es el escaneo indonesio con OCR. El estado de adquisición/entrenamiento corresponde al ciclo #47723769826, no implica que cada nueva ejecución haya terminado ni que las 97 variantes regionales estén entrenadas.

La misma ejecución produjo perfiles estadísticos y checkpoints neuronales/especialistas en un directorio temporal privado. El log confirma que no había configurado un almacén remoto cifrado; los artefactos se eliminaron al finalizar. Existe evidencia de creación y uso durante el job, pero no de persistencia duradera entre ejecuciones. No afirmar continuidad/checkpoint persistente hasta configurar y verificar el almacén privado.

La métrica de cobertura de vocabulario del checkpoint neuronal anterior reveló huecos importantes en escrituras de gran inventario de caracteres (especialmente chino, japonés y coreano). En main se elevó el límite del vocabulario del pipeline de 128 a 4.096 entradas; la nueva configuración está pendiente de CI y de un ciclo real antes de validar la mejora.

La evaluación del entrenamiento es autosupervisada y de predicción de siguiente grafema. No constituye validación lingüística humana, comprensión semántica gold ni aceptación de variantes regionales.


## Addendum de evidencia — 2026-12-07

La ejecución posterior [#47738179735](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47738179735) terminó con éxito en el commit `be934aaf1a11ed97fdb0842f36e9336e8e35d97a`. Confirmó 136 entradas adquiridas/validadas del registro, entrenamiento estadístico y neuronal en 30/30 idiomas base, y preentrenamiento especialista en 30/30. El job eliminó los datos y artefactos temporales al finalizar.

La misma ejecución midió el vocabulario neuronal de 4.096: cobertura por ocurrencia 99,80 %, cobertura de caracteres distintos 77,54 %, con brechas destacadas en coreano (64,2 %), griego (71,9 %), chino (72,1 %) y japonés (75,6 %). El detalle por idioma está en [RUNTIME30_NEURAL_VOCABULARY_COVERAGE.md](RUNTIME30_NEURAL_VOCABULARY_COVERAGE.md).

Después de esa medición, el límite de vocabulario y el presupuesto de entrenamiento se elevaron a 8.192 en `main`, con pruebas de límite. La validación y reejecución de entrenamiento de esa configuración quedan pendientes; no atribuirle todavía mejoras.

El workflow confirma que no había almacén privado cifrado configurado: el checkpoint neuronal y el bundle multi-motor fueron temporales y se eliminaron. La persistencia recuperable entre ejecuciones continúa pendiente. La ejecución no acredita entrenamiento independiente ni aceptación de las 97 variantes.


## Nuevas obras Project Gutenberg incorporadas a la allowlist — 2026-12-07

La revisión individual de las fichas y de los textos de cada ebook verificó la identidad, el idioma y la declaración `Public domain in the USA` de cinco obras adicionales. Se incorporaron a `authorized-literature-sources-v1.json` mediante IDs y URLs fijos; no se habilitó adquisición masiva del catálogo:

| Idioma | Obra | Autor | Ebook | Evidencia individual |
|---|---|---|---:|---|
| Francés | Voyage au Centre de la Terre | Jules Verne | 4791 | https://www.gutenberg.org/ebooks/4791 |
| Español | Don Quijote | Miguel de Cervantes Saavedra | 2000 | https://www.gutenberg.org/ebooks/2000 |
| Portugués | Papeis Avulsos | Machado de Assis | 57001 | https://www.gutenberg.org/ebooks/57001 |
| Italiano | La Divina Commedia di Dante | Dante Alighieri | 1012 | https://www.gutenberg.org/ebooks/1012 |
| Neerlandés | Specialiteiten | Multatuli | 10664 | https://www.gutenberg.org/ebooks/10664 |

Las páginas individuales declaran el idioma y `Public domain in the USA`; los textos planos de los ebooks 2000, 57001, 1012 y 10664 también se comprobaron para identidad, idioma y cabecera del ebook. El ebook 4791 ofrece el enlace de texto plano `https://www.gutenberg.org/ebooks/4791.txt.utf-8`. Se conserva la jurisdicción de derechos registrada (Estados Unidos) y la adquisición/entrenamiento queda pendiente hasta una ejecución satisfactoria del pipeline. El registro crece de 136 a **141 recursos**: 102 MCM, 31 Common Voice, 7 Gutenberg y 1 escaneo indonesio.
