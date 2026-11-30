# LNG-003D — manifiesto de corpus autorizado e integridad de contenido

**Módulo:** \`src/language-corpus-manifest.ts\`  
**API:** \`validateLanguageCorpusManifest(input)\`, \`verifyLanguageCorpusDigest(input)\`  
**Versión de esquema:** 1.0.0  
**Estado:** implementación inicial; CI de corrección pendiente.

## Objetivo

Definir un registro verificable para los futuros corpora de evaluación lingüística sin incorporar sus textos al repositorio ni tratarlos como recursos de runtime. El manifiesto contiene exclusivamente metadatos de procedencia, permisos, privacidad, partición, etiqueta gold, características Unicode y hashes. No descarga archivos, no accede a URLs ni persiste contenido del corpus.

## Contenido del manifiesto

- **Identidad y versión:** IDs del manifiesto/dataset, versión semántica y título.
- **Procedencia:** nombre de la fuente, referencia opaca y fecha UTC de recolección.
- **Derechos globales:** revisor, registro de revisión, evidencia y alcance restringido a evaluación.
- **Privacidad global:** revisión aprobada, evidencia y política de retención identificable.
- **Por registro:** ID, documento/revisión, partición, SHA-256, byteLength, unidades UTF-16, formato/género, tipo single/mixed/unknown, etiquetas base y variantes, escrituras observadas, dirección, base/licencia/titular/atribución/evidencia de derechos, clasificación de datos, disposición PII y revisión gold.

Los campos son referencias y metadatos; no deben contener texto fuente, fragmentos, PII, manuscritos ni cuerpos de archivos. El validador rechaza campos inesperados en el manifiesto, registros y objetos de revisión.

## Derechos y privacidad

Cada dataset requiere revisión de derechos aprobada con alcance \`evaluation-only\` y evidencia referenciada. Cada registro detalla titular, base de derechos, identificador de licencia, atribución y prueba referenciada. Los permisos se deben revisar de forma externa: el código valida que la constancia esté declarada, no que un documento legal sea auténtico ni que autorice realmente cada uso.

La privacidad se revisa antes de incorporar registros. Las clasificaciones admitidas son synthetic, owned-nonpersonal, public-nonpersonal y deidentified. No se aceptan registros personales identificables. \`deidentified\` exige disposición \`redacted\`; synthetic debe tener base de derechos y clasificación coherentes. Las referencias a revisiones y políticas no sustituyen la comprobación humana.

## Etiquetas gold y particiones

- Solo se admiten los 30 códigos base del catálogo.
- Las variantes gold deben estar en la allowlist LNG-001 y pertenecer a una lengua gold del registro. Se almacenan como decisión revisada, no inferida por escritura.
- Cada registro requiere al menos dos referencias de revisores gold independientes.
- Los tipos single-language, mixed-language y unknown deben coincidir con el número de etiquetas gold.
- Particiones: development, validation y test.
- Un mismo documento fuente no puede distribuirse entre particiones distintas; el mismo SHA-256 tampoco puede aparecer dos veces en el manifiesto. Esto ayuda a prevenir duplicación y fuga de datos entre conjuntos.

Las escrituras y dirección describen el perfil Unicode del texto extraído; no identifican por sí mismas el idioma.

## Verificación incremental SHA-256

\`verifyLanguageCorpusDigest(input)\` consume un \`AsyncIterable<Uint8Array>\` local. Actualiza SHA-256 por fragmento, verifica longitud total y digest y no concatena ni conserva los bytes. Los límites configurables no pueden superar 256 MiB totales, 8.192 chunks ni 1 MiB por chunk. El llamador es responsable de abrir el archivo local y adaptar su stream. Un fallo de lectura devuelve \`unavailable\`; un hash/tamaño distinto devuelve \`mismatch\`; una entrada o presupuesto inválido devuelve \`rejected\`.

El hash del manifiesto se calcula sobre su serialización normalizada y determinista. Este hash protege la representación de metadatos; no reemplaza el digest individual del archivo.

## Límites y uso seguro

- Máximo 1.000 registros; máximo 2 Mi unidades UTF-16 por registro y 16 Mi agregadas en metadatos.
- Máximo declarado de 256 MiB por archivo que se verifica incrementalmente.
- El validador no obtiene ni abre recursos remotos.
- El validador no certifica licencias, anonimización ni calidad de etiquetas: solo exige referencias de revisión explícitas.
- Un manifiesto válido no demuestra representatividad, equilibrio ni precisión de un detector.
- Los fixtures de esta suite son sintéticos. No se incorporó ningún corpus externo ni manuscrito de usuario.

## Pruebas focalizadas

Se prueban manifiesto sintético válido, etiquetas mixed/unknown, rechazo de texto incluido por accidente, derechos y privacidad incompletos, código/variante/script no catalogados, particiones y fuga documental, IDs/hashes duplicados, coherencia de clasificación, doble revisión gold, límites de cantidad/tamaño, hash incremental correcto e incorrecto, tipo/tamaño/cantidad de chunks, rechazo de campos inesperados y fallo de lectura.
