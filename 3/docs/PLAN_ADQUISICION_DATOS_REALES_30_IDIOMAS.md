> **REGLA VIGENTE DE ORIGEN — OBLIGATORIA (2026-12-01):** Para la adquisición de datos de este proyecto solo se admiten obras nuevas creadas específicamente para el proyecto por el equipo o por personas autoras humanas bajo encargo expreso, con derechos concedidos y revisados. Está prohibido usar como dato, evaluación, referencia o sustituto cualquier obra, corpus, dataset, diccionario, gramática, ejemplo, traducción o material preexistente de terceros, aunque sea público, gratuito, de dominio público, CC0 o de licencia abierta. Las secciones posteriores que mencionen UD, Leipzig, OPUS, Common Voice, CLDR, Wikipedia, Common Corpus, MOT u otros recursos externos se conservan exclusivamente como historial de auditoría: sus tareas quedan canceladas y no deben ejecutarse. Las 157 semillas asistidas tampoco cuentan como datos humanos/empíricos. Prevalece esta regla sobre cualquier nota, checkbox o instrucción histórica del archivo.

---

# Plan operativo de adquisición de datos reales — 30 idiomas

**Fecha de apertura:** 2026-11-30  
**Prioridad:** máxima, Fase A — adquisición y preservación antes de interpretación.  
**Área 3:** define criterios de aceptación y consume evidencia serializada; no sustituye al productor de ingesta de Área 1.  
**Política:** desarrollo propio sin software funcional de terceros; los textos de terceros solo pueden usarse como datos de evaluación con derechos y procedencia aprobados.

## 1. Objetivo y definición de dato real

Se considera dato real únicamente texto/documento que:
- procede de un documento o publicación auténtica identificable, no de una frase inventada para una prueba;
- no ha sido traducido automáticamente para rellenar otro idioma;
- conserva el archivo original o una referencia recuperable autorizada y el texto canónico exacto extraído;
- tiene idioma/variante/script anotados con evidencia y revisión humana trazable;
- tiene derechos de uso, privacidad y finalidad revisados antes de incorporarse;
- posee hashes SHA-256 del archivo original y del texto canónico, longitudes, formato, revisión y offsets;
- puede volver a verificarse desde su origen o desde una copia interna autorizada.

Los ejemplos sintéticos sirven para pruebas unitarias de estructura, pero **no cuentan** como corpus real ni como cobertura lingüística.

## 2. Arquitectura de adquisición y responsabilidades

1. **Origen:** autor/propietario, publicación pública, dominio público verificado, licencia abierta compatible o permiso directo. Registrar referencia exacta y fecha de captura.
2. **Custodia:** conservar el original en almacenamiento autorizado, con control de acceso y política de retención. No subir manuscritos privados ni datos personales a un repositorio público.
3. **Área 1 (productor):** leer bytes, detectar formato/encoding, decodificar, preservar Unicode, segmentar, mapear bytes↔UTF-16 y emitir el snapshot/manifest serializado. No reconstruir el texto a partir de traducciones.
4. **Revisión lingüística:** dos revisores competentes anotan idioma base, variante BCP 47, script, dirección y mezcla; discrepancias quedan registradas y se adjudican, no se fuerzan.
5. **Área 3 (consumidor):** verifica integridad/procedencia/offsets del DTO y acepta o rechaza el paquete para evaluación. No vuelve a leer ni a segmentar el archivo.
6. **Evaluación:** separar documentos entre development, validation y test; impedir que fragmentos del mismo documento aparezcan en particiones distintas.

No se introduce ningún SDK, API, modelo, detector, OCR, segmentador o programa externo como capacidad del producto. El origen de un texto puede ser externo; el software que lo procesa y valida debe ser propio.

## 3. Umbral mínimo para declarar un idioma con datos reales

Este es un umbral inicial de adquisición, no una garantía de cobertura lingüística:
- al menos **3 documentos auténticos e independientes** por idioma;
- al menos **2 géneros o registros** cuando existan fuentes legalmente disponibles;
- al menos **2 fuentes/propietarios independientes**, salvo que el idioma tenga disponibilidad limitada documentada;
- al menos una muestra representativa de escritura, diacríticos, puntuación y estructuras propias del idioma;
- etiquetas gold revisadas por dos personas competentes, con adjudicación de desacuerdos;
- un documento distinto reservado para test; no dividir capítulos de una misma obra entre train/dev/test;
- original, extracción canónica y hashes verificables;
- pruebas de ida y vuelta de offsets, cobertura y reporte de pérdida para los formatos realmente incluidos.

