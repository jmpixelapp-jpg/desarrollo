# Auditoría inicial — área de Inteligencia Narrativa

**Fecha:** 2026-11-29  
**Ámbito:** inspección de solo lectura del repositorio principal y de la carpeta 2.  
**Resultado:** inventario preliminar; no equivale a una auditoría línea por línea de todos los módulos.

## 1. Estado real de la carpeta 2 antes de implementar

La carpeta contenía los cinco documentos operativos y un archivo auxiliar vacío de un byte. No había directorio src, pruebas automatizadas, package.json, tsconfig ni adaptador público. Por tanto, la implementación previa de Inteligencia Narrativa no estaba empaquetada en esta área independiente.

## 2. Inventario del motor existente

La búsqueda recursiva de rutas en la rama main identificó 71 archivos TypeScript de src con nombres relativos a narrativa y 77 archivos de prueba relacionados. El motor principal contiene, entre otros, módulos para entidades, conocimiento, relaciones, diálogo, pronombres, estados, objetos, lugares, tiempo, eventos, observaciones, contradicciones y grafo incremental.

Este recuento es un inventario por nombre/ruta. No significa que los 148 archivos hayan sido auditados individualmente ni que todas las capacidades estén completas.

## 3. Módulos examinados en contenido

| Módulo existente | Comprobación observada | Límite relevante |
|---|---|---|
| narrative-knowledge.ts | Mantiene entidades por proyecto, evidencia y candidatos de identidad por igualdad normalizada de nombres/alias. | Sus candidatos de identidad no fusionan fichas; el extractor de entidades existente usa indicadores textuales conservadores. |
| narrative-pronoun-antecedent-discovery.ts | Enumera menciones explícitas previas como posibles antecedentes de ciertos pronombres. | No confirma correferencia ni evalúa compatibilidad gramatical; limita la ventana de búsqueda. |
| narrative-relationship-discovery.ts | Extrae candidatos de relaciones mediante expresiones documentadas y evidencia separada para participantes y relación. | No cubre cualquier formulación lingüística ni resuelve por sí solo posesivos o identidades ambiguas. |
| narrative-domain-extraction-audit.ts | Calcula cobertura de evidencia por dominio y conserva brechas como revisión pendiente. | Cobertura de evidencia no equivale a completitud semántica. |
| narrative-extraction-audit.ts | Contrasta evidencias con el fragmento literal y detecta oraciones sin cobertura. | Audita cobertura del conjunto de extractores aportado, no la verdad o relevancia semántica de cada oración. |
| narrative-knowledge-graph.ts | Compone entidades, relaciones, eventos, ideas y afirmaciones con consistencia. | Es parte del motor principal y no puede importarse ni modificarse desde esta área. |
| narrative-knowledge-graph-incremental.ts | Reutiliza contribuciones documentales cuando revisión, texto y offset no cambian. | La persistencia pertenece a módulos separados; el snapshot incremental no sustituye el almacenamiento. |

## 4. Decisión de arquitectura de la carpeta 2

Se crea un paquete independiente TypeScript/ESM con contrato 1.0.0. La primera capacidad no intenta replicar los extractores generales del motor principal: vincula menciones literales contra un catálogo de entidades ya disponible, valida evidencia exacta y conserva ambigüedad cuando una misma forma coincide con varias fichas.

El paquete no importa módulos de la carpeta base de datos ni de las carpetas 1 y 3. Las rutas externas se consultaron únicamente para comprender el estado existente.

## 5. Riesgos y límites de la auditoría

- La consulta de GitHub permitió inspección estática de archivos, pero no ejecutar npm, TypeScript ni Node en el entorno de trabajo.
- El workflow TypeScript existente del repositorio se activa por cambios bajo base de datos/Motor-Literario, no por cambios bajo 2/. No valida automáticamente este paquete.
- La cobertura y el comportamiento de los módulos no examinados por contenido siguen pendientes de auditoría detallada.
- No se modificó ningún archivo fuera de 2/.

## 6. Siguiente auditoría

Revisar exhaustivamente el flujo de extracción de entidades y menciones del motor principal, confrontar sus límites con la nueva vinculación de catálogo, y ampliar las pruebas Unicode, de alias, ambigüedad y solapamiento antes de añadir resolución de correferencia o extracción de entidades no catalogadas.


## 7. Revisión específica de referencias descriptivas

Se examinó en modo de solo lectura el módulo narrative-descriptive-reference-discovery.ts y su suite de pruebas existente. El motor principal distingue problemas distintos:

1. Vincular menciones de descripciones ya registradas en perfiles de entidad, conservando varios candidatos cuando una etiqueta se comparte.
2. Proponer etiquetas nominales en aposición a una entidad mencionada, como «Ana, la heredera del reino».
3. Proponer cláusulas relativas y aposiciones relacionales, que necesitan evidencia y tratamiento propios.

