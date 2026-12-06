# DATA-219 — fuentes externas para semántica, traducción y variantes (2026-12-06)

## Propósito y límites

Evaluar fuentes externas autorizadas para cerrar las tareas semántica y traducción y mejorar la cobertura regional de DATA-30. Esta ficha no afirma que se hayan descargado, incorporado ni entrenado textos. La admisión final sigue siendo por documento/obra, con evidencia de derechos, revisión jurisdiccional, hash y partición. Se mantiene el alcance de dominio público verificable o CC0-1.0; una licencia del empaquetado no se interpreta automáticamente como licencia del texto subyacente.

## Fuente A — United Nations Parallel Corpus v1.0

- URL principal: https://www.un.org/dgacm/content/uncorpus
- Descargas: https://www.un.org/dgacm/en/content/uncorpus/Download
- Evidencia: la ficha oficial del corpus declara que está compuesto por registros oficiales y documentos parlamentarios de la ONU en dominio público, redactados y traducidos manualmente entre 1990 y 2014; incluye alineación a nivel de frase y seis idiomas oficiales.
- Idiomas declarados: árabe (ar), chino (zh), inglés (en), francés (fr), ruso (ru) y español (es). Los seis coinciden con idiomas base del catálogo DATA-30.
- Utilidad: pares paralelos para la tarea `translation`; los textos alineados también pueden aportar ejemplos multilingües comparables y material contextual. No constituyen por sí solos anotaciones de relaciones semánticas, QA ni etiquetas de variante regional.
- Formato publicado: TEI/XML por idioma y archivos de enlaces con IDs de frases alineadas, tipo de enlace y puntuación de calidad; también bi-textos por par y un subconjunto 6-way. Los archivos grandes se publican divididos en fragmentos de hasta 1 GB, por lo que la adquisición debe verificar todos los fragmentos antes de reconstruir el archivo.
- La página oficial informa 799.276 documentos y 1.727.539 pares de documentos alineados; el subconjunto plenamente alineado comprende 86.307 documentos y 11.365.709 líneas. Son estadísticas publicadas por el proveedor, no recuentos ya descargados o verificados por DATA-30.
- El proveedor separó documentos publicados en 2015 para crear sets oficiales de desarrollo y prueba de 4.000 frases cada uno, alineadas 1:1 en los seis idiomas. Mantener esos sets completamente fuera del entrenamiento y no mezclarlos con splits propios.
- Condición de uso publicada: respetar el descargo de responsabilidad y acreditar a Naciones Unidas como fuente; el corpus declara que los documentos oficiales y otros documentos parlamentarios subyacentes son de dominio público. Registrar el descargo y la atribución en el manifiesto de adquisición.
- Admisión: **candidato prioritario para adquisición**, sujeto a fijar la versión, obtener los archivos oficiales y verificar derechos/procedencia a nivel de documento y traducción, integridad, alineación y hashes. Conservar el ID de documento y el tipo/calidad de enlace. No extrapolar sus seis idiomas al resto de los 30.
- Fuentes de evidencia: https://www.un.org/dgacm/en/node/5471 y https://www.un.org/dgacm/es/content/uncorpus/es

## Fuente B — HPLT MultiHPLT (v1.2)

- URL: https://hplt-project.org/datasets/v1.2
- Enlace del recurso paralelo: https://opus.nlpl.eu/MultiHPLT/corpus/version/MultiHPLT
- Evidencia del catálogo HPLT: la página identifica MultiHPLT como corpus paralelo derivado de crawls web y pivoteado vía inglés; la sección enumera pares y muestra licencia CC0 para los recursos publicados.
- Utilidad: candidato complementario para descubrir pares y ampliar la cobertura de traducción. La disponibilidad de un par no demuestra que contenga cualquiera de los 97 tags requeridos ni que la distribución sea equilibrada.
- Restricción jurídica: el origen se describe como web crawls; la licencia CC0 del paquete no demuestra por sí sola que cada texto subyacente sea de dominio público/CC0. **No admitir automáticamente** bajo el filtro estricto actual. Mantener en espera hasta que se pueda probar derechos del texto fuente por registro/obra y respetar los términos de los crawls.
- Restricción técnica: v1.2 aparece marcada como release deprecated. No usarla como referencia de versión vigente sin comparar con releases posteriores y fijar una versión reproducible.

