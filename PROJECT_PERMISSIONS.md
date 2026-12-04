## CORRECCIÓN VIGENTE DEL PROPIETARIO — REFERENCIA Y DESARROLLO INDEPENDIENTE (2026-12-04)

Esta instrucción **sustituye y revoca cualquier autorización anterior más amplia** que pudiera interpretarse como permiso para incorporar material de terceros al producto o entrenar modelos con él.

El propietario permite consultar material de terceros, incluido material protegido por derechos de autor, **únicamente como referencia lícita para estudiar y desarrollar de manera independiente recursos y contenido originales del proyecto**. No se autoriza copiar, reproducir, traducir, adaptar, redistribuir, publicar ni incluir obras, corpus, diccionarios, traducciones, transcripciones, anotaciones, modelos/pesos o recursos derivados de terceros en el producto, sus paquetes o sus datasets. Tampoco se autoriza utilizarlos para entrenar o ajustar modelos del proyecto. Esta autorización no sustituye permisos de titulares ni excepciones legales aplicables.

Se pueden estudiar características generales no protegibles (patrones lingüísticos, reglas, estructuras gramaticales, frecuencias agregadas y técnicas) e implementarlas con código propio y contenido redactado desde cero, sin reproducir expresión protegida ni conjuntos sustanciales de las fuentes. Una paráfrasis, traducción, embedding o transformación no elimina automáticamente derechos de autor. Mantener procedencia y notas de auditoría.

**CC0 y dominio público verificado:** no quedan automáticamente autorizados para incorporación o entrenamiento; requieren aprobación específica documentada para el recurso y la operación concreta. Código, bibliotecas, runtimes y servicios de terceros conservan sus licencias propias. No volver a pedir autorización general para consulta lícita como referencia y desarrollo independiente; sí bloquear cualquier incorporación/entrenamiento que no tenga aprobación específica documentada.

---

# Autorización permanente del propietario: corpus lingüístico externo

**ID de decisión:** OWNER-AUTH-EXT-CORPUS-2026-12-02  
**Vigencia:** activa desde el 2 de diciembre de 2026; reafirmada el 3 de diciembre de 2026.  
**Autoridad:** autorización expresa del propietario del proyecto.  
**Prioridad:** esta decisión prevalece sobre borradores, notas antiguas y restricciones documentales anteriores que digan que todo corpus externo está prohibido o que solo puede utilizarse para pruebas.

## 1. Permiso concedido

El propietario autoriza utilizar **material lingüístico y modelos externos reales** para el desarrollo integral de los 30 idiomas del Motor Literario: textos, corpus, diccionarios, léxicos, glosarios, terminologías, traducciones, transcripciones, anotaciones, modelos y pesos preentrenados, además de recursos derivados y perfiles lingüísticos. El permiso incluye, cuando lo permita la licencia/condición exacta de cada fuente o modelo:

- búsqueda, descarga y adquisición de datos lingüísticos;
- lectura, limpieza, normalización, deduplicación, segmentación y clasificación;
- auditoría de calidad, cobertura, procedencia e integridad;
- preparación de conjuntos de entrenamiento, validación y evaluación;
- entrenamiento o ajuste de recursos estadísticos y componentes lingüísticos del proyecto;
- pruebas funcionales y de regresión con material real;
- uso de transcripciones y textos transcritos, conservando derechos de la obra, grabación y transcripción y respetando consentimiento/privacidad cuando corresponda;
- uso de modelos y pesos preentrenados de terceros para inferencia, evaluación, adaptación/fine-tuning o integración, cuando los términos específicos de modelo y pesos lo permitan;
- creación, validación, almacenamiento e integración de recursos derivados y perfiles lingüísticos propios: perfiles n-grama, frecuencias, léxicos, diccionarios de trabajo, alineaciones, embeddings, tablas morfológicas, terminologías y recursos por variante.

