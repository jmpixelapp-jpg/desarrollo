> **ACLARACIÓN DATA-189 — 2026-12-06:** este inventario conserva estados históricos `pending-native-speaker-review` de recursos asistidos por IA. No son una obligación vigente de revisión humana ni evidencia de evaluación completada. La evaluación lingüística la realiza el asistente de IA según DATA-189 por idioma/tag; hasta registrar el resultado, mantener evaluación pendiente. La clasificación AI-assisted, no humana y no gold permanece sin cambios.

# OWN-02-01 — Auditoría de propiedad, dependencias y recursos de Área 2

**ID:** OWN-02-01  
**Área:** 2 — Inteligencia narrativa y base de conocimiento  
**Fecha de corte:** 2026-12-01  
**Paquete inspeccionado:** 0.12.62  
**Estado:** AUDITORÍA ESTÁTICA PARCIAL / DEUDA DE PROCEDENCIA Y DEPENDENCIAS TRANSITIVAS ABIERTA  
**Política:** docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md

## 1. Alcance de esta actualización

La inspección cubrió el manifiesto, el árbol versionado de Área 2, los 48 módulos TypeScript actuales, los 56 archivos de prueba, imports estáticos, patrones de procesos/red y usos de APIs Unicode del runtime. Se revisaron además las tablas literales que alimentan extractores de pronombres, sujetos tácitos, cláusulas relativas, coordinación, unidades léxicas y clasificación Unicode.

No se instalaron paquetes, no se descargaron programas ni datasets, no se añadió dependencia funcional y no se modificaron archivos fuera de 2/.

## 2. Manifiesto e infraestructura

2/package.json declara:

| Elemento | Declaración | Clasificación |
|---|---|---|
| Node.js | >=22.13.0 | Runtime/plataforma de infraestructura |
| TypeScript | ^5.9.3 en devDependencies | Herramienta de desarrollo y compilación |
| Dependencias de runtime | Ninguna declarada | 0 dependencias directas |
| Imports de infraestructura | node:crypto | Módulo integrado de Node para firmas Ed25519 |
| Scripts | typecheck/build/test con tsc y node:test | Construcción y pruebas |

No se encontró package-lock.json, npm-shrinkwrap.json ni otro lockfile dentro de 2/. Tampoco existe un workflow propio dentro de 2/; los workflows de raíz coordinan el repositorio.

**Límite:** sin lockfile no se puede demostrar el árbol transitivo exacto instalado ni las versiones efectivas de todas las herramientas. La auditoría confirma el manifiesto directo, no certifica el árbol de dependencias de desarrollo. No se ha generado un lockfile porque hacerlo exige una resolución de herramientas reproducible y revisada; no se debe incorporar un snapshot de paquetes externos sin esa revisión.

## 3. Imports y módulos de producto

- 48 módulos TypeScript versionados en 2/src/.
- 56 archivos de prueba versionados en 2/tests/.
- El control own-development-policy.test.mjs comprueba que los imports estáticos del producto sean relativos/propios, salvo el módulo integrado node:crypto permitido para infraestructura criptográfica.
- No se identificaron imports funcionales de paquetes externos.
- No se identificaron llamadas ejecutables a require(), import() dinámico, child_process, spawn, execFile, execSync o ejecución de binarios.
- No se identificaron llamadas de red fetch(), WebSocket o XMLHttpRequest en el barrido de los módulos de producto.
- Las anotaciones de tipo import() no son cargas dinámicas de runtime.

El control estático debe ejecutarse nuevamente después de añadir módulos, imports o workflows. No equivale a auditoría del entorno instalado.

## 4. Unicode provisto por el runtime y estado de migración propia

### 4.1 Estado de segmentación

En el barrido actual de los 48 módulos de 2/src/ no se encontró llamada directa a Intl.Segmenter. El segmentador grapheme-segmentation.ts es código propio y declara expresamente un alcance parcial; no afirma implementar UAX #29 ni consultar tablas Unicode completas.

La auditoría anterior atribuía Intl.Segmenter a entity-mentions.ts y reviewed-descriptive-references.ts. Esa descripción ya no corresponde al estado actual: ambos módulos importan project-unicode-view.ts y conservan mapas a los offsets UTF-16 originales.

### 4.2 Vista Unicode propia y consumidores migrados

