# Permiso del propietario — material externo, desarrollo independiente y excepción de pruebas DATA-162

**Decisión original:** `OWNER-AUTH-EXT-CORPUS-2026-12-02`  
**Política vigente:** `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`  
**Estado:** vigente como regla general reference-only, con la excepción específica DATA-162 documentada abajo.  
**Ámbito:** Motor Literario, Áreas 1, 2 y 3; los 30 idiomas prioritarios.

> **Regla general:** el material de terceros puede consultarse lícitamente como referencia para desarrollo independiente. Las únicas copias/descargas para prueba permitidas son las expresamente cubiertas por DATA-162; no se incorpora material externo al producto ni se usa para entrenar o ajustar modelos. No se usa para entrenar o ajustar modelos.

No se usa para entrenar o ajustar modelos del proyecto con material cubierto por el permiso general ni por la excepción DATA-162.

Guía operativa de DATA-30: [DATA-159 — referencias externas y desarrollo independiente](2/docs/DATA_159_EXTERNAL_MATERIALS_REFERENCE_ONLY_AND_INDEPENDENT_DEVELOPMENT.md).

Esta regla general **sustituye las autorizaciones anteriores más amplias** que pudieran interpretarse como permiso para copiar, adaptar, entrenar con, redistribuir o integrar directamente material de terceros. La excepción posterior DATA-162 prevalece únicamente para la descarga, preparación y uso privado de escritos en las pruebas DATA-30 y validación COMPRENSIÓN-30 que cumplan esa ficha. En cualquier otro caso, prevalece la regla general de este archivo.


## Excepción específica DATA-162 — corpus externo para pruebas (3 de diciembre de 2026)

El propietario concedió una autorización **posterior y específica** para buscar, descargar, preparar y utilizar escritos de dominio público verificable o con licencias que permitan las operaciones concretas, exclusivamente en pruebas técnicas de DATA-30 y en la validación posterior de COMPRENSIÓN-30 para los 30 idiomas objetivo. Se deben conservar fuente, autor, edición/revisión, licencia o evidencia de dominio público, idioma/tag exacto, atribución y trazabilidad.

Esta excepción **sí permite la descarga y preparación privadas para esas pruebas**, aunque el permiso general de referencia-only no lo permita. No permite entrenamiento/ajuste de modelos, perfiles derivados, incorporación a DATA-30 propio, runtime, producto, publicación, redistribución ni ningún uso fuera de esas pruebas/validaciones. Los textos permanecen aislados, privados, fuera de Git y de artefactos públicos. Una adquisición solo cuenta tras descarga real y observación verificable; los derechos de obra, traducción, edición y transcripción se comprueban por separado.

La ficha operativa vinculante, con controles de admisión, trazabilidad, retención y prevalencia, es [DATA-162](2/docs/DATA_162_DATA30_COMPREHENSION_TEST_CORPUS_PERMISSION_AND_GUARDS.md). Fuera de este alcance estrecho sigue vigente la regla general de referencia-only. 


## 1. Material que se puede consultar como referencia

El permiso del propietario incluye expresamente estas categorías:

- **Textos y corpus:** prosa, artículos, ejemplos, corpus generales, especializados o paralelos.
- **Diccionarios y recursos léxicos:** diccionarios monolingües y bilingües, léxicos, glosarios, terminologías y bases de vocabulario.
- **Traducciones:** ejemplos traducidos, corpus paralelos y memorias de traducción.
- **Transcripciones:** texto transcrito de audio o vídeo, cuando el acceso y la consulta estén permitidos.
- **Anotaciones y recursos lingüísticos:** etiquetas, análisis, segmentaciones, árboles, metadatos lingüísticos y documentación.
- **Modelos y pesos preentrenados:** documentación, tarjetas de modelo, arquitectura y comportamiento observable; se pueden consultar o evaluar en privado solo cuando la licencia y los términos del proveedor permitan ese acceso y esa evaluación. Esta autorización no permite copiar sus pesos al producto, ajustarlos ni entrenar con ellos.
- **Recursos derivados y perfiles lingüísticos de terceros:** perfiles estadísticos, léxicos derivados, embeddings, índices, recursos por idioma/variante y otros materiales publicados por terceros, únicamente como referencia lícita.

No hace falta volver a pedir al propietario una autorización general para consultar estas categorías como referencia lícita. Eso no elimina la obligación de respetar los derechos del autor, la licencia de la fuente ni las condiciones del proveedor.

## 2. Finalidad permitida: desarrollar nuestro propio trabajo

El material externo se utiliza para comprender el problema y construir una implementación independiente. Está permitido:

1. Consultar y estudiar una fuente a la que se tenga acceso legítimo.
2. Observar características generales del idioma: reglas, patrones gramaticales, ortografía, morfología, orden, segmentación, usos y fenómenos lingüísticos.
3. Comparar explicaciones y enfoques de distintas fuentes para entender diferencias entre idiomas y variantes.
4. Registrar notas de investigación breves, referencias bibliográficas, licencias, versiones y conclusiones propias sin copiar pasajes protegidos.
5. Diseñar y escribir desde cero nuestro código, algoritmos, reglas, pruebas, ejemplos, diccionarios de trabajo, estructuras, perfiles y componentes.
6. Evaluar nuestros componentes originales contra criterios y fenómenos conocidos, sin convertir el contenido protegido de referencia en datos de entrenamiento o en contenido del producto.