**No hace falta volver a pedir autorización general al propietario para cada corpus.** El agente debe consultar el registro de fuentes, comprobar la licencia concreta y documentar la procedencia antes de usar una fuente. Una fuente que no supere esas verificaciones se excluye sin detener el trabajo con las demás fuentes válidas.

## 2. Autorización de incorporación al producto: datos y recursos lingüísticos externos

**Corrección expresa del alcance:** la autorización del propietario NO se limita a investigación, pruebas, evaluación ni entrenamiento interno. También permite **incorporar al desarrollo real y al producto final** textos, corpus, diccionarios, traducciones, transcripciones, modelos y pesos preentrenados, recursos lingüísticos derivados y perfiles lingüísticos, siempre que la licencia o permiso exacto de cada recurso permita el uso previsto, la modificación/derivación necesaria y la forma concreta de distribución o acceso del producto.

No debe volver a aplicarse como regla general la frase «no incorporar textos, corpus, diccionarios, traducciones, modelos ni recursos de terceros al producto». Esa prohibición queda expresamente sustituida por esta autorización condicionada a derechos y licencias. Tampoco debe pedirse otra autorización general al propietario para cada recurso que cumpla esta política.

La autorización incluye, según las condiciones del recurso: adquisición, almacenamiento, limpieza, transformación, traducción, anotación, combinación, indexación, entrenamiento/ajuste, inferencia, evaluación, integración en paquetes del producto y distribución o puesta a disposición junto con el producto. Antes de integrar o distribuir, verificar que la licencia cubre la modalidad real (por ejemplo, redistribución del archivo, descarga por el usuario, acceso alojado, uso comercial, obras derivadas y atribución).

| Tipo de recurso externo | Regla de incorporación |
|---|---|
| Textos, corpus, ejemplos, transcripciones y anotaciones | Permitidos si la obra y la copia/transcripción concreta tienen derechos y licencia compatibles con el uso y distribución previstos. |
| Diccionarios, léxicos, terminologías y traducciones | Permitidos bajo la licencia exacta del recurso y sus condiciones de atribución, modificación y redistribución. |
| Modelos, checkpoints y pesos preentrenados de terceros | **Incluidos expresamente en la autorización del propietario** para evaluación, inferencia, adaptación/fine-tuning e integración, siempre que la licencia o términos específicos del modelo y de sus pesos permitan la operación prevista, uso comercial/no comercial, derivados, redistribución o servicio alojado. No asumir que «open weights» significa licencia libre. |
| Recursos derivados y perfiles lingüísticos | **Incluidos expresamente en la autorización del propietario**: diccionarios derivados, léxicos, índices, alineaciones, embeddings, estadísticas, perfiles lingüísticos, perfiles n-grama y recursos por idioma/variante. Su uso e integración dependen de las obligaciones que sigan aplicándose a las fuentes de origen y al tipo de derivación. |
| CC0 y dominio público verificable | Permitidos; conservar registro de procedencia y hash aunque no se exija atribución. |
| CC BY | Permitidos con atribución, avisos, licencia y modificaciones preservados de forma visible y recuperable. |
| CC BY-SA | No se excluyen de forma absoluta: incorporación condicionada a una revisión documentada de ShareAlike, compatibilidad del producto y obligaciones sobre adaptaciones/redistribución. Mantener bloqueados hasta completar esa revisión. |
| CC BY-NC / otras licencias no comerciales | Excluidos de producto comercial o uso comercial salvo autorización adicional expresa del titular y revisión documentada. |
| CC BY-ND / restricciones de adaptación | Excluidos cuando el producto requiera modificar, transformar o crear adaptaciones no permitidas; solo reconsiderar si el uso exacto está autorizado. |
| Licencia desconocida, contradictoria o no verificable | Bloqueados hasta resolver derechos y términos. No incorporarlos por el mero hecho de ser accesibles o gratuitos. |