project-unicode-view.ts implementa una vista de búsqueda reversible, con originalStarts/originalEnds para cada unidad UTF-16 resultante. Contiene descomposiciones seleccionadas, case-fold parcial, reglas explícitas para tr y colapso de espacios opcional. Su scope es project-canonical-subset; no implementa NFC/NFD completos ni ordenación por clase canónica de marcas.

Consumidores verificados de la vista propia:

- entity-mentions.ts — normalización de formas del catálogo y búsqueda con vuelta a offsets originales.
- reviewed-descriptive-references.ts — normalización de etiquetas y perfiles con vuelta a offsets originales.
- pronoun-antecedents.ts — valida formas de pronombre con normalizeProjectLookupKey y normaliza el conjunto declarado en el mismo idioma.
- narrative-object-event-mentions.ts — deduplica las frases del lexicón de acciones y los marcadores contextuales con normalizeProjectLookupKey según el idioma del snapshot. La búsqueda literal sigue usando RegExp /giu; esta migración solo elimina NFC/case-fold runtime en la validación de claves.
- literary-narrative-provider.ts — deduplica marcadores contextuales con normalizeProjectLookupKey y el idioma del snapshot antes de pasarlos al productor.
- narrative-action-relation-candidates.ts — compara excerpt y actionPhrase con la vista propia, usando el idioma del snapshot.
- narrative-action-relation-review.ts — valida la forma de acción revisada con la misma vista.
- narrative-action-relation-graph.ts — comprueba la correspondencia acción/evidencia con la vista propia antes de proyectar el grafo.
- implicit-subject-candidates.ts — aplica la vista reversible por oración a verbos, coordinadores y subordinadores; remapea coincidencias a los offsets UTF-16 del texto original.
- verbal-ellipsis-candidates.ts — usa la vista propia para las claves de forma de preposición; el reconocimiento de superficie sigue siendo regex Unicode.

Las pruebas de pronoun-antecedents cubren la equivalencia española entre Él y E + COMBINING ACUTE + l, comprueban el mismo candidato y conservan el fragmento literal y sus offsets. También impiden volver a usar normalize(), toLowerCase() o toLocaleLowerCase() directamente en ese módulo.

### 4.3 Usos de normalización/case-fold del runtime aún pendientes

El barrido encontró una comparación NFC/case-fold del runtime todavía pendiente para frases de acción en un módulo. Además hay conversiones de minúsculas más acotadas para identificadores y palabras auxiliares:

- narrative-graph-envelope.ts — comparación NFC/case-fold de excerpt y actionPhrase; el envelope actual no transporta el idioma de origen, por lo que no es seguro migrarlo a una vista dependiente de idioma hasta ampliar ese contrato.
- narrative-object-event-mentions.ts — deduplicación de frases y marcadores.

También aparecen toLowerCase() en relative-clause-candidates.ts para palabras inglesas auxiliares, en shared-subject-candidates.ts y verbal-ellipsis-candidates.ts para clases/identificadores y en módulos de adquisición para hashes, tags e identificadores ASCII. La conversión de claves de preposición en verbal-ellipsis-candidates.ts ya usa la vista propia. Estos usos restantes se deben mantener separados de la normalización de texto multilingüe.

No se deben sustituir ciegamente las operaciones NFD por normalizeProjectLookupKey: el módulo propio descompone y pliega un subconjunto, pero no reproduce toda la reordenación canónica. Cada migración requiere pruebas de equivalencia, offset y regresión de la salida específica.

## 5. Tablas lingüísticas, vocabulario y datos Unicode

El inventario de estructuras literales está en docs/OWN_02_01_SOURCE_TABLE_INVENTORY_0.1.0.md. Se identificaron, entre otras:

- PRONOUNS_BY_LANGUAGE: es, pt, en.
- FIRST_PERSON_FORMS y SUBORDINATE_FUNCTIONS: es, pt.
- CONNECTORS y FINITE_VERB_PATTERNS: es, pt, en.
- FINITE_VERBS y COORDINATORS: es, pt, en.
- PROVISIONAL_WORDS: zh, ja, th; se declara explícitamente provisional.
- DECOMPOSITIONS, foldCase, SCRIPT_RANGES, COMBINING_RANGES y tablas de clases/rangos grapheme: tablas técnicas Unicode internas y parciales.

Los lexicones de objetos/acciones y los perfiles descriptivos de algunos módulos llegan como datos de entrada; no se deben confundir con tablas lingüísticas incorporadas por el extractor.

### Evidencia y límites de procedencia

