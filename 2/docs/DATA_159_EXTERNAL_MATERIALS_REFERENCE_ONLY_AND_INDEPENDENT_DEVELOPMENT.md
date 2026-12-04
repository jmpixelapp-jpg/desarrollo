# DATA-159 — uso de materiales externos como referencia y desarrollo independiente

**Fecha:** 4 de diciembre de 2026  
**Área responsable:** Carpeta 2 — DATA-30  
**Aplicación:** desarrollo del Motor Literario en los 30 idiomas y 97 tags  
**Política vinculante:** [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md)  
**Estado:** aclaración operativa; no concede derechos adicionales sobre material de terceros.

## 1. Decisión vigente del propietario

El propietario autoriza consultar lícitamente materiales lingüísticos externos para estudiar y desarrollar nuestro propio Motor Literario de manera original e independiente. La finalidad es aprender de las referencias, identificar fenómenos lingüísticos y convertir ese conocimiento en componentes, código, reglas, ejemplos y contenido creados por el proyecto desde cero.

El permiso comprende estas categorías como **material de referencia**, no como contenido que podamos copiar o incorporar:

- **Textos y escritos:** libros, obras literarias, artículos, narraciones, diálogos, documentación y ejemplos lingüísticos.
- **Corpus:** corpus monolingües, multilingües, paralelos, comparables, generales, especializados, literarios, conversacionales y anotados.
- **Diccionarios y recursos léxicos:** diccionarios monolingües/bilingües, léxicos, glosarios, terminologías, tesauros, listas de vocabulario y documentación morfológica.
- **Traducciones:** traducciones humanas o automáticas, ejemplos bilingües, corpus paralelos y memorias de traducción.
- **Transcripciones:** transcripciones de obras, audio o vídeo, subtítulos, textos digitalizados y anotaciones asociadas.
- **Modelos y pesos preentrenados:** documentación, fichas de modelo, arquitectura y comportamiento observable; se pueden consultar o evaluar en privado solo cuando la licencia y los términos del proveedor permitan ese acceso y esa evaluación.
- **Recursos derivados y perfiles lingüísticos de terceros:** perfiles estadísticos publicados, embeddings, índices, vocabularios, recursos por idioma/variante y artefactos equivalentes, únicamente como referencias lícitamente accesibles.

No hace falta volver a pedir al propietario una autorización general para consultar estas categorías como referencias lícitas. Eso no elimina la obligación de respetar derechos de autor, licencias, términos de acceso o condiciones del proveedor.

## 2. Qué podemos hacer con las referencias

Está permitido, siempre con acceso legítimo:

1. Leer y estudiar descripciones, explicaciones, documentación y ejemplos.
2. Observar fenómenos generales del idioma: gramática, morfología, sintaxis, semántica, pragmática, ortografía, escritura, transliteración, segmentación y convenciones.
3. Comparar enfoques de distintas fuentes para identificar requisitos, casos límite y problemas técnicos.
4. Tomar notas propias, referencias bibliográficas y conclusiones independientes. Las citas deben ser breves, atribuidas y lícitas.
5. Diseñar e implementar desde cero código, algoritmos, tokenizadores, segmentadores, reglas, estructuras de datos, analizadores y métricas propios.
6. Redactar desde cero ejemplos, diálogos, narraciones, textos de prueba y material lingüístico original del proyecto.
7. Crear diccionarios de trabajo y perfiles propios basados en análisis independiente, hechos lingüísticos generales y contenido original del proyecto, sin copiar entradas ni extraer partes sustanciales de fuentes protegidas.
8. Consultar el comportamiento observable de modelos o herramientas de terceros solo cuando sus términos lo permitan; el resultado que desarrollemos debe implementarse de forma independiente y no reproducir contenido protegido.

## 3. Lo que no está autorizado bajo el permiso general de referencia

Salvo que exista una aprobación adicional, específica y documentada del titular y del propietario del proyecto para el recurso y la operación concreta, **no** se permite:

- copiar, reproducir o reutilizar obras, textos, páginas, corpus, entradas de diccionario, traducciones, transcripciones, anotaciones o ejemplos de terceros;
- descargar o conservar colecciones/corpus protegidos como material de trabajo, entrenamiento o contenido del producto; las copias técnicas temporales estrictamente necesarias para consultar una fuente solo se admiten cuando sean lícitas y no se conserven para reutilización;
- adaptar, traducir, parafrasear o transformar material protegido para producir una versión sustitutiva o derivada;
- extraer partes sustanciales, reconstruir o replicar una obra, una selección/organización protegida de un diccionario o una base de datos;
- usar contenido protegido de referencia para crear datasets de entrenamiento, validación o evaluación del producto;
- entrenar, ajustar, destilar o afinar modelos propios con ese contenido;
- copiar pesos/checkpoints de terceros al runtime, ajustarlos, integrarlos o redistribuirlos como parte del producto;
- incorporar material de terceros o derivados que conserven expresión protegida, estructura sustancial o permitan reconstruir la fuente en paquetes, repositorios, datasets, APIs, demos, índices o bibliotecas de producción;
- compartir, publicar, re-alojar, redistribuir o entregar material de referencia a otras personas;
- presentarlo como creación original del proyecto.

Una paráfrasis, traducción, resumen, embedding, vectorización, cambio de formato o transformación no elimina automáticamente los derechos de autor ni convierte por sí sola el resultado en independiente.

**Dominio público y CC0:** pueden consultarse como referencia. No autorizan automáticamente descarga persistente, importación, entrenamiento, transformación, publicación o incorporación al producto. Esas operaciones más amplias requieren aprobación específica documentada para el recurso y la operación concretos, además de verificar que no haya derechos residuales sobre traducción, edición, transcripción, compilación o base de datos.