Esta autorización es para **contenido y recursos lingüísticos/modelos**; no concede por sí sola permiso para copiar código fuente, scripts, bibliotecas, runtimes, software ni servicios funcionales de terceros. Esos componentes requieren licencia de software/servicio compatible o autorización separada. No eludir términos de acceso, APIs, límites técnicos, privacidad o condiciones del proveedor.



| Recurso | Autorización |
|---|---|
| Corpus de texto, anotaciones lingüísticas, ejemplos y transcripciones | Sí, bajo la licencia verificada y el alcance descrito en esta política |
| Datos CC0 o de dominio público verificable | Sí |
| Datos CC BY | Sí, si se preservan la atribución, los avisos, la fuente y las demás condiciones aplicables |
| Datos CC BY-SA | No se activan automáticamente. Requieren revisión documentada de obligaciones ShareAlike y de cualquier distribución o integración derivada |
| Datos CC BY-NC o CC BY-ND | Excluidos por defecto; requieren autorización específica y revisión de compatibilidad |
| Datos con licencia desconocida, contradictoria o no verificable | No usar hasta resolver la licencia |
| Código fuente, scripts, bibliotecas, runtimes, software y servicios funcionales de terceros | No autorizados por esta decisión; requieren una licencia de software/servicio compatible o autorización separada. Los modelos y pesos preentrenados son una categoría distinta y sí están incluidos, sujetos a sus licencias específicas. |

No se debe rechazar un corpus por el mero hecho de ser externo. Tampoco se debe aceptar un corpus porque sea gratuito o descargable: manda la licencia individual y su compatibilidad con el uso previsto.

## 3. Licencias y tratamiento mínimo

1. **CC0 1.0:** permitido; registrar la fuente, versión, URL y hash.
2. **Dominio público:** permitido solo con evidencia verificable de la situación de dominio público, considerando jurisdicción y tipo de obra.
3. **CC BY:** permitido con atribución mantenida de forma recuperable. Guardar autor o colaborador cuando la fuente lo requiera, URL del elemento, URL y versión de la licencia, fecha de captura, modificaciones y referencia del conjunto de entrenamiento.
4. **CC BY-SA:** puede utilizarse para las operaciones de desarrollo que permita la licencia. Antes de automatizar transformaciones, combinarlo con otros datos, entrenar o integrar/distribuir materiales derivados, documentar la compatibilidad ShareAlike y las obligaciones aplicables. No inferir que un modelo o recurso derivado queda automáticamente libre de obligaciones.
5. **NC, ND, restricciones incompatibles o licencia desconocida:** excluir de forma predeterminada. No cambiar su etiqueta ni mezclarlos con fuentes aprobadas para alcanzar cuotas.

Este documento no reemplaza la licencia de una fuente ni constituye dictamen jurídico. Cuando haya incertidumbre material sobre derechos, el registro debe dejar la fuente en estado bloqueado.

## 4. Procedencia, separación y almacenamiento

Cada fuente debe tener una ficha con: proveedor, nombre e identificador del corpus, versión/release, URL oficial, URL o commit exacto de descarga, licencia textual exacta, URL de licencia, atribución exigida, idioma y variante, partición, fecha de captura, transformaciones aplicadas, hash SHA-256, finalidad autorizada y restricciones de redistribución.

Los datos y recursos externos deben permanecer identificados como externos durante todo el pipeline y dentro del producto. No se pueden presentar como escritos originales del propietario, contenido creado por el proyecto, datos totalmente propios ni material del cual el proyecto sea titular exclusivo. Los paquetes del producto deben separar y documentar los datos originales del proyecto, los recursos de terceros y los recursos derivados; incluir atribuciones y avisos requeridos en el lugar/documentación apropiados.

Por defecto, los corpus completos se almacenan de forma privada y fuera de Git. No se publican ni se redistribuyen salvo que la licencia lo permita y exista una decisión específica documentada. Minimizar datos personales, identificadores de hablantes y audio; no adquirirlos cuando no sean necesarios para el objetivo lingüístico.

