# DATA-162 — catálogo de fuentes de referencia para los 30 idiomas

**Fecha:** 4 de diciembre de 2026  
**Ámbito:** Carpeta 2 — DATA-30; 30 idiomas base y 97 tags  
**Tipo de entrega:** investigación y metadatos de fuentes; **no es una adquisición de corpus**.  
**Norma aplicable:** [AGENTS.md](../../AGENTS.md), [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [DATA-159](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md).

## 1. Resultado ejecutivo

Se contrastaron catálogos públicos para orientar el desarrollo independiente y localizar posibles referencias por idioma:

- **Wikisource:** el índice multilingüe enumera los 30 idiomas base del proyecto. Es el candidato más amplio para estudiar obras extensas; la presencia en el índice no prueba que cada idioma tenga una colección activa suficiente ni autoriza reutilizar una obra. Hay que revisar por separado la edición, obra subyacente, traducción, transcripción, jurisdicción y licencia de cada título.
- **Project Gutenberg:** su catálogo público agrupa títulos en 21 de los 30 idiomas objetivo. Es un segundo catálogo útil para identificar bibliografía histórica, pero su política indica que la mayoría —no la totalidad— de sus libros está en dominio público en Estados Unidos. Cada título y la jurisdicción aplicable deben revisarse individualmente.
- **FLORES+:** el benchmark declara 231 variedades y contiene representación a nivel de idioma base para los 30 objetivos. Es material de evaluación de traducción automática, no un corpus literario de obras largas; usa CC BY-SA 4.0, exige aceptar sus condiciones y prohíbe redistribuir el dataset. Solo se registra como referencia metodológica de cobertura lingüística, no como material que DATA-30 pueda importar.
- **Universal Dependencies, Tatoeba y Common Voice:** pueden orientar el estudio de estructura, ejemplos o disponibilidad, pero sus condiciones y tipos de material son heterogéneos. No deben tratarse como colecciones con una licencia única ni como sustitutos de escritos narrativos largos.

**Conclusión operativa:** la presencia de una fuente en esta ficha significa únicamente que se localizó una referencia pública. No significa que se haya adquirido texto, que exista autorización de reutilización, que haya cobertura de 97 variantes, que el contenido esté revisado por hablantes nativos o que se haya superado un gate.

## 2. Matriz de los 30 idiomas base

La columna Wikisource refleja presencia del nombre del idioma en el índice multilingüe general, no una auditoría de cantidad, actualidad, calidad o licencia de obras individuales. La columna Project Gutenberg refleja las categorías de idioma que el propio catálogo presenta como más de 50 o hasta 50 libros; no es un recuento exacto ni una comprobación de derechos por título. Los códigos FLORES+ son identificadores de variedad/escritura del benchmark y no deben confundirse con los tags BCP 47 del proyecto.

| # | Código | Idioma del proyecto | Wikisource: índice | Gutenberg: catálogo | FLORES+ variedad/escritura de referencia |
|---:|---|---|---|---|---|
| 1 | en | Inglés | Sí | Sí | eng-Latn |
| 2 | zh | Chino mandarín | Sí | Sí | cmn-Hans / cmn-Hant |
| 3 | es | Español | Sí | Sí | spa-Latn |
| 4 | fr | Francés | Sí | Sí | fra-Latn |
| 5 | de | Alemán | Sí | Sí | deu-Latn |
| 6 | ru | Ruso | Sí | Sí | rus-Cyrl |
| 7 | ja | Japonés | Sí | Sí | jpn-Jpan |
| 8 | pt | Portugués | Sí | Sí | por-Latn |
| 9 | it | Italiano | Sí | Sí | ita-Latn |
| 10 | ar | Árabe | Sí | Sí | arb-Arab |
| 11 | ko | Coreano | Sí | Sí | kor-Hang |
| 12 | nl | Neerlandés | Sí | Sí | nld-Latn |
| 13 | hi | Hindi | Sí | No | hin-Deva |
| 14 | bn | Bengalí | Sí | No | ben-Beng |
| 15 | ur | Urdu | Sí | No | urd-Arab |
| 16 | tr | Turco | Sí | No | tur-Latn |
| 17 | pl | Polaco | Sí | Sí | pol-Latn |
| 18 | sv | Sueco | Sí | Sí | swe-Latn |
| 19 | fa | Persa (farsi) | Sí | Sí | pes-Arab (persa occidental) |
| 20 | id | Indonesio | Sí | No | ind-Latn |
| 21 | vi | Vietnamita | Sí | No | vie-Latn |
| 22 | el | Griego | Sí | Sí | ell-Grek |
| 23 | he | Hebreo | Sí | Sí | heb-Hebr |
| 24 | uk | Ucraniano | Sí | No | ukr-Cyrl |
| 25 | ro | Rumano | Sí | Sí | ron-Latn |
| 26 | cs | Checo | Sí | Sí | ces-Latn |
| 27 | th | Tailandés | Sí | No | tha-Thai |
| 28 | da | Danés | Sí | Sí | dan-Latn |
| 29 | no | Noruego | Sí | Sí | nno-Latn / nob-Latn |
| 30 | ta | Tamil | Sí | No | tam-Taml |

**Lectura correcta de la matriz:**

- Wikisource: 30/30 nombres de idioma presentes en el índice general; todavía falta una revisión por obra, edición, colección y jurisdicción.
- Project Gutenberg: presencia de catálogo identificada en 21/30; los nueve idiomas sin categoría visible en este corte son hi, bn, ur, tr, id, vi, uk, th y ta.
- FLORES+: representación de idioma base en los 30; no implica representación de los 97 tags regionales ni de todas las variedades, escrituras o dialectos requeridos.
- Ninguno de estos recuentos cambia los contadores de adquisición, calidad, revisión humana o aceptación.

## 3. Fichas de las fuentes

### 3.1 Wikisource — candidato principal para bibliografía larga

- Portal/index: https://wikisource.org/
- Política de licencias: https://en.wikisource.org/wiki/Wikisource:Licensing
- Uso de esta referencia: localizar títulos y estudiar convenciones de obras extensas, estructura editorial y diversidad de escrituras.
- Límite de derechos: la política de Wikisource exige que cada obra sea de dominio público o tenga una licencia compatible con contenido libre. La traducción, grabación, edición o transcripción puede incorporar derechos distintos de los de la obra subyacente. No inferir que el título, todas sus ediciones o todas las transcripciones tienen el mismo estado.
- Antes de adquirir o procesar: revisar título/obra, autor, fecha, edición exacta, transcriptor/traductor, país/jurisdicción, licencia visible, términos de acceso, privacidad y operación prevista. La consulta de catálogo no equivale por sí sola a autorización; una vez aprobado el expediente, la operación puede ejecutarse dentro de su alcance.

### 3.2 Project Gutenberg — segundo catálogo de obras extensas

- Catálogo: https://www.gutenberg.org/ebooks/
- Política de permisos: https://www.gutenberg.org/policy/permission.html
- Uso de esta referencia: localizar obras históricas y estudiar metadatos bibliográficos y disponibilidad por idioma.
- Límite de derechos: Project Gutenberg es una entidad estadounidense; su aviso explica que la mayoría de sus ebooks están en dominio público en Estados Unidos, pero no todos. Quien accede desde otro país debe verificar la situación legal local. La etiqueta de idioma o la presencia en el catálogo no sustituye el aviso de derechos del libro individual.
- Requisito previo a cualquier reutilización futura: revisar la página del ebook, el aviso de derechos de la edición y la jurisdicción aplicable. No utilizar un resultado de búsqueda o una etiqueta general como prueba suficiente de dominio público.

### 3.3 FLORES+ — referencia de cobertura y evaluación, no literatura

- Dataset card: https://huggingface.co/datasets/openlanguagedata/flores_plus
- Uso de esta referencia: comparar códigos de idioma/escritura y estudiar cómo se declara la cobertura multilingüe en un benchmark.
- Alcance publicado: 231 variedades y versiones de evaluación con frases de longitud limitada. El benchmark está orientado a evaluar sistemas multilingües y de traducción automática, no a suministrar novelas, capítulos, diálogos sostenidos o narrativa de larga duración.
- Condiciones: la ficha declara CC BY-SA 4.0, exige aceptar los términos de acceso y restringe la redistribución. No importar, descargar ni añadir sus frases a fixtures o al corpus del proyecto bajo el permiso general vigente.
- Mapeo: los identificadores de la tabla son variedades del benchmark con códigos de idioma/escritura. La correspondencia con el código base del proyecto es orientativa; requiere una revisión específica para cualquier tag regional BCP 47.

### 3.4 Universal Dependencies — referencia estructural heterogénea

- Licencias por treebank: https://universaldependencies.org/contributing/licensing.html
- Uso de esta referencia: estudiar convenciones generales de anotación morfosintáctica, dependencias y metadatos de treebanks.
- Límite: no existe una única licencia universal para todos los treebanks. Cada treebank y su texto fuente deben revisarse por separado; la licencia de la anotación no necesariamente cubre la obra subyacente. Algunos materiales son frases sueltas o textos barajados, no unidades apropiadas para analizar discurso largo.
- No copiar árboles, ejemplos, textos, selección o estructura sustancial de un treebank. Mantener las pruebas del proyecto como fixtures originales.

### 3.5 Tatoeba — colección de ejemplos, licencia por frase

- Descargas y licencias: https://tatoeba.org/en/downloads
- Uso de esta referencia: estudiar el esquema de metadatos, la diversidad de pares lingüísticos y la diferencia entre licencia de colección y licencia por contribución.
- Límite: la página de descargas indica que la exportación general se distribuye bajo CC BY 2.0 FR y que solo un subconjunto de frases está marcado CC0-1.0. El audio tiene condiciones separadas. Las frases breves no reemplazan escritos literarios largos.
- No reutilizar exports, frases, traducciones, audio, perfiles derivados ni resultados de importaciones históricas sin una revisión actual del release, derechos, licencia, términos, privacidad y operación prevista.

### 3.6 Common Voice — referencia de disponibilidad y ASR, no corpus literario

- Documentación oficial: https://common-voice.github.io/common-voice-docs/en/datasets/
- Catálogo/descargas: https://commonvoice.mozilla.org/en/datasets
- Uso de esta referencia: estudiar cobertura de locales, estructura de paquetes y separación entre audio, transcripción y metadatos.
- Límite: se trata de datos de voz/transcripciones para reconocimiento de voz, no de narrativa de larga duración. Los paquetes y versiones deben revisarse individualmente; la documentación señala que el modo de descarga cambió y que deben respetarse las reglas de privacidad, sin intentar identificar hablantes.
- No descargar paquetes, transcripciones, audio o identificadores hasta completar la revisión de derechos, licencia, términos, privacidad y necesidad de cada artefacto; los permisos de texto no se extienden automáticamente a audio o identificadores.

## 4. Registro de licencia y trazabilidad recomendado

Para que una futura revisión sea auditable, la ficha de cada obra candidata debe contener únicamente metadatos y conclusiones propias:

1. Proveedor y URL oficial exacta de la obra/edición.
2. Título, autor, editor, traductor/transcriptor y versión o fecha de edición.
3. Idioma declarado, escritura y tag BCP 47 propuesto; distinguir idioma base de variante.
4. Aviso de derechos/licencia exacta, URL de la licencia y fecha de consulta.
5. Jurisdicciones relevantes y fundamento de la conclusión de derechos.
6. Diferencias de derechos entre obra original, traducción, edición, transcripción, anotación y base de datos.
7. Finalidad prevista y operación solicitada, diferenciando consulta, copia, descarga, transformación, evaluación, entrenamiento, integración y redistribución.
8. Estado separado: catalogado, revisado como referencia, derechos pendientes, autorización específica pendiente, autorizado para operación concreta o rechazado.

No almacenar en el registro pasajes, frases, archivos de fuente, transcripciones, árboles, pesos, embeddings ni derivados de terceros.

## 5. Bloqueos y condiciones para avanzar

La política del propietario vigente en [AGENTS.md](../../AGENTS.md) y [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) prevalece sobre permisos históricos, pipelines antiguos y cualquier licencia abierta. En particular:

- Una autorización genérica para buscar o consultar no equivale a autorización para descargar, importar, conservar, usar como fixture, evaluar, entrenar o integrar; cada operación requiere que la licencia y términos de la fuente la cubran y que el expediente DATA-159 lo registre.
- CC0 o dominio público no eliminan la revisión de privacidad, derechos de terceros, transcripción, edición, compilación, base de datos y términos; no se requiere una excepción global adicional cuando la licencia y los permisos ya cubren la operación concreta, pero sí registrar el análisis.
- No ejecutar los comandos prepare:external-training-corpus, train:external-language-profiles, download:tatoeba-cc0-training, prepare:common-voice-30 ni otros pipelines externos bloqueados hasta migrar guards/manifiestos y validar el expediente por fuente. El bloqueo actual es técnico.
- No modificar el hard-stop ni añadir bypass basándose en esta ficha.
- Los datos propios/sintéticos existentes pueden seguir preparándose por sus comandos independientes y deben conservar su procedencia real; no elevar por ello estados humanos, nativos o gold.

Para autorizar una operación, documentar la fuente exacta, versión, titular, licencia y evidencia, la operación concreta, destino/retención, redistribución prevista, obligaciones de atribución y condiciones de privacidad. Después se revisará por separado si los términos de la fuente permiten esa operación y qué guardas técnicas deben migrarse.

## 6. Límites de este corte

- No se descargó, copió, importó, transformó ni retuvo ningún texto, frase, audio, anotación, modelo o archivo de terceros.
- No se ejecutó ningún pipeline externo ni se generó un dataset a partir de fuentes de terceros.
- La cobertura indicada es de catálogo/índice, no de adquisición efectiva ni de suficiencia del material.
- La matriz no valida los 97 tags regionales, la naturalidad dialectal, la calidad lingüística, las anotaciones gold ni el rendimiento de extracción.
- No se modifica DATA-30, G-DATA-30, G-EXTRACT-30, RUNTIME-30 ni COMPRENSIÓN-30.

## 7. Fuentes oficiales consultadas

Fecha de consulta: 4 de diciembre de 2026.

- Wikisource, índice multilingüe: https://wikisource.org/
- Wikisource, política de licencias: https://en.wikisource.org/wiki/Wikisource:Licensing
- Project Gutenberg, catálogo: https://www.gutenberg.org/ebooks/
- Project Gutenberg, política de permisos: https://www.gutenberg.org/policy/permission.html
- FLORES+, ficha de dataset: https://huggingface.co/datasets/openlanguagedata/flores_plus
- Universal Dependencies, licencias: https://universaldependencies.org/contributing/licensing.html
- Tatoeba, descargas/licencias: https://tatoeba.org/en/downloads
- Common Voice, documentación de datasets: https://common-voice.github.io/common-voice-docs/en/datasets/
- Common Voice, catálogo: https://commonvoice.mozilla.org/en/datasets
