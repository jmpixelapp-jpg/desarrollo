# Arquitectura objetivo y dirección permanente del desarrollo del Motor Literario

**Documento rector del proyecto**  
**Implementación de producto:** `typescript/` (TypeScript / JavaScript)  
**Rama de desarrollo:** `main`  
**Última revisión:** 29 de noviembre de 2026

> Este documento conserva la arquitectura objetivo acordada y dirige las siguientes tandas de implementación. El esquema es una especificación de lo que se debe construir; no significa que todos sus componentes existan hoy.

## 1. Propósito del motor

Construir un motor local, modular y propio capaz de leer obras completas, recuperar con precisión la información que contienen, transformarla en conocimiento narrativo verificable, ejecutar análisis especializados bajo solicitud y entregar resultados útiles sin apropiarse de las decisiones del escritor.

El producto final no es solamente un analizador de estilo ni una colección de extractores. Debe ser un sistema integrado en el que la lectura y preparación del libro, la obtención de datos, los motores especializados y la base de conocimiento compartida se alimenten entre sí con procedencia y evidencia preservadas.

La prioridad técnica fundamental es **obtener y preparar correctamente la información del libro**. Un motor posterior no puede compensar una lectura deficiente, una extracción incompleta o una evidencia mal ubicada.

## 2. Arquitectura objetivo

La arquitectura se organiza en seis capas. Es una arquitectura de destino; cada capacidad debe marcarse como implementada, parcial, pendiente o no verificada según código, contratos y pruebas reales.

### 2.1 Interfaz del programa anfitrión

Responsabilidad del programa anfitrión, no del desarrollo del motor:

- Presenta botones, solicitudes, selección de archivos y documentos.
- Obtiene la autorización del usuario para las acciones que la requieran.
- Entrega al motor la identidad autenticada del escritor, la identidad del proyecto, el título y los documentos seleccionados.
- Muestra los resultados que el motor devuelve.

**Límite de este esfuerzo:** no desarrollar pantallas, botones, formularios, componentes visuales ni flujos de interfaz. El motor debe exponer contratos TypeScript/JavaScript claros para que la aplicación anfitriona lo invoque.

### 2.2 Coordinador de solicitudes

Responsabilidad del motor:

- Recibe una solicitud explícita y validada del anfitrión.
- Identifica exactamente la operación solicitada, su alcance, entradas, permisos y proyecto activo.
- Comprueba que la operación puede ejecutarse con los datos disponibles y los presupuestos configurados.
- Invoca únicamente esa operación y sus dependencias técnicas indispensables.
- Devuelve el resultado, estado, advertencias, omisiones y errores de forma estructurada.
- No inicia otros motores, análisis o acciones que el usuario no haya solicitado.

La lectura inicial o importación de un libro es una excepción operativa: puede iniciar la lectura, decodificación, segmentación y preparación necesarias para incorporar el libro al conocimiento del proyecto. Esa excepción no autoriza a lanzar automáticamente traducciones, informes creativos, cartografía u otros análisis especializados no solicitados.

El monitoreo de edición, cuando esté habilitado por el anfitrión, no debe confundirse con ejecutar análisis literarios o narrativos completos. Registrar metadatos de actividad no concede permiso para ejecutar análisis adicionales.

**Estado conocido:** existen `HostEngineApi`, `LiteraryEngine` y contratos de integración. No se debe dar por terminado el coordinador unificado hasta verificar que existe un despacho explícito de operaciones que cumpla las reglas anteriores para todos los motores.

### 2.3 Capa de obtención y preparación de información

Es una de las áreas prioritarias y debe construirse como subsistema reutilizable, no como lógica dispersa dentro de cada motor.

Debe abarcar:

1. **Lectura de libros:** identificación de formato, lectura segura de bytes, límites de tamaño y decodificación de texto.
2. **OCR y reconstrucción:** reconocimiento de texto en páginas escaneadas o imágenes, orden de lectura, bloques, columnas, encabezados, notas, pies, saltos y continuidad entre páginas.
3. **Extracción de datos:** capítulos, secciones, párrafos, oraciones, diálogo, tablas, notas, personajes, lugares, objetos, acontecimientos y demás elementos identificables.
4. **Análisis lingüístico de apoyo:** tokenización, segmentación, normalización controlada, morfología y señales gramaticales necesarias para recuperar datos con mayor precisión.
5. **Identificación de entidades:** candidatos, identidades confirmadas, alias, ambigüedad, homónimos y referencias pronominales.
6. **Evidencias y referencias:** documento, revisión, página cuando exista, capítulo, bloque, offsets UTF-16, fragmento literal, método de extracción, confianza, estado y procedencia.

Formatos a contemplar en la arquitectura de lectura: TXT, Markdown, EPUB, PDF digital, PDF escaneado, imágenes de páginas y DOCX. La compatibilidad con cada formato debe demostrarse con un adaptador real y pruebas con fixtures representativos. No declarar un formato compatible solo porque el anfitrión pueda entregar texto ya decodificado.

OCR y reconstrucción no deben confundirse con la lectura de TXT/Markdown. Una página escaneada puede requerir orden espacial y reconstrucción del flujo de lectura. Los datos reconstruidos deben conservar coordenadas y referencias de página además de los rangos de texto generados.

### 2.4 Motores especializados

Los siguientes son dominios objetivo independientes, coordinados y alimentados por la base de conocimiento común:

| Motor objetivo | Responsabilidad principal |
|---|---|
| Literario | Estilo, estructura, ritmo, diálogo, voz, recursos, repetición y observaciones de escritura. |
| Narrativo | Acciones, acontecimientos, escenas, conflictos, objetivos, causalidad explícita y evolución de la trama. |
| Personajes | Identidad, alias, atributos, estados, relaciones, conocimiento, participación y trayectorias. |
| Cronología | Referencias absolutas y relativas, anclas, intervalos, orden, simultaneidad y contradicciones temporales. |
| Continuidad | Comparación de hechos, atributos, objetos, lugares, relaciones y estados entre pasajes y revisiones. |
| Editorial | Diagnósticos, consistencia, legibilidad, propuestas de mejora e informes revisables. |
| Retos | Dominio especializado pendiente de especificación funcional; no crear una implementación ficticia por el nombre. |
| Traducción | Traducción literaria, terminología, contexto, continuidad de nombres y revisión paralela al original. |
| Lingüístico | Lengua, gramática, sintaxis, morfología, semántica y recursos de análisis propios. |
| Creatividad | Generación asistida de alternativas e ideas, siempre separada del canon de la obra. |
| Cartografía | Lugares, trayectos, regiones, distancias y mapas basados en referencias verificables. |
| Visual | Representaciones visuales derivadas del conocimiento de la obra, con referencias a su procedencia. |

La separación por motores no exige duplicar funciones comunes. Los módulos deben compartir contratos, evidencia, normalización, presupuestos y conocimiento. Cada motor solo debe añadir su lógica de dominio.

### 2.5 Base de conocimiento compartida

Debe proporcionar una representación coherente, local y aislada por proyecto de:

- Personajes y otras entidades.
- Ideas, acontecimientos y acciones.
- Lugares, objetos y sus estados.
- Relaciones y afirmaciones.
- Referencias temporales, escenas y trayectorias.
- Idiomas, perfiles lingüísticos y terminología.
- Evidencias, procedencia, revisiones y versiones.
- Decisiones explícitas del escritor y su historial.

El conocimiento debe distinguir claramente:

- Dato explícito del manuscrito.
- Candidato generado por un extractor.
- Registro confirmado por el escritor.
- Inferencia o hipótesis pendiente de revisión.
- Dato histórico cuya evidencia quedó obsoleta.
- Dato desconocido o que no fue posible extraer.
- Resultado parcial por límites de procesamiento.

No convertir similitudes léxicas, correlaciones, orden de párrafos o proximidad textual en causalidad, hechos o relaciones canónicas sin evidencia suficiente. Los motores pueden leer y proponer; las decisiones editoriales y la confirmación del canon pertenecen al escritor.

### 2.6 Resultados y control del autor

El motor debe devolver estructuras consumibles por la aplicación anfitriona: diagnósticos, hallazgos, informes, propuestas, traducciones, validaciones, datos cartográficos, especificaciones de representaciones visuales y resultados exportables.

Cada resultado debe incluir, según corresponda:

- Operación ejecutada y alcance.
- Estado: completo, parcial, no disponible, rechazado o fallido.
- Hallazgos y explicación.
- Evidencias y referencias navegables al original.
- Nivel o categoría de confianza con significado documentado.
- Datos omitidos, límites y motivo.
- Versión del extractor, motor y esquema aplicados.
- Recomendaciones que nunca se aplican silenciosamente.

La aplicación anfitriona presenta el resultado y recoge la decisión del escritor. El motor no modifica el manuscrito por iniciativa propia ni convierte una propuesta en un cambio editorial.

## 3. Estado de implementación: lo comprobado y lo que falta

Esta tabla es una orientación inicial basada en la inspección de los archivos mencionados. No sustituye la revisión del código y los tests de cada módulo antes de ampliar una capacidad.