Si la disponibilidad del idioma no permite cumplir el umbral, el estado será **parcial** o **bloqueado por disponibilidad/derechos**, nunca completo por rebajar silenciosamente el criterio.

## 4. Paquete de evidencia requerido por documento

El productor debe entregar el manifiesto de corpus de Área 1 y sus referencias, conforme a language-corpus-manifest.ts (schema 1.1.0 al momento de esta especificación). Cada registro debe acreditar como mínimo:
- recordId, sourceDocumentReference, sourceRevision, sourceStartUtf16;
- partición development, validation o test;
- SHA-256 y byteLength del archivo original;
- SHA-256, longitud UTF-8 y longitud UTF-16 del texto canónico exacto;
- formato y clasificación single-language/mixed-language;
- códigos base gold, tags BCP 47 gold, scripts observados y dirección;
- base de derechos, titular, licencia, atribución y evidencia de derechos;
- clasificación de datos y revisión de privacidad;
- revisión gold y referencias de al menos dos revisores;
- fuente, referencia de procedencia y fecha de recolección.

Además, debe poder recuperarse el original bajo los permisos declarados para verificar el hash y comparar texto canónico, offsets, páginas/bloques y omisiones. El manifiesto de metadatos por sí solo no demuestra que el archivo exista o que los hashes correspondan: ejecutar la verificación incremental del digest y evaluación de texto canónico del productor.

## 5. Catálogo de adquisición — estado inicial honesto

**Estado al abrir este plan: 0/30 idiomas acreditados aquí como corpus real completo.** En el árbol inspeccionado de Área 1 se encontró el código de manifiesto/evaluación de corpus y sus pruebas, pero no una colección de corpus reales por idioma; las pruebas examinadas usan fixtures sintéticos. Esto no prueba que no existan datos en almacenamiento privado o fuera del árbol consultado. Hasta recibir evidencia verificable, cada fila permanece pendiente.

| Código | Idioma | Escritura/dirección a muestrear | Estado | Evidencia que falta |
|---|---|---|---|---|
| en | Inglés | Latn / LTR | PENDIENTE | Documentos originales, licencias, gold, hashes y snapshot |
| zh | Chino mandarín | Hans y Hant / LTR | PENDIENTE | Simplificado/tradicional por separado, variante, hashes y snapshot |
| es | Español | Latn / LTR | PENDIENTE | Variantes regionales, documentos originales y gold |
| fr | Francés | Latn / LTR | PENDIENTE | Variantes, documentos originales y gold |
| de | Alemán | Latn / LTR | PENDIENTE | Umlauts/ß, variantes y gold |
| ru | Ruso | Cyrl / LTR | PENDIENTE | Documentos originales, gold y snapshot |
| ja | Japonés | Hani/Hira/Kana / LTR | PENDIENTE | Mezcla de scripts, kana/kanji y segmentación real |
| pt | Portugués | Latn / LTR | PENDIENTE | pt-BR/pt-PT separados, documentos y gold |
| it | Italiano | Latn / LTR | PENDIENTE | Documentos originales y gold |
| ar | Árabe | Arab / RTL | PENDIENTE | Variantes, vocalización, dirección y texto mixto |
| ko | Coreano | Hang / LTR | PENDIENTE | Hangul, Hanja si aparece y segmentación |
| nl | Neerlandés | Latn / LTR | PENDIENTE | Documentos originales y gold |
| hi | Hindi | Deva / LTR | PENDIENTE | Escritura Devanagari, marcas combinantes y gold |
| bn | Bengalí | Beng / LTR | PENDIENTE | Escritura bengalí, marcas y gold |
| ur | Urdu | Arab / RTL | PENDIENTE | Escritura Nastaliq cuando corresponda, RTL y variantes |
| tr | Turco | Latn / LTR | PENDIENTE | Caracteres İ/ı, ş/ğ y gold |
| pl | Polaco | Latn / LTR | PENDIENTE | Diacríticos y gold |
| sv | Sueco | Latn / LTR | PENDIENTE | Å/Ä/Ö y gold |
| fa | Persa | Arab / RTL | PENDIENTE | Caracteres persas, variantes de dígitos y RTL |
| id | Indonesio | Latn / LTR | PENDIENTE | Registros y variación regional |
| vi | Vietnamita | Latn / LTR | PENDIENTE | Tonos y normalización Unicode |
| el | Griego | Grek / LTR | PENDIENTE | Acentos, diacríticos y gold |
| he | Hebreo | Hebr / RTL | PENDIENTE | Niqqud cuando aparezca, RTL y texto mixto |
| uk | Ucraniano | Cyrl / LTR | PENDIENTE | Diacríticos/variantes y gold |
| ro | Rumano | Latn / LTR | PENDIENTE | Ș/Ț y sedilla histórica si aparece |
| cs | Checo | Latn / LTR | PENDIENTE | Diacríticos y gold |
| th | Tailandés | Thai / LTR | PENDIENTE | Segmentación sin espacios y marcas combinantes |
| da | Danés | Latn / LTR | PENDIENTE | Æ/Ø/Å y gold |
| no | Noruego | Latn / LTR | PENDIENTE | Bokmål/Nynorsk anotados por separado |
| ta | Tamil | Taml / LTR | PENDIENTE | Escritura tamil, marcas y gold |

