# DATA-159 — referencias lingüísticas externas y desarrollo independiente

**Fecha:** 3 de diciembre de 2026  
**Responsable:** Carpeta 2 — DATA-30  
**Ámbito:** Motor Literario, 30 idiomas y 97 tags  
**Norma vigente:** [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md)

## Excepción específica posterior DATA-162 — escritos para pruebas privadas

El propietario autorizó expresamente buscar, descargar, preparar y utilizar escritos de dominio público verificable o con licencias compatibles, exclusivamente para pruebas técnicas de DATA-30 y validación posterior de COMPRENSIÓN-30 en los 30 idiomas objetivo. Esta autorización específica prevalece sobre la regla general de referencia-only únicamente para esas operaciones y esos fines. No habilita entrenamiento, perfiles derivados, corpus propio, runtime/producto, publicación, redistribución ni reutilización fuera de las pruebas.

Aplicar los requisitos de derechos por obra, edición, traducción y transcripción, trazabilidad completa, tags exactos y aislamiento temporal privado. Seguir [DATA-162](DATA_162_DATA30_COMPREHENSION_TEST_CORPUS_PERMISSION_AND_GUARDS.md). Todo material/finalidad no cubierto por DATA-162 continúa sujeto a los límites generales que siguen.

## 1. Decisión del propietario

Se permite consultar lícitamente recursos lingüísticos externos para estudiar y desarrollar nuestro propio Motor Literario de manera original e independiente. El permiso comprende estas categorías **como referencias**, no como contenido que el proyecto pueda copiar o reutilizar:

- **Textos y escritos:** libros, obras literarias, artículos, narraciones, diálogos, documentación y ejemplos.
- **Corpus:** monolingües, multilingües, paralelos, comparables, literarios, conversacionales, especializados y anotados.
- **Diccionarios y léxicos:** diccionarios monolingües/bilingües, léxicos, glosarios, tesauros, terminologías, gramáticas y recursos morfológicos.
- **Traducciones:** traducciones humanas o automáticas, ejemplos bilingües, memorias de traducción, alineaciones y corpus paralelos.
- **Transcripciones:** textos de obras, audio/vídeo, subtítulos, textos digitalizados y anotaciones relacionadas.
- **Modelos y pesos preentrenados:** documentación pública, tarjetas de modelo, arquitectura y comportamiento observable; la consulta/evaluación privada solo cuando los términos del proveedor la permitan.
- **Recursos derivados y perfiles lingüísticos de terceros:** perfiles estadísticos publicados, embeddings, índices, vocabularios, recursos por idioma/variante y artefactos equivalentes, únicamente como referencias lícitamente accesibles.

No volver a pedir autorización general para consultar estas categorías como referencia lícita. El permiso no sustituye derechos de autores, editores, traductores, proveedores o titulares de bases de datos.

## 2. Uso permitido: aprender y crear desde cero

Siempre con acceso legítimo, se puede:

1. Estudiar gramática, morfología, sintaxis, semántica, pragmática, ortografía, escritura, transliteración, segmentación y convenciones lingüísticas generales.
2. Comparar explicaciones y métodos de varias fuentes para identificar requisitos, casos límite y problemas técnicos.
3. Tomar notas propias, registrar referencias bibliográficas y formular conclusiones independientes. Las citas deben ser breves, atribuidas y lícitas.
4. Diseñar e implementar desde cero código, algoritmos, tokenizadores, segmentadores, reglas, analizadores, estructuras y métricas propios.
5. Redactar desde cero ejemplos, diálogos, narraciones, textos de prueba y escritos originales del proyecto.
6. Crear diccionarios de trabajo y perfiles propios a partir de material original del proyecto y análisis independiente de hechos lingüísticos generales, sin copiar entradas ni extraer partes sustanciales de fuentes ajenas.
7. Consultar el comportamiento observable de modelos/herramientas externos solo cuando sus términos permitan esa consulta; cualquier componente propio debe desarrollarse independientemente.

El propósito es producir recursos originales. La referencia ayuda a entender el problema, no se convierte en datos o contenido del producto.

## 3. Límites del permiso general vigente

Salvo aprobación adicional, específica y documentada del titular y del propietario para el recurso y operación concretos, no está permitido:

- copiar, reproducir o reutilizar obras, textos, páginas, corpus, entradas de diccionario, traducciones, transcripciones, anotaciones o ejemplos de terceros;
- descargar o importar textos/corpus para utilizarlos como datos de trabajo, fixtures, datasets, pruebas, entrenamiento, validación o evaluación; no crear excepciones “en memoria” para procesarlos como corpus;
- conservar archivos o colecciones de terceros para reutilización. Las copias técnicas temporales solo caben cuando sean estrictamente necesarias y lícitas para consultar una fuente, y no se retengan ni se envíen a pipelines;
- traducir, adaptar, parafrasear o transformar material ajeno para producir una versión sustitutiva o derivada;
- extraer partes sustanciales o reconstruir una obra, diccionario, corpus o base de datos;
- entrenar, ajustar, destilar o afinar modelos propios con material externo consultado bajo este permiso;
- copiar pesos/checkpoints de terceros, integrarlos al runtime o redistribuirlos como parte del producto;
- incorporar material externo o derivados que conserven expresión protegida, estructura sustancial o permitan reconstruir la fuente en repositorios, datasets, índices, APIs, demos, paquetes o bibliotecas de producción;
- compartir, publicar, re-alojar, redistribuir o entregar material de referencia a terceros;
- presentar una fuente externa como creación original o propiedad exclusiva del proyecto.