| Área | Estado inicial comprobado | Lo que no debe darse por terminado |
|---|---|---|
| Runtime TypeScript/JavaScript | Implementación oficial en `typescript/`. | No ampliar los prototipos históricos Rust. |
| API y núcleo de sesión | Existen `HostEngineApi`, `LiteraryEngine` y contratos. | Coordinación universal por solicitud, con despacho de una sola operación, por verificar. |
| Lectura TXT/Markdown | `readNarrativeBookFile` admite UTF-8, UTF-16LE/BE con BOM y Windows-1252 declarado; consume `stream()` por bloques si está disponible y aplica un máximo de 20 MB. | No equivale a EPUB, PDF, DOCX ni OCR. La lectura por `arrayBuffer()` solo puede comprobar el tamaño después de que el anfitrión haya materializado el búfer. |
| Lectura EPUB | Primera implementación real mediante ZIP/OPF: valida `mimetype`, lee `container.xml`, manifest y spine; reconstruye capítulos y bloques XHTML en orden lineal, conserva IDs de bloques, offsets de markup y saltos de página. Preserva `<br>` como salto de línea. El importador unificado conecta EPUB al ingestor narrativo común. | No admite ZIP64, cifrado ni métodos distintos de STORE/DEFLATE; XML/XHTML se procesa con un lector conservador propio, sin DTD externas. No reconstruye CSS/paginación visual, notas complejas, MathML, audio/video ni texto dentro de imágenes. Las referencias a XHTML son a nivel de bloque, no un mapeo carácter a carácter. |
| Ingesta estructural | Existe `ingestNarrativeBookText`: capítulos explícitos, párrafos, señales, offsets, candidatos y auditoría. | No equivale a reconstrucción de maquetación ni comprensión completa del libro. |
| Extracción narrativa | Existen extractores de entidades, observaciones, ideas candidatas, estados, objetos, localizaciones, acciones y referencias temporales. | Cobertura semántica, resolución general de referencias y extracción completa siguen pendientes. |
| Evidencias | Existen rangos UTF-16, documento, revisión y extractos; algunas familias diferencian evidencia obsoleta. | No todas las salidas de todos los dominios tienen necesariamente procedencia uniforme; verificar cada contrato. |
| Análisis literario | Existe un módulo amplio de análisis descriptivo. | No equivale a juicio estético general ni comprensión literaria plena. |
| Personajes y relaciones | Existen entidades, relaciones, afirmaciones, estados y trayectorias parciales. | Desambiguación integral de identidad, correferencia y conocimiento de personajes. |
| Cronología | Existen referencias temporales explícitas, acontecimientos y análisis parciales. | Resolución fiable de anclas relativas, intervalos y cronología global completa. |
| Continuidad | Existen comparaciones de afirmaciones y contradicciones explícitas limitadas. | Resolución semántica general entre versiones y contradicciones implícitas. |
| Persistencia | MLDB lógica 0.4.1 y adaptadores documentados en README. | Validaciones reales de backup/restauración e interoperabilidad externa indicadas en documentación. |
| Corrección lingüística | Existe una primera capa determinista en `proofreading.ts`. | No es todavía un motor lingüístico completo multilingüe. |
| DOCX | Lector WordprocessingML inicial: cuerpo, párrafos, estilos de encabezado, tablas con coordenadas de fila/celda, pestañas/saltos, saltos de página y descripciones accesibles de imagen. Sigue relaciones OPC para documento, estilos y metadatos y conserva referencias a XML de origen. Ya está conectado al ingestor común. | No incorpora aún notas al pie/finales, encabezados/pies, comentarios, imágenes binarias ni texto alternativo completo de dibujos complejos; declara partes auxiliares omitidas. No realiza layout visual ni calcula paginación real. La extracción XML propia es conservadora. |
| PDF digital | Lector inicial de PDF con capa de texto: objetos indirectos y ObjStm con límites, árbol de páginas, Contents directos/indirectos/arrays, streams Flate/ASCIIHex/ASCII85/RunLength, fuentes ToUnicode, operadores de texto, líneas y coordenadas aproximadas. Recupera texto de Form XObjects cuando es legible. Recupera notas, anotaciones y campos AcroForm como auxiliaryContent separado, con referencias propias; no los mezcla en el texto que recibe el ingestor narrativo. Conserva destinos de enlaces internos, URI externas inertes y destinos no resueltos como navigationReferences. | El orden es geométrico aproximado; columnas se detectan y advierten, no se reconstruyen con fiabilidad. No realiza OCR ni extrae imágenes/gráficos. Los formularios y anotaciones se recuperan solo parcialmente; no se resuelve toda la apariencia AcroForm, clipping, jerarquía o relación visual. Los enlaces no se abren ni ejecutan. No admite todos los filtros/fuentes/codificaciones. Las métricas son estimadas y el cifrado se rechaza. |
| OCR y reconstrucción | No se ha confirmado aquí un adaptador de OCR y reconstrucción operativo. | Deben tratarse como pendientes hasta implementar y probar el flujo completo. |
| Traducción, creatividad, retos, cartografía y visual | Son motores objetivo de esta arquitectura. | No declararlos implementados sin módulos, contratos y pruebas específicos. |

**Regla de estado:** «existe un módulo» no significa «el dominio está terminado». Se informará como implementado solo el comportamiento que esté respaldado por código y pruebas; la cobertura de pruebas y la ejecución confirmada de esas pruebas son estados distintos.

## 4. Principios técnicos obligatorios

1. **Implementación propia:** el runtime de producto se desarrolla en TypeScript/JavaScript. No incorporar servicios remotos ni motores lingüísticos especializados de terceros en tiempo de ejecución.
2. **Localidad y privacidad:** manuscritos y conocimiento permanecen localmente, aislados por proyecto y escritor.
3. **Identidad del anfitrión:** el motor no inventa projectId, escritor, título ni permisos.
4. **Ejecución bajo solicitud:** ejecutar solo la operación pedida; la ingesta inicial del libro es la excepción de preparación. Las dependencias internas indispensables de esa operación sí pueden ejecutarse.
5. **Sin modificaciones autónomas:** nunca reescribir ni alterar el manuscrito por iniciativa propia.
6. **Evidencia primero:** toda afirmación extraída debe ser navegable hasta su fuente cuando el formato lo permita. Conservar tanto offsets como página/bloque/coordenadas cuando proceda.
7. **Epistemología explícita:** separar hechos, candidatos, hipótesis, desconocidos, obsoletos y resultados truncados.
8. **Sin invenciones:** no atribuir agentes, hablantes, causalidad, cronología, relaciones ni identidades sin respaldo suficiente.
9. **Determinismo y reproducibilidad:** una misma entrada y versión debe producir resultados equivalentes, salvo campos temporales explícitamente documentados.
10. **Presupuestos y escalabilidad:** todo límite de texto, catálogo, memoria, tiempo y muestras debe ser explícito y reportar omisiones.
11. **Aislamiento y concurrencia:** preservar CAS, transacciones, procedencia y límites del proyecto; no perder decisiones concurrentes del escritor.
12. **Pruebas de regresión:** cada capacidad nueva debe cubrir casos positivos, negativos, ambiguos, Unicode, offsets, evidencia obsoleta, límites y aislamiento relevantes.
13. **No duplicar motores:** antes de crear un módulo, buscar las capacidades existentes y ampliar el contrato responsable.
14. **Documentación viva:** actualizar este documento y la documentación del dominio cada vez que cambien contratos, capacidades, límites o garantías.

