# DATA-192 — Evidencia de fuentes para los tres idiomas ausentes

## Objetivo

Ampliar la búsqueda de DATA-191 para los tres idiomas que no aparecían en el manifiesto upstream fijado: indonesio (`id`), rumano (`ro`) y danés (`da`). Este hito produce un ledger verificable de colecciones y obras candidatas. No es una aprobación jurídica ni una incorporación al corpus.

Artefacto: `data/development-corpus/uncovered-language-source-evidence-ledger.json`.

## Resultado

Se registraron cuatro pistas en los tres idiomas:

| Idioma | Fuente/candidato | Evidencia disponible | Situación |
|---|---|---|---|
| da | Archive of Danish Literature / ADL | 156 obras, 78 autores, 1851–1945; Biblioteca Real danesa declara el dataset libre de derechos; registro LOAR con Public Domain Mark 1.0; OCR y TEI P5 | Candidato fuerte a nivel de colección; falta cotejo de cada obra, licencia del paquete, edición y jurisdicción |
| ro | ELTeC-rom | 95 novelas TEI nivel 1; README declara las obras en dominio público y el marcado TEI bajo CC BY 4.0 | Candidato fuerte; ROM045 tiene primeras referencias de edición y facsímil, pero falta cotejo |
| id | Modern Indonesian Literature (Zenodo) | 58 obras, 1920–2000; CC BY 4.0 indicado para metadatos; el registro dice que no todos los textos completos son distribuibles | Solo sirve para descubrir obras; no autoriza el corpus completo |
| id | Azab dan Sengsara | La enciclopedia estatal identifica la obra y publicación en 1921; hay una transcripción Wikisource y una copia PDF con PDM | Bloqueado por conflictos de fechas y edición/facsímil sin resolver |

## Candidato rumano de prioridad

El archivo `level1/ROM045.xml` de ELTeC-rom se identificó por el blob Git SHA-1 `5cabf135977b4d98583888efa08fbf0e668d18d7` en el commit fijado `418e9a9e92ade7656e191e71ccd99abf44e4763d`.

El encabezado TEI contiene:
- `xml:id=ROM045`, idioma `ro`.
- Autor: Nicolae Filimon (1819–1865).
- Primera edición: Bucarest, 1863.
- Fuente impresa de la transcripción: Craiova, Scrisul românesc, 1942.
- Referencia declarada a un facsímil en Zenodo: `https://doi.org/10.5281/zenodo.3722824`.
- Licencia del marcado TEI: CC BY 4.0.
- Medida declarada: 76.340 palabras.

**Nota de recuperación:** para confirmar esta ficha se recuperó el XML completo, incluido su cuerpo textual, durante la inspección de investigación. El texto no se copió al repositorio, no se guardó como corpus privado ni fue incorporado al intake autorizado. El ledger conserva este hecho de forma explícita (`sourceDocumentsRetrievedDuringResearch=1`, `ingestedTexts=0`). Antes de cualquier ingestión hay que comparar el XML con el facsímil 1942 citado, comprobar el contenido editorial añadido y conservar atribución CC BY 4.0.

## Candidato danés

La Biblioteca Real de Dinamarca describe el conjunto ADL como libre de derechos; el dataset contiene 156 obras de 78 autores de 1851–1945, reproduce ediciones impresas estándar y declara OCR seguido de marcado semántico TEI P5. El registro LOAR le asigna Public Domain Mark 1.0.

PDM 1.0 identifica ausencia de restricciones de copyright conocidas, pero Creative Commons advierte que esa situación puede variar por jurisdicción y que pueden persistir derechos morales u otros derechos. El archivo separado `license.txt` fue consultado: el contenido recuperado describe principalmente las obligaciones y garantías del depositante de LOAR, no una licencia individual de cada obra. Por ello no se toma la etiqueta del dataset como autorización global para todos los títulos en Brasil.

Próxima revisión: obtener el inventario de los 156 títulos, seleccionar obras con datos de autor verificables, cotejar edición/facsímil y conservar el estado PDM y la evidencia individual. Se intentó descargar el ZIP de 34,59 MB desde el bitstream LOAR; el endpoint no pudo recuperarse en el entorno de ejecución y no se recibió ningún archivo. El ledger lo registra como intento fallido, no como adquisición.

## Candidato indonesio y discrepancias detectadas

La página de la enciclopedia literaria del Ministerio identifica `Azab dan Sengsara` como obra de Merari Siregar y sitúa su primera publicación en 1921. El catálogo de Perpustakaan Jakarta/PDS HB Jassin también describe una edición de Balai Pustaka de 1921, con 125 páginas. En cambio, la ficha de autor de Wikisource consigna primera edición 1920 y fecha de fallecimiento 1941; una ficha de autores del Ministerio consigna 1896–1940. Esas discrepancias quedan registradas y no se resuelven por inferencia.

La página de Wikisource atribuye CC BY-SA a las contribuciones de la transcripción, pero no identifica claramente la edición concreta cotejada. Un PDF denominado `Azab dan Sengsara (2011).pdf` aparece con fecha de fuente 1936 y PDM; el nombre del archivo, la fecha de fuente y el origen citado deben verificarse contra el escaneo. No se acepta ese PDF como si fuera el facsímil de 1921.