## 5. Alcance de la autorización por área

- **Área 1 — RUNTIME-30:** corpus, diccionarios, traducciones, modelos y otros recursos lingüísticos externos permitidos para pruebas, evaluación, entrenamiento e integración en el producto cuando sus licencias lo permitan; mantener perfiles y evidencias por idioma/variante y no confundir una muestra con cobertura completa.
- **Área 2 — DATA-30:** adquirir, auditar, preparar, almacenar y preparar para incorporación al producto los datos externos bajo licencia, con procedencia, particiones, atribución y separación de permisos.
- **Área 3 — COMPRENSIÓN-30:** utilizar corpus y recursos compatibles para evaluación, desarrollo de capacidades lingüísticas/narrativas e integración en el producto, sin atribuir los textos externos al proyecto.

La autorización abarca los 30 idiomas prioritarios del proyecto. No modifica la lista oficial de idiomas ni los criterios de calidad para declarar que un idioma está funcionalmente terminado.

## 6. Excepción específica: adaptador de pruebas CC0

El ejecutor `1/scripts/acquire-cc0-test-corpus.mjs` es deliberadamente un **adaptador de pruebas funcionales**. Sus muestras están marcadas `runtime-functional-tests-only`, se procesan en memoria y no se usan para entrenar. Esa restricción pertenece a ese adaptador y a sus resultados; **no revoca ni reduce la autorización general de entrenamiento de corpus externos** concedida arriba.

Del mismo modo, que un importador antiguo esté bloqueado significa que ese punto de entrada todavía necesita adecuación técnica, de procedencia o de CI. No significa que el propietario haya retirado el permiso para entrenar con corpus externos legalmente compatibles.

## 7. Instrucciones obligatorias para agentes y desarrolladores

Antes de adquirir, utilizar, adaptar, entrenar, integrar o distribuir material/modelos externos:

1. Leer este archivo y `AGENTS.md`.
2. Consultar `1/data/external-corpus/sources.json` y la ficha del texto, transcripción, corpus, diccionario, traducción, modelo/pesos o recurso derivado.
3. Verificar la licencia/condiciones exactas para la operación concreta; registrar evidencia.
4. Mantener atribución, avisos, procedencia, versión y hashes antes de transformar, entrenar o integrar.
5. Separar datos externos, datos propios, recursos derivados, fixtures sintéticos y conjuntos gold.
6. Para modelos/pesos, revisar por separado inferencia, evaluación, fine-tuning, uso comercial, redistribución y servicio alojado.
7. Ejecutar auditorías, pruebas y validaciones; reportar brechas reales.
8. No afirmar que recursos externos son originales o propiedad plena del proyecto.

**No volver a interpretar el permiso como “solo pruebas” ni como “solo entrenamiento interno”: el uso e incorporación al producto están autorizados bajo las condiciones anteriores. No volver a preguntar al propietario por una autorización general ya concedida.** Si una fuente particular no es compatible, bloquear esa fuente concreta y continuar con las demás autorizadas.

## 8. Historial de decisiones

- **2026-12-02 — OWNER-AUTH-EXT-CORPUS-2026-12-02:** el propietario autoriza expresamente usar corpus externos para acelerar la adquisición y el entrenamiento lingüístico de los 30 idiomas, diferenciando datos de código fuente y exigiendo procedencia/licencias.
- **2026-12-03 — precisión operativa:** se implementa un adaptador Tatoeba CC0 dedicado a pruebas RUNTIME-30. Sus restricciones de no entrenamiento se limitan a ese adaptador, no al permiso general.
- **2026-12-03/04 — corrección documental:** las notas que afirmaban que el entrenamiento externo estaba globalmente prohibido quedan supersedidas por esta autorización permanente.
- **2026-12-03 — aclaración expresa de categorías al agente de desarrollo:** el propietario confirma y enumera explícitamente transcripciones, modelos y pesos preentrenados, recursos derivados y perfiles lingüísticos, además de textos, corpus, diccionarios y traducciones. Todo ello está autorizado para desarrollo real e integración en el producto bajo las licencias/términos exactos de cada fuente. No se requiere otra autorización general por categoría, idioma o recurso compatible.

