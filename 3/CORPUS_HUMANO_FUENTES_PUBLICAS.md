# Registro de corpus humano multilingüe de dominio público

**Área:** 3 / COMPRENSIÓN-30  
**Uso autorizado:** evaluación y desarrollo interno. No incorporar a productos ni redistribuir los textos sin una revisión separada de derechos.  
**Estado:** inventario inicial de fuentes localizado; todavía no es un corpus gold ni una validación lingüística aprobada.

## Fuente principal localizada

- **Repositorio:** [tideswellgroup/multilingual-classics-markdown](https://github.com/tideswellgroup/multilingual-classics-markdown)
- **Manifiesto:** [manifest.json](https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/manifest.json)
- **Calidad y defectos conocidos:** [QUALITY.md](https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/QUALITY.md)
- **Normas de contribución y procedencia:** [CONTRIBUTING.md](https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/CONTRIBUTING.md)
- **Licencia de la colección:** [CC0 1.0](https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/LICENSE)
- **Declaración del proyecto:** 144 obras, 53 lenguas, 66 locales, con procedencia por obra y licencia indicada en el manifiesto.
- **Fuentes originales usadas por la colección:** Project Gutenberg, Wikisource por idioma, Aozora Bunko, Project Ben-Yehuda, Ganjoor, Saga Database, Internet Archive y otras colecciones históricas.

El repositorio declara que el contenido de la colección se dedica a CC0 cuando corresponde, y que las obras incluidas son de dominio público en Estados Unidos. Eso no elimina la obligación de revisar la situación de cada obra y de su edición/transcripción en los territorios pertinentes. No asumir que el rótulo CC0 de la colección convierte automáticamente en CC0 una capa editorial de terceros.

## Cobertura frente a los 30 perfiles lingüísticos de COMPRENSIÓN-30

El cruce se calculó a partir de los 30 códigos de idioma declarados por el motor de señales narrativas y los locales del manifiesto externo. Los números son **obras candidatas inventariadas**, no obras ya importadas, leídas por hablantes ni aprobadas como gold.

| Código del motor | Locales coincidentes en el manifiesto | Obras candidatas |
|---|---|---:|
| en | en-AU, en-CA, en-GB, en-IE, en-IN, en-JM, en-NZ, en-US, en-ZA | 14 |
| zh | zh-Hans, zh-Hant | 8 |
| es | es-ES, es-MX | 7 |
| fr | fr-CA, fr-FR | 5 |
| de | de-AT, de-DE | 6 |
| ru | ru | 3 |
| ja | ja | 5 |
| pt | pt-BR, pt-PT | 6 |
| it | it | 3 |
| ar | ar | 3 |
| ko | ko | 4 |
| nl | nl | 2 |
| hi | hi | 3 |
| bn | bn | 3 |
| ur | ur | 3 |
| tr | tr | 1 |
| pl | pl | 3 |
| sv | sv | 2 |
| fa | fa | 3 |
| id | — | 0 |
| vi | vi | 3 |
| el | el | 1 |
| he | he | 3 |
| uk | uk | 3 |
| ro | — | 0 |
| cs | cs | 2 |
| th | th | 3 |
| da | — | 0 |
| no | no | 1 |
| ta | ta | 3 |

**Resultado de cobertura inicial del catálogo:** 27/30 perfiles con al menos una obra candidata (90 %); 103 obras candidatas en esos perfiles. El cruce del catálogo no significa que todas se hayan descargado. La incorporación efectiva a `3/corpus/human/` es de **27/30 idiomas**, con una muestra por idioma; faltan `id`, `ro` y `da`. Las muestras incorporadas no están todavía revisadas por hablantes ni anotadas como gold.

## Política de admisión al corpus de evaluación

Cada obra debe tener un registro propio con: código de idioma, título, autor, fecha de publicación, URL directa, fuente de transcripción, edición utilizada, etiqueta de derechos, evidencia de dominio público/CC0 y huella SHA-256 del archivo descargado.

Admitir solo obras cuya obra original y cuya edición/transcripción estén suficientemente despejadas para el uso interno autorizado. Preferir texto nativo verificable y ediciones históricas; no aceptar traducciones modernas protegidas ni páginas que solo indiquen «gratis» o «acceso abierto».

Antes de convertir una obra en caso de evaluación:
1. Consultar su entrada exacta en `manifest.json` y la sección aplicable de `QUALITY.md`.
2. Excluir provisionalmente las entradas con `text_quality: noisy` o `alpha`, defectos abiertos relevantes, OCR no revisado o capas editoriales con licencia distinta no aprobada.
3. Excluir del subconjunto CC0 las capas identificadas como CC-BY u otras licencias. En particular, el manifiesto documenta una capa CC-BY 4.0 en Old Tibetan Chronicle; no tratarla como CC0.
4. Descargar desde la fuente primaria y conservar metadatos, versión/edición, URL y hash. No confiar únicamente en el repositorio agregador.
5. Comprobar idioma real, integridad Unicode, longitud, duplicados, estructura de párrafos y ausencia de residuos de OCR.
6. Etiquetar los fragmentos `human_authored_public_domain`; mantenerlos separados de `synthetic_test`.
7. Crear anotaciones gold solo con revisión humana competente. La procedencia humana del texto no significa que sus etiquetas semánticas ya estén validadas.

## Fuentes para cerrar los tres idiomas ausentes

- **Indonesio (id):** no admitido. La página de Wikisource [Hikayat Abdullah](https://id.wikisource.org/wiki/Hikayat_Abdullah) encontrada en la primera búsqueda es un comentario moderno sobre la obra, no el texto original. El escaneo de 1880 localizado en Wikimedia es Malay/Jawi y no una muestra verificada de indonesio moderno; además, no hay una transcripción CC0 revisada lista para importar. Se excluye para evitar etiquetado lingüístico incorrecto.
- **Rumano (ro):** [Amintiri din copilărie](https://ro.wikisource.org/wiki/Amintiri_din_copil%C4%83rie), de Ion Creangă (fallecido en 1889), es una obra subyacente de dominio público, pero la transcripción de Wikisource muestra licencia CC BY-SA. No se incorpora al lote CC0-only sin una edición/transcripción con derechos despejados para el uso autorizado.
- **Danés (da):** [Et Juledigt](https://www.gutenberg.org/ebooks/60982), de H. C. Frederiksen, publicado en 1912; Project Gutenberg declara dominio público en EE. UU. La obra puede ser de dominio público, pero el eBook no es CC0 y sus condiciones de uso/marca y el estado territorial deben revisarse antes de incorporarlo. Se mantiene fuera del lote CC0-only.

## Limitaciones conocidas

- Los textos del catálogo son principalmente literatura histórica. No representan por sí solos conversación contemporánea, registros orales ni todos los dialectos.
- La fuente agregadora declara dominio público en Estados Unidos; eso no equivale a una opinión legal mundial ni a una garantía automática sobre cada transcripción.
- OCR, ortografía histórica y decisiones de edición pueden afectar la calidad. El ledger externo registra defectos específicos y debe consultarse obra por obra.
- No se debe declarar comprensión multilingüe validada por el mero hecho de haber descargado textos humanos. La validación exige anotaciones, revisión por idioma, métricas y resultados reproducibles.

## Trazabilidad de esta búsqueda

- Manifiesto externo consultado y analizado: 144 entradas / 66 locales.
- Incorporación material verificada por registro: 27 archivos originales, 27 idiomas, una muestra por idioma; `id`, `ro`, `da` permanecen sin muestra admitida.
- Licencia declarada por la colección upstream: CC0 1.0 para el contenido del directorio `books/`; se conserva el blob SHA de origen por archivo.
- La primera hipótesis de cobertura 30/30 se corrige: el enlace indonesio era un artículo moderno sobre la obra y el texto original está en Malay/Jawi, no es una muestra válida de indonesio moderno. Los candidatos rumano y danés tampoco cumplen aún el filtro CC0 de este lote.
- Este documento no afirma que las 103 obras candidatas estén descargadas o aprobadas, ni que las 27 muestras ya sean corpus gold.


## Análisis completo del primer lote (2026-12-04)

- El motor procesó los 27 documentos completos: **2.704.266 unidades UTF-16**, **64.298 unidades de oración**, **82.457 candidatos pronominales**, **48.327 señales narrativas**, **2.735 candidatos de eventos**, **98 candidatos temporales** y **2.346 fragmentos causales candidatos**.
- El análisis se completó en 27/27 documentos sin errores. No es una medición de precisión ni de comprensión validada.
- Los 320 avisos Unicode se concentran en `bn` (84) y `fa` (236), y todos son `invisible-format-character`: bengalí 66 U+200C + 18 U+200D; persa 236 U+200C. No hay sustitutos UTF-16 sin pareja, controles prohibidos, controles bidireccionales ni U+FFFD. Estos join controls pueden ser ortográficamente necesarios; no eliminarlos automáticamente.
- Informe detallado y tabla por idioma: `3/corpus/human/ANALISIS_INICIAL_2026-12-03.md`. Protocolo gold: `3/corpus/human/GUIA_ANOTACION_VALIDACION.md`.
- CI Área 3: [47260216316](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260216316), **2.580/2.580**. Integración Área 2→3: [47260216358](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260216358), **1.262/1.262 + 2.580/2.580 + 16/16**.
- El estado gold permanece en cero; no se han creado anotaciones humanas adjudicadas.


## 2026-12-03 — ampliación rumana bajo CC0 y autorización permanente

- Se incorporó `corpus/human/ro/001-ro.md`: **Barbu Lăutariul**, Vasile Alecsandri (1854), convertido desde el TEI de [RoDraCor](https://github.com/dracor-org/rodracor/blob/main/tei/alecsandri-barbu-lautariul.xml). El corpus declara CC0 y el archivo TEI declara CC0 tanto para la transcripción digital como para la fuente original. La muestra conserva hablantes, acotaciones y estructura de diálogo.
- Cobertura provisional: **28/30 idiomas**; pendientes `id` y `da`. La conversión rumana aún requiere comparación manual con el TEI; no es gold.
- Se amplió el auditor/pruebas para aceptar repositorios CC0 distintos y actualizar cobertura de 27 a 28 sin debilitar los controles de procedencia, derechos pendientes y no-gold.
- Autorización permanente de búsqueda/adquisición ya documentada en `3/corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md`; no volver a pedir permiso dentro de ese alcance.
- Nuevas pistas: [Gapura / Leiden Libraries](https://www.gapura.org/buku/detail/36) declara CC0 para un libro indonesio de 1930; falta verificar OCR/texto descargable y variedad. [Royal Danish Library LOAR](https://loar.kb.dk/handle/1902/49121) declara Public Domain Mark 1.0 para 156 obras danesas; falta recuperar e inspeccionar el archivo de 34,59 MB.
- Aún no hay gold humano: las 28 muestras siguen sin anotación doble independiente ni adjudicación.


## 2026-12-03 — nueva muestra danesa y cobertura 29/30

- Se incorporó `da/001-da.md`: **Et Særsyn i det nittende Aarhundrede**, de Nicolai Frederik Severin Grundtvig, texto fechado el 5 de diciembre de 1804. El autor falleció el 2 de septiembre de 1872. Fuente: [chcaa/grundtvigs-works](https://huggingface.co/datasets/chcaa/grundtvigs-works), archivo `source-data/1804_28_txt.md`, commit upstream fijado `f1e5b382e70d927191d3c714fd69c6fc604db2a4`, licencia CC0-1.0 declarada por el dataset.
- La ortografía histórica danesa se conserva. La muestra es un ensayo breve completo; comparación manual con la edición impresa pendiente.
- Cobertura provisional: **29/30 idiomas**; queda pendiente `id`.
- Para indonesio se encontró [LibriVox Indonesia](https://huggingface.co/datasets/indonesian-nlp/librivox-indonesia), declarado Public Domain/CC0 y con transcripciones de libros públicos, pero el visor está deshabilitado y el archivo de 322 MB debe recuperarse y separarse por libro; los derechos de la traducción concreta requieren comprobación. [Gelanggan Pemoeda](https://www.gapura.org/majalah/detail/4) está marcado CC0 pero solo ofrece escaneos de páginas, no transcripción textual. [Azab dan Sengsara](https://id.wikisource.org/wiki/Azab_dan_Sengsara) tiene obra subyacente en dominio público, pero la transcripción Wikisource está bajo CC BY-SA y se excluye de esta admisión PD/CC0.
- Se rechazó además la obra TEI individual de `SKS_tei` aunque el repositorio declare CC0, porque el encabezado de ese archivo concreto marca copyright/restricción. La licencia de repositorio no reemplaza la comprobación del archivo exacto.
- El auditor y las pruebas ahora exigen que la autorización permanente siga presente en el manifiesto y el documento; si desaparece o vuelve a requerir permiso por fuente, la CI falla.
- Gold humano: **0**; las 29 muestras no tienen doble anotación independiente ni adjudicación.


## 2026-12-03 — ampliación a 29 idiomas y análisis completo aprobado en Área 3

- Corpus humano de dominio público/CC0: **29/30 idiomas**; queda pendiente `id`. Incorporaciones recientes: rumano desde RoDraCor y danés desde Grundtvig's Works. Todas las muestras permanecen separadas de `synthetic_test` y no cuentan como gold.
- Análisis completo del motor: **29/29 documentos procesados sin errores**, 2.708.256 unidades UTF-16, 64.366 unidades de oración, 95.731 hipótesis de límites de cláusula, 49.517 candidatos de conectores, 10.895 de negación, 2.098 de modalidad, 26.635 formas verbales, 82.559 candidatos pronominales, 48.351 señales narrativas, 2.735 eventos candidatos, 98 candidatos temporales y 2.348 fragmentos causales candidatos.
- Integridad Unicode: 320 avisos de controles de unión U+200C/U+200D (bengalí 84; persa 236). No se eliminaron ni normalizaron; requieren revisión lingüística contextual.
- Auditor de procedencia: aprobado; permiso permanente presente en el manifiesto y protegido por prueba/CI. No volver a solicitar permiso por cada fuente.
- CI Área 3: [47263353060](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47263353060), **2.580/2.580 pruebas aprobadas**, type-check y build correctos.
- Las integraciones 2→3 y 1→2→3 de esta revisión se cancelaron antes de completar sus suites debido a nuevos pushes concurrentes. No declarar esas integraciones aprobadas. Una ejecución anterior sí completó 23/23 pruebas contractuales, pero el workflow global quedó cancelado y Área 1 registró 7 fallos de 2.175.
- **Gold humano: 0**. No se calcularon precisión, recall, F1 ni acuerdo interanotador; los candidatos del motor no son hechos validados.
- Informe completo: `3/corpus/human/ANALISIS_29_IDIOMAS_2026-12-03.md`.
