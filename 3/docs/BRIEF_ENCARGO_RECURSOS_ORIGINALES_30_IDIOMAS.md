# Brief operativo para encargar y recibir recursos lingüísticos originales — 30 idiomas

**Área responsable de adquisición:** 1  
**Área de criterios y aceptación:** 3  
**Prioridad:** P0 — LNG-011B/LNG-011C  
**Estado:** especificación lista para ejecución; no implica que se hayan contactado autores, firmado encargos ni recibido materiales.  
**Uso:** entregar a autores, lingüistas, traductores-creadores y organizaciones que puedan producir materiales originales. No publicar datos personales ni contratos en este repositorio.

## 1. Qué se solicita

Crear o encargar materiales **originales en el idioma y variante solicitados**, redactados por personas competentes en esa lengua. Los materiales deben poder usarse en el Motor Literario y su evaluación conforme a una concesión expresa de derechos a favor del proyecto.

No se acepta como sustituto:
- traducción automática o traducción de una obra ajena;
- texto generado por IA presentado como producción humana real;
- fragmentos sin documento fuente identificable;
- textos copiados de webs, libros, noticias, redes o corpus externos;
- datos personales, conversaciones privadas o material confidencial;
- texto cuya autoría, titularidad o permiso no pueda demostrarse.

El uso de herramientas de corrección o edición debe declararse; la persona autora conserva la responsabilidad de que el texto sea original y de que los derechos estén despejados.

## 2. Entrega mínima por variante BCP 47

La unidad de adquisición y aceptación es cada variante objetivo, no el lote general del idioma. Para **cada una de las 97 variantes BCP 47**, se exige un lote independiente de:
- **3 documentos completos, originales y distintos**, creados específicamente para este proyecto y redactados directamente en la variante declarada;
- **3 fuentes independientes** y al menos **2 creadores/titulares independientes**;
- **2 géneros o registros diferentes** como mínimo;
- cobertura documental disjunta de `development`, `validation` y `test`, con un documento/fuente distinto por partición; el documento de `test` queda reservado;
- metadatos verificados de idioma, tag BCP 47, escritura, dirección y género;
- declaración de autoría/originalidad y referencia al instrumento de derechos aprobado;
- revisión de privacidad y confirmación de que la obra no copia, adapta ni deriva de materiales ajenos.

El mínimo agregado es **97 variantes × 3 documentos = 291 documentos originales nuevos**. No se permite cubrir varias variantes con los mismos documentos, traducir una obra entre variantes ni dividir una obra para inflar el recuento. Los tres documentos son un umbral inicial de estructura, no el paquete lingüístico completo.

Además, cada variante requiere recursos propios para ortografía/Unicode, grafemas, palabras, oraciones, léxico, morfología, sintaxis, puntuación, nombres/transliteración, variación regional y gold; OCR se incorpora solo cuando corresponda y con páginas creadas específicamente para el proyecto. Ninguna familia se considera cubierta por contenido externo o por el lote mínimo de narrativa.

## 3. Familias de recursos y entregables

| Familia | Qué debe entregar el creador o especialista |
|---|---|
| orthography-unicode | Texto original que muestre caracteres, diacríticos, combinantes, signos y formas válidas de la variante; nota descriptiva |
| grapheme-segmentation | Muestras con límites de grafema anotados y casos combinantes/visualmente similares |
| word-segmentation | Muestras con límites de palabra revisados; incluir escritura sin espacios cuando corresponda |
| sentence-segmentation | Documentos con límites de oración de referencia y puntuación real |
| lexicon | Lemas, formas flexionadas, definiciones/ejemplos propios y expresiones multipalabra |
| morphology | Paradigmas y ejemplos originales con rasgos y análisis revisados |
| syntax | Ejemplos originales anotados, esquema de etiquetas y justificación de casos ambiguos |
| punctuation-typography | Convenciones de signos, espacios, números, fechas, comillas y tratamientos |
| names-transliteration | Convenciones y ejemplos de nombres/transliteraciones, sin datos personales reales |
| regional-variation | Comparación explícita entre variantes/registros, con cada variedad etiquetada |
| literary-corpus | Prosa narrativa/no ficción original, con documentos completos y género |
| dialogue-corpus | Diálogo original, turnos, oralidad escrita y contexto ficticio/no personal |
| gold-evaluation | Segmentos y etiquetas de referencia con dos revisores independientes y adjudicación |
| ocr-reference | Página/imagen autorizada y transcripción exacta, solo cuando se requiera evaluar OCR |