- Las tablas identificadas están almacenadas como literales en los módulos propios de Área 2; no se identificaron imports de paquetes lingüísticos externos ni archivos de corpus de terceros asociados a esos literales.
- Esa constatación no prueba autoría humana independiente, exhaustividad ni corrección lingüística.
- No existe todavía un manifiesto por tabla con creador, fecha, fundamento, idioma/variante revisados, vectores gold y evidencia de adjudicación.
- Por tanto, la procedencia de autoría/revisión de los grupos lingüísticos sigue pendiente. Las tablas técnicas Unicode también requieren pruebas de rangos y vectores internos.
- Los recursos activos de Área 1 (1.440 filas léxicas y 180 muestras ortográficas) y la expansión v0.3.0 de 960 filas están identificados como AI-assisted y pending-native-speaker-review. Los 960 borradores v0.3.0 permanecen fuera de manifest.resources.

El contenido literal dentro del repositorio no equivale a corpus humano, léxico validado, datos gold ni aprobación por hablantes nativos.

## 6. Resultado de OWN-02-01

| Control | Resultado | Evidencia / límite |
|---|---|---|
| Manifiesto directo | REVISADO | 0 runtime deps; TypeScript como única devDependency |
| Lockfiles / transitivas | PARCIAL | No hay lockfile en 2/; árbol transitivo no fijado |
| Imports de 48 módulos | REVISADO ESTÁTICAMENTE | Módulos propios y node:crypto integrado como infraestructura |
| 56 pruebas | REVISADAS ESTÁTICAMENTE | node:test, assert y módulos/helpers propios |
| Procesos externos | NO IDENTIFICADOS | Barrido estático |
| Red/servicios | NO IDENTIFICADOS | Barrido estático |
| Intl.Segmenter | NO IDENTIFICADO | Barrido actual de módulos de producto |
| Normalización/case runtime | PARCIAL | Un comparador de frases sin metadatos de idioma; quedan minúsculas auxiliares/identificadores |
| Consumidores con vista Unicode propia | 10 | entity-mentions, reviewed-descriptive-references, pronoun-antecedents, narrative-object-event-mentions, literary-narrative-provider, narrative-action-relation-candidates, narrative-action-relation-review, narrative-action-relation-graph, implicit-subject-candidates, verbal-ellipsis-candidates (claves de preposición) |
| Recursos/tablas lingüísticas | PARCIAL | Inventario estático; procedencia independiente y revisión experta pendientes |
| Segmentación/normalización Unicode | PARCIAL | Código propio con alcance declarado; no UAX #29 ni NFC/NFD completos |

**Conclusión:** no se identificó delegación funcional a programas, paquetes, modelos o servicios de terceros en los módulos inspeccionados. Esto no equivale a certificación total: la falta de lockfile limita la auditoría transitiva; los recursos embebidos necesitan evidencia de procedencia/revisión; y narrative-graph-envelope aún compara frases de acción con normalización/case-fold del runtime porque no dispone de idioma de origen.

**Estado:** OWN-02-01 = PARCIALMENTE CERRADA. La inspección estática de imports/procesos/red queda documentada; permanecen abiertos los subcontroles de transitivas y procedencia de tablas. OWN-02-02 continúa en progreso: diez consumidores utilizan la vista propia, mientras narrative-graph-envelope conserva una comparación runtime que requiere un cambio previo del contrato para transportar el idioma.

## 7. OWN-02-02 — orden de continuidad

1. Completar vectores gold propios para descomposición, case-fold, turco, marcas combinantes y offsets por escritura.
2. Implementar ordenación canónica de marcas con tabla interna acotada y evidencia explícita; no afirmar NFC/NFD completo.
3. Transportar el idioma de origen al envelope de relaciones narrativas antes de sustituir su comparación runtime; preservar evidencia y offsets con pruebas de regresión.
4. Añadir manifiesto de origen, alcance, cobertura por variante y revisión competente para cada tabla lingüística.
5. Mantener extractores parciales donde no hay tablas/gold; no extrapolar listas a los 30 idiomas.
6. Revisar de forma controlada un lockfile de herramientas de desarrollo si se decide fijar las transitivas; no añadir dependencias funcionales.

La adquisición de corpus original propio por idioma/variante sigue siendo la prioridad P0. G-DATA-30 y G-EXTRACT-30 permanecen en 0/30; interpretación bloqueada.


## OWN-02-02 — migración Unicode reversible de consumidores (paquete 0.12.62, 2026-12-01)

