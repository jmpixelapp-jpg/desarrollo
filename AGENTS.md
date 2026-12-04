# Mandatory project-owner instruction: external copyrighted material

# Política vigente de derechos de autor, referencias externas y desarrollo independiente

**ID:** OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03  
**Estado:** vigente; prevalece sobre toda autorización, nota, script, registro o documentación anterior que la contradiga.  
**Instrucción del propietario:** utilizar material de terceros protegido por derechos de autor únicamente como material de referencia para desarrollar nuestro propio trabajo original e independiente.

## Guía operativa DATA-30

Para aplicar esta política a textos, corpus, diccionarios, traducciones, transcripciones, modelos/pesos, recursos derivados y perfiles en la Carpeta 2, consultar [DATA-159 — referencias externas y desarrollo independiente](2/docs/DATA_159_EXTERNAL_MATERIALS_REFERENCE_ONLY_AND_INDEPENDENT_DEVELOPMENT.md).

## 1. Regla principal — leer antes de adquirir o desarrollar

Se permite consultar material de terceros cuando el acceso y la consulta sean lícitos. Puede incluir textos, libros, corpus, diccionarios, traducciones, transcripciones, anotaciones, documentación lingüística, artículos, modelos y otros recursos. Su función es servir de **referencia de estudio**, no convertirse en contenido, datos o componentes del producto.

A partir del estudio, el equipo desarrollará independientemente código, algoritmos, reglas, estructuras lingüísticas, explicaciones, ejemplos, textos, léxicos y demás recursos originales. El resultado debe ser redactado e implementado desde cero y no reproducir la expresión protegida ni partes sustanciales de la fuente.

## 2. Prohibiciones bajo el permiso general actual

No se autoriza:

- copiar, descargar para reutilización, hacer scraping/bulk capture, almacenar como corpus, reproducir o usar material protegido en pruebas; cualquier copia técnica temporal estrictamente necesaria para visualizar la fuente debe estar permitida por la ley/condiciones, limitarse a la consulta y no conservarse como dataset;
- copiar o adaptar textos, traducciones, diccionarios, transcripciones, anotaciones o ejemplos de terceros;
- incorporar material de terceros al código, repositorio, paquetes, base de datos, índices, recursos descargables o contenido distribuido del producto;
- incluir material protegido en datasets de entrenamiento, validación o evaluación propios;
- entrenar, ajustar o destilar modelos propios con material protegido consultado bajo este permiso;
- integrar, redistribuir o desplegar modelos, checkpoints o pesos de terceros como parte del producto bajo este permiso;
- presentar material externo o derivaciones sustanciales como creación original o propiedad exclusiva del proyecto.

Una paráfrasis, traducción, resumen, embedding, vectorización, extracción estadística o transformación no elimina automáticamente los derechos de autor ni convierte por sí sola el resultado en independiente. No utilizar esos procedimientos para reconstruir o sustituir una obra o corpus protegido.

## 3. Qué sí se puede hacer para el desarrollo independiente

- estudiar conceptos, gramática, morfología, sintaxis, semántica, pragmática, convenciones y patrones lingüísticos generales;
- comparar explicaciones y descripciones para identificar problemas o requisitos técnicos;
- registrar notas propias y citas breves cuando sean lícitas y necesarias para análisis, con fuente y contexto;
- implementar algoritmos, reglas y estructuras propias sin copiar la expresión ni la organización protegida de una fuente;
- redactar desde cero ejemplos, textos, explicaciones, diálogos y datos sintéticos;
- crear pruebas únicamente con ejemplos originales o sintéticos del proyecto; el material externo consultado no se descarga/importa ni se usa como fixture, ni siquiera en memoria;
- mantener una bitácora de fuentes consultadas y decisiones de diseño para acreditar la independencia del desarrollo.

No copiar la selección, coordinación o disposición sustancial de un corpus o diccionario. No convertir una fuente de referencia en un sustituto funcional de una base protegida.

## 4. Licencias, dominio público y excepciones

La autorización del propietario del proyecto no sustituye los derechos de los autores, titulares, proveedores ni las condiciones de acceso. El hecho de que un recurso sea gratuito, accesible en Internet, de código abierto, descargable o etiquetado como “open” no concede automáticamente derechos de reutilización.

- **Copyright / todos los derechos reservados:** solo consulta lícita como referencia; no copia, entrenamiento ni incorporación.
- **CC BY / CC BY-SA / CC BY-NC / CC BY-ND:** no se incorporan ni se usan para entrenar bajo el permiso general actual. Las condiciones de atribución o ShareAlike no equivalen a una aprobación del propietario para integrarlos.
- **CC0 / dominio público:** pueden evaluarse como candidatos, pero no quedan aprobados automáticamente para producto o entrenamiento. Se requiere una aprobación específica documentada para la fuente, versión, operación y destino concretos, además de verificar el estatus y la licencia.
- **Licencia desconocida, contradictoria o no verificable:** no adquirir ni reutilizar; limitarse a una consulta pública lícita que no infrinja condiciones.
- **Modelos y pesos:** no usar para entrenamiento, ajuste, redistribución ni integración del producto bajo el permiso general. Evaluar solo documentación pública como referencia; cualquier uso técnico requiere aprobación específica y revisión de los términos del modelo, pesos, proveedor y servicio.
- **Código, bibliotecas, runtimes, APIs y servicios:** siempre requieren su propia licencia/permiso. Esta política no concede permiso de copia ni de uso funcional.