Una paráfrasis, traducción, resumen, embedding, vectorización, extracción estadística o cambio de formato no elimina automáticamente derechos ni convierte por sí solo el resultado en independiente.

**CC0 y dominio público:** pueden consultarse como referencia, pero no autorizan automáticamente descargar/importar, entrenar, transformar, publicar o incorporar recursos al producto. Esas operaciones requieren aprobación específica documentada para la fuente y la operación, además de revisar posibles derechos sobre traducción, edición, transcripción, compilación o base de datos.

## 4. Derechos y acceso

La autorización interna del propietario no reemplaza la licencia o permiso del titular ni crea una excepción legal. Antes de consultar:

- identificar autor/proveedor, título, versión, origen, idioma y variante;
- revisar licencia, aviso de derechos y términos de acceso;
- distinguir lectura/consulta de descarga, copia, almacenamiento, adaptación, entrenamiento y redistribución;
- respetar paywalls, autenticación, DRM, cuotas, controles técnicos, condiciones de API y términos del proveedor;
- revisar por separado obra original, edición, traducción, transcripción, compilación/dataset y derechos de base de datos;
- en modelos, revisar licencia de pesos, model card, política de uso y condiciones del proveedor/API;
- si los términos son desconocidos o contradictorios, no descargar, copiar ni procesar el material; registrar la fuente como pendiente y continuar con otra referencia lícita.

No recopilar datos personales, identificadores de hablantes ni datos sensibles innecesarios. No eludir controles ni utilizar credenciales de terceros.

## 5. Cómo demostrar desarrollo independiente

- Escribir el código propio; no copiar código fuente, scripts, bibliotecas, runtimes ni implementaciones funcionales de terceros.
- Redactar ejemplos y escritos originales desde cero; no traducir frases de referencia ni hacer paráfrasis cercanas.
- Diseñar diccionarios propios con definiciones, selección y ejemplos originales; no reproducir entradas ni la organización protegida de diccionarios ajenos.
- Elaborar perfiles desde escritos originales del proyecto y análisis de fenómenos generales; no generarlos entrenando con corpus externos bajo este permiso.
- Mantener notas de diseño, decisiones y referencias para acreditar el trabajo independiente.
- Ejecutar auditorías de similitud y corregir coincidencias sustanciales o reproducción indebida.

Un recurso no se vuelve propio por normalizarlo, resumirlo, traducirlo, vectorizarlo, cambiar su formato o calcular un hash.

## 6. Aplicación por área

| Área | Consulta externa permitida | Resultado original que debe desarrollar el proyecto |
|---|---|---|
| **1 — RUNTIME-30** | Gramáticas, diccionarios, documentación, tarjetas de modelos y ejemplos lícitamente accesibles. | Runtime, reglas, segmentadores, tokenizadores, perfiles y pruebas propios. |
| **2 — DATA-30** | Fuentes y catálogos como referencia para entender formatos, cobertura y criterios de calidad. | Escritos originales del proyecto, preparados y trazables; diccionarios y perfiles de creación independiente. |
| **3 — COMPRENSIÓN-30** | Descripciones lingüísticas, narrativas, traducciones y ejemplos como referencia. | Analizadores, estructuras, grafos, relaciones, continuidad y ejemplos originales. |

La consulta de referencias no cambia los criterios de aceptación DATA-30 ni acredita revisión humana, nativa o gold.

## 7. Registro mínimo de referencia

Conservar solo metadatos y notas propias: autor/proveedor, título, URL, fecha de consulta, idioma/variante, licencia/términos observados, finalidad y conclusión independiente. No copiar el texto fuente en la ficha ni guardar colecciones para reutilizarlas. Mantener las notas separadas del corpus original. Los logs e informes públicos contienen únicamente métricas agregadas no sensibles.

## 8. Autorización adicional para una operación más amplia

Si se considera necesario importar un recurso, conservar una copia persistente, usarlo como dataset, entrenar/ajustar, generar derivados, publicar o integrarlo al producto:

1. identificar la fuente, titular, licencia y operación concreta;
2. obtener autorización expresa del titular que cubra esa operación;
3. registrar aprobación específica del propietario del proyecto;
4. documentar condiciones, atribución, almacenamiento, distribución y vencimiento;
5. implementar una guarda técnica para impedir la operación hasta superar la revisión.

Una autorización de consulta no autoriza copiar, entrenar o redistribuir. Una autorización para un recurso no autoriza otro.

## 9. Instrucción para agentes

- Leer [AGENTS.md](../../AGENTS.md) y [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) antes de usar recursos externos.
- No volver a pedir permiso general para consultar referencias lícitas.
- No convertir referencias en corpus, datasets, material de entrenamiento ni contenido del producto bajo el permiso general.
- Desarrollar componentes, reglas, ejemplos, escritos, diccionarios y perfiles propios desde cero.
- Bloquear solo la operación que requiera derechos adicionales y continuar con desarrollo independiente.
- No ejecutar workflows históricos de adquisición/entrenamiento externo hasta que existan guardas y aprobación específica vigente.

## 10. Relación con DATA-154/DATA-155

DATA-154/DATA-155 describen una ejecución histórica de pruebas; sus cifras no crean una autorización permanente para importar o entrenar con corpus externos. La corrección vigente del propietario, antepuesta a DATA-155, prevalece sobre el texto histórico. No repetir descargas ni procesamiento a partir de los workflows o candidatos de DATA-154.