La implementación nueva de 2/ cubre exclusivamente el segundo problema en una forma delimitada y conservadora. Requiere una mención catalogada como ancla, un determinante nominal y un cierre por coma o raya. Guarda evidencia separada del ancla y la descripción; nunca actualiza perfiles ni alias.

La vinculación de etiquetas previamente revisadas por medio de perfiles se implementa en la siguiente sección; la extracción de cláusulas relativas queda como tarea separada. No se copia ni se importa el módulo externo.


## 8. Vinculación de perfiles revisados

La nueva operación autónoma cubre una parte específica de la vinculación descriptiva que también existe en el motor principal: reutilizar etiquetas de personajes aprobadas previamente para hallar menciones en otro documento o capítulo.

Diferencias de rigor introducidas en el paquete independiente:

- cada etiqueta declara explícitamente aprobación, identificador de revisión y fecha de aprobación;
- la evidencia histórica debe comprobarse contra una instantánea exacta proporcionada por documento y revisión;
- no se acepta evidencia obsoleta ni un excerpt alterado;
- varias entidades con la misma etiqueta permanecen como candidatos ambiguos;
- la coincidencia en el documento actual sigue en estado candidate incluso si el perfil de origen fue aprobado.

No se reutiliza ni importa el código del motor principal. El módulo es una implementación autónoma dentro de 2/.


## 9. Evaluación de antecedentes pronominales

La nueva operación consume referencias pronominales ya identificadas, con rol y evidencia literal vigente. No intenta adivinar pronombres desde cualquier aparición de palabras que también pueden funcionar como artículos o clíticos.

Se consideran vocabularios cerrados por idioma y menciones nominales previas de personajes. El antecedente debe pertenecer al mismo párrafo y estar dentro de la ventana máxima de 20.000 unidades UTF-16 (1.200 por defecto). Se conserva la mención más cercana por personaje. Si hay varios personajes posibles, se devuelve ambiguous; si solo hay uno, candidate; si no hay evidencia elegible, insufficient-evidence.

No se estiman género, número ni función sintáctica. Ni siquiera el estado single-candidate confirma correferencia. La operación requiere una capa previa que suministre referencias pronominales explícitas, y permanece aislada en 2/.


## 10. Variantes descriptivas flexionadas con aprobación independiente

El perfil descriptivo admite ahora variantes morfológicas anidadas en una etiqueta base. La decisión evita una conjugación o flexión automática basada en heurísticas: la persona revisora suministra cada forma literal y su evidencia, asigna un identificador y fecha de revisión, y declara las dimensiones morfológicas relevantes. La implementación vuelve a validar la evidencia contra la instantánea de origen.