## 5. Proceso obligatorio de trabajo

1. Antes de consultar una fuente, registrar título, autor/proveedor, URL oficial, fecha, idioma/variante y licencia/condiciones visibles.
2. Confirmar que la consulta es lícita y respeta términos de acceso, privacidad, restricciones técnicas y derechos aplicables.
3. Extraer únicamente ideas, hechos, reglas generales o requisitos que puedan implementarse independientemente; no copiar fragmentos extensos ni estructuras sustanciales.
4. Crear una especificación propia en lenguaje del proyecto y desarrollar código/contenido desde cero.
5. Mantener ejemplos y pruebas originales o sintéticos; excluir el material de referencia de los datasets y artefactos del producto.
6. Registrar la fuente y cómo influyó en el requisito, sin adjuntar ni replicar la obra protegida.
7. Revisar similitudes antes de integrar entregables: si hay coincidencia expresiva sustancial o dudas, detener, reescribir independientemente y escalar.
8. Si se propone una excepción de incorporación o entrenamiento, detener esa operación hasta contar con aprobación específica documentada del propietario y verificación de los derechos/licencias.

## 6. Aprobación específica para una excepción

Una excepción no se presume ni se deriva de autorizaciones anteriores. Debe documentar, como mínimo: recurso exacto y versión; titular/proveedor; licencia y evidencia; uso solicitado (consulta, copia, transformación, entrenamiento, evaluación, integración, redistribución o servicio alojado); finalidad comercial; territorio/jurisdicción si es relevante; obligaciones de atribución; destino y almacenamiento; tratamiento de derivados; y aprobación expresa del propietario para esa operación concreta. Si falta un elemento, el recurso permanece solo como referencia.

## 7. Separación de datos y afirmaciones de propiedad

Mantener separados: (a) material externo consultado como referencia; (b) notas de investigación propias; (c) código y contenido creados independientemente; (d) datos sintéticos; y (e) cualquier recurso que haya recibido una excepción específica. Nunca etiquetar el material externo como original, propio o de titularidad exclusiva del proyecto.

## 8. Prevalencia y limpieza de documentación histórica

Esta política **revoca y sustituye** las decisiones anteriores OWNER-AUTH-EXT-CORPUS-2026-12-02 y sus reafirmaciones en la medida en que autorizaban entrenamiento, fine-tuning, incorporación o distribución de material externo de forma general. Cualquier instrucción histórica como “training”, “product-integration”, “product incorporation authorized”, “no repeat owner approval”, o una allowlist de licencias para entrenamiento, queda obsoleta salvo que exista una excepción específica posterior que identifique el recurso y la operación.

Los adaptadores, scripts, workflows y comandos históricos que descarguen, importen, almacenen, transformen o entrenen con corpus externos no se deben ejecutar, ni siquiera para pruebas en memoria con texto de terceros. Deben permanecer deshabilitados. Todas las pruebas usan fixtures originales o sintéticos creados por el proyecto. Una licencia CC0, un catálogo o un permiso anterior no habilitan descargas ni importaciones.

Esta política es una instrucción de alcance del proyecto, no un dictamen jurídico. Ante duda sobre licitud, derechos o similitud sustancial, detener el uso y solicitar revisión.

## 9. Historial

- **2026-12-02/03:** se documentó una autorización amplia para adquisición, entrenamiento e integración de recursos externos. Esa autorización queda revocada en el alcance indicado en la sección 8.
- **2026-12-03:** el propietario precisa que los materiales protegidos por derechos de autor deben usarse únicamente como referencia para realizar desarrollo propio e independiente. Se establece esta política como regla vigente y prevalente.


## Permanent owner instruction — document every advance and next step

After every implementation batch, update the persistent Área 1 state record before closing the work. This applies to partial work, fixes, tests, integrations and blocked work—not only completed features.

- Follow [the mandatory progress-recording standard](1/docs/PROGRESS_RECORDING_STANDARD.md).
- Add the newest dated entry at the top of [`1/ESTADO_FASE_1_30_IDIOMAS.md`](1/ESTADO_FASE_1_30_IDIOMAS.md). Record exact versions, commit/workflow IDs, files changed, verified test counts and platforms, limitations, blockers and prioritized next steps.
- Update the affected component specification and tests whenever behavior, API contracts, schema versions or limitations change. Keep the README's current version and links aligned with the actual source.
- Distinguish `success`, `failure`, `cancelled`, `queued/in_progress` and `skipped`. Never call queued/cancelled/skipped work passed; never attribute a result to code that was not in the validated commit.
- Do not invent percentages or claim native/gold linguistic acceptance from synthetic fixtures, locale catalog coverage, compilation or routing tests.
- Re-read the latest file SHA before concurrent edits and preserve other collaborators' changes.

The current external-material rule above remains controlling: third-party material is reference-only under the general permission. Do not download or persist corpora, use external text as fixtures (including in-memory/temporary tests), train/adjust with it, or incorporate third-party resources into the product. Tests must use project-original or synthetic content.
