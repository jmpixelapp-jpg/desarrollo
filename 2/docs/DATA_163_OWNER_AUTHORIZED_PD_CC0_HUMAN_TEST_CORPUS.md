# DATA-163 — autorización y adquisición de corpus humano PD/CC0 para pruebas y validación

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — adquisición y observación de texto  
**Tipo:** autorización específica del propietario para pruebas privadas  
**Alcance:** textos humanos originales en los 30 idiomas base y, solo cuando se acredite, sus tags regionales

> **ACTUALIZACIÓN VIGENTE — 5 de diciembre de 2026:** esta autorización permanece activa y los comandos de adquisición/auditoría DATA-163 han sido reactivados. Las referencias a una política `REFERENCE-ONLY`, a hard-stops generales o a la imposibilidad de ejecutar estos flujos son históricas y quedan supersedidas. Véase [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md).

## 1. Autorización y límite

El propietario ha indicado expresamente que se busquen textos humanos reales suficientes para probar el desarrollo práctico de DATA-30. Esta ficha documenta el circuito operativo autorizado de corpus humanos externos de prueba/validación:

- Se permite identificar, descargar, conservar localmente y procesar obras **de dominio público o CC0**, únicamente para pruebas técnicas privadas de adquisición, Unicode, escritura, estructura, puntuación, citas, unidades y extracción.
- La autorización cubre solo obras cuya situación de derechos esté comprobada individualmente. La licencia del conjunto o de la web no sustituye la comprobación de la obra, edición, traducción y transcripción concretas.
- Los archivos fuente solo se guardan en el directorio privado 2/.private-human-test-corpus/, ignorado por Git. No subir manuscritos, fragmentos, OCR, HTML ni JSONL de textos externos al repositorio.
- No usar estos materiales para entrenamiento, ajuste, destilación, producto, runtime, publicación, redistribución, creación de corpus gold ni admisión en el intake author-owned.
- Ejecutar los comandos DATA-163 activos. Otros adaptadores (Tatoeba, Common Voice, Wikisource, PleIAs, etc.) se habilitan por separado cuando su release, licencia, términos, privacidad y manifiesto estén revisados; no están sujetos a una prohibición global.
- No elevar DATA-30, G-DATA-30, G-EXTRACT-30 ni COMPRENSIÓN-30 por la mera presencia de obras públicas. El corpus de prueba externo no es corpus original propiedad del proyecto.

Esta autorización permite pruebas y validaciones reales en el desarrollo DATA-30/COMPRENSIÓN-30 con textos humanos externos PD/CC0 o cubiertos por licencias compatibles. No sustituye las leyes, licencias, condiciones de acceso ni derechos de terceros, que se verifican por recurso.

## 2. Revisión obligatoria por obra

Cada documento necesita un manifiesto privado con:

1. Título, autor humano, idioma original y URL exacta de la obra.
2. Fuente, edición y fecha/publicación identificables.
3. Base de derechos de la obra: public-domain o CC0-1.0.
4. Base de derechos de la edición y de la transcripción/OCR, revisadas por separado; ambas deben ser public-domain o CC0-1.0.
5. Evidencia HTTPS del estado de derechos y fundamento de la jurisdicción revisada.
6. Referencia y fecha de revisión de derechos; esta atestación no se considera autenticada criptográficamente por el programa.
7. Evidencia de autoría humana y confirmación de que el texto está en su idioma original, no es una traducción reutilizada.
8. Para todo tag distinto del código base, evidencia y revisión específica de la variante. No asignar en-CA, es-MX, ar-EG u otros tags por inferencia geográfica o por la etiqueta general del repositorio.

Se rechazan licencias ausentes, desconocidas, incompatibles o no verificables; páginas con solo acceso gratuito; traducciones con derechos separados sin comprobar; ediciones modernas con derechos propios; y contenido cuya consulta o descarga automatizada infrinja los términos del proveedor.

## 3. Catálogo de fuentes localizadas

El catálogo siguiente es una lista de **fuentes candidatas**, no una lista de obras aprobadas ni una declaración de cobertura adquirida. La aprobación se realiza por obra/edición/transcripción.