## 5. Método obligatorio para continuar el desarrollo

Cada tanda debe seguir este procedimiento:

1. Leer este documento, el README del motor y el documento de estado del dominio que se va a tocar.
2. Inspeccionar la implementación real, sus consumidores, los contratos, persistencia y tests. No basarse solamente en nombres de archivos ni en conversaciones anteriores.
3. Identificar la laguna funcional precisa y sus dependencias. Priorizar la obtención de información del libro y la calidad de sus evidencias.
4. Implementar una mejora funcional real en `typescript/src/` o en los adaptadores de runtime correspondientes. Evitar cambios de interfaz.
5. Añadir pruebas automatizadas en `typescript/tests/` o `typescript/test/`, junto a la implementación.
6. Ejecutar o comprobar `npm run typecheck`, `npm run build`, `npm test` y las verificaciones específicas que correspondan. Si no hay ejecución verificable, dejarlo expresamente pendiente.
7. Actualizar documentación del dominio y este registro rector cuando corresponda.
8. Publicar cambios en la rama de desarrollo acordada, sin sobrescribir modificaciones concurrentes.
9. Registrar commit, archivos modificados, cobertura de tests y estado real de validación.
10. Elegir la siguiente laguna técnica y continuar sin pedir al usuario que vuelva a explicar esta arquitectura.

No declarar una tanda completa porque se hayan creado archivos o interfaces. Una capacidad queda integrada cuando sus datos de entrada, procesamiento, salida, evidencia, límites, pruebas y conexión con el resto del motor son coherentes.

## 6. Prioridades de desarrollo

Orden de trabajo de referencia; se puede paralelizar cuando las dependencias lo permitan:

**P0 — Obtención fiable del libro**
- Matriz de formatos y adaptadores de lectura reales.
- Decodificación robusta, límites, errores y detección de texto incompleto.
- EPUB, PDF digital, PDF escaneado/OCR, imágenes y DOCX.
- Reconstrucción de páginas, bloques, columnas, encabezados, notas y orden de lectura.
- Segmentación y evidencia con offsets y coordenadas de origen.
- Fixtures reales y sintéticos para errores de lectura y reconstrucción.

**P1 — Extracción profunda y verificable**
- Extracción lingüística por oración y contexto.
- Identificación y desambiguación de entidades, alias, pronombres y referencias descriptivas.
- Acciones, participantes, estados, objetos, lugares, acontecimientos, conocimiento y relaciones.
- Auditorías de cobertura por dominio con huecos recuperables.
- Manejo coherente de negación, modalidad, discurso citado, condicionalidad y atribución.

**P2 — Conocimiento común y sincronización**
- Resolver identidades entre capítulos y documentos.
- Historial de afirmaciones con evidencia activa/obsoleta.
- Relaciones y referencias temporales con procedencia y certeza.
- Integridad del grafo y sincronización sin pérdida de decisiones.

**P3 — Motores especializados**
- Profundizar literario, narrativo, personajes, cronología, continuidad y editorial.
- Crear después traducción, creatividad, cartografía, visual y el dominio de retos según especificación.
- Compartir servicios y contratos sin acoplar lógicas de dominio.

**P4 — Coordinación y resultados**
- Formalizar el despacho de solicitudes con una operación por invocación.
- Contratos de resultado uniformes.
- Informes y exportaciones estructurados para que el anfitrión los presente.

Estos niveles no autorizan a saltarse P0: el rendimiento del resto del sistema depende de la fidelidad de la lectura y la extracción.

## 7. Mapa de archivos de referencia

Puntos de entrada inspeccionados para orientar futuras tandas; deben volver a leerse antes de hacer cambios:

- `typescript/src/index.ts`: exportaciones públicas del runtime.
- `typescript/src/host-api.ts`: fachada de capacidades del anfitrión.
- `typescript/src/engine.ts`: núcleo de sesión y cambios del documento.
- `typescript/src/narrative-book-ingestion.ts`: ingesta estructural de texto ya decodificado y lectura TXT/Markdown, con decodificación de UTF-8/UTF-16/Windows-1252 y streaming acotado.
- `typescript/src/narrative-zip-container.ts`: lector ZIP sin extracción a disco, con rutas seguras, presupuestos de expansión, validación de cabeceras y CRC-32.
- `typescript/src/narrative-epub-ingestion.ts`: lectura EPUB por container, paquete OPF, manifest y spine, con referencias de bloque al XHTML fuente y offsets de saltos de página.
- `typescript/src/narrative-docx-ingestion.ts`: lector WordprocessingML con relaciones OPC, estilos, cuerpo, tablas, page-breaks y referencias al XML de documento.
- `typescript/src/narrative-pdf-ingestion.ts`: lector PDF digital propio con objetos, streams, páginas, ToUnicode, texto de página, formularios XObject y contenido auxiliar de anotaciones/campos, con referencias que distinguen page-content, form-xobject y annotation.
- `typescript/src/narrative-book-file-ingestion.ts`: despacho de importación TXT/Markdown/EPUB hacia la ingesta estructural común.
- `typescript/src/narrative-text-segmentation.ts`: segmentación compartida que conserva líneas ajustadas dentro del mismo párrafo y separa por puntuación o salto de párrafo.
- `typescript/src/narrative-knowledge.ts`: contratos y operaciones de conocimiento narrativo.
- `typescript/src/narrative-*-discovery.ts`: extractores especializados y generadores de candidatos; inspeccionar el módulo concreto antes de ampliar.
- `typescript/src/narrative-extraction-audit.ts` y `narrative-domain-extraction-audit.ts`: auditorías de cobertura.
- `typescript/src/literary-analysis.ts`: análisis literario descriptivo.
- `typescript/src/narrative-knowledge-graph.ts`, `narrative-consistency.ts` y `narrative-history.ts`: grafo, consistencia e historial.
- `typescript/src/proofreading.ts`: primera capa de corrección determinista.
- `MLDB/` y `typescript/src/persistence/`: contratos y persistencia.
- `docs/analysis/ESTADO_ANALISIS_LITERARIO_E_INTELIGENCIA_NARRATIVA.md`: detalle de avances, pruebas y límites del análisis literario/narrativo.

