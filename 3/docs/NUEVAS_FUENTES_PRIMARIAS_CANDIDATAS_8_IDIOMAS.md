# Nuevas fuentes primarias candidatas para los 8 idiomas sin presencia en Common Corpus/MOT

**Fecha de investigación:** 2026-11-30  
**Ámbito:** búsqueda documental para Fase A de adquisición.  
**Estado:** candidatos; no descargados, no incorporados, no aprobados legalmente.  
**Idiomas objetivo:** hi, sv, he, ro, cs, da, no, ta.

## 1. Resultado ejecutivo

Se encontraron pistas de fuente institucional o comunitaria con material original potencial para seis de los ocho idiomas; para hindi y tamil se identifican bibliotecas de textos originales cuya admisión debe hacerse obra por obra. Rumano permanece con menor evidencia de una colección monolingüe original consolidada.

| Código | Idioma | Fuente candidata | Evidencia publicada | Riesgo/bloqueo principal |
|---|---|---|---|---|
| hi | Hindi | Wikisource hindi / obras institucionales | Biblioteca multilingüe de obras fuente con PD o CC BY-SA; licencia por obra | Confirmar obra original, copyright local, licencia y género |
| sv | Sueco | Språkbanken; ParlaMint 5.0; ParlSpeech V2 | Catálogo institucional de corpus suecos CC BY; debates parlamentarios comparables; ParlSpeech CC0 | Revisar licencia del release exacto, cobertura de variantes y fuente original |
| he | Hebreo | htext-cc0; Knesset Corpus | htext separa releases CC0/CC BY/CC BY-SA y conserva derechos por obra; corpus parlamentario 1992–2024 descrito en paper | Descargar solo release/obras aprobados; licencia del corpus Knesset no queda establecida por el resumen del paper |
| ro | Rumano | Wikisource rumano; JRC-Acquis como auxiliar paralelo | Wikisource contiene obras PD/licenciadas por registro; JRC cubre rumano entre 23 idiomas UE | JRC es traducción paralela, no cuenta como texto original rumano; buscar fuentes primarias rumanas |
| cs | Checo | ParlaMint 5.0; ParlSpeech V2; ParlLawSpeech | ParlaMint CC BY 4.0; ParlSpeech V2 CC0; PLS incluye parlamento checo y categorías de discursos/leyes/proyectos | Excluir columnas machine-translated; validar texto checo original, fuentes y release |
| da | Danés | ParlaMint 5.0; ParlSpeech V2; ParlLawSpeech | ParlaMint CC BY 4.0; ParlSpeech V2 CC0; PLS incluye Folketinget | Verificar documentos originales, release y derechos por fuente |
| no | Noruego | ParlaMint 5.0; Norwegian Parliamentary Debates Dataset | ParlaMint incluye noruego; existe un dataset académico de debates parlamentarios noruegos | Verificar si se incluye Bokmål/Nynorsk, release y licencia exacta del dataset |
| ta | Tamil | Wikisource tamil; colecciones institucionales a localizar | Wikisource admite textos previamente publicados PD/licenciados; licencia debe comprobarse en cada obra | No hay evidencia suficiente aquí de un corpus amplio y abierto de prosa original; buscar fuentes institucionales adicionales |

**Conclusión:** se amplía la cobertura de candidatos, no la adquisición verificada. Los ocho idiomas continúan pendientes.

## 2. Fichas de fuente y condiciones de admisión

### 2.1 Sueco — Språkbanken

- Catálogo: https://spraakbanken.se/en/resources/corpus
- Evidencia observada: incluye recursos de Project Runeberg como *Biblioteksbladet* (1916–1940), 4.595.593 palabras, release CC BY 4.0, y materiales del Riksdag, incluidas investigaciones oficiales con 59.266.835 palabras y licencia CC BY 4.0 según el catálogo.
- Uso candidato: prosa histórica/editorial y documentos institucionales; los recursos del parlamento pueden aportar registro formal.
- No admitir hasta: fijar release y checksum; revisar aviso de licencia y procedencia de cada recurso; separar autor/editor/titular; verificar si los textos están originalmente en sueco y qué variedad representan.
- Riesgo: el material parlamentario no equivale a literatura; un solo catálogo no acredita dos propietarios independientes.

### 2.2 Hebreo — htext y Knesset