## Fuente C — HPLT Monolingual Datasets 3.0

- URL: https://hplt-project.org/datasets/v3.0
- Evidencia: publicación oficial describe 198 combinaciones idioma-escritura, datos JSONL comprimidos, metadatos de idioma y procedencia del crawl; declara CC0 para el empaquetado de los datos.
- Utilidad: candidato de descubrimiento para datos monolingües, identificación de lengua, análisis de registros y posible exploración de variantes. La publicación incluye etiquetas de registro web para 104 idiomas y metadatos de origen.
- Límites: la propia página indica que los textos se extraen de Common Crawl/Internet Archive y que HPLT no posee los textos; CC0 se aplica al empaquetado. Por tanto, **no se considera automáticamente elegible** para entrenamiento bajo el criterio de texto PD/CC0 por obra. Además, la release 3.0 descrita en esa página es monolingüe, no es un corpus de traducción paralela.
- Admisión: solo después de revisar derechos de cada fuente subyacente y comprobar que la etiqueta de idioma/variante corresponde exactamente a un tag del catálogo; no inferir tags regionales a partir de la etiqueta de idioma general.

## Resultado de cobertura y brechas

- El Corpus ONU ofrece evidencia útil para seis de los treinta idiomas base, no los treinta; no acredita los 97 tags.
- MultiHPLT es un candidato paralelo CC0 de paquete, pero el origen web y la release antigua exigen una revisión adicional de derechos; no se declara elegible por defecto.
- HPLT 3.0 puede ayudar a descubrir textos y metadatos de registro/variantes, pero es monolingüe y la licencia CC0 del empaquetado no equivale a autorización CC0 de cada texto subyacente.
- Ninguna de estas fuentes aporta automáticamente anotaciones humanas verificadas para relaciones semánticas, inferencia o comprensión. No fabricar etiquetas derivadas de la mera coincidencia temática o de alineaciones de traducción.
- Las traducciones paralelas sí pueden servir como objetivos auténticos de traducción una vez fijadas las versiones, derechos y alineaciones, y después de separar documentos completos entre train/validation/test.

## Plan inmediato

1. Adquirir el UN Parallel Corpus desde sus enlaces oficiales en un entorno de descarga autorizado; fijar versión, idioma, IDs, enlaces de alineación y hashes.
2. Filtrar los seis idiomas exactos presentes en DATA-30; documentar explícitamente que los otros 24 no quedan cubiertos por esta fuente.
3. Auditar los derechos por documento/obra/traducción, sin asumir que una página de descarga sustituye toda comprobación de jurisdicción y procedencia.
4. Evaluar MultiHPLT como fuente paralela complementaria solo si se resuelve el origen de derechos de cada registro; no importar el corpus íntegro a ciegas.
5. Evaluar HPLT 3.0 como fuente de descubrimiento/monolingüe con el mismo filtro por fuente subyacente; nunca usar su etiqueta CC0 de empaquetado como sustituto del derecho de cada texto.
6. Para semántica, construir un inventario separado de conjuntos de anotación con relaciones definidas y evidencia humana verificable; mantener la tarea bloqueada hasta obtenerlo.
7. Preparar splits por documento/fuente antes de generar ejemplos y mantener un test retenido no usado para optimización.
8. Solo cuando existan datos válidos para las nueve tareas y 97 tags, ejecutar la auditoría DATA-218 y después el motor multitarea estricto.

## Estado

`research-complete / acquisition-not-yet-run / not-admitted-to-training`. Esta investigación no crea corpus, no cambia el inventario de DATA-30, no genera ejemplos de entrenamiento y no constituye un lanzamiento del motor.