## 8. Instrucción permanente para las siguientes sesiones

Al continuar este proyecto, tomar este archivo como especificación rectora y el código actual de `typescript/` como única fuente de verdad sobre lo que está implementado.

El usuario no necesita repetir el diagrama, el alcance ni las reglas. Continuar directamente con desarrollo real del motor, priorizando lectura y obtención rigurosa de datos, sin construir interfaz y sin presentar componentes conceptuales como si ya existieran.


## 9. Registro de avance de obtención y preparación del libro

**Fecha:** 29 de noviembre de 2026. La tanda se concentra en el adaptador real TXT/Markdown y la fidelidad de la estructura extraída.

### Lectura de bytes y decodificación

- `readNarrativeBookFile` acepta exclusivamente extensiones TXT y Markdown, y valida el MIME permitido; no interpreta aún contenedores EPUB/PDF/DOCX ni imágenes.
- Reconoce UTF-8, UTF-16LE y UTF-16BE a través de BOM. Admite Windows-1252 cuando el MIME declara su charset.
- Rechaza secuencias inválidas con decodificación fatal, marcas BOM incompatibles con el charset, bytes/caracteres nulos y charsets no admitidos.
- Usa `File.stream()` / `ReadableStream` por bloques cuando está disponible, aplica el límite de 20 MB durante la lectura y cancela el flujo si lo supera. Si el anfitrión solo proporciona `arrayBuffer()`, el límite puede comprobarse antes solo con el tamaño declarado y después de materializar el búfer.

### Reconstrucción de párrafos y coste de ingesta

- Los párrafos conservan exactamente los saltos de línea originales del fragmento fuente; no convierten CRLF en LF dentro de `paragraph.text`.
- La asignación de líneas a capítulos utiliza un cursor monótono. Evita volver a filtrar la lista completa de líneas para cada capítulo, reduciendo esa fase de O(capítulos × líneas) a O(líneas + capítulos), además de la materialización de cada segmento.
- La salida `coverage.omittedParagraphs` informa cuántos párrafos se omitieron por superar el límite de catálogo; la señal `truncated` se basa en omisiones reales, no solo en alcanzar exactamente el máximo.

### Segmentación común para auditoría

- Un salto de línea simple se considera un ajuste tipográfico dentro del mismo párrafo y no fuerza el corte de una oración.
- Los saltos de párrafo (dos o más separadores consecutivos, con espacios horizontales opcionales) sí separan segmentos.
- La puntuación cierra oraciones conservando abreviaturas, iniciales, decimales, elipsis y cierres tipográficos según las reglas documentadas en el módulo.
- Las auditorías global y por dominio comparten el mismo segmentador, por lo que sus conteos no divergen por utilizar reglas de división distintas.

### Pruebas añadidas en el repositorio

- UTF-16LE/BE con BOM y decodificación posterior de capítulos/señales.
- Windows-1252 declarado en MIME.
- Lectura desde un flujo fragmentado sin invocar `arrayBuffer()`.
- Rechazo del tamaño declarado por encima del límite antes de abrir el flujo.
- Fidelidad exacta de los rangos/texto de párrafos en CRLF.
- Continuidad de oraciones a través de saltos tipográficos y conteos coincidentes de auditoría global y por dominio.

**Estado de validación:** código y pruebas añadidos; no se dispone de un resultado de ejecución local ni de un estado CI asociado confirmado para esta tanda. Ejecutar `npm run typecheck`, `npm run build` y `npm test` en el repositorio antes de tratarla como validada.

**Límites que siguen abiertos:** EPUB, PDF digital, PDF escaneado, OCR, DOCX, reconstrucción de columnas/páginas/notas y evidencia geométrica aún no están implementados por esta tanda.



## 10. Tanda: lector EPUB y despacho unificado de archivos de libro

**Fecha:** 29 de noviembre de 2026  
**Módulos:** `narrative-zip-container.ts`, `narrative-epub-ingestion.ts`, `narrative-book-file-ingestion.ts`  
**Pruebas:** `narrative-epub-ingestion.test.mjs`, `narrative-book-file-ingestion.test.mjs`

### Contenedor ZIP reutilizable

Se incorpora un lector ZIP que opera en memoria, no extrae rutas al sistema de archivos y comprueba:

- Directorio central, fin de archivo, número de entradas, offsets, cabeceras locales y nombres normalizados.
- Rutas absolutas, segmentos ascendentes, separadores inválidos y entradas duplicadas.
- ZIP multidisco, ZIP64 y cifrado como formatos no admitidos explícitamente.
- Métodos STORE (0) y DEFLATE (8); método desconocido se rechaza.
- Presupuesto de 20.000 entradas, 120 MB descomprimidos totales, 30 MB por entrada y relación de expansión máxima 250:1.
- Descompresión DEFLATE mediante `DecompressionStream("deflate-raw")`, con límite durante la lectura de salida, verificación de longitud declarada y CRC-32.
- Orden físico de las entradas por offset local, separado del orden del directorio central. Esto permite comprobar que `mimetype` es el primer archivo físico en EPUB.

