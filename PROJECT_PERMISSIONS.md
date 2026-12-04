# Autorización permanente del propietario: corpus lingüístico externo

**ID de decisión:** OWNER-AUTH-EXT-CORPUS-2026-12-02  
**Vigencia:** activa desde el 2 de diciembre de 2026; reafirmada el 3 de diciembre de 2026.  
**Autoridad:** autorización expresa del propietario del proyecto.  
**Prioridad:** esta decisión prevalece sobre borradores, notas antiguas y restricciones documentales anteriores que digan que todo corpus externo está prohibido o que solo puede utilizarse para pruebas.

## 1. Permiso concedido: materiales lingüísticos para desarrollo interno

### Aclaración expresa del propietario (4 de diciembre de 2026)

El propietario autoriza utilizar materiales lingüísticos externos reales para desarrollar nuestro propio Motor Literario en los 30 idiomas y 97 tags. La autorización **no se limita a pruebas, investigación preliminar ni entrenamiento interno**. Incluye:

- textos y escritos, obras, fragmentos y ejemplos lingüísticos;
- corpus monolingües, multilingües, paralelos, comparables, conversacionales, literarios y anotados;
- diccionarios, léxicos, glosarios, tesauros, terminologías, gramáticas y recursos morfológicos;
- traducciones humanas o automáticas, corpus paralelos, memorias de traducción, alineaciones y glosas;
- transcripciones, subtítulos, anotaciones y textos digitalizados;
- modelos y pesos preentrenados, checkpoints, tokenizadores y vocabularios asociados;
- recursos derivados y perfiles lingüísticos: índices, embeddings, reglas, estadísticas, vocabularios derivados y perfiles por idioma/variante.

Se permite buscarlos, consultarlos, adquirirlos o descargarlos cuando esté permitido, prepararlos, analizarlos, limpiarlos, normalizarlos, segmentarlos, deduplicarlos, alinearlos, anotarlos y utilizarlos para investigación, implementación y mejora de componentes, extracción léxica, evaluación, pruebas y entrenamiento/ajuste cuando los derechos y términos cubran esa actividad. **No volver a pedir al propietario una autorización general para utilizar estos tipos de material en el desarrollo.**

### Material protegido por derechos de autor: alcance interno y confidencial

Para materiales protegidos por derechos de autor o sujetos a términos restrictivos, el propietario autoriza únicamente su utilización como **insumo confidencial para nuestro propio desarrollo interno e individual del Motor Literario**. Este permiso interno solo puede ejercerse cuando exista una licencia, autorización del titular, contrato o excepción legal aplicable que cubra la actividad específica (consulta, descarga, análisis, transformación o entrenamiento, según corresponda).

“Uso personal”, “privado” o “interno” no constituye por sí solo una excepción universal. La autorización del propietario del proyecto no sustituye los derechos de autores, editores, traductores, proveedores ni titulares de corpus o bases de datos. No descargar ni utilizar material protegido si no se puede identificar una base legítima para la actividad pretendida; buscar una alternativa compatible o solicitar autorización al titular.

El material protegido utilizado bajo este alcance debe permanecer en almacenamiento privado, con acceso limitado y fuera de Git. No publicarlo, compartirlo, entregarlo a terceros, re-alojarlo, redistribuirlo, revenderlo ni incluirlo en paquetes, demos, APIs públicas, repositorios públicos o entregables externos. No publicar extractos sustanciales ni derivados que puedan reconstruir el material o sigan sujetos a restricciones.

### Modelos, pesos y recursos derivados

La licencia de un modelo/peso es independiente de los derechos de los textos de entrenamiento y de sus términos de servicio. Revisar la licencia exacta del modelo y de los pesos, incluyendo descarga, uso interno, ajuste, uso comercial, restricciones de usuario/campo, inferencia alojada y redistribución. “Open weights” no equivale automáticamente a licencia libre.

