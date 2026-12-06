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