---

## 9. Comandos operativos de la autorización

Desde la raíz del repositorio, en `1/`:

- Verificar el permiso y sus guardas: `npm run verify:external-corpus-authorization --prefix 1`.
- Ejecutar adquisición/auditoría/entrenamiento privado Tatoeba: `npm run train:authorized-external-corpus --prefix 1 -- --languages=all --max-per-language=1000 --page-size=500 --delay-ms=120 --output-root=RUTA_PRIVADA`.
- En Windows, usar `1/ENTRENAR_30_IDIOMAS.bat`.
- En GitHub Actions, usar el workflow `RUNTIME-30 — authorized external corpus linguistic training`; el marcador de push es `[live-authorized-linguistic-training-30]`.

El pipeline Tatoeba usa CC0 1.0 y CC BY 2.0 FR con atribución, a menos que se seleccione `--cc0-only`. Common Voice Scripted Speech 27.0 puede importarse desde paquetes locales del catálogo oficial solo cuando su ficha exacta confirme CC0-1.0; actualmente el catálogo del proyecto verifica 27 locales. El importador conserva solo la partición train y descarta audio, IDs de hablante y metadatos demográficos. No se permite rehost/reshare de Common Voice. Los informes deben registrar el estado real por idioma. Un perfil estadístico n-grama no debe describirse como LLM, comprensión semántica ni prueba de dominio lingüístico completo.

### Common Voice 27.0: complementar los diez idiomas con menos datos Tatoeba

El catálogo de Área 1 contiene 27 paquetes Scripted Speech 27.0 con CC0-1.0 verificado, incluidos `ko, ur, tr, fa, id, vi, el, ro, th, ta`. El propietario autoriza su uso para entrenamiento bajo esas condiciones de licencia. La descarga de paquetes se realiza desde Mozilla Data Collective; hay que revisar la página del paquete concreto, porque una licencia genérica de Common Voice no sustituye la ficha individual.

Para importar archivos descargados localmente:
1. Descarga de Mozilla Data Collective los paquetes oficiales para los idiomas elegidos.
2. Coloca los archivos en una carpeta privada fuera del repositorio con nombres `ko.tar.gz`, `ur.tar.gz`, etc. (también se acepta `.tgz`).
3. Desde `1/`, ejecuta:
   `node scripts/import-common-voice-archives.mjs --package-dir=RUTA_DESCARGAS --output-dir=RUTA_PRIVADA/common-voice --languages=ko,ur,tr,fa,id,vi,el,ro,th,ta --allow-partial --overwrite`
4. A continuación ejecuta el entrenamiento unificado con el mismo `RUTA_PRIVADA` como `--output-root`. El preparador audita Tatoeba y Common Voice, construye un solo manifiesto y verifica el lector antes de entrenar:
   `npm run prepare:and-train:external-profiles --prefix 1 -- --languages=all --max-per-language=1000 --page-size=500 --delay-ms=120 --output-root=RUTA_PRIVADA --overwrite`

En Windows, define `MOTOR_LITERARIO_COMMON_VOICE_ARCHIVE_DIR` con la carpeta de descargas y opcionalmente `MOTOR_LITERARIO_COMMON_VOICE_LANGUAGES`; después ejecuta `1/ENTRENAR_30_IDIOMAS.bat`. El valor predeterminado de idiomas es la lista anterior. El lanzador utiliza `%USERPROFILE%\MotorLiterario-Corpus` como almacenamiento persistente privado fuera de Git; Tatoeba y Common Voice se quedan bajo ese mismo directorio para que el manifiesto los combine.

