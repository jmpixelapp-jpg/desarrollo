# DATA-30 — candidato United Nations Parallel Corpus v1.0

Fecha de evaluación: 2026-12-13  
Estado: **candidato de adquisición; todavía no descargado ni integrado al entrenamiento**.

## Valor potencial

La fuente oficial de DGACM describe el UN Parallel Corpus v1.0 como documentos oficiales y parlamentarios de Naciones Unidas en dominio público, publicados en seis idiomas oficiales: árabe, chino, inglés, francés, ruso y español. Los archivos conservan estructura TEI, organización por idioma/año/símbolo de publicación y archivos de alineación entre versiones. Esto puede aportar texto documental y alineación paralela en seis idiomas del catálogo DATA-30.

La página oficial ofrece archivos TEI separados por idioma (en, fr, es, ru, zh, ar), archivos de enlaces de alineación, bitextos por pares y un subconjunto totalmente alineado en seis idiomas. También publica conjuntos de desarrollo y prueba separados, procedentes de documentos de 2015. La ficha oficial informa 799.276 documentos, 1.727.539 pares de documentos alineados y, en el subconjunto de seis vías, 86.307 documentos y 11.365.709 líneas. Estas cifras describen la publicación, no la adquisición local de DATA-30.

## Derechos y atribución

El artículo de presentación declara que los documentos son registros oficiales y otros documentos parlamentarios de Naciones Unidas en dominio público. El descargo exige reconocer a Naciones Unidas como fuente y especifica que no se aplican otras restricciones aparte del descargo. Se registra como candidato con base pública documentada, sujeto a conservar el reconocimiento y el descargo.

## Plan técnico de admisión

1. Obtener la lista exacta de enlaces desde la página oficial de descarga, sin inventar ni reconstruir nombres de archivo.
2. Fijar URL, bytes y SHA-256 de cada parte de los archivos antes de extraer.
3. Implementar extracción TEI con validación de UTF-8, idioma, símbolo documental, estructura de párrafos y contenido mínimo.
4. Mantener cada versión lingüística como documento separado; no concatenar traducciones paralelas como si fueran un solo texto.
5. Conservar los archivos de alineación como metadatos de pares, con sus identificadores de segmento.
6. Excluir de entrenamiento los conjuntos oficiales de desarrollo/prueba de 2015 y mantenerlos aislados para evaluación.
7. Preparar el texto solo en staging privado; publicar recibos agregados, hashes y métricas, nunca el texto fuente.
8. Ejecutar los modelos DATA-30 y verificar muestras realmente consumidas por idioma y fuente antes de declarar entrenamiento.

## Límites explícitos

- Idiomas candidatos: 6 de los 30 base; no representa cobertura de los otros 24.
- No hay variantes regionales certificadas: no inferir ninguna desde ar, zh, en, fr, ru o es.
- La fuente aún no está adquirida: documentos, bytes, hashes, muestras y métricas actuales = **no disponibles**.
- No se cuenta como corpus original propio de DATA-30 ni como autoría humana del proyecto.
- La existencia de conjuntos de evaluación publicados no autoriza mezclarlos con entrenamiento.

## Fuentes oficiales

- Descarga DGACM: https://www.un.org/dgacm/en/content/uncorpus/Download
- Descripción del corpus: https://www.un.org/dgacm/en/node/5471
- Ziemski, Junczys-Dowmunt y Pouliquen (2016), *The United Nations Parallel Corpus*, LREC 2016: https://aclanthology.org/L16-1561/

## Estado del registro

El candidato está incorporado en 2/data/external-training-sources/registry.json como un-parallel-corpus-v1, con estado candidate-public-domain-six-language-archive-pinning-required. No existe todavía adaptador de adquisición ni autorización automática de entrenamiento. La admisión queda bloqueada hasta implementar y probar el flujo descrito.

## Implementación de descubrimiento de archivos (2026-12-13)

Se añadió `2/scripts/discover-un-parallel-corpus.mjs` y su suite `2/tests/discover-un-parallel-corpus.test.mjs`. El descubridor consulta únicamente la página oficial DGACM, admite únicamente enlaces HTTPS de hosts `un.org`, reconoce los nombres exactos `UNv1.0-TEI.{ar,en,es,fr,ru,zh}.tar.gz.NN`, exige secuencias de chunks contiguas y excluye archivos de evaluación y hosts ajenos. El comando disponible es `npm run discover:un-parallel-corpus --prefix 2`.

El descubridor produce exclusivamente un informe de metadatos: `downloadPerformed=false`, `textOrXmlRead=false`, `trainingAdmitted=false`. No descarga archivos ni convierte los enlaces en cobertura. Se integró su prueba en el workflow `area2-external-corpus-intake.yml`. La siguiente fase es obtener tamaños y hashes por chunk, y diseñar la descarga privada por idioma; no se ha declarado adquisición todavía.

Se añadió además el workflow independiente `.github/workflows/area2-unpc-metadata-discovery.yml`, con grupo de concurrencia propio para que sus pruebas y la consulta de enlaces oficiales no queden detrás de los trabajos largos de entrenamiento Tatoeba/Wikisource. El workflow no descarga archivos; verifica los seis idiomas y la continuidad de los chunks. Primera ejecución registrada: 49111963202 (en cola al documentar este cambio).

## Resultado de verificación en vivo

El workflow independiente `area2-unpc-metadata-discovery.yml` terminó correctamente en la ejecución 49112007160. Sus cinco pruebas pasaron y la consulta en vivo detectó seis idiomas oficiales (`ar`, `en`, `es`, `fr`, `ru`, `zh`) en 11 chunks TEI. El recibo mantuvo `downloadPerformed=false` y `trainingAdmitted=false`. Esto verifica los enlaces de la fuente, no tamaños, SHA-256, descargas, documentos ni muestras consumidas.

El workflow conserva el manifiesto público de enlaces durante siete días en el artefacto `data30-unpc-discovery-metadata` (artifact ID `16675522912`, SHA-256 `d671d4ea67d8ba45945961eaa503247e752ee9c680170ab7ffc4516507bc8f68`). El ZIP contiene solo 11 URLs oficiales, idioma y número de chunk; no contiene texto, XML ni descargas de corpus.
