# DATA-30 — corpus literario multilingüe CC0, derechos por obra y admisión train-only

**Fecha:** 2026-12-11  
**Fuente fijada:** `tideswellgroup/multilingual-classics-markdown`  
**Commit fuente:** `9b46e42725b2a7409d057eed93498682a3801099`  
**Licencia de la colección:** CC0 1.0  
**Jurisdicción de derechos subyacentes aplicada:** Brasil  
**Uso:** preentrenamiento auxiliar de modelos lingüísticos; nunca corpus original del proyecto, gold, evaluación ni runtime de producto.

## Por qué se incorpora

El corpus contiene textos literarios largos en varios idiomas, con frontmatter por obra, URL original, edición, autor, licencia declarada y anotaciones de calidad. La colección declara CC0 para su curación y representación Markdown, pero advierte que esa dedicación no concede derechos que el repositorio no posee sobre las obras subyacentes. Por eso DATA-30 mantiene separados los dos niveles: CC0 de la colección y dominio público de cada obra.

## Control de derechos por obra

El manifiesto `multilingual-classics-brazil-rights-v1.json` conserva evidencia biográfica HTTPS por autor. La admisión automatizada requiere simultáneamente:

- locale BCP-47 exacto presente en el catálogo 30/97;
- declaración del manifiesto como dominio público en Estados Unidos;
- autor individual identificado y presente en el mapa de derechos;
- plazo brasileño vencido según el cómputo de 70 años desde el 1 de enero siguiente al fallecimiento (Lei 9.610/1998, art. 41);
- edición/publicación original entre 1800 y 1928;
- ausencia de traducción, coautoría/anonimato, alerta `text_quality`, excepción de texto sagrado o capa editorial moderna identificada.

La pantalla es una política automatizada conservadora y documentada; no se presenta como dictamen jurídico ni como certificación externa. Casos ambiguos quedan excluidos hasta tener pruebas suficientes.

## Integridad y preparación

El adaptador verifica el commit fuente, el Git tree completo, el SHA-1 Git de manifest/documentación y de cada archivo de libro admitido, el frontmatter contra el manifest, UTF-8 fatal, NFC, ausencia de NUL/replacement characters, HTTPS y una cobertura mínima de escritura para el locale exacto. Cada registro privado conserva release, licencia de colección y obra, autor y año de fallecimiento, URL y ruta de origen, SHA-1 del blob, SHA-256 de texto, idioma, variante y partición `train`.

Los textos y hashes individuales no se publican. La preparación queda en staging privado del runner. No se añaden textos a DATA-30 propio ni se contabilizan como autoría humana, lectura nativa o gold.

## Integración neuronal y aislamiento de evaluación

El entrenador añade los documentos únicamente a la lista de `train` y comprueba otra vez licencia, derechos, locale exacto y SHA-256. Los duplicados exactos frente a corpus propios, Tatoeba, Wikisource y MOT, así como cualquier coincidencia exacta con calibration/test, se excluyen antes del muestreo. El informe comprueba que cada obra/locale admitido contribuya de verdad al muestreo de gradientes en el modelo de caracteres, BPE-MLP y Transformer.

Los conjuntos DATA-77 de calibration y test no se modifican. La selección de candidatos usa calibration; test solo se consulta después de elegir.

## Estado de resultados

El adaptador, los tests y la integración de entrenamiento están implementados. La adquisición y el entrenamiento completos deben confirmarse mediante CI antes de declarar documentos incorporados o mejoras de capacidad. No se afirma reducción de loss, bits/byte o perplexity hasta obtener métricas comparables en el mismo test retenido.
