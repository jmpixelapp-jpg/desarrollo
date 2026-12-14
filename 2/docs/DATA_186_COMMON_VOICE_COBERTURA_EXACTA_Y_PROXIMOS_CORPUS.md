# DATA-186 — cobertura exacta Common Voice y cola de adquisición multilingüe

**Fecha:** 2026-12-08  
**Área:** DATA-30 / adquisición externa  
**Estado:** corrección de cobertura implementada; verificación CI pendiente.

## Corrección de cobertura

La exploración de Common Voice v27.0 podía mapear un alias ISO de idioma (por ejemplo, `eng`) al idioma base `en` y, al mismo tiempo, agregarlo a `presentTargetTags` como si la fuente hubiera publicado exactamente el tag BCP-47 `en`.

Se corrigió `discover-common-voice-v27-locales.mjs`:
- Solo `localeMatchesTargetTag === true` aporta evidencia a `presentTargetTags` y `byTargetTag`.
- Los alias pueden permanecer como candidatos para el idioma base, pero se informan en `aliasOnlyLanguages`.
- Un alias no satisface la cobertura de una variante regional ni de un tag exacto.
- Se añadió una prueba de regresión que exige que `eng` no cuente como tag exacto `en`.

El workflow público de catálogo Common Voice no requiere la clave de descarga: consulta únicamente metadatos del catálogo de Mozilla Data Collective. La adquisición del texto CC0 es un workflow distinto y sí requiere credenciales; no se ha activado ni se debe simular que ocurrió.

## Resultado de catálogo público verificado

El workflow metadata-only terminó correctamente en el run `48047123014`:
- 514 filas de catálogo inspeccionadas.
- 33 conjuntos candidatos CC0 v27.0.
- 30/30 idiomas base presentes en el catálogo.
- 33/97 tags exactos presentes.
- 64 tags objetivo ausentes en el catálogo consultado.
- Ningún archivo de corpus fue descargado y ningún texto/audio fue leído.

La evidencia corresponde únicamente a metadatos de disponibilidad de conjuntos por idioma; no demuestra cantidad de frases descargables ni entrenamiento. Los 33 tags incluyen bases exactas y locales como `nb-NO`, `nn-NO`, `sv-SE`, `zh-CN`, `zh-HK` y `zh-TW`. La adquisición de archivos de Common Voice sigue separada y requiere su mecanismo de acceso; no se usaron claves ni se intentó eludirlo.

## Candidatos externos para idiomas de baja cobertura

La exploración pública identificó posibles obras para ampliar la cola de revisión, todavía no adquiridas ni incorporadas a DATA-30:

- Tamil: `ஆத்திசூடி` de Avvaiyar en Tamil Wikisource; obra clásica, con transcripción Wikisource separada que debe verificarse y atribuirse. También hay indicios de materiales CC0 nacionalizados por el Gobierno de Tamil Nadu.
- Bengali: `দুর্গেশনন্দিনী` / Durgeshnandini, de Bankim Chandra Chattopadhyay, con páginas y datos de derechos en Wikisource. Debe comprobarse la edición original y la licencia exacta de la transcripción.
- Hindi: `गोदान` / Godaan, de Premchand; el registro de Wikisource informa publicación de 1936 y fallecimiento del autor en 1936. Se requiere revisión por jurisdicción y edición antes de importar.
- Arabic: se detectó un catálogo público de obras árabes con decisiones de dominio público, pero no se adopta automáticamente: cada obra y cada traductor/editor deben pasar la revisión del manifiesto.

Estos elementos son candidatos de adquisición, no corpus descargado, no conteos de cobertura y no validación lingüística. El importador de Wikisource exige IDs de página y revisión fijados, licencia de transcripción confirmada por API y revisión individual de derechos; se mantiene ese control.

## Ampliación Wikisource — metadatos fijados y primera adquisición