Se añadieron migraciones de la vista Unicode propia en pronoun-antecedents.ts, narrative-object-event-mentions.ts, literary-narrative-provider.ts, narrative-action-relation-candidates.ts, narrative-action-relation-review.ts, narrative-action-relation-graph.ts, implicit-subject-candidates.ts y verbal-ellipsis-candidates.ts. Sumados a entity-mentions.ts y reviewed-descriptive-references.ts, hay **10 consumidores** que usan project-unicode-view.ts para claves/validación. En implicit-subject-candidates.ts los patrones se ejecutan sobre una vista reversible por oración y cada coincidencia se remapea al texto fuente mediante originalStarts/originalEnds; se mantienen offsets UTF-16 y evidencia literal. En verbal-ellipsis-candidates.ts se migraron las claves de preposición; la búsqueda de superficie sigue usando regex Unicode.

**Validación CI del paquete 0.12.62 (commit de versión 70c3dbc):** typecheck/build correcto; Área 2 **884/884**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590443849. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590443838. Los workflows globales concluyeron failure por pruebas externas a Área 2: Área 1 tests 320/961/963 (referencias XML/UCD) y Área 3 test 601 (contrato/catálogo regional). Los pasos de Área 2 y las integraciones concluyeron en verde.

**Pendiente técnico Unicode:** narrative-graph-envelope.ts sigue comparando excerpt/actionPhrase con NFC/case-fold del runtime porque el envelope no transporta el idioma del documento. No se sustituye esa comparación hasta ampliar el contrato y las pruebas de ambos productores. También quedan conversiones minúsculas auxiliares en relative-clause-candidates.ts y etiquetas de clase/identificadores; no se clasifican como case-fold lingüístico. La vista del proyecto es un subconjunto canónico explícito: no es NFC/NFD completo, CaseFolding completo ni UAX #29.

**P0 sin cambios:** 30 idiomas/97 variantes declaradas; recursos de corpus literario/dialogal humanos recibidos = 0; G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; interpretación bloqueada. Los léxicos activos y los borradores v0.3.0 siguen AI-assisted/pending-native-speaker-review, no equivalen a corpus humano ni gold.


## OWN-02-02.3 — cierre CI de las migraciones Unicode reversibles (paquete 0.12.62, 2026-12-01)

Se confirmó el siguiente inventario de consumidores con project-unicode-view.ts: entity-mentions.ts, reviewed-descriptive-references.ts, pronoun-antecedents.ts, narrative-object-event-mentions.ts, literary-narrative-provider.ts, narrative-action-relation-candidates.ts, narrative-action-relation-review.ts, narrative-action-relation-graph.ts, implicit-subject-candidates.ts y verbal-ellipsis-candidates.ts (claves de preposición). En implicit-subject-candidates.ts la vista se construye por oración y las coincidencias se mapean de vuelta a los offsets UTF-16 originales. En verbal-ellipsis-candidates.ts se migran las claves de preposición, pero la búsqueda literal sigue usando regex Unicode.

**CI del código incluido en 0.12.62 (commit previo a la documentación final):** build/typecheck de las áreas 2 y 3 correcto; Área 2 **884/884**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590293491. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590293450. El resultado global concluyó failure por tres pruebas externas de Área 1 (320, 961, 963: validación de recursos XML/UCD) y un test de Área 3 (601: contrato/catálogo de códigos regionales). Los pasos de Área 2 y las integraciones terminaron en verde.

**Deuda restante:** narrative-graph-envelope.ts sigue comparando excerpt/actionPhrase con NFC+case-fold del runtime. El envelope no recibe ni serializa el idioma de origen del documento; migrarlo correctamente requiere un cambio versionado del contrato y pruebas en ambos lados, no una inferencia silenciosa. También quedan conversiones de minúsculas auxiliares/identificadores y regex de búsqueda, que no son equivalentes a una normalización lingüística completa.

La vista propia sigue siendo un subconjunto canónico explícito: no declara NFC/NFD total, CaseFolding completo, reordenación canónica completa ni UAX #29 completo. OWN-02-01 sigue parcialmente cerrada por la ausencia de lockfile para transitivas y por la falta de expedientes independientes de procedencia/revisión para las tablas. OWN-02-02 continúa en progreso.

**Prioridad P0 sin cambios:** no hay corpus literario/dialogal humano recibido; G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; los 1.440 recursos léxicos activos, 180 muestras ortográficas y 960 borradores v0.3.0 siguen AI-assisted/pending-native-speaker-review. Interpretación BLOQUEADA.