La tabla no afirma que cada idioma use exclusivamente esos scripts; son objetivos mínimos de muestreo que deben confirmarse contra las fuentes reales. El contenido mixto debe anotarse como tal.

## 6. Estados de adquisición

- **PENDIENTE:** no existe paquete de evidencia revisado.
- **RECIBIDO:** se recibió archivo/texto y referencia, sin validar derechos ni integridad.
- **DERECHOS-APROBADOS:** uso de evaluación autorizado y privacidad revisada.
- **INTEGRIDAD-VERIFICADA:** hashes y longitudes del original y texto canónico coinciden.
- **GOLD-REVISADO:** idioma/variante/script y particiones revisados por dos personas; desacuerdos adjudicados.
- **PARCIAL:** hay datos reales, pero no se alcanza el umbral o faltan formatos/variantes.
- **VALIDADO-ADQUISICIÓN:** se cumple todo el umbral y pasan las pruebas de extracción, Unicode, segmentación, offsets y cobertura.
- **BLOQUEADO:** falta autorización, fuente, revisor, formato o capacidad crítica.

Solo VALIDADO-ADQUISICIÓN cuenta para Puerta A. No sumar registros de varios idiomas para ocultar que uno carece de datos.

## 7. Próximas acciones ejecutables

1. Solicitar al productor de Área 1 un paquete exportable por idioma: manifiesto serializado, referencias a originales autorizados, snapshots canónicos, digest y reporte de cobertura.
2. Inventariar qué corpus auténticos existen en almacenamiento privado del proyecto; no asumir que el repositorio público los contiene.
3. Priorizar un piloto de 3 idiomas con escrituras diferentes (es, zh, ar) para validar el flujo de custodia, RTL/script mixto, offsets y derechos; no declararlos completos por ser piloto.
4. Tras validar el piloto, repetir el mismo protocolo con los otros 27 idiomas.
5. Mantener separados los resultados de adquisición, detección y comprensión: disponer de texto auténtico no demuestra que el detector lo identifique ni que el motor lo interprete correctamente.

## 8. Límites y decisión requerida para continuar la recolección real

En el repositorio consultado existe un validador de manifiestos y evaluación de corpus en Área 1, pero no se encontró un conjunto de archivos de corpus auténtico para los 30 idiomas. No voy a fabricar ejemplos, hashes, licencias ni revisiones gold. Para pasar de especificación a incorporar corpus real hace falta acceso a las fuentes originales autorizadas (o a un almacenamiento/carpeta de corpus del proyecto) y sus condiciones de uso. Si ya existen fuera del repositorio, el equipo debe exportar los manifiestos/snapshots con las referencias de acceso correspondientes.

**No se afirma cobertura 30/30. Puerta A abierta. Fase B bloqueada.**


## Control adicional de independencia documental — 2026-12-01

Antes de contar documentos para el umbral por idioma, agrupar los extractos por identidad de documento fuente. Todos los registros de una misma identidad deben mantener propietario, referencia y digest del original consistentes y pertenecer a una única partición. Una fuga entre development/validation/test invalida todos los registros de esa identidad.

No se consideran documentos independientes dos identidades distintas que declaren el mismo digest del original, ni se consideran textos canónicos independientes dos identidades que declaren el mismo digest canónico. El consumidor readiness 0.3.0 rechaza ambos casos y los excluye de los recuentos. La comprobación estructural no sustituye el recálculo de hashes sobre bytes y texto real por el productor/revisor autorizado.


## Nueva comprobación por variante lingüística — readiness 0.4.0