Esta estructura mantiene la procedencia separada para cada forma, devuelve si el hallazgo coincide con la base o una variante y conserva la relación \`variantOfReviewId\`. Se rechazan formas normalizadas repetidas, revisiones reutilizadas, dimensiones no admitidas y variantes sin aprobación. Las formas nuevas siguen siendo candidatas y se conservan las ambigüedades entre perfiles diferentes.

La ampliación es compatible con los perfiles anteriores porque \`variants\` es opcional. El contrato de integración común no cambia.


## 11. Cláusulas relativas parentéticas y restrictivas

La operación independiente de cláusulas relativas utiliza menciones literales del catálogo como anclas y conserva evidencia UTF-16 separada del ancla, del conector y de la cláusula. Además de los incisos parentéticos delimitados por coma, rayas o paréntesis, se añadió un subconjunto de relativas restrictivas sin delimitadores en español, portugués e inglés.

La detección restrictiva no utiliza un parser: exige un conector incluido en el inventario del idioma, al menos dos formas verbales finitas heurísticas en el segmento, y estima el final de la relativa antes de la segunda forma verbal. Para reducir falsos positivos se rechazan ciertos coordinadores y marcadores de subordinación entre los predicados; se agrupan algunas secuencias auxiliares/participio inglesas. Esta aproximación puede tanto omitir cláusulas válidas como proponer límites incorrectos. Los hallazgos permanecen `candidate` o `ambiguous` y requieren revisión.

Se ampliaron conectores preposicionales de varias palabras, entre ellos «de la que», «com quem» y «to whom». Los espacios de apertura se limitan a espacios horizontales para impedir coincidencias a través de saltos de línea. Para `language: "und"` el extractor devuelve `partial` sin mezclar reglas de idiomas diferentes y declara explícitamente la omisión.

No se interpreta el contenido como atributo, acción, relación ni hecho confirmado. La mejora cubre únicamente inventarios heurísticos iniciales ES/PT/EN; no acredita cobertura completa de esos idiomas ni de los otros idiomas objetivo. La suite real del paquete y la integración entre áreas siguen pendientes de ejecución en un checkout con las dependencias declaradas.


## 12. Sujetos compartidos en coordinación verbal

Se añadió `discoverSharedSubjectCandidates` como primer subentregable acotado de NAR-005. Reutiliza la vinculación literal de entidades y propone un sujeto compartido solo si una persona del catálogo aparece al inicio de la oración, un verbo finito reconocido va inmediatamente después y otro verbo finito reconocido sigue a una conjunción mediante espacios horizontales únicamente. Acepta cadenas de más de dos predicados cuando cada par adyacente cumple la regla.

La operación no interpreta frases nominales de sujeto nuevo, ni pronombres, ni adverbios que aparezcan entre conjunción y verbo; esos casos se abstienen. Mantiene los homónimos ambiguos. Conserva evidencia separada para sujeto, cada predicado y cada conjunción, con offsets UTF-16 exactos.

El detector es léxico y limitado a un inventario experimental ES/PT/EN. El inicio de la oración y la conjunción no demuestran dependencias sintácticas ni correferencia; la etiqueta de omisión se refiere solo a la ausencia de texto de sujeto en la posición inmediata analizada. No detecta elipsis verbal libre ni sujetos compartidos a través de coordinación con constituyentes interpuestos. La suite completa del paquete sigue pendiente de ejecución en checkout real.


## 13. Elipsis verbal — gapping preposicional

Se incorporó `discoverVerbalEllipsisCandidates` como primer subentregable experimental de NAR-005, con ID `2-NAR-005-VERBAL-GAPPING-01`. Detecta una estructura muy limitada: dos menciones de persona catalogadas, sujeto+verbo finito explícito en el primer miembro y sujeto+complemento preposicional en el segundo; ambos complementos deben comenzar con la misma preposición normalizada y estar unidos por una conjunción admitida.

Las contracciones se comparan por clave normalizada sin alterar la evidencia literal: en español `al/a` y `del/de`; en portugués `ao/à/aos/às/a`, `do/da/dos/das/de` y contracciones de `em`. En inglés el inventario contiene preposiciones como `to`, `at`, `in`, `from`, `with` y `for`.

La salida conserva evidencias de los dos sujetos, el predicado antecedente explícito, la conjunción, las dos preposiciones y los dos complementos. No inventa un rango sin texto para el verbo omitido: `omittedPredicateEvidence` es null y `reconstructionStatus` es `not-reconstructed`. Homónimos en cualquiera de los sujetos producen `ambiguous`.

**Límites:** detector léxico experimental ES/PT/EN, no parser ni resolutor de elipsis. Solo aborda gapping con complementos preposicionales paralelos; otras estructuras de elipsis quedan pendientes. La misma preposición puede repetirse sin elipsis y los verbos fuera de la lista no se detectan. La suite real del paquete no se ha ejecutado en esta tanda.


### Revisión de precisión del detector de gapping — 0.1.1

Una inspección estática identificó falsos positivos posibles cuando el complemento contiene otra mención personal catalogada, cuando se coordina una tercera persona después del segundo miembro o cuando el primer miembro contiene más de un verbo finito reconocido. El detector ahora exige exactamente dos anclas personales catalogadas dentro de la oración examinada y rechaza cualquier persona catalogada interpuesta/ulterior. También se abstiene si detecta un segundo verbo entre el predicado antecedente y la conjunción.

Estas salvaguardas reducen el alcance y pueden omitir estructuras válidas; no resuelven ambigüedades gramaticales. Se añadieron tres regresiones negativas. El módulo permanece sin validación de ejecución completa: las 30 pruebas están definidas, no ejecutadas.


## 14. Sujeto gramatical implícito de primera persona

Se añadió `discoverImplicitSubjectCandidates` (subentregable `2-NAR-005-IMPLICIT-SUBJECT-FIRST-PERSON-01`). Reconoce una lista finita de formas de primera persona singular/plural al comienzo de oración en español y portugués. La comparación normaliza NFC/minúsculas, pero conserva la evidencia: fragmento original exacto y offsets UTF-16.

La salida se refiere a persona gramatical, no a una ficha narrativa. `referentEntityIds` queda vacío y `referentResolution` es `unresolved`; la pluralidad se etiqueta como `speaker-group` sin inferir miembros. Se excluyeron «di» (imperativo español), «ri» (imperativo portugués) y «vi» (posible número romano VI) por homografía/ambigüedad.

**Límites:** el detector solo cubre formas enumeradas al inicio de oración. No identifica sujetos omitidos de segunda/tercera persona ni primera persona tras adverbios, conjunciones o en subordinadas. Puede detectar fragmentos, títulos y citas que comienzan con verbo. No reconoce inglés ni otros idiomas y se abstiene con `partial`. Se añadieron 26 pruebas, no ejecutadas; el paquete real sigue pendiente de validación.


## 15. Adaptador de entrada del modelo canónico de Carpeta 1

Se incorporó `adaptCanonicalTextDocument` para recibir el modelo canónico TXT/Markdown v1.0.0 mediante un contrato estructural local. Mapea identidad/revisión, texto exacto y formato a `DocumentSnapshot`; devuelve además el índice de estructura y lectura, origen/codificación, mapa byte↔UTF-16, integridad, incidencias y procedencia. No se importa código de Carpeta 1 ni se modifica el modelo de origen.

La validación cruza rangos y extractos UTF-16, IDs, orden preorden, árbol, lectura terminal, contadores, encoding/BOM y checkpoints byte↔UTF-16. Si hay brechas o incidencias conserva el estado partial; si el modelo declara complete con integridad incompleta, rechaza. El texto de más de 2.000.000 unidades UTF-16 se rechaza sin truncamiento; los nodos tienen presupuesto 50.000 por defecto y 100.000 máximo.

El modelo canónico no declara idioma, por lo que solo se acepta un idioma explícito del consumidor o se utiliza `und` con advertencia. No se infieren títulos ni semántica de capítulo/escena a partir de nombres de archivo o encabezados. La capacidad se anuncia separadamente como contrato de entrada, no como una operación narrativa.

**Pruebas:** 42 casos definidos para estructura, listas, integridad, mapa, UTF-16, líneas, preorden, límites, procedencia, idioma, aislamiento, mutabilidad e incompatibilidades. No ejecutadas. Falta typecheck/build/suite del paquete y fixture cruzado con el modelo real de Carpeta 1.

Carpeta 1 añadió `CanonicalBookModel` multi-documento 1.0.0. Área 2 ahora incorpora `adaptCanonicalBook`, pero la interoperabilidad sigue siendo parcial: requiere que el consumidor suministre el modelo de libro y todos sus modelos documentales; aún falta ejecutar la prueba cruzada con el constructor real de Área 1. El adaptador valida identidad, referencias, jerarquía, procedencia, orden, estado e integridad antes de exponer el libro adaptado.


## 16. Adaptador de libro canónico multi-documento

Se incorporó `adaptCanonicalBook` como consumidor local del modelo wire de Carpeta 1. Comprueba el root ID derivado, IDs deterministas, conjunto de documentos, referencias exactas, aislamiento por proyecto, jerarquía permitida, padre/hijos, preorden, orden de hermanos y lectura editorial. Cada documento se adapta mediante el módulo documental de esta área; la salida del libro contiene los resultados ordenados, no una concatenación de sus textos.

La procedencia de volúmenes/partes/capítulos se conserva solo si remite a documento suministrado y locator no vacío. La evidencia opcional debe ser un fragmento literal de ese documento con límites UTF-16 válidos. Los idiomas se suministran por documento o permanecen `und`.

El estado parcial y las advertencias se propagan; los contadores se recalculan. Se aplican presupuestos agregados y se rechaza sin truncar. La suite tiene 42 casos definidos, no ejecutados. No se afirma integración de extremo a extremo: falta validar el paquete completo y construir un fixture compartido con `buildCanonicalBookModel` de Área 1.


## 17. Adaptador de importación EPUB canónica

Se incorporó adaptCanonicalEpubImport para consumir el bundle wire CanonicalEpubImportResult 1.0.0. Reutiliza localmente adaptCanonicalBook, contrasta spineDocuments contra los snapshots derivados y conserva fuente EPUB, títulos, referencias XHTML, saltos de página y separadores intercapítulo. No lee ZIP/XHTML ni importa código externo. Los títulos matched-in-text se contrastan contra la primera línea completa exacta; metadata-only no puede llevar evidencia ni coincidir con una línea completa.

Se comprueban el conjunto documental, orden del spine, root ID, longitud y bytes UTF-8, rangos globales, título/evidencia, offsets locales de cada referencia, route/ID, unidad UTF-16 de marcado, page breaks y separadores globales entre rangos consecutivos. Los offsets de marcado y de página se validan por spineIndex, porque reinician en cada XHTML. Los separadores conservan su ámbito del texto combinado y no se presentan como evidencia de un documento.

Se corrigió una incompatibilidad de estado en adaptCanonicalBook: un modelo global partial con todos los documentos completos es válido para EPUB cuando se omitieron recursos no lineales. El adaptador conserva ese estado y declara la causa no detallada; no la inventa ni la convierte en parcialidad documental.

**Pruebas:** 26 casos definidos, no ejecutados. Incluyen el fixture wire de bundle EPUB, omisiones no lineales, spine, metadatos, offsets, Unicode, idioma, separadores y límites. El fixture sigue siendo una réplica de contrato basada en los tests de Área 1; no es una ejecución cruzada del constructor real. Falta typecheck/build/suite y prueba runtime con buildCanonicalEpubImport.