## 4. Derechos, licencias y acceso

La autorización del propietario regula el trabajo interno del equipo; no reemplaza el permiso de autores, editores, traductores, proveedores ni titulares de bases de datos y no crea una excepción legal.

Antes de consultar cada fuente:

- identificar autor/proveedor, título, versión, origen, idioma y variante;
- revisar licencia, aviso de derechos y términos de acceso;
- distinguir derecho de lectura/consulta del derecho de descargar, copiar, almacenar, adaptar, entrenar o redistribuir;
- respetar paywalls, autenticación, DRM, cuotas, controles técnicos, términos de API y condiciones de servicio;
- en transcripciones, revisar por separado los derechos de la obra, la grabación y la transcripción;
- en traducciones, revisar obra fuente y traducción;
- en diccionarios y corpus, revisar tanto entradas/contenido como compilación o base de datos;
- en modelos, revisar licencia de pesos, model card, términos de uso y condiciones del proveedor/API;
- si los derechos o condiciones son desconocidos o contradictorios, no copiar/descargar ni procesar el material; registrar la fuente como pendiente y continuar con otra referencia legítima.

No recopilar datos personales, identificadores de hablantes o datos sensibles innecesarios. No eludir controles ni utilizar credenciales de terceros.

## 5. Desarrollo independiente: cómo construir recursos propios

El material externo sirve para entender el problema, no para trasladar el contenido al proyecto. Por ello:

- escribir código propio sin copiar implementaciones o bibliotecas de terceros;
- redactar escritos y ejemplos originales desde cero, no traducir frases de referencia ni hacer paráfrasis cercanas;
- diseñar diccionarios propios con definiciones, selección y ejemplos originales; no copiar entradas ni la organización protegida de diccionarios ajenos;
- elaborar perfiles lingüísticos desde escritos originales del proyecto y análisis independiente de características generales; no generarlos entrenando con corpus protegidos bajo esta autorización;
- conservar notas de diseño, decisiones y referencias que muestren cómo se llegó a una implementación independiente;
- ejecutar auditorías de similitud para detectar coincidencias extensas o sustanciales y corregir cualquier reproducción indebida.

Un recurso no pasa a ser propio por normalizarlo, resumirlo, traducirlo, vectorizarlo, cambiarlo de formato o calcularle un hash.

## 6. Alcance por área

| Área | Referencia externa permitida | Resultado que debe crear el proyecto |
|---|---|---|
| **1 — RUNTIME-30** | Consultar gramáticas, diccionarios, documentación, tarjetas de modelos y ejemplos lícitamente accesibles. | Runtime, reglas, segmentadores, tokenizadores, perfiles y pruebas desarrollados de forma independiente. |
| **2 — DATA-30** | Estudiar fuentes/catálogos para conocer requisitos, formatos, cobertura y criterios de calidad. | Escritos originales del proyecto, preparados y trazables; diccionarios/perfiles propios hechos independientemente. |
| **3 — COMPRENSIÓN-30** | Estudiar descripciones lingüísticas, narrativas, traducciones y ejemplos como referencias. | Analizadores, grafos, estructuras, reglas, relaciones, continuidad y ejemplos originales. |

La autorización para consultar referencias no modifica por sí sola los criterios de aceptación de DATA-30 ni acredita cobertura real, revisión nativa o estado gold.

## 7. Registro mínimo de referencia

Por cada fuente consultada, conservar únicamente metadatos y notas propias: autor/proveedor, título, URL, fecha de consulta, idioma/variante, licencia/términos observados, finalidad de consulta y conclusión independiente. No copiar el texto fuente en la ficha ni guardar colecciones completas para reutilizarlas.

Mantener referencias y notas separadas del corpus original del proyecto. Los informes públicos y de CI solo contienen métricas agregadas no sensibles. No subir fragmentos protegidos, archivos, pesos, corpus, transcripciones o diccionarios de terceros a Git, logs, issues, pull requests o artefactos.

## 8. Cuándo pedir una autorización específica adicional

Si el equipo considera necesario importar un recurso, conservar una copia persistente, usarlo como dataset, entrenar/ajustar, generar derivados, publicar o integrarlo en el producto:

1. identificar el recurso exacto, titular, licencia y operación concreta;
2. obtener autorización expresa del titular/licencia que cubra esa operación;
3. registrar una aprobación específica del propietario del proyecto;
4. documentar las condiciones, límites, atribución, almacenamiento, distribución y vencimiento;
5. implementar una guarda técnica para que la operación no se ejecute hasta superar esas revisiones.

No asumir que una aprobación para consultar permite copiar, entrenar o redistribuir. No asumir que una aprobación para un recurso autoriza otro.

## 9. Orden para agentes

- Leer primero [AGENTS.md](../../AGENTS.md) y [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md).
- No volver a pedir una autorización general para consultar lícitamente referencias lingüísticas externas.
- No convertir referencias en corpus, datasets, material de entrenamiento ni contenido del producto bajo el permiso general actual.
- Desarrollar los componentes, reglas, ejemplos, escritos, diccionarios y perfiles propios desde cero.
- Si una operación requiere derechos adicionales, bloquear solo esa operación y continuar con desarrollo independiente.
- No ejecutar workflows históricos de adquisición/entrenamiento de material externo hasta que se revisen sus guardas y exista aprobación específica vigente.

## 10. Relación con DATA-154/DATA-155

DATA-154 y el informe DATA-155 describen una ejecución histórica separada de prueba. Sus cifras y su clasificación histórica no equivalen a una autorización permanente de importar o entrenar con corpus externos. La corrección vigente del propietario, antepuesta a DATA-155, prevalece sobre su texto histórico. No repetir descargas o procesamiento de fuentes de terceros por basarse únicamente en los workflows o candidatos de DATA-154.

