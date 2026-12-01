# LNG-003D — manifiesto de corpus autorizado e integridad de contenido

**Módulo:** \`src/language-corpus-manifest.ts\`  
**API:** \`validateLanguageCorpusManifest(input)\`, \`verifyLanguageCorpusDigest(input)\`  
**Versión de esquema:** 1.1.0  
**Estado:** contrato 1.1.0 VALIDADO por CI integrada #46366732789; corpus externo representativo pendiente.

## Objetivo

Definir un registro verificable para los futuros corpora de evaluación lingüística sin incorporar sus textos al repositorio ni tratarlos como recursos de runtime. El manifiesto contiene exclusivamente metadatos de procedencia, permisos, privacidad, partición, etiqueta gold, características Unicode y hashes. No descarga archivos, no accede a URLs ni persiste contenido del corpus.

## Contenido del manifiesto

- **Identidad y versión:** IDs del manifiesto/dataset, versión semántica y título.
- **Procedencia:** nombre de la fuente, referencia opaca y fecha UTC de recolección.
- **Derechos globales:** revisor, registro de revisión, evidencia y alcance restringido a evaluación.
- **Privacidad global:** revisión aprobada, evidencia y política de retención identificable.
- **Por registro:** ID, documento/revisión, offset absoluto inicial UTF-16, partición, SHA-256/byteLength del archivo original, SHA-256 y longitud UTF-8 del texto canónico extraído, longitud UTF-16, formato/género, tipo single/mixed/unknown, etiquetas base y variantes, escrituras observadas, dirección, derechos, privacidad y revisión gold.

Los campos del manifiesto son metadatos y referencias; el texto canónico se entrega aparte, solo en memoria, a la API de evaluación. No se persiste en el manifiesto ni se incluyen PII, fragmentos, manuscritos o cuerpos de archivos. El validador rechaza campos inesperados en el manifiesto, registros y objetos de revisión.

## Derechos y privacidad

Cada dataset requiere revisión de derechos aprobada con alcance \`evaluation-only\` y evidencia referenciada. Cada registro detalla titular, base de derechos, identificador de licencia, atribución y prueba referenciada. Los permisos se deben revisar de forma externa: el código valida que la constancia esté declarada, no que un documento legal sea auténtico ni que autorice realmente cada uso.

La privacidad se revisa antes de incorporar registros. Las clasificaciones admitidas son synthetic, owned-nonpersonal, public-nonpersonal y deidentified. No se aceptan registros personales identificables. \`deidentified\` exige disposición \`redacted\`; synthetic debe tener base de derechos y clasificación coherentes. Las referencias a revisiones y políticas no sustituyen la comprobación humana.

## Etiquetas gold y particiones

- Solo se admiten los 30 códigos base del catálogo.
- Las variantes gold deben estar en la allowlist LNG-001 y pertenecer a una lengua gold del registro. Se almacenan como decisión revisada, no inferida por escritura.
- Cada registro requiere al menos dos referencias de revisores gold independientes.
- Los tipos single-language, mixed-language y unknown deben coincidir con el número de etiquetas gold.
- Particiones: development, validation y test.
- Un mismo documento fuente no puede distribuirse entre particiones distintas.
- El SHA-256 del archivo original puede repetirse en varios segmentos del mismo documento, revisión y partición. Se rechaza cuando pretende reutilizarse desde otro documento, revisión, tamaño o partición.
- El SHA-256 del texto canónico y su longitud UTF-8 identifican cada segmento extraído; el offset `sourceStartUtf16` conserva su posición absoluta en el documento.

Las escrituras y dirección describen el perfil Unicode del texto extraído; no identifican por sí mismas el idioma.

## Evaluación de una partición sobre texto canónico

`evaluateLanguageCorpusPartition(input)` vincula el manifiesto aprobado con los textos canónicos que se entregan en memoria. La entrada selecciona exactamente una partición y aporta un texto por cada `recordId`; no se aceptan faltantes, duplicados ni campos adicionales. Se verifican UTF-16 bien formado, longitud UTF-16, longitud UTF-8 y SHA-256 del texto canónico antes de construir los fixtures de evaluación.

El resultado contiene métricas, candidatos, referencias y el hash del manifiesto, pero no devuelve ni conserva el texto de origen. El evaluador no abre archivos ni redes. El llamador debe verificar por separado el archivo original con `verifyLanguageCorpusDigest`, contrastando `contentSha256` y `byteLength`; el digest canónico no sustituye esa verificación. Las variantes gold se registran, pero la evaluación actual mide solo códigos base y lo advierte.

## Verificación incremental SHA-256

\`verifyLanguageCorpusDigest(input)\` consume un \`AsyncIterable<Uint8Array>\` local. Actualiza SHA-256 por fragmento, verifica longitud total y digest y no concatena ni conserva los bytes. Los límites configurables no pueden superar 256 MiB totales, 8.192 chunks ni 1 MiB por chunk. El llamador es responsable de abrir el archivo local y adaptar su stream. Un fallo de lectura devuelve \`unavailable\`; un hash/tamaño distinto devuelve \`mismatch\`; una entrada o presupuesto inválido devuelve \`rejected\`.

El hash del manifiesto se calcula sobre su serialización normalizada y determinista. Este hash protege la representación de metadatos; no reemplaza el digest individual del archivo.

## Límites y uso seguro

- Máximo 1.000 registros; máximo 2 Mi unidades UTF-16 por registro y 16 Mi agregadas en metadatos.
- Máximo declarado de 256 MiB por archivo original que se verifica incrementalmente; cada texto canónico tiene límite de 6 MiB UTF-8.
- La evaluación de partición recibe textos explícitos en memoria y limita el agregado a 16 Mi unidades UTF-16 / 64 MiB UTF-8.
- El validador no obtiene ni abre recursos remotos.
- El validador no certifica licencias, anonimización ni calidad de etiquetas: solo exige referencias de revisión explícitas.
- Un manifiesto válido no demuestra representatividad, equilibrio ni precisión de un detector.
- Los fixtures de esta suite son sintéticos. No se incorporó ningún corpus externo ni manuscrito de usuario.

## Pruebas focalizadas

Se prueban manifiesto sintético válido y hash determinista; etiquetas mixed/unknown; rechazo de texto incluido por accidente; derechos/privacidad incompletos; código/variante/script no catalogados; fuga documental con código de error específico; varios segmentos del mismo archivo dentro de una partición; digest de archivo reutilizado indebidamente entre documentos/revisiones; IDs duplicados; coherencia de clasificación; doble revisión gold; límites; integridad incremental y fallos de lectura. La suite de evaluación verifica texto canónico, hash/longitud, selección de partición, ausencia de texto en la salida y rechazo de UTF-16 malformado. Los casos de hash distinto conservan la misma longitud UTF-16 para aislar el fallo de digest del fallo de longitud, que tiene precedencia.


## Validación integrada — 2026-11-30

CI [Cross-area contract integration #46366732789](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46366732789), commit `709bf72a5f753113de00737af7a7ce29b6215278`: typecheck/build de áreas 1/2/3 aprobados; área 1 513/513, área 2 482/482, área 3 868/868 e integración 19/19. Se validó el contrato del manifiesto 1.1.0 y la evaluación por partición sobre fixtures sintéticos.

El benchmark del lector completó ASCII 16 MiB (15,18 MiB/s), ASCII 64 MiB (16,47 MiB/s), UTF-8 mixto 16 MiB (63,11 MiB/s) y consumidor lento 1 MiB (10,37 MiB/s); todos los escenarios registraron rangos contiguos y máximo un fragmento pendiente. Las cifras pertenecen al runner de CI y no son una garantía de rendimiento general.

Esta aprobación no implica que exista un corpus real autorizado, que las etiquetas hayan recibido revisión lingüística externa, que el detector esté calibrado ni que haya aumentado la cobertura operativa de los 30 idiomas. Las variantes gold siguen fuera de las métricas actuales.


## Prioridad y estado de adquisición 30 idiomas — 2026-12-01

Este manifiesto es infraestructura de control e integridad, no un corpus. La suite actual usa fixtures sintéticos y no aporta data lingüística real. Al inicio de LNG-011, los corpus/gold reales y autorizados para los 30 idiomas siguen **no incorporados** y el conteo de paquetes completos es **0/30**.

El manifiesto será una herramienta de la fase LNG-011C para registrar datasets reales, procedencia, licencias, privacidad, variantes, particiones y revisiones gold. No se marcará un idioma como adquirido por el mero hecho de tener un registro de manifiesto ni se usará una prueba sintética como evidencia gold. La fase de interpretación queda bloqueada hasta G-DATA-30 según `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`.