| Idioma base | Fuente primaria candidata | Observación operativa |
|---|---|---|
| en | [English Wikisource](https://en.wikisource.org/) y [Project Gutenberg](https://www.gutenberg.org/ebooks/) | Gutenberg declara que la mayoría, no todos, sus libros son PD en EE. UU.; comprobar país de acceso y título individual. |
| zh | [Chinese Wikisource](https://zh.wikisource.org/) | Separar Hans/Hant; cada obra debe indicar escritura y edición. |
| es | [Spanish Wikisource](https://es.wikisource.org/) y [Biblioteca Nacional de España](https://www.bne.es/) | En España, la BNE explica la regla general de vida+70 y la regla transitoria de 80 años para determinados autores fallecidos antes del 7-12-1987. |
| fr | [French Wikisource](https://fr.wikisource.org/) | Revisar individualmente originales, ediciones y posibles traducciones. |
| de | [German Wikisource](https://de.wikisource.org/) y NBdigital | NBdigital declara CC0 para su conjunto de textos de dominio público. |
| ru | [Russian Wikisource](https://ru.wikisource.org/) y NBdigital | Hay textos rusos identificados en el catálogo NBdigital; la cantidad es reducida frente al noruego. |
| ja | [Japanese Wikisource](https://ja.wikisource.org/) y [Aozora Bunko](https://www.aozora.gr.jp/) | Aozora reúne obras con derechos vencidos o permiso expreso; revisar el registro de cada obra. |
| pt | [Portuguese Wikisource](https://pt.wikisource.org/) y [BNDigital](https://bndigital.bn.gov.br/) | BNDigital permite reutilizar obras en dominio público con cita; algunas colecciones asociadas requieren permiso previo. |
| it | [Italian Wikisource](https://it.wikisource.org/) y NBdigital | Comprobar derechos de la obra y de la edición exacta. |
| ar | [Arabic Wikisource](https://ar.wikisource.org/) | Confirmar original árabe y derechos de edición/transcripción. |
| ko | [Korean Wikisource](https://ko.wikisource.org/) | Revisión individual necesaria. |
| nl | [Dutch Wikisource](https://nl.wikisource.org/) y NBdigital | NBdigital incluye un pequeño conjunto en neerlandés. |
| hi | [Hindi Wikisource](https://hi.wikisource.org/) | Seleccionar solo obras con etiqueta PD/CC0 verificable. |
| bn | [Bengali Wikisource](https://bn.wikisource.org/) | Seleccionar solo obras con etiqueta PD/CC0 verificable. |
| ur | [Urdu Wikisource](https://ur.wikisource.org/) | El proyecto existe; debe revisarse el catálogo y cada etiqueta de derechos por separado. |
| tr | [Turkish Wikisource](https://tr.wikisource.org/) | Revisión individual necesaria. |
| pl | [Polish Wikisource](https://pl.wikisource.org/) y NBdigital | NBdigital registra pocos textos polacos; ampliar con títulos PD del proyecto lingüístico. |
| sv | [Swedish Wikisource](https://sv.wikisource.org/), [Litteraturbanken](https://litteraturbanken.se/) y NBdigital | DATA-176 revisa una obra concreta de Litteraturbanken: *Jerusalem I* de Selma Lagerlöf, edición de 1901, e-text CC0; solo pruebas privadas y solo tag base sv. |
| fa | [Persian Wikisource](https://fa.wikisource.org/) | No confundir registros de farsi, dari u otras lenguas; exigir idioma original explícito. |
| id | [Indonesian Wikisource](https://id.wikisource.org/) | Revisar por separado los textos gubernamentales y las obras literarias. |
| vi | [Vietnamese Wikisource](https://vi.wikisource.org/) | Sus fichas separan derechos de obra original y traducción; para este corpus se prefieren obras originales vietnamitas. |
| el | [Greek Wikisource](https://el.wikisource.org/) y NBdigital | NBdigital contiene pocos textos griegos; verificar idioma y edición. |
| he | [Hebrew Wikisource](https://he.wikisource.org/) | Revisión individual necesaria. |
| uk | [Ukrainian Wikisource](https://uk.wikisource.org/) | No usar textos rusos como sustituto del idioma ucraniano, ni a la inversa. |
| ro | [Romanian Wikisource](https://ro.wikisource.org/) y NBdigital | Revisión individual necesaria. |
| cs | [Czech Wikisource](https://cs.wikisource.org/) y NBdigital | NBdigital registra textos checos, en número reducido. |
| th | [Thai Wikisource](https://th.wikisource.org/) | Revisión individual necesaria. |
| da | [Danish Wikisource](https://da.wikisource.org/) y NBdigital | NBdigital declara 2.112 textos daneses en su inventario. |
| no | [NBdigital / Språkbanken](https://www.nb.no/sprakbanken/ressurskatalog/en/oai-nb-no-sbr-34/) | CC0; contiene 26.344 documentos de 10.756 autores/productores, incluidos 13.708 nob y 977 nno. La calidad OCR varía. |
| ta | [Tamil Wikisource](https://ta.wikisource.org/) y [CICT Classical Tamil Digital Library](https://library.cict.in/classical-texts) | Wikisource identifica obras nacionalizadas por Tamil Nadu con CC0. El catálogo CICT enumera 41 obras clásicas, pero no se presupone una licencia global para cada digitalización. |

### Fuentes con condiciones especiales o descartadas para importación automática

- **Project Gutenberg:** utilizar la página de cada ebook y el aviso de derechos interior. El proveedor advierte que sus determinaciones son para EE. UU. y que los usuarios fuera de EE. UU. deben comprobar su jurisdicción; además, sus condiciones describen el sitio principal como destinado a usuarios humanos. No hacer descargas masivas desde el sitio principal.
- **NBdigital:** el catálogo declara CC0 y 26.344 textos; el README indica que las tablas de idioma se generan automáticamente y pueden contener errores. No inferir que todas las 30 lenguas o variantes están cubiertas por el conjunto.
- **Tamil Wikisource:** algunas obras nacionalizadas por el Gobierno de Tamil Nadu tienen evidencia CC0 explícita. No extender esa licencia a todo el portal ni a toda obra tamil.
- **Vietnamese Wikisource:** una obra traducida puede tener dos análisis de derechos distintos. Este pipeline exige la aprobación de ambos; no copiar una traducción por el mero hecho de que el original sea antiguo.
- **Biblioteca Virtual Miguel de Cervantes:** sus condiciones permiten el uso personal y privado, y requieren autorización escrita para otros usos. Se excluye de este flujo de adquisición.
- **ANNO / Biblioteca Nacional de Austria:** la biblioteca permite reutilización de contenido alojado por ella, pero declara que los derechos de terceros deben verificarse individualmente; no se trata como una licencia universal.
- **FLORES+, Tatoeba y Common Voice:** no son sustitutos de obras narrativas largas y sus licencias/condiciones no equivalen a esta autorización PD/CC0. Permanecen fuera del corpus privado de esta ficha.

## 4. Procedimiento práctico de adquisición y prueba

1. Preparar el workspace local ignorado por Git: `npm --prefix 2 run prepare:human-test-workspace`. Este comando crea `2/.private-human-test-corpus/`, una plantilla vacía y sus instrucciones; no descarga ni crea textos.
2. Seleccionar una obra humana original desde una fuente candidata.
2. Confirmar los derechos de obra, edición y transcripción/OCR en la jurisdicción aplicable.
3. Descargar solo la obra aprobada, respetando términos de acceso, cuotas y reglas del proveedor.
4. Copiar `manifest.template.json` como `manifest.json`, completar los campos de derechos/autoría y guardar el texto UTF-8 en una ruta relativa dentro de `texts/`; nunca subirlo a Git.
5. Calcular SHA-256 y bytes sobre el archivo realmente recibido.
6. Ejecutar el auditor, que está fijado al workspace privado y no acepta otra ruta:

   npm --prefix 2 run audit:human-test-corpus

7. Revisar el informe agregado por idioma, tag, familia, integridad, extracción, escritura/dirección y advertencias. El informe no incluye texto, autor, URL, IDs privados ni hashes individuales.

El auditor procesa los textos con el observador propio de Área 2. Comprueba integridad, estructura y señales lingüísticas; no certifica por sí solo naturalidad de una variante, identidad del autor/revisor ni emite una opinión jurídica.

## 5. Relación con DATA-30 y las 97 variantes

- Los textos PD/CC0 externos son **material humano real para pruebas**, no escritos originales propiedad del proyecto.
- El auditor de esta ficha no llama a ingest:source-corpus-jsonl, no escribe en 2/.private-source-intake/ y no crea entradas author-owned.
- Los 30 idiomas base pueden probarse con obras originales en su lengua. Los 97 tags requieren evidencia regional exacta; una obra en español general no se cuenta como es-MX, una obra en inglés general no se cuenta como en-AU, etc.
- La puerta humana DATA-30 sigue necesitando originales admisibles en el intake, titulares/referencias reales, revisión independiente y firmas verificables. La prueba externa no satisface esos criterios.
- G-DATA-30/G-EXTRACT-30 no cambian por la mera presencia de una muestra. El material sí puede utilizarse para validar técnicamente la adquisición, preparación y los componentes de COMPRENSIÓN-30; esa validación no equivale a una anotación correcta, revisión nativa, gold ni aceptación de producto.

## 6. Referencias legales y bibliográficas consultadas

- [Wikisource — política de copyright](https://wikisource.org/wiki/Wikisource:Copyright_policy)
- [Project Gutenberg — Permissions](https://www.gutenberg.org/policy/permission.html)
- [Project Gutenberg — Terms of Use](https://www.gutenberg.org/policy/terms_of_use)
- [Språkbanken — Public Domain Texts from NBdigital](https://www.nb.no/sprakbanken/ressurskatalog/en/oai-nb-no-sbr-34/)
- [Språkbanken — README y metadatos de NBdigital](https://www.nb.no/sbfil/dok/20150526_nbdig_lesmeg.txt)
- [Fundação Biblioteca Nacional — orientações de uso](https://bndigital.bn.gov.br/orientacoes-de-uso-de-arquivos-digitais/)
- [BNDigital — perguntas e respostas](https://bndigital.bn.gov.br/perguntas-e-respostas/)
- [BNE — FAQ sobre derechos y dominio público](https://www.bne.es/es/preguntas-frecuentes)
- [Aozora Bunko](https://www.aozora.gr.jp/)
- [Project Madurai — FAQ de copyright](https://www.projectmadurai.org/faq.html)
- [Tamil Wikisource — obra con evidencia CC0](https://ta.wikisource.org/wiki/திருமுருகாற்றுப்படை-மூலமும்_உரையும்)
- [Vietnamese Wikisource — ejemplo con derechos separados de original/traducción](https://vi.wikisource.org/wiki/Vũ_trung_tùy_bút)
- [Urdu Wikisource — registro de edición](https://ur.wikisource.org/)

**Corte de investigación:** 4 de diciembre de 2026. Los hallazgos son candidatos documentados; no se afirma que se hayan descargado textos ni que el corpus privado tenga ya documentos.


## DATA-164 — fijación de revisiones y correspondencia de páginas (4 de diciembre de 2026)

- El adquisidor deja de resolver “la última versión” de una obra: el catálogo debe incluir `expectedParentRevisionId` y `expectedContentRevisionId` aprobados para la ficha de derechos y la página de texto.
- La petición MediaWiki usa `oldid` explícito, comprueba que la respuesta no haya cambiado de dominio, título ni revisión y conserva ambos identificadores esperados y observados en `acquisitionTrace`.
- Las URLs se validan contra el título exacto revisado; una URL vecina, un redirect implícito, un parámetro de revisión alternativo o una mezcla entre ficha de derechos y página de contenido bloquea la adquisición.
- El registro tamil aprobado queda fijado a la revisión 1960136 de la ficha de derechos y 1960143 del texto `அறிஞன்/அறிஞன்`. Si la fuente cambia, la adquisición no adopta automáticamente el cambio: requiere revisar y actualizar el catálogo.
- Este endurecimiento mejora reproducibilidad y trazabilidad. No incrementa cobertura de idiomas, no transforma el texto en original del proyecto y no cambia G-DATA-30/G-EXTRACT-30 ni COMPRENSIÓN-30.


## DATA-166 — primera adquisición humana CC0 ejecutada de extremo a extremo (4 de diciembre de 2026)

- Workflow privado DATA-163: [47303806665](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47303806665), **success**. Pasaron instalación, build de Área 2, pruebas de auditoría/guardas, adquisición y extracción, publicación de resumen agregado y limpieza del staging temporal.
- Fuente: una obra humana original en tamil declarada CC0, con ficha de derechos fijada a `oldid=1960136` y página de texto fijada a `oldid=1960143`. Se verificaron ambas revisiones exactas, dominio HTTPS, título y coincidencia de evidencia de licencia.
- El proceso confirmó `rightsEvidenceMatched=true` y `sha256Verified=true`. Auditoría privada: `auditStatus=passed`; `resourceCount=1`, `distinctTextCount=1`, `completeDocumentCount=1`, `partialDocumentCount=0`.
- Extracción observada: 90.253 puntos de código y 90.253 unidades procesadas; 33 advertencias, 0 omisiones. El archivo y manifiesto ocuparon 246.117 bytes en el staging privado del runner.
- **Hallazgo de calidad que permanece abierto:** `languageFit.status=mixed` para el documento tamil; el estado no fue `consistent`. El registro demuestra que el adaptador adquiere, verifica bytes y ejecuta el observador, pero aún requiere revisar por qué la superficie mezcla escrituras/idiomas y necesita evaluación lingüística competente. No se declara naturalidad nativa ni calidad semántica aprobada.
- El reporte representó 1/30 idiomas base y 1/97 tags; solo familia literaria (1), sin diálogo. `coverageStatus=incomplete` y `allBaseLanguagesRepresented=false`.
- El texto fuente solo existió en el directorio privado temporal de GitHub Actions y el último paso lo eliminó. No se guardó el texto, HTML ni OCR en Git; el resumen de CI excluye contenido, nombres, URLs, IDs privados, hashes y rutas.
- DATA-163 sigue siendo prueba auxiliar externa y no suma a DATA-30 ni a escritos propios, no entrenamiento, no gold, no producto/runtime y sin efectos en G-DATA-30/G-EXTRACT-30. COMPRENSIÓN-30 continúa bloqueada.


## DATA-167 — diagnóstico de advertencias por capa sin exponer la fuente (4 de diciembre de 2026)

- Se amplió `SourceSurfaceObservationResult` con `warningLayerCounts`, un desglose agregado por capa del observador. El auditor privado incorpora esos conteos y categorías estables, sin copiar el texto de las advertencias al informe.
- Workflow de regresión y nueva adquisición privada: [47304809493](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47304809493), **success**. Build, pruebas, adquisición, auditoría, publicación agregada y limpieza terminaron correctamente.
- En el mismo documento tamil, las 33 advertencias se distribuyeron así: superficie 7; segmentación de grafemas 3; estructura 4; unidades de texto 5; límites de citas 4; secuencias numéricas 4; puntuación 3; marcas ortográficas índicas 3; marcas RTL 0. La suma concilia exactamente con `warningCount=33`.
- Categorías textuales estables reconocidas: 7 advertencias base/candidatas y 26 advertencias de capas especializadas agrupadas como `other-layer-warning`; el segundo nivel de desglose identifica esas capas sin incluir mensajes o spans.
- El informe conserva `languageFit=mixed`; el desglose permite priorizar investigación, pero no resuelve ni valida la mezcla. No cambia la clasificación del documento ni los gates.


## DATA-168 — segunda adquisición real: español, edición 1911 (4 de diciembre de 2026)

- Workflow conjunto Tamil + español: [47307014465](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47307014465), **success**. Compilación, pruebas de ambos adaptadores y del auditor, dos adquisiciones privadas, auditorías agregadas y limpieza de ambos workspaces completadas.
- Obra española: `Tomóchic: Novela histórica mexicana`, de Heriberto Frías; obra publicada originalmente en 1893; texto de la quinta edición Bouret de 1911. La transcripción pertenece a la colección Markdown CC0 fijada al commit `9b46e42725b2a7409d057eed93498682a3801099`; no se usa su HTML/OCR de otras fuentes ni se hace scraping abierto. La licencia se cotejó con el texto de `LICENSE-CONTENT.md` de ese commit y el manifiesto fijado.
- Revisión de derechos documentada para la jurisdicción brasileña: Heriberto Frías falleció en 1925 y el prólogo de José Ferrel y Félix tiene autoría separada (falleció en 1954). Se revisaron por separado obra, edición y transcripción CC0. La regla de plazo de Brasil se basa en el art. 41 de Lei 9.610/1998; el análisis registrado es una base de trabajo para pruebas, no un dictamen jurídico. Evidencias y URLs constan en el catálogo privado del proyecto.
- Clasificación del proyecto: el texto se contabiliza solo como idioma base `es`, no como variante revisada `es-MX`. El locale de origen de la colección es `es-MX`; no se presume validación dialectal.
- Bytes recibidos en staging: 398.336; puntos de código del texto preparado: 387.660; SHA-256 verificado; evidencia CC0 coincidente. El staging temporal se eliminó al finalizar el workflow.
- El auditor, inicialmente limitado a 100.000 puntos de código por documento, se amplió a **250.000**, máximo permitido por el observador actual. En este run procesó 249.999 unidades / 250.000 puntos de código, con 1 omisión; el documento quedó **parcial** (0 completos, 1 parcial), por lo que el libro entero todavía no está extraído en una sola observación.
- Señal lingüística del tramo procesado: `languageFit=mixed`. Conteos de escritura del tramo: 197.342 latinos, 6 árabes, 1 hebreo y 52.651 comunes (espacios, puntuación, números y otros caracteres no asociados a una escritura). No hay conteo de otras escrituras mayores en el tramo. Esta señal no equivale a clasificación del idioma ni a revisión nativa; los caracteres árabes/hebreos requieren comprobar su contexto en el manuscrito/OCR, pero el reporte no divulga el texto.
- Calidad de fuente: el manifiesto upstream etiqueta la transcripción como OCR ruidoso; su nota refiere acuerdo de 97% en 8.339 líneas de cuerpo y 244 líneas divergentes. Esto sirve como prueba de robustez/OCR, **no como gold, edición corregida, texto lingüísticamente certificado ni muestra de comprensión**.
- Auditor DATA-163: `auditStatus=passed`, 28 advertencias, 1 omisión, familia literaria 1 / diálogo 0, 1/30 idiomas y 1/97 tags en este workspace aislado. G-DATA-30/G-EXTRACT-30 y COMPRENSIÓN-30 no cambian.

### Datos de ejecución conjunta

| Muestra privada | Código base contabilizado | Puntos de código del texto | Puntos observados | Estado de extracción | SHA-256 / derechos | 
|---|---:|---:|---:|---|---|
| Obra tamil CC0 | ta | 90.253 | 90.253 | Completo técnicamente; `languageFit=mixed` | Verificados |
| Tomóchic, edición 1911 | es | 387.660 | 250.000 | Parcial por límite del observador; `languageFit=mixed` | Verificados |

Cada muestra se audita en su propio workspace separado. Por tanto, la tabla documenta dos muestras privadas de prueba en dos idiomas, no un corpus integrado de 2/30 documentos ni un avance de los gates DATA-30. Los textos se borran del runner efímero; solo se retienen los metadatos de catálogo, el código y los informes agregados sin contenido fuente.


## DATA-169 — extracción completa de obra larga por segmentos grapheme-safe (4 de diciembre de 2026)

- Workflow Tamil + español + prueba de documentos largos: [47307579219](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47307579219), **success**. Pasaron build, suite del auditor/adquisidor, prueba sintética mayor a 250.000 puntos, las dos adquisiciones privadas y la limpieza de ambos workspaces.
- El auditor ahora divide documentos largos mediante `Intl.Segmenter` con granularidad `grapheme`; cada tramo respeta límites de grafema y queda por debajo de 250.000 puntos. Los resultados se concilian en un único documento: bytes/puntos, unidades, conteos de escritura, advertencias y estado lingüístico. El reporte registra número de tramos y fronteras; no exporta contenido ni spans.
- La obra *Tomóchic* se procesó en **2 tramos / 1 frontera**. Total de fuente preparada: 387.660 puntos; total observado: 387.660; 387.660 unidades procesadas; 1 documento completo técnicamente, 0 parciales, 0 omisiones; 54 advertencias agregadas. La suma de conteos por escritura coincide con 387.660.
- Escrituras del texto completo: 305.652 puntos latinos; 7 árabes; 3 hebreos; 1 tailandés; 81.997 comunes (espacios, signos, números y otros caracteres comunes). Los restantes grupos de escritura observados fueron 0. El detector de ajuste mantiene `languageFit=mixed`; se debe revisar el contexto/OCR de esos caracteres y obtener revisión lingüística competente.
- Advertencias por capa: segmentación de grafemas 6; marcas índicas 0; números 8; puntuación 6; citas 8; RTL 0; estructura 8; superficie 10; unidades 8 (total 54). El informe muestra solo conteos agregados.
- Resultado de extracción completa no equivale a naturalidad o fidelidad semántica. El registro upstream sigue clasificando el OCR como ruidoso, con divergencias conocidas en 244 líneas; no se admite en gold ni en evaluación nativa.
- SHA-256 y evidencia CC0 se comprobaron de nuevo; fuente exacta fijada a commit y archivo; staging temporal borrado al finalizar el workflow. No se guardan textos en Git ni se admiten a DATA-30.
- El idioma contabilizado sigue siendo el español base `es`; no existe aprobación para el tag regional `es-MX`. La muestra tamil sigue siendo otra adquisición independiente. G-DATA-30/G-EXTRACT-30 y COMPRENSIÓN-30 no cambian.


## DATA-170 — catálogo genérico y cuatro adquisiciones base verificadas (4 de diciembre de 2026)

**Workflow:** [47308674943 — SUCCESS](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47308674943). El adaptador GitHub pasó a ser data-driven: solo acepta sampleId del catálogo verified-github-source-catalog.json, valida commit SHA fijo, ubicación, metadatos bibliográficos, frontmatter, idioma original, etiquetas base y evidencia CC0; genera manifiesto y SHA-256 por recurso. Cada muestra tuvo un workspace privado independiente y el workflow eliminó los cuatro al terminar.

### Fuentes y alcance de los derechos

| Código base | Obra / edición | Autor y otras contribuciones | Base de revisión documentada |
|---|---|---|---|
| ta | Tamil Wikisource, அறிஞன் | Autor humano identificado en su registro | CC0 1.0, con ficha de derechos y revisión exacta de páginas fijadas a oldid=1960136 / 1960143 |
| es | Tomóchic, edición Bouret de 1911 (obra original 1893) | Heriberto Frías (1925); prólogo de José Ferrel y Félix (1954) | PD de obra y edición revisadas por separado bajo la regla brasileña de 70 años; transcripción Markdown CC0 1.0 |
| en | Leaves of Grass, primera edición de Brooklyn, 1855 | Walt Whitman (1892) | PD de obra/edición por plazo de autor; transcripción Markdown CC0 1.0 |
| fr | Candide, Oeuvres de Voltaire, t. XXXIII, Lefèvre, 1829 | Voltaire (1778); prólogo/notas de Adrien-Jean-Quentin Beuchot (1851) | PD de obra y capa editorial 1829 revisadas separadamente; transcripción Markdown CC0 1.0 |

Referencias primarias de la revisión:
- Brasil, Lei 9.610/1998, art. 41: 70 años contados desde el 1 de enero del año siguiente al fallecimiento: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm
- Whitman: National Park Service, fecha de fallecimiento y primera edición 1855: https://home.nps.gov/people/walt-whitman.htm ; Library of Congress, identidad bibliográfica y diferencia entre ediciones: https://wwws.loc.gov/exhibits/whitman/leavesofgrass.html
- Página de la edición escaneada de 1855: https://en.wikisource.org/wiki/Leaves_of_Grass_%281855%29 ; registro del archivo facsimilar: https://en.wikisource.org/wiki/File:Leaves_of_Grass_%281855%29.djvu
- Voltaire, fechas vitales: BnF https://catalogue.bnf.fr/ark:/12148/cb11928669t.public
- Beuchot, fechas vitales: BnF https://catalogue.bnf.fr/ark:/12148/cb133220856
- Edición Beuchot: https://fr.wikisource.org/wiki/Candide,_ou_l’Optimisme/Beuchot_1829 ; Project Gutenberg, ficha y fuente de la transcripción enlazada: https://www.gutenberg.org/ebooks/4650

El análisis brasileño aplica el artículo 41 a cada autor y a la contribución editorial identificada; no presupone que una etiqueta general del sitio o de la colección acredite todos los derechos. La dedicación CC0 de LICENSE-CONTENT.md se utiliza únicamente para la rendición Markdown de la colección; no se utiliza para sustituir la revisión del texto subyacente, su edición ni los autores de capas editoriales. Esta ficha de trabajo no es un dictamen jurídico.

**Contabilidad de idioma:** las fuentes de origen declaran los locales es-MX, en-US y fr-FR, pero el proyecto solo las contó como idiomas base es, en y fr. No se afirma revisión regional de es-MX, en-US ni fr-FR.

### Resultados técnicos del workflow conjunto

Cada obra se auditó en su propio workspace, por lo que los valores 1/30 y 1/97 de cada informe no se suman como si existiera ya un corpus unificado.

| Muestra | Bytes UTF-8 preparados | Puntos observados / unidades | Completo / parcial | Advertencias | Omisiones | Ajuste de idioma |
|---|---:|---:|---:|---:|---:|---|
| Tamil ta | 242.149 | 90.253 / 90.253 | 1 / 0 | 33 | 0 | mixed |
| Español es | 398.336 | 387.660 / 387.660 | 1 / 0 | 54 | 0 | mixed |
| Inglés en | 169.479 | 169.137 / 169.137 | 1 / 0 | 26 | 0 | consistent |
| Francés fr | 207.502 | 198.439 / 198.439 | 1 / 0 | 27 | 0 | consistent |

El auditor dividió Tomóchic en dos segmentos que respetan límites de grafema: 2 tramos, 1 frontera, 0 pérdida de puntos. Las otras tres obras se procesaron en un solo tramo cada una.

#### Evidencia ortográfica agregada

| Idioma | Latino | Tamil | Árabe | Hebreo | Tailandés | Comunes | Heredados |
|---|---:|---:|---:|---:|---:|---:|---:|
| ta | 4 | 40.010 | 0 | 0 | 0 | 18.764 | 31.475 |
| es | 305.652 | 0 | 7 | 3 | 1 | 81.997 | 0 |
| en | 129.805 | 0 | 0 | 0 | 0 | 39.332 | 0 |
| fr | 155.517 | 0 | 0 | 0 | 0 | 42.922 | 0 |

common agrupa espacios, signos, números y otros puntos de código comunes; inherited recoge marcas Unicode que heredan la escritura base. Los conteos por escritura suman los puntos observados del documento. Los 7 caracteres árabes, 3 hebreos y 1 tailandeses de Tomóchic mantienen la alerta mixed; requieren revisar su contexto y posible ruido OCR, no eliminarlos automáticamente.

#### Advertencias por capa

| Capa | Tamil | Español | Inglés | Francés |
|---|---:|---:|---:|---:|
| Segmentación de grafemas | 3 | 6 | 3 | 3 |
| Marcas índicas | 3 | 0 | 0 | 0 |
| Secuencias numéricas | 4 | 8 | 4 | 4 |
| Puntuación | 3 | 6 | 3 | 3 |
| Límites de citas | 4 | 8 | 4 | 4 |
| Marcas RTL | 0 | 0 | 0 | 0 |
| Estructura | 4 | 8 | 4 | 4 |
| Superficie | 7 | 10 | 4 | 5 |
| Unidades de texto | 5 | 8 | 4 | 4 |
| **Total** | **33** | **54** | **26** | **27** |

El informe publica solo conteos y categorías estables; no incluye texto fuente, título, autor, URL, hash individual ni rutas privadas.

**Límites de calidad:** complete significa que el observador recorrió todo el texto según sus presupuestos y reglas técnicas. No significa revisión humana, naturalidad, fidelidad de transcripción, comprensión narrativa ni validación dialectal. Tomóchic sigue marcado como OCR ruidoso con divergencias conocidas; Leaves of Grass y Candide siguen siendo transcripciones de ediciones históricas sin revisión nativa independiente realizada por esta ejecución. No se designa ninguna muestra como gold.

**Límites de DATA-30:** estas obras son muestras humanas externas para pruebas/validación. No son corpus original propiedad del proyecto, no se incorporan al intake author-owned ni se cuentan como gold. Su procesamiento técnico puede respaldar la validación de adquisición y calidad, pero no eleva por sí solo G-DATA-30/G-EXTRACT-30. No se redistribuyen fuera del alcance de su licencia.


## Cobertura actual de adquisición humana externa — 5 de diciembre de 2026

El catálogo operativo DATA-163 ya contiene **30 recursos allowlisted en los 30 idiomas base del proyecto**. Esta cifra representa registros de fuentes revisados y configurados, no descargas ya realizadas ni corpus original humano propio aceptado por DATA-30.

| Adaptador / origen | Recursos | Idiomas base | Derechos de la obra/edición y transcripción |
|---|---:|---:|---|
| GitHub, colección multilingüe fijada al commit `9b46e42725b2a7409d057eed93498682a3801099` | 25 | 25 | PD revisado por obra/edición + CC0 1.0 para la rendición Markdown |
| Wikisource Tamil | 1 | 1 | PD/CC0 |
| Wikisource danés e indonesio | 2 | 2 | Obra PD en Brasil + transcripción CC BY-SA 4.0; atribución obligatoria |
| Litteraturbanken sueco | 1 | 1 | PD/CC0 revisado por obra, edición y transcripción |
| Romanian DraCor TEI | 1 | 1 | Obra/edición PD + TEI CC0; XML de origen y extracción se conservan por separado |
| **Total** | **30** | **30** | **28 transcripciones CC0 y 2 transcripciones CC BY-SA 4.0** |

Idiomas base configurados: `ar`, `bn`, `cs`, `da`, `de`, `el`, `en`, `es`, `fa`, `fr`, `he`, `hi`, `id`, `it`, `ja`, `ko`, `nl`, `no`, `pl`, `pt`, `ro`, `ru`, `sv`, `ta`, `th`, `tr`, `uk`, `ur`, `vi`, `zh`.

**Calidad y límites de fuente:** `Student Hidjo` (indonesio) se incluye deliberadamente como transcripción conocida incompleta: la página actual solo expone cinco entradas de capítulo. Su manifiesto conserva esta condición y la etapa de preparación debe emitir `known-incomplete`/revisión recomendada; no se cuenta como obra completa. La muestra danesa preserva su licencia CC BY-SA 4.0 y atribución. La obra rumana `Iorgu de la Sadagura` se fija a commit y Git blob SHA-1; la adquisición conserva el TEI original y la extracción UTF-8 con hashes independientes, además de conservar hablantes, escenas, párrafos y acotaciones.

**Límites de cobertura:** los 30 recursos se asignan solo a sus códigos base. Un locale de procedencia como `de-DE` o `zh-Hans` no acredita automáticamente la variante regional del catálogo. Las **67 variantes regionales** siguen requiriendo escritos y fuentes con evidencia propia. Tampoco se suman estos recursos externos al inventario de escritos originales humanos del proyecto: los 1.940 escritos existentes siguen declarados como asistidos por IA, no humanos/no gold.

El comando de lote y sus pruebas ya están configurados para recorrer los 30 recursos. **Aún no se registra una ejecución de las 30 descargas ni una cobertura adquirida de 30/30 en esta sesión.** La cobertura se contabilizará únicamente después de una ejecución real que conserve los bytes, valide derechos, hashes y manifiestos, ejecute preparación y auditoría, y deje un informe de resultados.