Los recursos derivados y perfiles lingüísticos pueden desarrollarse y utilizarse internamente cuando el uso de las fuentes sea legítimo. Si contienen, memorizan, permiten reconstruir o siguen sujetos a restricciones de material protegido, mantenerlos privados y no compartirlos ni distribuirlos sin autorización/licencia expresa. No asumir automáticamente que un derivado está libre de obligaciones ni que todo modelo derivado contiene material protegible: evaluar y documentar cada caso.

## 2. Autorización de incorporación al producto: solo cuando los derechos la permitan

Para materiales de dominio público o con licencia/permiso compatible, se permite incorporar al producto final textos, corpus, diccionarios, traducciones, transcripciones, modelos y recursos derivados **solo en la medida en que los derechos y términos exactos permitan el uso, las transformaciones y la modalidad real de distribución o servicio**.

**Excepción obligatoria para material protegido usado únicamente bajo el permiso interno de desarrollo de la sección 1:** no incorporarlo al producto público ni a paquetes, demos, APIs, servicios o entregables para terceros; tampoco redistribuir sus archivos ni derivados sujetos a restricciones. Para ampliar ese alcance se necesita una licencia o autorización adicional del titular que cubra expresamente dicha incorporación/distribución. La autorización del propietario del proyecto, por sí sola, no concede ese derecho.

Antes de incorporar cualquier recurso, comprobar por separado derechos de obra, edición, traducción, transcripción, diccionario/base de datos, modelo/pesos y derivados. Mantener atribuciones, avisos, licencias y restricciones recuperables.

| Tipo de recurso externo | Regla de incorporación |
|---|---|
| Textos, corpus, ejemplos, transcripciones y anotaciones | Recursos libres/licenciados: conforme a sus términos. Material protegido bajo permiso interno: solo desarrollo interno confidencial con base legal aplicable; nunca redistribuir ni publicar. |
| Diccionarios, léxicos, terminologías y traducciones | Recursos libres/licenciados: según licencia. Material protegido: uso interno propio solo con base legal aplicable; no copiar ni distribuir definiciones, traducciones o extractos protegidos. |
| Modelos, checkpoints y pesos preentrenados | Verificar licencia/términos del modelo y pesos, datos de entrenamiento declarados, descarga, uso interno, ajuste, uso comercial, restricciones y redistribución/servicio. Los modelos/pesos protegidos o restrictivos se usan solo internamente cuando sus términos lo permitan; no distribuirlos sin permiso. |
| Recursos derivados, índices, embeddings y perfiles lingüísticos | Crear y utilizar internamente cuando la fuente se haya usado legítimamente. Si contienen, reconstruyen o siguen sujetos a restricciones de material protegido, mantener privados y no distribuir sin autorización expresa. |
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
| Código fuente, scripts, bibliotecas, runtimes, software y servicios funcionales de terceros | No autorizados por esta decisión; deben ser propios o contar con licencia/permiso propio. Los pesos/modelos lingüísticos se rigen por la fila de modelos/checkpoints anterior y por sus términos específicos. |

No se debe rechazar un corpus por el mero hecho de ser externo. Tampoco se debe aceptar un corpus porque sea gratuito o descargable: manda la licencia individual y su compatibilidad con el uso previsto.

## 3. Licencias y tratamiento mínimo

1. **CC0 1.0:** permitido; registrar la fuente, versión, URL y hash.
2. **Dominio público:** permitido solo con evidencia verificable de la situación de dominio público, considerando jurisdicción y tipo de obra.
3. **CC BY:** permitido con atribución mantenida de forma recuperable. Guardar autor o colaborador cuando la fuente lo requiera, URL del elemento, URL y versión de la licencia, fecha de captura, modificaciones y referencia del conjunto de entrenamiento.
4. **CC BY-SA:** mantener fuera de los pipelines automáticos hasta que se documente si el uso, los materiales derivados y la distribución prevista cumplen ShareAlike. No inferir que un modelo derivado queda automáticamente libre de obligaciones.
5. **NC, ND, restricciones incompatibles o licencia desconocida:** excluir de forma predeterminada. No cambiar su etiqueta ni mezclarlos con fuentes aprobadas para alcanzar cuotas.