Además, el dataset Zenodo `Modern Indonesian Literature` (58 obras, publicado el 10 de abril de 2026) establece CC BY 4.0 para los metadatos y dice expresamente que, debido a derechos de autor, no todos los textos completos son distribuibles. Su campo `copyright_status` no se utilizará como evidencia suficiente sin comprobación obra por obra.

## Estado jurídico y de adquisición

Todos los registros conservan:
- `developmentUseApproved=false`
- `acquisitionAllowed=false`
- `trainingAllowed=false`
- `runtimeAllowed=false`
- `productAllowed=false`
- `goldAllowed=false`
- `regionalVariantAttested=false`

La revisión debe distinguir obra original, edición específica, material editorial, traducción, transcripción/OCR, marcado TEI y derechos de quienes intervinieron. CC BY 4.0 exige atribución, enlace a la licencia e indicación de cambios. CC BY-SA exige además compartir las adaptaciones bajo la misma licencia. PDM no es una garantía universal de dominio público. Cada elemento debe evaluarse por jurisdicción y conservar su propia evidencia.

## Trazabilidad y límites

El ledger es metadato y URLs; no reproduce obras ni fragmentos. En la investigación se descargó/recuperó una sola fuente de cuerpo completo: el XML TEI ROM045, exclusivamente para inspeccionar su encabezado de procedencia/licencia. No se guardó como corpus ni se incorporó al repositorio. No se descargaron cuerpos daneses ni indonesios.

DATA-192 no añade fuentes aprobadas, textos adquiridos, validaciones de variante regional ni cobertura. El estado sigue en 5/30 idiomas base y 5/97 tags aprobados.

## Próximos pasos

1. **ro:** inspeccionar el facsímil Zenodo 3722824 y verificar ROM045 frente a la fuente impresa de 1942; documentar eventuales adiciones y atribución CC BY 4.0. Solo entonces proponer una entrada individual al catálogo DATA-185.
2. **da:** analizar el ZIP ADL y crear fichas por obra, autor y edición; conservar evidencia de la Biblioteca Real, PDM y de cada facsímil.
3. **id:** conseguir un facsímil del ejemplar Balai Pustaka de 1921; resolver las discrepancias de fechas; comprobar si la transcripción CC BY-SA reproduce ese ejemplar. No usar el PDF moderno de forma automática.
4. Para cualquier fuente aprobada, generar el manifiesto de procedencia/hash, preparar UTF-8/Unicode y ejecutar todos los controles DATA-185.
5. Mantener 30/97 sin cambios hasta que la adquisición real y las pruebas por idioma/tag estén demostradas.

## Candidato danés individual de edición original de 1886

Se encontró una fuente más sólida que el paquete ADL general: el facsímil digital de la Biblioteca Real de Dinamarca para `Stille Eksistenser : fire Livsbilleder`, publicado en Kjøbenhavn por Andr. Schous Forlag en 1886, con 403 páginas. El propio registro institucional del PDF declara en danés e inglés que este material está libre de derechos de autor y que puede copiarse, modificarse, distribuirse y presentarse, incluso comercialmente, con atribución al autor. El propio título enumera cuatro obras: `Min gamle Kammerat`, `Enkens Søn`, `Hendes Højhed` y `Ved Vejen`.

La ficha bibliográfica de `Ved Vejen` confirma su primera edición de 1886 dentro de `Stille Eksistenser` y asigna las páginas [167]–403. El registro de la Biblioteca Real identifica a Herman Bang (1857–1912). Este es un candidato mucho más preciso para danés que tratar el ZIP de 156 obras como una fuente única; no se ha demostrado que el volumen forme parte de ese ZIP.

**Estado visual y de adquisición:** no se descargó el PDF ni su cuerpo textual. El texto extraído por el navegador permitió leer los metadatos, la portada y el índice, pero el endpoint de capturas de página devolvió error de acceso. Por ello, el rango de páginas de `Ved Vejen` procede de la ficha bibliográfica y aún no está verificado visualmente contra el facsímil. Antes de adquirirlo, recuperar el PDF a un workspace privado, renderizar páginas de portada/índice/inicio de cada obra, comparar la segmentación y generar SHA-256 de los bytes originales. Excluir cualquier introducción o aparato que no pertenezca a la edición original.

Este registro sigue con todos los permisos de adquisición, entrenamiento, ejecución, producto y gold en `false`: la evidencia de la Biblioteca Real es positiva para esta edición concreta, pero falta inspección visual local, comprobación de integridad y preparación del texto. No extrapolar el estado de derechos a reimpresiones, ediciones posteriores ni al conjunto ADL completo.

La descarga directa del PDF original se intentó tanto mediante el descargador como mediante HTTP desde el contenedor, pero el entorno no pudo resolver `www.kb.dk` por DNS. No se recibieron bytes ni se creó un archivo local. El ledger conserva `directDownloadAttempted=true`, `directDownloadSucceeded=false` y el motivo DNS. El endpoint de captura de páginas también devolvió error. La edición sigue siendo candidata documentada, no una fuente descargada/adquirida.