Los ejemplos de paradigma, léxico o anotación deben ser escritos/curados por el especialista o estar autorizados. No copiar tablas de gramáticas o diccionarios protegidos.

## 4. Requisitos de derechos

Antes de recibir un archivo como recurso propio, el responsable de derechos debe conservar en un expediente privado:
1. identidad legal y contacto del titular, no en GitHub público;
2. declaración de que el texto es original y no infringe derechos de terceros;
3. declaración de titularidad y cadena de derechos de todos los colaboradores;
4. concesión expresa al proyecto de los derechos necesarios para almacenar, reproducir, adaptar técnicamente, normalizar, segmentar, indexar, evaluar y distribuir/incorporar el material en el producto, incluyendo uso comercial cuando sea parte del objetivo;
5. territorio, duración, revocabilidad, atribución y jurisdicción acordados;
6. tratamiento de citas, imágenes, nombres, datos personales y material de terceros;
7. firma/aceptación verificable y fecha.

Este brief no es contrato ni asesoramiento jurídico. El instrumento debe ser redactado/revisado por asesoría competente y adaptado a cada jurisdicción. No inventar firmantes, concesiones, jurisdicciones ni referencias de contrato. Si falta cualquiera de los derechos necesarios, no incorporar el material al paquete propio.

## 5. Privacidad, seguridad y formato

- Preferir contenido no personal. No enviar identificadores, direcciones, historias clínicas, datos financieros ni conversaciones privadas.
- Si aparecen datos personales accidentales, detener el ingreso y solicitar una versión desidentificada, conservando registro privado del tratamiento.
- Entregar el archivo original sin normalización destructiva. No cambiar Unicode, saltos de línea, comillas ni codificación antes de la recepción.
- Formatos admitidos por la herramienta de ingreso: txt, markdown, jsonl, csv, tsv, conllu, xml, yaml, pdf, epub, docx, image-set u other; el formato debe corresponder al archivo real.
- Separar archivos por documento y por variante. No mezclar idiomas/variantes sin anotarlo expresamente.
- No incluir nombres ni datos de autores en rutas públicas; usar referencias internas seudonimizadas en los manifiestos.

## 6. Hoja de entrega por recurso

Cada entrega debe venir acompañada de una ficha privada con:
- `language`: código base del catálogo;
- `languageTag`: variante BCP 47 exacta;
- `variantTags`: variantes realmente presentes;
- `observedScripts`: escrituras observadas (ISO 15924);
- `direction`: ltr o rtl;
- `family`: familia de recurso de la tabla anterior;
- `genre`: género/registro, si aplica;
- `format`: formato real;
- `creatorReference`: referencia seudonimizada del creador;
- `projectCreationMode`: `team-created-for-project` o `commissioned-for-project`; se rechaza `pre-existing-work`;
- `projectCreationReference`: referencia privada verificable al encargo o tarea de creación específica del proyecto;
- `originalityDeclarationReference`: referencia privada a la declaración expresa de autoría y originalidad;
- `rightsGrantReference`: referencia al expediente privado de derechos;
- `sourceReference`: referencia estable del encargo/obra;
- `createdAt`: fecha ISO 8601 UTC;
- `privacyStatus`: non-personal o deidentified;
- corpus: recuento real de documentos, titulares/fuentes independientes, géneros y documento(s) test;
- gold: dos revisores, evidencia y adjudicación, cuando aplique.

No rellenar valores a partir de suposiciones. Los campos deben reflejar evidencia disponible.

## 7. Flujo de recepción en Área 1

1. Registrar el expediente privado y completar la revisión de derechos y privacidad.
2. Verificar manualmente que la entrega corresponde al idioma/variante, género y número de documentos declarados.
3. Confirmar que el archivo es creación del equipo o encargo con derechos expresos a favor del proyecto.
4. Ejecutar el intake local propio de Área 1 desde la raíz del repositorio, después de leer `1/docs/OWN_LANGUAGE_RESOURCE_INTAKE.md`:
   `npm --prefix 1 run stage:own-data -- --help`