El inventario de adquisición debe transportar la lista `targetVariantTags` vigente de cada paquete de Área 1 como `targetVariantTagsByLanguage` en el DTO de Área 3. Para cada idioma se informan variantes objetivo, variantes presentes en documentos aceptados y variantes ausentes. Un idioma con variantes faltantes permanece parcial/bloqueado aunque alcance tres documentos en el código base.

No se debe reducir el alcance omitiendo variantes del manifiesto. Si una variante no dispone de recursos, registrar el bloqueo y la necesidad de encargo/obtención específica. La presencia de una muestra no prueba representatividad dialectal: requiere revisión de dos personas competentes y adjudicación.


## Requisito no opcional de alcance lingüístico — readiness 0.5.0

Ningún idioma puede alcanzar `candidate-ready` si el DTO omite su lista explícita de variantes objetivo. El productor debe emitir `targetVariantTagsByLanguage` para los 30 idiomas, sincronizado con los manifiestos vigentes de Área 1. Una omisión genera `target-variant-scope-not-declared`; el reporte `not-scoped` es un bloqueo, no un estado neutral de adquisición.

No construir el inventario a partir de las variantes encontradas en los archivos recibidos: debe proceder del registro maestro para que una variante ausente siga visible como faltante. La medida cierra una falsa señal de preparación, pero no cambia el conteo de corpus auténticos recibidos.

## Actualización operativa LNG-011B.2 — 2026-11-30

Área 1 ya dispone de un intake local propio para recursos creados por el equipo o encargados con derechos expresos: `1/scripts/stage-own-language-resource.mjs`. Preserva bytes y calcula SHA-256; no descarga ni genera datos. La auditoría local está en `1/scripts/audit-own-language-packages.mjs`. Leer primero `1/docs/OWN_LANGUAGE_RESOURCE_INTAKE.md` y `1/docs/OWN_LANGUAGE_DATA_PACKAGE_FORMAT.md`.

Área 3 preparó:
- `docs/BRIEF_ENCARGO_RECURSOS_ORIGINALES_30_IDIOMAS.md`: brief de creación/encargo, derechos, privacidad, variantes, familias y entrega.
- `docs/REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md`: tablero de 30 lotes con estados de adquisición separados.

Auditoría remota del registro Área 1: 30 manifiestos presentes, 30 con `resources: []`, registry `tracking-only`. No se localizaron ni contactaron autores, no se firmaron encargos, no se recibieron archivos y no se ejecutó auditoría local. El estado de paquetes completos permanece 0/30. El siguiente paso real es distribuir el brief, acordar los derechos mediante instrumentos privados revisados y recibir originales en el entorno local autorizado; no subir obras ni contratos a GitHub público.

## Control de adquisición por variante — LNG-011C.1

El manifiesto Área 1 declara 93 `targetVariantTags` distribuidos entre los 30 idiomas. Consultar `docs/AUDITORIA_VARIANTES_OBJETIVO_30_IDIOMAS.md` como inventario literal. Cada recurso debe etiquetarse con la variante real observada y el DTO debe enumerar objetivo/presente/faltante. No se puede declarar completo un idioma por cubrir solo el código base. Aclaraciones pendientes con Área 1: chino (script/region), árabe (registro/dialectos) y noruego (scope no/nb/nn). Estado: 0/93 variantes cubiertas.


## Precedencia del propietario — solo originales creados para el proyecto (2026-12-01)

Esta regla sustituye cualquier sección histórica de este plan que describa datasets externos como posibles fuentes de adquisición o evaluación. Para esta iniciativa no se admite contenido preexistente de terceros bajo ninguna licencia, incluidos recursos públicos, abiertos o CC0. No descargar, copiar, extraer, transcribir ni parafrasear obras ajenas. Los registros de candidatos externos conservados en documentación histórica son solo antecedentes de auditoría y quedan fuera de la ruta de adquisición: no generan tareas de descarga ni estados de cobertura.

Solo se admitirán materiales escritos directamente para el proyecto por su equipo o por creadores humanos contratados/encargados expresamente. Cada obra debe ser original, no derivada ni traducida de otra, tener derechos expresos a favor del proyecto, privacidad aprobada y evidencia verificable. Las 157 semillas redactadas por el asistente son material de prueba/documentación no empírica y quedan excluidas del corpus y de sus contadores.

La cobertura sigue siendo 0/30 idiomas completos y 0/97 variantes aceptadas mientras no haya originales humanos recibidos y verificados. El mínimo operativo por variante es el definido en el contrato vigente: tres documentos, tres fuentes independientes, dos titulares/creadores, dos géneros y particiones documentales disjuntas; no se reduce para acelerar.