Se amplió el catálogo de candidatos con Bengali y Hindi, y el workflow de descubrimiento confirmó los seis pins exactos (cs×2, uk×2, bn×1, hi×1). Todos los seis reportaron CC BY-SA 4.0 como licencia de transcripción, coincidente con el catálogo esperado; el descubrimiento no descargó texto ni autorizó por sí solo el entrenamiento.

Después se incorporaron dos páginas nuevas al manifiesto de revisión asistida por IA:
- Bengali: `দুর্গেশনন্দিনী/প্রথম খণ্ড/প্রথম পরিচ্ছেদ`, Bankim Chandra Chattopadhyay (1838–1894), edición 1924.
- Hindi: `गो-दान`, Premchand (1880–1936), primera edición 1936.

También se aprobó para ingestión la página griega `Η Φόνισσα/Κεφάλαιο Α` (1903), Alexandros Papadiamantis (1851–1911), con page ID 1569, revision ID 164923 y CC BY-SA 4.0; la revisión IA calcula dominio público en Brasil desde 1982. El candidato árabe `البخلاء` sigue fuera del manifiesto: aunque la obra de al-Jahiz es inequívocamente antigua, todavía no se ha demostrado que la transcripción completa de Wikisource proceda de la edición de 1905 indicada en el catálogo.

La revisión de derechos de Bengali, Hindi y Tamil se limita a Brasil y queda marcada explícitamente como assistant-AI evidence review, no como revisión humana independiente ni certificación legal. Se conservan por separado el dominio público de la obra subyacente y la licencia CC BY-SA 4.0 de cada transcripción.

El primer workflow de adquisición terminó correctamente:
- 7 páginas preparadas;
- 5 idiomas base: es, cs, uk, bn, hi;
- 7 capas de transcripción CC BY-SA 4.0;
- texto fuente fuera del repositorio y del informe público;
- informe agregado con privacidad verificada.

**Inconsistencia de versión del primer run:** el checkout de esa ejecución todavía llevaba el identificador anterior `2026-12-08-es-cs-uk-wikisource-5-pages`, aunque preparó las siete páginas. El manifiesto de `main` se actualizó a `2026-12-08-multilingual-wikisource-9-pages` tras sumar Tamil y Greek; ahora declara nueve páginas en siete idiomas. El siguiente run debe dejar alineados el identificador y los conteos.

El workflow COMPRENSIÓN-30 se actualizó para aceptar únicamente obras PD/CC0 con revisión IA de evidencia por obra, licencias de transcripción permitidas con atribución conservada y anotaciones weak-label exclusivamente para entrenamiento. La primera adquisición de entrenamiento falló por respuestas transitorias de Wikisource; se aumentó la política de reintentos y el intervalo entre páginas, y se relanzó con el manifiesto de ocho páginas. La siguiente ejecución superó adquisición y privacidad, pero detectó que el secuenciador todavía exigía staging dentro del repositorio. Se corrigió para respetar `DATA148_PRIVATE_ROOT` explícito fuera del repositorio y se añadió una prueba de integración; el nuevo run verifica el flujo completo. No permite presentar estas etiquetas como gold humano ni como elegibilidad de producción.

## Próxima ejecución

1. El workflow Common Voice v27.0 vuelve a ejecutar las pruebas y el descubrimiento de metadatos sin descargar corpus ni requerir API key.
2. El entrenamiento MASSIVE actualizado incorpora ponderación inversa por soporte de locale, además de ponderación por clase.
3. El siguiente manifiesto Wikisource debe ampliar primero Tamil, Bengali, Hindi y Arabic con páginas y revisiones exactas, evitando inferir tags regionales desde una edición base.


## 2026-12-08 — Vietnamese public-domain work admitted to DATA-148