- Catálogo htext: https://heocr.org/en/htext.html
- Colección de datasets: https://heocr.org/en/datasets.html
- El catálogo informa releases separados: htext-cc0 (CC0), htext-by (CC BY por fuente) y htext-by-sa (CC BY-SA). Cada obra/documento mantiene su propio registro de derechos. Entre los materiales descritos aparecen Project Ben-Yehuda, ediciones Sefaria y documentos oficiales de la Knesset.
- Corpus Knesset: https://link.springer.com/article/10.1007/s10579-025-09833-4
- El artículo describe más de 30 millones de oraciones de protocolos plenarios y de comités entre 1992 y 2024, con exportación en varios formatos.
- Uso candidato: textos históricos/literarios para htext y registro parlamentario contemporáneo para Knesset.
- No admitir Knesset sin obtener y revisar la licencia/derechos del paquete de datos exacto; el paper abierto no basta como licencia del corpus. En htext seleccionar solo el release y cada obra cuyo derecho sea compatible.
- Registrar hebreo con/sin niqqud y cualquier variante/escritura como alcance independiente.

### 2.3 Checo y danés — ParlaMint / ParlSpeech / ParlLawSpeech

- ParlaMint CLARIN: https://www.clarin.eu/parlamint
- Ficha ParlaMint.ana 5.0: https://www.clarin.eu/resource-families/linguistically-annotated-multilingual-comparable-corpora-parliamentary-debates
- ParlSpeech V2: https://www.clarin.eu/resource-families/parlspeech-v2-data-set
- ParlLawSpeech (2026): https://www.nature.com/articles/s41597-026-08335-4
- ParlaMint 5.0 declara licencia CC BY y contiene debates originales en checo y danés.
- ParlSpeech V2 declara CC0 y contiene discursos parlamentarios completos en checo y danés.
- ParlLawSpeech incluye el parlamento checo y danés y aporta discursos, bills/proyectos y leyes; el registro GESIS identifica los ficheros como Open Access. Revisar metadatos/atribución y distinguir el texto original de campos de traducción.
- No utilizar la release de ParlSpeech traducida a inglés como corpus monolingüe objetivo. La ficha de 2026 describe explícitamente traducciones automáticas a inglés junto a los discursos originales.
- Estos recursos pueden aportar más de un tipo documental, pero no garantizan dos propietarios independientes ni género literario. Complementar con segunda fuente no parlamentaria.

### 2.4 Noruego — ParlaMint / debates parlamentarios

- ParlaMint CLARIN: https://www.clarin.eu/parlamint
- Dataset académico: *The Norwegian Parliamentary Debates Dataset*, Scientific Data (2025), https://doi.org/10.1038/s41597-024-04142-x
- ParlaMint.ana 5.0 incluye noruego; el paper del dataset nacional describe discursos parlamentarios noruegos.
- Licencia exacta, condiciones de redistribución y alcance de Bokmål/Nynorsk deben confirmarse en el release original antes de capturar.
- No inferir que la cobertura de noruego genérico equivale a Bokmål y Nynorsk. Registrar las variantes objetivo y ausencia de cualquiera como cobertura parcial.

### 2.5 Rumano — fuente por resolver

- Wikisource: https://ro.wikisource.org/
- JRC Language Technology Resources: https://joint-research-centre.ec.europa.eu/language-technology-resources_en
- JRC-Acquis incluye rumano entre los 23 idiomas oficiales de la UE, pero es un corpus paralelo con traducciones humanas. Puede servir como referencia de alineación o análisis de traducción, no como evidencia de texto originalmente producido en rumano salvo que el documento fuente sea rumano y se pueda identificar.
- Wikisource permite localizar obras en dominio público o licenciadas; cada obra debe verificarse según derechos de origen, autor, editor y licencia.
- Próxima búsqueda prioritaria: repositorios oficiales rumanos (parlamento, gaceta oficial, bibliotecas nacionales/digitales y publicaciones de dominio público) que publiquen texto originalmente redactado en rumano y derechos claros.
- Estado de esta ficha: candidato débil; no hay corpus monolingüe rumano admitido.

### 2.6 Hindi y tamil — Wikisource y fuentes originales