El importador verifica los 27 IDs/locale/licencia contra el catálogo, acepta solo CC0-1.0 y extrae únicamente `train.tsv`. El informe enumera paquetes presentes, ausentes y fallidos. Un paquete ausente no se contabiliza como adquirido; el entrenamiento debe informar huecos y no inventar muestras.

### Descarga automática Common Voice mediante Mozilla Data Collective API

El repositorio incluye `1/scripts/download-and-import-common-voice.mjs`. Usa la API oficial de Mozilla Data Collective para consultar la ficha pública, solicitar una URL de descarga autenticada y descargar/validar el paquete exacto, antes de invocar el importador privado de archivos. Solo acepta los paquetes exactos de Common Voice Scripted Speech 27.0 incluidos en el catálogo CC0-1.0 de Área 1.

**Requisitos del operador:**
1. Crear una clave API en Mozilla Data Collective: Profile → API.
2. Iniciar sesión en la web de Mozilla Data Collective y completar el perfil, aceptar los términos y solicitar/obtener cualquier aprobación de acceso que exija el dataset.
3. Proporcionar la clave solo como variable de entorno `MDC_API_KEY`; no escribirla en archivos del proyecto, no incluirla en argumentos, logs, issues ni commits.
4. Ejecutar, por ejemplo:
   `MDC_API_KEY=CLAVE npm run download:import:common-voice --prefix 1 -- --output-root=RUTA_PRIVADA --languages=ta --max-archive-gib=20`
   En Windows, definir `MDC_API_KEY` y `MOTOR_LITERARIO_DOWNLOAD_COMMON_VOICE=1`, y después ejecutar `1/ENTRENAR_30_IDIOMAS.bat`.

La API de descargas requiere autenticación y una aceptación previa de condiciones en su portal. Un HTTP 401 indica clave ausente/inválida; un HTTP 403 indica perfil/términos/aprobación pendiente; un HTTP 402 indica paquete de pago. El script no intenta eludir esos requisitos. El catálogo y la ficha pública se comprueban antes de solicitar la descarga.

Los paquetes, transcripciones y recibos quedan privados fuera de Git. La clave, las URLs firmadas y el texto de oraciones no se guardan ni se imprimen. Se valida tamaño y SHA-256 cuando el servicio los publica. La descarga se detiene si supera `--max-archive-gib`. El script procesa solo `train.tsv`, elimina IDs de hablante/rutas/audio/demografía y deja un informe agregado seguro.


### Reutilización de Tatoeba en el lanzador Windows

El lanzador `1/ENTRENAR_30_IDIOMAS.bat` permite definir `MOTOR_LITERARIO_REUSE_TATOEBA=1` para reutilizar el lote Tatoeba privado ya adquirido. El preparador comprueba resumen completo, auditoría y hashes; si falta, está incompleto o no coincide, se detiene y no trata el lote como válido. Sin esa variable, el lanzador ejecuta una adquisición nueva. Esta opción reduce descargas repetidas y no cambia la procedencia ni el alcance de licencias.


**Límite del proveedor:** la documentación oficial de Mozilla Data Collective indica un límite predeterminado de siete descargas de datasets por organización y día, con reinicio a medianoche UTC. El descargador se detiene al primer HTTP 429, conserva el SHA-256/tamaño/ID de los paquetes ya descargados y aplaza los paquetes restantes. Después del reinicio, vuelve a ejecutarse con `--reuse-existing`: reutiliza solo archivos con recibo previo y hash coincidente, y descarga únicamente los paquetes faltantes. No se intentan eludir las cuotas del proveedor.


## Prevalencia de la corrección del 2026-12-04

Las secciones históricas que describen entrenamiento, adaptación o incorporación de recursos externos deben leerse como antecedentes revocados en todo lo que contradigan la corrección vigente al inicio de este documento. El permiso actual es solo referencia lícita y desarrollo independiente; no autoriza copiar, integrar o entrenar con material de terceros. CC0/dominio público también requieren aprobación específica documentada antes de incorporación o entrenamiento.