- Added exact candidate `Truyện Kiều (bản Duy Minh Thị 1872)` to the per-work manifest after metadata-only discovery confirmed **pageId 21488**, **revisionId 95521**, and **CC BY-SA 4.0** transcription license.
- Evidence reviewed: exact Vietnamese Wikisource work page identifies the 1872 edition; its author page identifies Nguyễn Du as 1766–1820; Brazil Law 9.610/1998 Article 41 applies a 70-year term from 1 January after death. The underlying work is public domain in Brazil from 1 January 1891. The transcription remains CC BY-SA 4.0 and attribution/share-alike obligations are preserved.
- Review method is explicitly assistant-AI evidence review, not independent human review or legal certification. No raw source text was added to the public repository.
- Dataset version advanced to `2026-12-08-multilingual-wikisource-10-pages`: 10 exact pinned pages, 8 base languages, 8 distinct works. COMPRENSIÓN-30 workflow gates were updated to require 10 pages/records and 8 languages/works.
- The Wikisource transport correction now follows only bounded same-origin HTTPS redirects; cross-origin and HTTP downgrade redirects are rejected. It uses manual redirect handling and validates the final response origin.
- Sources: [Vietnamese Wikisource edition](https://vi.wikisource.org/wiki/Truy%E1%BB%87n_Ki%E1%BB%81u_(b%E1%BA%A3n_Duy_Minh_Th%E1%BB%8B_1872)), [Nguyễn Du author page](https://vi.wikisource.org/wiki/T%C3%A1c_gia:Nguy%E1%BB%85n_Du), [Brazil Law 9.610/1998](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm).


## 2026-12-14 — verificación pública del límite de descarga sin secretos

Se verificó la documentación oficial vigente de Mozilla Data Collective:

- Desde Common Voice 23.0, la distribución de todos los datasets se realiza exclusivamente a través de Mozilla Data Collective; los datasets de idioma se publican como CC0, salvo un dataset de dominio específico con licencia distinta.
- El catálogo público `GET /api/datasets` y los detalles públicos `GET /api/datasets/{datasetId}` no requieren autenticación.
- Crear una descarga `POST /api/datasets/{datasetId}/download` sí exige autenticación. La documentación lista `401 Missing or invalid API key`; además, el acceso puede depender de perfil completo, aceptación de términos, aprobación de solicitud y pago cuando un dataset sea de pago.
- Por tanto, la cobertura de catálogo sigue siendo evidencia de disponibilidad publicada, no acceso de descarga. Con la regla del proyecto de no requerir secretos, Common Voice v27 permanece fuera del corpus entrenado mientras no exista un endpoint público de descarga verificable sin credenciales. No se intentará saltar el control de acceso ni inferir acceso a partir de la página del dataset.
- Si más adelante se descarga mediante un flujo autenticado permitido, solo se admitirán los campos de texto aprobados, se excluirán identificadores/metadatos personales, se comprobará CC0 por dataset, y se conservarán hashes, release, locale exacto y recibo de consumo por optimizador.

Fuentes oficiales consultadas el 14 de diciembre de 2026:
- [Documentación de datasets Common Voice](https://common-voice.github.io/common-voice-docs/en/datasets/) — distribución exclusiva por Mozilla Data Collective y licencia CC0 para datasets de idioma.
- [Documentación API de Mozilla Data Collective](https://mozilladatacollective.com/api-reference/docs) — autenticación requerida para crear una descarga; catálogo y consulta de detalles públicos sin autenticación.
- [Anuncio de Common Voice v27.0 / v5.0](https://discourse.mozilla.org/t/common-voice-scripted-speech-v27-0-and-spontaneous-speech-v5-0-released/149490) — release publicada el 18 de septiembre de 2026 y catálogo de 295 lenguas para Scripted Speech.

**Contabilidad:** Common Voice puede sumar cobertura de catálogo, pero sus registros permanecen en cero documentos descargados/admitidos/consumidos hasta demostrar el recibo correspondiente. No se contabiliza el número de idiomas del catálogo externo como cobertura de entrenamiento DATA-30.