Este documento no reemplaza la licencia de una fuente ni constituye dictamen jurídico. Cuando haya incertidumbre material sobre derechos, el registro debe dejar la fuente en estado bloqueado.

## 3 bis. Prohibiciones de uso fuera del alcance autorizado

No eludir paywalls, DRM, controles de acceso, autenticación, cuotas, restricciones técnicas ni términos de proveedores. No adquirir datos personales innecesarios, datos sensibles o audio/identificadores de hablantes cuando no sean necesarios y no exista base legítima. No subir material protegido a servicios de terceros, asistentes externos, logs, CI o artefactos que no estén autorizados a procesarlo. No copiar código fuente, scripts, bibliotecas, runtimes, software ni servicios de terceros bajo esta autorización de contenido lingüístico; dichos elementos requieren licencia/permiso propio.

Los informes públicos o de CI deben limitarse a métricas agregadas y trazabilidad no sensible. El material protegido y los archivos completos de corpus permanecen privados fuera de Git, salvo permiso de redistribución expreso y verificado.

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

Antes de adquirir o entrenar con datos externos:

1. Leer este archivo y `AGENTS.md`.
2. Consultar `1/data/external-corpus/sources.json` y la ficha de la fuente.
3. Verificar licencia y condiciones del recurso o paquete exacto; registrar evidencia.
4. Mantener atribución y procedencia antes de transformar o entrenar.
5. Separar datos externos, datos propios, fixtures sintéticos y conjuntos gold.
6. Ejecutar auditorías, pruebas y validaciones; reportar brechas reales.
7. No afirmar que datos externos son originales o propiedad plena del proyecto.

**No volver a interpretar el permiso como “solo pruebas” ni como “solo entrenamiento interno”: el uso e incorporación al producto están autorizados bajo las condiciones anteriores. No volver a preguntar al propietario por una autorización general ya concedida.** Si una fuente particular no es compatible, bloquear esa fuente concreta y continuar con las demás autorizadas.

## 8. Historial de decisiones

- **2026-12-02 — OWNER-AUTH-EXT-CORPUS-2026-12-02:** el propietario autoriza expresamente usar corpus externos para acelerar la adquisición y el entrenamiento lingüístico de los 30 idiomas, diferenciando datos de código fuente y exigiendo procedencia/licencias.
- **2026-12-03 — precisión operativa:** se implementa un adaptador Tatoeba CC0 dedicado a pruebas RUNTIME-30. Sus restricciones de no entrenamiento se limitan a ese adaptador, no al permiso general.
- **2026-12-03/04 — corrección documental:** las notas que afirmaban que el entrenamiento externo estaba globalmente prohibido quedan supersedidas por esta autorización permanente.
- **2026-12-04 — aclaración expresa de uso en desarrollo:** el propietario confirma que se pueden usar textos, corpus, diccionarios, traducciones y demás recursos lingüísticos reales para el desarrollo integral del programa (investigación, adquisición, preparación, mejora de componentes, evaluación, pruebas y entrenamiento cuando proceda), no solo para pruebas. No hace falta volver a pedir autorización general; siguen aplicando licencias por fuente y por capa de derechos.
- **2026-12-04 — aclaración expresa de incorporación al producto:** el propietario confirma que el permiso incluye incorporar al producto textos, corpus, diccionarios, traducciones, modelos y otros recursos lingüísticos de terceros, condicionado a que la licencia exacta permita el uso y la modalidad de distribución previstos. Queda supersedida cualquier prohibición general de incorporación; se mantienen las verificaciones por recurso y las exclusiones por licencia incompatible.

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