No se extraen archivos ni se siguen enlaces del sistema de archivos. El soporte ZIP64 y contenedores multipartes queda pendiente.

### Lector EPUB

`readNarrativeEpubFile` realiza el siguiente flujo:

1. Valida extensión, MIME y tamaño comprimido de entrada.
2. Verifica que `mimetype` sea la primera entrada física, sin compresión, y que su contenido sea `application/epub+zip`.
3. Lee `META-INF/container.xml`, selecciona un rootfile OPF de tipo `application/oebps-package+xml` cuando hay varias rendiciones y resuelve sus rutas desde la raíz del ZIP.
4. Lee metadata, manifest y spine. El orden de capítulos proviene exclusivamente del spine; los elementos `linear="no"` se cuentan como omitidos y no se mezclan en la secuencia principal.
5. Lee recursos XHTML/HTML del spine y reconstruye títulos, párrafos, encabezados, listas, citas, tablas, bloques estructurales y texto alternativo de imágenes. Excluye head, style, script, nav, SVG y plantillas.
6. Conserva el texto lineal concatenado, capítulos, IDs de elementos, tipo de bloque y rangos UTF-16 en el texto de salida. Cada bloque tiene `archivePath`, índice del spine y offsets UTF-16 del marcado XHTML original.
7. Reconoce marcadores de salto de página EPUB (`epub:type="pagebreak"` o `role="doc-pagebreak"`) y los vincula al offset del siguiente bloque en el texto lineal reconstruido.

Límites explícitos: máximo 2.000 referencias del spine, 250.000 bloques, 100.000 saltos de página y 100 millones de unidades UTF-16 en el texto lineal. Cada entrada ZIP continúa sujeta a los presupuestos del lector común.

Las referencias XHTML son a nivel de bloque. No constituyen una correspondencia carácter a carácter entre el texto normalizado y el marcado original, ni una reconstrucción de la paginación CSS del lector EPUB. La página solo se registra cuando existe un marcador explícito en el documento.

### Importación unificada

`ingestNarrativeBookFile` acepta una solicitud con proyecto, documento, revisión y archivo autorizado por el anfitrión. Despacha por extensión a TXT/Markdown o EPUB, y pasa el texto reconstruido al mismo `ingestNarrativeBookText`. Devuelve el resultado común de ingesta junto con el origen, metadatos, referencias de bloque y saltos de página. No ejecuta motores literarios adicionales ni cambia el canon.

### Pruebas incorporadas

- ZIP con directorio central en orden distinto al orden físico, comprobando que se preserve el orden de archivo.
- Validación CRC-32 y rechazo de contenido alterado.
- EPUB con rootfile entre varias rendiciones, metadata, dos capítulos lineales y un elemento no lineal.
- Reconstrucción de texto XHTML, exclusión de script/style/nav, texto alternativo de imagen y títulos de capítulo.
- Mapeo de referencias de bloque y marcadores de página al texto lineal.
- Rechazo de referencias ascendentes y rutas ZIP maliciosas.
- Despacho de TXT y EPUB hacia el ingestor común y validación de la solicitud.

### Estado de validación

Los módulos y tests están publicados en `main`. No se ha obtenido una ejecución confirmada de `npm run typecheck`, `npm run build` o `npm test` asociada a esta tanda; no afirmar que la suite pasó hasta ejecutarla en CI o en un checkout local del repositorio.

### P0 que continúa pendiente

- DOCX con estructura real del paquete WordprocessingML, párrafos, estilos, tablas, notas y referencias de origen.
- PDF digital con orden de lectura, bloques, columnas, saltos de página y coordenadas.
- PDF escaneado e imágenes con OCR propio y reconstrucción espacial.
- Mejorar el mapeo de evidencias para formatos paginados y la recuperación de contenido no textual.



## 11. Tanda: lector DOCX WordprocessingML

**Fecha:** 29 de noviembre de 2026  
**Módulo:** `typescript/src/narrative-docx-ingestion.ts`  
**Pruebas:** `typescript/tests/narrative-docx-ingestion.test.mjs`

Se añade un adaptador DOCX sobre el mismo lector ZIP local que utiliza EPUB. El lector examina relaciones OPC para localizar el documento principal, estilos y metadatos; no presupone que la primera ruta dentro del archivo ZIP sea el documento principal.

### Datos incorporados

- Párrafos del cuerpo principal, respetando el orden de WordprocessingML.
- Estilos de párrafo, nombres e indicadores de nivel de encabezado derivados de `outlineLvl`, nombre del estilo o identificadores Heading/Title.
- Tabuladores y saltos de línea explícitos dentro del párrafo.
- Tablas con índice de tabla, fila y celda. Las tablas anidadas se recorren con una pila de contexto, sin sobrescribir la celda de la tabla exterior.
- Saltos de página explícitos, saltos de página renderizados y propiedad pageBreakBefore, con offsets del texto reconstruido y posiciones del XML fuente.
- Descripciones accesibles de dibujo cuando se declara `docPr descr/title`.
- Título e idioma cuando están presentes en propiedades principales.

### Evidencia y límites

Cada párrafo recuperado conserva el nombre del XML de origen, offsets UTF-16 dentro del XML, estilo y posición en el texto lineal. Los offsets que expone el importador común se ajustan mediante `baseOffset` para referir al documento completo.