El resultado debe ser **desarrollo propio e independiente**: código propio, reglas implementadas por nosotros y contenido original redactado desde cero. Se pueden estudiar hechos, ideas, métodos y patrones lingüísticos generales cuando no se copie expresión protegida ni se extraigan partes sustanciales de una base de datos.

## 3. Lo que esta autorización NO permite

Salvo que exista una autorización adicional, específica y documentada del titular de los derechos —y revisión de compatibilidad legal—, queda prohibido:

- Copiar o reproducir obras, páginas, corpus, entradas de diccionario, traducciones, transcripciones o anotaciones de terceros.
- Descargar o conservar corpus completos o colecciones protegidas solo porque estén públicamente accesibles. La descarga y la copia local también pueden constituir actos sujetos a derechos o términos.
- Traducir, adaptar, parafrasear o transformar material protegido para producir una versión sustitutiva. Una traducción, paráfrasis, embedding, vectorización o conversión de formato no elimina por sí sola los derechos de la fuente.
- Extraer o reconstruir una parte sustancial de una obra, diccionario, corpus o base de datos.
- Usar material de terceros para entrenar o ajustar modelos, perfiles estadísticos o parámetros del proyecto. Tampoco se permite usarlo para crear conjuntos de entrenamiento, validación o evaluación del producto.
- Incorporar textos, corpus, diccionarios, traducciones, transcripciones, anotaciones, pesos, checkpoints, embeddings, índices, perfiles o recursos derivados de terceros en el producto, sus paquetes, repositorios, datasets, bibliotecas internas de producción o contenido entregado a usuarios.
- Publicar, compartir, redistribuir, re-alojar o entregar material de referencia a otros usuarios.
- Presentar material externo como escrito, creado, recopilado o propiedad original del proyecto.
- Usar un modelo/peso preentrenado de terceros como dependencia del runtime o servicio de producción, o incluirlo en la distribución del producto.

**Importante:** que un recurso sea gratuito, CC0, de dominio público o descargable no amplía por sí solo el permiso interno del proyecto. CC0 y dominio público se pueden consultar como referencia; cualquier uso más amplio (copia local persistente, entrenamiento, modificación, publicación o integración) requiere autorización específica documentada para ese recurso y esa operación.

## 4. Respeto de derechos de autor, licencias y acceso

La autorización del propietario regula lo que puede hacer el equipo dentro del proyecto; **no sustituye el permiso del titular de derechos ni crea una excepción legal**.

Antes de consultar o utilizar una fuente:

- Comprobar la autoría, el origen, la licencia y los términos de acceso disponibles.
- Consultar solo contenido al que se tenga acceso legítimo; respetar paywalls, autenticación, límites de API, términos de servicio y restricciones de uso.
- No eludir controles técnicos, restricciones de descarga o medidas de protección.
- Distinguir el derecho a leer/consultar del derecho a descargar, almacenar, copiar, transformar, entrenar o redistribuir.
- Si los términos son desconocidos, contradictorios o no permiten concluir que la consulta prevista es lícita, no adquirir la copia ni procesar el material; registrar la fuente como pendiente y continuar con otra fuente válida.
- No recopilar datos personales, identificadores de hablantes ni datos sensibles innecesarios. En transcripciones, considerar por separado los derechos sobre la obra, la grabación y la transcripción, además de privacidad y consentimiento.
- En modelos, revisar por separado la licencia de los pesos, el model card, la política de uso y los términos del proveedor/API. No asumir que "open weights" significa libre de restricciones.

Esta política no es dictamen jurídico. Cuando una fuente plantea una duda material sobre derechos, se bloquea esa operación concreta hasta contar con una base legal o permiso verificable.

## 5. Desarrollo independiente y recursos propios

Los recursos que creemos deben tener procedencia propia y no reproducir material protegido:

- Redactar ejemplos y textos nuevos; no traducir frases de referencia ni hacer paráfrasis cercanas.
- Diseñar algoritmos, tokenizadores, segmentadores y analizadores a partir de especificaciones y observaciones generales, no copiando implementaciones de terceros.
- Crear diccionarios propios con definiciones y ejemplos originales. No copiar entradas, selección, orden, explicaciones o estructura protegida de otros diccionarios.
- Crear perfiles y métricas propios desde datos originalmente creados por el proyecto o desde observaciones generales no protegibles; no generar perfiles a partir de corpus protegidos bajo esta autorización.
- Si un recurso derivado procede de material de terceros y conserva expresión protegida, estructura sustancial o permite reconstruir la fuente, sigue tratándose como material de terceros y no se integra.
- Mantener revisión de similitud, trazabilidad y notas de diseño para demostrar el desarrollo independiente.