5. Para el recurso aprobado, usar los parámetros exactos de la ficha y una referencia real de concesión; el ejemplo CLI de la guía de Área 1 es ilustrativo, no copiar IDs ni referencias ficticias.
6. Ejecutar `npm --prefix 1 run audit:own-data`; revisar hashes, archivos y cobertura.
7. Obtener revisión lingüística doble independiente; gold requiere adjudicación explícita.
8. Entregar a Área 3 únicamente el DTO/evidencia serializada acordada. No copiar archivos privados ni contratos a Área 3.

El intake conserva bytes, calcula SHA-256 y deja la revisión pendiente por defecto. Staging no equivale a aprobación ni READY_OFFLINE.

## 8. Criterio de aceptación por lote

No aceptar un recurso propio hasta que:
- la creación/encargo y titularidad estén documentados;
- la concesión de derechos cubra los usos requeridos;
- privacidad esté revisada;
- archivo original exista y sea regular;
- metadatos de idioma/variante/script/género estén verificados;
- bytes, longitud y SHA-256 sean reproducibles;
- la revisión humana esté aprobada;
- los documentos y particiones sean independientes y no haya fuga train/dev/test.

## 9. Lista oficial de idiomas — 30 lotes de trabajo

| Código | Idioma | Lote |
|---|---|---|
| en | Inglés | EN-01 |
| zh | Chino mandarín | ZH-01 |
| es | Español | ES-01 |
| fr | Francés | FR-01 |
| de | Alemán | DE-01 |
| ru | Ruso | RU-01 |
| ja | Japonés | JA-01 |
| pt | Portugués | PT-01 |
| it | Italiano | IT-01 |
| ar | Árabe | AR-01 |
| ko | Coreano | KO-01 |
| nl | Neerlandés | NL-01 |
| hi | Hindi | HI-01 |
| bn | Bengalí | BN-01 |
| ur | Urdu | UR-01 |
| tr | Turco | TR-01 |
| pl | Polaco | PL-01 |
| sv | Sueco | SV-01 |
| fa | Persa | FA-01 |
| id | Indonesio | ID-01 |
| vi | Vietnamita | VI-01 |
| el | Griego | EL-01 |
| he | Hebreo | HE-01 |
| uk | Ucraniano | UK-01 |
| ro | Rumano | RO-01 |
| cs | Checo | CS-01 |
| th | Tailandés | TH-01 |
| da | Danés | DA-01 |
| no | Noruego | NO-01 |
| ta | Tamil | TA-01 |

La variante exacta no se infiere del código base. Debe elegirse según la lista de variantes objetivo del manifiesto de Área 1 y confirmarse con la persona creadora. Estos 30 códigos son agrupadores administrativos; cada uno se desglosa en sus tags objetivo y recibe su propio encargo/paquete independiente. El alcance real de recepción es 97/97 variantes, no 30 lotes indiferenciados.

## 10. Estado de esta tanda

- Brief de encargo preparado: sí.
- Contactos/autores localizados o contactados: no.
- Contratos firmados: no.
- Recursos recibidos: no.
- Recursos incorporados: no.
- Paquetes completos acreditados: 0/30.
- G-DATA-30: BLOQUEADA.

Fuentes internas de ejecución:
- `1/docs/OWN_LANGUAGE_RESOURCE_INTAKE.md`
- `1/docs/OWN_LANGUAGE_DATA_PACKAGE_FORMAT.md`
- `1/data/own-language-packs/README.md`
- `3/docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md`


## Addendum vinculante — creación exclusiva para este proyecto (2026-12-01)

El material solicitado debe crearse específicamente para el proyecto y escribirse directamente en el idioma y variante asignados. No se acepta contenido preexistente de terceros, ni siquiera si es público, gratuito, de dominio público, CC0 o de licencia abierta. Quedan excluidos textos extraídos de sitios, libros, noticias, redes, corpus, diccionarios o gramáticas ajenos; traducciones, adaptaciones, paráfrasis o transcripciones de esos materiales; y texto generado por IA presentado como producción humana.

La persona creadora debe producir una obra nueva bajo encargo documentado, declarar autoría y titularidad, y conceder expresamente al proyecto los derechos necesarios. El DTO de evidencia debe incluir `projectCreationMode`, `projectCreationReference` y `originalityDeclarationReference`; si faltan o indican una obra preexistente, el validador de Área 3 rechaza el registro. La recepción solo se registra cuando el original privado existe y el expediente de derechos/privacidad está aprobado. No registrar el brief como enviado ni un creador como identificado por el mero hecho de que esta plantilla exista.