El lector no incorpora todavía contenido de footnotes/endnotes, headers/footers o comments. Informa la presencia de esas partes auxiliares para que el consumidor no interprete la lectura del cuerpo como libro íntegro. No incorpora imágenes binarias, gráficos SmartArt, cuadros de texto complejos, notas, numeración renderizada de listas ni paginación visual. Tampoco resuelve todavía todos los estilos heredados ni todos los elementos de campos.

El parser XML es local, no resuelve entidades externas ni carga DTD. Está limitado a la estructura y los elementos WordprocessingML que implementa explícitamente; los casos complejos deben producir limitaciones visibles, no afirmaciones de lectura completa.

### Pruebas añadidas

- DOCX mínimo construido como paquete OPC con relaciones al documento y estilos almacenados en ruta no predeterminada.
- Títulos, párrafos, tabuladores, tablas, coordenadas de celda y texto con cambios eliminados.
- Saltos de página antes del párrafo, renderizados y explícitos; offsets y referencias al XML.
- Detección de partes auxiliares omitidas y descripción accesible de imagen.
- Destino de relación principal absoluto desde la raíz del paquete.
- Rechazo de ZIP que no sea DOCX.
- Integración con el ingestor común y desplazamiento de referencias con `baseOffset`.

### Validación

La implementación y los tests están publicados. No se ha obtenido ejecución confirmada de `npm run typecheck`, `npm run build` o `npm test`; no se deben presentar como superados hasta que CI ejecute los comandos.


## 12. Tanda: lector inicial de PDF digital con capa de texto

**Fecha:** 29 de noviembre de 2026  
**Módulo:** typescript/src/narrative-pdf-ingestion.ts  
**Pruebas:** typescript/tests/narrative-pdf-ingestion.test.mjs  
**Integración:** typescript/src/narrative-book-file-ingestion.ts

Se incorpora una implementación propia, local y conservadora para PDF digital. No utiliza PDF.js, Poppler ni servicios remotos. El lector consume bytes PDF y construye texto lineal con información de página y geometría aproximada.

### Estructura del PDF

- Lee objetos indirectos y diccionarios, arrays, nombres, referencias, cadenas literales y hexadecimales.
- Recorre el árbol Catalog/Pages/Kids para respetar el orden de páginas; conserva un fallback por orden de objeto si el árbol principal no está disponible.
- Incorpora objetos comprimidos en ObjStm, detecta índices internos duplicados y limita objetos/páginas.
- Resuelve referencias indirectas, longitudes de streams directas o referenciadas, y detecta cifrado en trailer o diccionarios antes de procesar contenido comprimido.
- Admite streams sin filtro, FlateDecode con predictores TIFF/PNG de 8 bits, ASCIIHexDecode, ASCII85Decode y RunLengthDecode. Otros filtros se notifican como stream no admitido.
- Aplica límite por stream y presupuesto global acumulado de bytes descomprimidos.

### Texto, fuentes y geometría

- Extrae operadores comunes de texto: BT, ET, Tf, Tm, Td, TD, T*, TL, Tc, Tw, Tz, Tj, TJ, comillas de avance de línea y transformaciones gráficas q, Q, cm.
- Lee mapas CMap ToUnicode con bfchar y bfrange para recuperar glifos Unicode en fuentes simples y Type0.
- Para WinAnsiEncoding y MacRomanEncoding aplica decodificación declarada; no interpreta silenciosamente StandardEncoding o fuentes compuestas sin ToUnicode como Windows-1252. Los glifos sin mapeo se marcan con sustitución y generan advertencia.
- Agrupa fragmentos por línea y aproxima orden mediante línea vertical y coordenada horizontal. Detecta posibles columnas y secuencias RTL/verticales como advertencias de lectura geométrica aproximada.
- Devuelve páginas, tamaño de caja visible, rotación, líneas, offsets del texto y referencias por fragmento con objeto de contenido, coordenadas X/Y, anchura/altura estimadas, tamaño de fuente y número de línea.
- Lee título desde el objeto de información e idioma desde /Lang del catálogo cuando existen.
- Omite imágenes y gráficos; los datos binarios de imágenes inline se saltan para mantener sincronizados los operadores posteriores.
- Sigue invocaciones Do de Form XObjects hasta una profundidad acotada, combina matrices de transformación y recupera texto del formulario cuando es legible. La posición del formulario se aproxima; el recorte, los recursos heredados y la geometría exacta requieren revisión.
- Recupera Contents de anotaciones (por ejemplo, notas de texto) y valores de widgets/campos AcroForm cuando son cadenas accesibles. Estos fragmentos se incluyen como contenido auxiliar, se marcan como parciales y se distinguen de la capa impresa.
- Cada referencia expone sourceKind: page-content, form-xobject o annotation, además del objeto indirecto, página, posición aproximada y rango del texto lineal.
- Resuelve /Contents como stream directo, referencia a stream o referencia a array de referencias a streams; verifica generación de referencias indirectas y evita usar objetos con generación incompatible.
- Conserva límites globales explícitos para streams descomprimidos, operadores de contenido y fragmentos de texto. La agrupación geométrica de líneas se ha optimizado para evitar recorrer todas las líneas anteriores en cada fragmento.

### Límites importantes

Esta primera versión trabaja sobre la capa de texto digital. No realiza OCR. Si el documento no contiene texto digital legible, devuelve un error explícito que identifica la necesidad de OCR. No reconstruye con certeza columnas, tablas ni el orden de lectura accesible. Los Form XObjects, anotaciones y campos se recuperan solo en la medida en que el texto y los recursos sean accesibles; no equivale a reconstruir su apariencia visual, interacciones, recorte, jerarquía completa de campos o posición final. No extrae texto de imágenes ni gráficos. No resuelve todas las codificaciones de fuentes, filtros, espacios de color ni rotaciones complejas de glifos; lo no admitido debe quedar visible en advertencias.