- Política general: https://en.wikisource.org/wiki/Wikisource:REUSE
- Wikisource multilingüe: https://wikisource.org/wiki/Wikisource:About_Wikisource/en
- Las obras pueden estar en dominio público o bajo licencias Creative Commons; la licencia y situación de derechos deben comprobarse en la página de cada obra. La plataforma advierte que el estatus de dominio público puede depender de jurisdicciones.
- Uso candidato: obras publicadas originalmente en hindi/tamil, con escaneo/fuente bibliográfica, autoría y fecha comprobables.
- Excluir traducciones a hindi/tamil cuando el objetivo sea corpus monolingüe original. Si se usan traducciones, etiquetarlas como traducción y mantenerlas fuera del umbral de originalidad.
- Para ampliar registros no literarios, investigar diarios oficiales, parlamentos, universidades y bibliotecas nacionales de India; verificar licencia/permiso de cada recurso antes de descarga.
- Estado: no se ha seleccionado ni descargado obra concreta.

## 3. Hallazgo de control: datos paralelos y traducciones

La existencia de una versión en el idioma objetivo no demuestra producción original. Ejemplos:
- JRC-Acquis/DCEP: textos paralelos y traducciones manuales; útiles para evaluación de alineación, no para contar automáticamente como documentos originales en cada idioma.
- Machine-translated ParlSpeech V2: la release traducida a inglés contiene discursos originales junto a versiones automáticas inglesas. Para corpus checo/danés/sueco, usar únicamente el campo original y conservar la procedencia; nunca contar la columna inglesa como original.
- Wikisource: puede alojar traducciones. Comprobar si la obra es original o traducida en su ficha bibliográfica.

## 4. Próximas acciones de adquisición

1. Solicitar al responsable de Área 1 el formato de paquete de intake, límites, esquema vigente, endpoint/carpeta de entrega y mecanismo de custodia. Área 3 no descarga ni vuelve a extraer los originales.
2. Para sv, he, cs, da y no, pedir inventario por documento de las releases candidatas, con URL estable, autor/órgano, fecha, variante, género, licencia, titular y proveedor.
3. Para hi, ro y ta, realizar búsqueda de obras originales concretas y permisos/licencias individuales antes de elegir cualquier texto.
4. Elegir tres documentos piloto por idioma solo cuando existan dos fuentes/propietarios y dos géneros, con original recuperable y derechos aprobados.
5. Entregar originales autorizados a Área 1 para extracción propia; exigir bytes originales, SHA-256, texto canónico, digest, offsets, cobertura y reporte de omisiones.
6. Recibir DTO/snapshot de Área 1 y ejecutar readiness 0.5.0 con targetVariantTagsByLanguage explícito para las 30 lenguas.
7. Mantener el estado 0/30 hasta que la evidencia real pase revisión independiente y gold doblemente revisado/adjudicado.

## 5. Registro de decisión

- Fuentes candidatas nuevas documentadas: sí.
- Fuentes descargadas por esta tanda: 0.
- Obras/documentos originales seleccionados y autorizados: 0.
- Hashes calculados: 0.
- Revisiones de derechos/privacidad realizadas sobre documentos: 0.
- Paquetes de Área 1 recibidos: 0.
- Idiomas con corpus real admitido: 0/30.
- Puerta A: ABIERTA / NO ACREDITADA.
- Fase B: BLOQUEADA HASTA PUERTA A.

## 6. Fuentes web consultadas

1. HeOCR, htext — catálogo, releases y derechos por obra: https://heocr.org/en/htext.html
2. HeOCR, datasets: https://heocr.org/en/datasets.html
3. Goldin et al., The Knesset Corpus (2025): https://link.springer.com/article/10.1007/s10579-025-09833-4
4. Språkbanken, catálogo de corpus: https://spraakbanken.se/en/resources/corpus
5. CLARIN ERIC, ParlaMint: https://www.clarin.eu/parlamint
6. CLARIN ERIC, ParlaMint.ana 5.0: https://www.clarin.eu/resource-families/linguistically-annotated-multilingual-comparable-corpora-parliamentary-debates
7. CLARIN ERIC, ParlSpeech V2: https://www.clarin.eu/resource-families/parlspeech-v2-data-set
8. Schwalbach et al., ParlLawSpeech (2026): https://www.nature.com/articles/s41597-026-08335-4
9. Wikisource, reuse policy: https://en.wikisource.org/wiki/Wikisource:REUSE
10. European Commission JRC, Language Technology Resources: https://joint-research-centre.ec.europa.eu/language-technology-resources_en

La ficha registra fuentes de búsqueda; no otorga permiso ni prueba la disponibilidad del archivo original. La decisión final se toma por documento, release y uso previsto.