Un recurso no se vuelve propio por normalizarlo, resumirlo, vectorizarlo, traducirlo, cambiarle el formato o generar un hash.

## 6. Aplicación a las tres áreas

| Área | Uso de referencia permitido | Resultado que debe desarrollar el proyecto |
|---|---|---|
| **1 — RUNTIME-30** | Consultar gramáticas, diccionarios, documentación y ejemplos lícitamente accesibles para entender cada idioma. | Runtime, reglas, segmentadores, tokenizadores, perfiles y pruebas desarrollados independientemente. No copiar bibliotecas, léxicos o pesos de terceros. |
| **2 — DATA-30** | Estudiar fuentes y catálogos para definir requisitos, formatos, cobertura y criterios de calidad. | Corpus original redactado/creado por el proyecto, con procedencia propia. No importar corpus protegidos como dataset del producto. |
| **3 — COMPRENSIÓN-30** | Estudiar descripciones lingüísticas, narrativas y ejemplos para comprender fenómenos generales. | Analizadores, estructuras de conocimiento, relaciones, continuidad y ejemplos originales desarrollados por nosotros. |

## 7. Registro, almacenamiento y auditoría

Cuando se consulte una fuente para el desarrollo, conservar una ficha de referencia mínima: proveedor/autor, título, URL, fecha de consulta, idioma/variante, licencia o términos observados, finalidad de consulta y notas propias. No copiar el texto de la fuente en la ficha.

- Mantener las notas y referencias separadas del corpus original del proyecto.
- No guardar corpus completos, archivos de diccionario, transcripciones, pesos ni paquetes de terceros en Git.
- No almacenar más contenido del necesario para documentar la referencia.
- No convertir un catálogo de disponibilidad en una afirmación de adquisición o cobertura.
- Distinguir recursos propios, material sintético, material externo consultado y resultados de pruebas.
- Las auditorías pueden registrar métricas agregadas y hashes de recursos propios; no conservar fragmentos protegidos como "evidencia" salvo que exista permiso específico.

## 8. Estado de los antiguos pipelines de corpus

Los siguientes pipelines se mantienen en el repositorio como código histórico o herramientas que requieren revisión, pero **no están autorizados para adquirir material de terceros para entrenamiento ni para producto bajo la regla vigente**:

- Tatoeba: adquisición masiva, preparación de corpus privado y entrenamiento de perfiles externos.
- Common Voice: descarga autenticada, importación de transcripciones y extracción de paquetes para entrenamiento.
- Entrenamiento de perfiles n-grama a partir de corpus externos.
- Cualquier pipeline de Área 2 o Área 3 que convierta material externo en corpus de trabajo, muestras de entrenamiento, perfiles o datasets del producto.

Los ejecutores deben bloquearse por defecto. La excepción anterior del adaptador CC0 de pruebas en memoria queda revocada: no permite adquirir ni importar texto externo. Esta revocación histórica **no anula la autorización posterior y específica DATA-162**, que es independiente y solo permite los escritos admitidos individualmente para pruebas privadas DATA-30 y validación COMPRENSIÓN-30. Fuera de DATA-162, las pruebas de código deben utilizar fixtures originales o sintéticos, sin descargar ni importar material de terceros.

## 9. Historial y precedencia

- **2026-12-02 — OWNER-AUTH-EXT-CORPUS-2026-12-02:** se documentó inicialmente una autorización más amplia para corpus externos.
- **Regla general vigente del propietario:** el material externo —incluidos textos, corpus, diccionarios, traducciones, transcripciones, modelos/pesos preentrenados, recursos derivados y perfiles lingüísticos— es solo material de referencia lícitamente consultado para nuestro desarrollo independiente. Bajo esta regla general no se copia, entrena, publica ni incorpora al producto.
- **Precedencia de DATA-162:** la autorización posterior y específica DATA-162 prevalece únicamente para la descarga, preparación y uso privado de escritos que superen su revisión individual de derechos/licencia, exclusivamente en pruebas técnicas DATA-30 y validación COMPRENSIÓN-30. No autoriza entrenamiento, ajuste, perfiles, producto/runtime, distribución ni otros fines.
- La regla general sustituye las autorizaciones históricas más amplias; DATA-162 es la única excepción vigente para copias externas de escritos de prueba. Fuera de su alcance, bloquear cualquier descarga o reutilización y mantener el uso como referencia lícita.

## 10. Instrucción permanente al agente

Antes de cada tarea relacionada con datos, fuentes lingüísticas, modelos, traducciones o corpus, leer este archivo y `AGENTS.md`.

**Pregunta de control obligatoria:** ¿estoy usando la fuente solo como referencia para desarrollar una solución original, o estoy copiando, transformando, entrenando, publicando o incorporando material ajeno? Si es lo segundo, detener el flujo salvo que la operación concreta esté expresamente cubierta por DATA-162 y cumpla todas sus puertas de derechos, trazabilidad, aislamiento y finalidad. DATA-162 no autoriza entrenamiento, ajuste, perfiles, producto/runtime ni distribución.