Las coordenadas se derivan de matrices de texto/gráficas pero el ancho de fragmento y la altura son estimados, no cajas tipográficas exactas. El documento puede contener una capa de texto desordenada incluso cuando el PDF la expone correctamente; las salidas son evidencia recuperada, no garantía de lectura semántica perfecta.

### Pruebas incorporadas

- Lectura de página digital con fuentes WinAnsi y dos líneas con coordenadas.
- CMap ToUnicode en stream FlateDecode y fuente Type0 con glifos Unicode.
- Texto auxiliar de anotaciones y valores de campos, con procedencia annotation diferenciada.
- Texto de Form XObjects con matrices de transformación y procedencia form-xobject.
- Resolución de /Contents como referencia indirecta a array de streams e imágenes inline omitidas sin desincronizar el texto posterior.
- Catálogo y árbol de páginas recuperados desde ObjStm.
- Rechazo de índices duplicados en cabecera ObjStm.
- Rechazo de cifrado declarado en trailer.
- Rechazo explícito de PDF sin capa de texto como caso que requiere OCR.
- Integración con el importador común y ajuste de offsets con baseOffset.

### Estado de validación

Implementación, pruebas y documentación están publicadas. El repositorio ya dispone de un workflow de GitHub Actions que ejecuta instalación, Chromium, typecheck, npm test y benchmark al cambiar archivos del motor. No he obtenido todavía un resultado de ejecución CI para esta tanda; por tanto, no debe afirmarse que el typecheck o la suite hayan pasado hasta leer los estados y logs de ese workflow.


## 13. Tanda: procedencia PDF diferenciada y límites de extracción

**Fecha:** 29 de noviembre de 2026

Se refuerza el contrato de evidencia PDF para no mezclar texto impreso con contenido auxiliar. Cada referencia de texto devuelve sourceKind:

- page-content: texto recuperado de los streams de contenido de la página.
- form-xobject: texto recuperado de un Form XObject invocado por la página. Se aplica la matriz de transformación disponible y se preserva el objeto fuente; el recorte y orden relativo aún pueden requerir revisión.
- annotation: texto de anotaciones, notas o valores de widgets/campos. Se mantiene separado en auxiliaryContent y no se concatena al texto lineal del manuscrito.

Se amplía también la resolución de /Contents para aceptar streams directos, referencias indirectas a streams y referencias indirectas a arrays de streams. Las referencias verifican número y generación antes de resolver. Los object streams se validan con IDs y offsets internos no duplicados, crecientes y no solapados.

La extracción de texto tiene presupuestos globales para streams descomprimidos, operadores y fragmentos. La agrupación geométrica se optimiza con la suposición de que los fragmentos ya vienen ordenados verticalmente, reduciendo el recorrido de líneas anteriores.

Las pruebas cubren contenido de página, Form XObject, anotaciones y campos, Contents indirecto, datos de imagen inline, Unicode/ToUnicode, ObjStm y casos de rechazo.

**Límite que permanece:** las referencias de formularios y anotaciones se identifican por procedencia, pero el lector no reconstruye todavía la representación visual completa, jerarquía AcroForm, recorte, interacción de widgets ni la posición exacta de todos los elementos. El contenido auxiliar no debe fusionarse sin distinción con el texto impreso en informes posteriores.


### Separación del contenido auxiliar PDF en el importador

El contrato NarrativePdfTextSource expone:
- text y sourceReferences: texto de página y Form XObjects, es decir, la capa que se entrega a ingestNarrativeBookText.
- auxiliaryContent: bloques tipados annotation o acroform. Cada bloque contiene texto y referencias locales propias. Sus offsets comienzan en cero dentro del bloque auxiliar y no se deben interpretar como offsets del manuscrito principal.

NarrativeBookFileIngestionResult propaga auxiliaryContent para que el anfitrión o una operación especializada posterior pueda presentarlo o analizarlo por separado. El importador no incorpora estas notas al texto de ingesta narrativa ni activa por ello otro motor. La separación impide que comentarios editoriales, valores de formularios o notas marginales se conviertan en diálogo o narración de la obra.

Las pruebas verifican que una nota PDF puede ser recuperada con su evidencia auxiliar, mientras que ingestion.sourceLength y los párrafos del motor contienen exclusivamente el texto principal de la página.


## 14. Tanda: navegación PDF como metadatos inertes

El lector registra anotaciones de enlace PDF sin ejecutar acciones:

- Enlaces internos: conserva página de origen, rectángulo, objeto de anotación y página destino cuando puede resolverla.
- Destinos con nombre: conserva el nombre declarado y consulta el árbol de nombres o el diccionario legado de destinos. Solo etiqueta el destino como interno resuelto cuando obtiene una página concreta.
- Destinos no resueltos: conserva el nombre cuando existe, el rectángulo y el objeto fuente, y etiqueta el estado unresolved.
- URI externas: conserva la URI como texto, con estado external. No llama a openUrl, no hace peticiones y no activa acciones JavaScript, Launch ni GoToR.

El importador común expone la colección navigationReferences sin modificar el manuscrito. Esta información es de navegación/procedencia, no texto narrativo y no forma parte de ingestNarrativeBookText.

Se aplican límites globales a referencias de navegación. Las pruebas cubren destinos internos directos, destinos nombrados, destinos no resueltos, URI externas y propagación por el importador sin apertura de la URI.
