> **ACLARACIÓN DATA-189 — 2026-12-06:** los estados `pending-native-speaker-review` y `pending-native-linguistic-review` que aparecen en snapshots y contratos antiguos son etiquetas heredadas, no un requisito vigente de revisión lingüística humana. La evaluación lingüística la realiza el asistente de IA por idioma/tag según DATA-189. Hasta registrar evidencia de esa evaluación, no declarar calidad lingüística, variante o naturalidad validadas. La procedencia assistant-generated-original-draft/sample, humanAuthored:false y not-gold se conserva; los controles de autoría, derechos y privacidad siguen separados.

# OWN-02-01 — Inventario de tablas lingüísticas y técnicas internas

**Área:** 2  
**Fecha de corte:** 2026-12-01  
**Versión:** 0.1.0  
**Estado:** inventario estático inicial; procedencia independiente y revisión experta pendientes

## 1. Propósito y criterio de evidencia

Este inventario identifica tablas, listas de formas, patrones de expresiones regulares y rangos Unicode escritos como literales dentro de los módulos de Área 2. Distingue tablas heurísticas lingüísticas, vocabulario provisional, tablas técnicas Unicode y datos que el módulo recibe como entrada.

La presencia de un literal en un archivo propio acredita dónde está almacenado y qué código lo consume; no prueba por sí sola quién lo redactó ni que haya sido contrastado por hablantes competentes. No se afirma que los términos sean gold ni que tengan cobertura completa. Cuando no hay un expediente independiente de autoría/revisión, el estado se mantiene pendiente.

## 2. Tablas heurísticas lingüísticas internas

| ID | Módulo / símbolo | Alcance declarado | Uso | Estado |
|---|---|---|---|---|
| OWN-TBL-01 | pronoun-antecedents.ts / PRONOUNS_BY_LANGUAGE | es, pt, en | Valida referencias pronominales explícitas ya identificadas por otra capa | Literal interno; revisión lingüística independiente no registrada |
| OWN-TBL-02 | implicit-subject-candidates.ts / FIRST_PERSON_FORMS | es, pt | Perfiles de formas verbales de primera persona para detectar sujetos tácitos candidatos | Literal interno; revisión morfológica y cobertura regional pendientes |
| OWN-TBL-03 | implicit-subject-candidates.ts / SUBORDINATE_FUNCTIONS | es, pt | Asocia marcadores subordinantes a funciones temporales, causales, concesivas, condicionales, finales o locativas | Literal interno; clasificación heurística, revisión sintáctica pendiente |
| OWN-TBL-04 | relative-clause-candidates.ts / CONNECTORS | es, pt, en | Conectores relativos para proponer cláusulas parentéticas/restrictivas | Lista finita; revisión por variante pendiente |
| OWN-TBL-05 | relative-clause-candidates.ts / FINITE_VERB_PATTERNS | es, pt, en | Patrones de superficie que ayudan a descartar fragmentos sin verbo finito aparente | Regex heurísticas; no son analizadores morfológicos completos |
| OWN-TBL-06 | shared-subject-candidates.ts / FINITE_VERBS | es, pt, en | Formas verbales candidatas en estructuras coordinadas con sujeto compartido | Literal interno; cobertura limitada y revisión morfológica pendiente |
| OWN-TBL-07 | shared-subject-candidates.ts / COORDINATORS | es, pt, en | Conectores coordinantes reconocidos por el extractor | Lista finita; no cubre todos los usos discursivos ni regionales |
| OWN-TBL-08 | source-text-units.ts / PROVISIONAL_WORDS | zh, ja, th | Semillas provisionales para longest-match en segmentos sin espacios | Explícitamente provisional; no es diccionario, gold ni corpus humano |

### 2.1 Límites operativos

- Los extractores devuelven candidatos, evidencias y limitaciones; estas listas no convierten una coincidencia en interpretación confirmada.
- Las listas de español y portugués no certifican todas sus variedades nacionales o regionales.
- Los patrones ingleses y los conectores relativos son finitos y producen falsos negativos fuera de sus entradas.
- PROVISIONAL_WORDS solo está declarado para zh/ja/th. Los otros 27 idiomas no reciben cobertura léxica implícita a través de esta tabla.
- Los catálogos de entidades, lexicones de acciones, marcadores discursivos y perfiles descriptivos suministrados como input son datos de entrada separados. narrative-object-event-mentions.ts no incorpora por sí mismo un lexicón completo de acciones; valida el lexicón que recibe. Los perfiles descriptivos requieren evidencia y aprobación en su propio contrato.

## 3. Tablas técnicas Unicode internas

| ID | Módulo / estructura | Función | Alcance y límite |
|---|---|---|---|
| OWN-UCD-01 | project-unicode-view.ts / DECOMPOSITIONS | Descomposición algorítmica y pares seleccionados para una vista de búsqueda reversible | Latin-1/Latin Extended-A seleccionados, tonos griegos, Ё y Hangul; no es NFC/NFD completo |
| OWN-UCD-02 | project-unicode-view.ts / foldCase | Case-fold explícito para un subconjunto y regla tr | ASCII, Latin-1, rangos griegos/cirílicos seleccionados, ß→ss y excepciones enumeradas; no es Unicode CaseFolding completo |
| OWN-UCD-03 | project-unicode-view.ts / WHITESPACE_RANGES | Identificación de espacios para colapso opcional | Lista interna enumerada; no se declara una copia íntegra de PropList.txt |
| OWN-UCD-04 | source-surface-observations.ts / SCRIPT_RANGES y COMBINING_RANGES | Clasificación superficial de escrituras y marcas | Rangos iniciales seleccionados; no es UCD completo ni implementa ISO 15924 o UAX #9 completos |
| OWN-UCD-05 | grapheme-segmentation.ts / rangos Extend, SpacingMark, Prepend, controles y reglas de unión | Segmentación de grafemas del proyecto | Implementación propia parcial; no declara UAX #29 completo ni tablas Unicode exhaustivas |
| OWN-UCD-06 | source-structure-observations.ts y source-text-units.ts / WHITESPACE_CODE_POINTS y clases de puntuación | Separación estructural y unidades provisionales | Reglas internas acotadas; no sustituyen segmentación lingüística validada por idioma |

Estas tablas son código/datos técnicos internos y no un paquete Unicode descargado. La revisión de exactitud de cada intervalo, propiedad y equivalencia sigue pendiente; no debe presentarse como una versión completa del Unicode Character Database.

## 4. Migración de normalización propia: pronombres

En esta iteración se migró pronoun-antecedents.ts:

- Antes: String.prototype.normalize("NFC") + toLowerCase() en la validación de referencias.
- Ahora: normalizeProjectLookupKey(value, { language }) desde project-unicode-view.ts.
- Los conjuntos de formas admitidas se normalizan con la misma vista interna por idioma.
- La evidencia sigue exigiendo coincidencia literal de offsets UTF-16; la normalización solo se utiliza para comparar la forma.
- La prueba cubre Él y E + COMBINING ACUTE + l en español, confirma el mismo candidato y verifica que el excerpt/offset original no se altera.
- La salida incluye una limitación explícita sobre equivalencias Unicode no enumeradas.

La migración es deliberadamente parcial: el módulo solo contiene listas de es/pt/en y no se amplía a los 30 idiomas.

También se migraron narrative-object-event-mentions.ts y literary-narrative-provider.ts: las claves de duplicado del lexicón de acciones y de marcadores contextuales se generan con normalizeProjectLookupKey usando el idioma del snapshot. La coincidencia literal en el texto sigue usando RegExp /giu.

En la cadena acción-relación también migraron narrative-action-relation-candidates.ts, narrative-action-relation-review.ts y narrative-action-relation-graph.ts. Comparten la vista propia con el idioma del snapshot y mantienen el fragmento de evidencia original. implicit-subject-candidates.ts construye una vista reversible por oración y devuelve offsets fuente a través de originalStarts/originalEnds para verbos, coordinadores y subordinadores. verbal-ellipsis-candidates.ts usa normalizeProjectLookupKey para las claves de preposición; su búsqueda literal sigue siendo RegExp /giu. Estas migraciones cubren claves/validación, no sustituyen todos los patrones de superficie ni declaran case-fold Unicode completo.

## 5. Uso restante de APIs Unicode del runtime

En el barrido de módulos actual queda una comparación NFC/case-fold del runtime para frases de acción en narrative-graph-envelope.ts. Ese envelope actualmente no transporta el idioma de origen, por lo que primero debe ampliarse el contrato antes de usar una vista Unicode dependiente de idioma.

- narrative-graph-envelope.ts: comparación de excerpt y actionPhrase mediante NFC/case-fold sin idioma de origen.


Otros toLowerCase() detectados operan sobre identificadores, tags BCP-47, hashes, tipos o palabras inglesas auxiliares; se deben evaluar en su contexto antes de clasificarlos como dependencia de normalización lingüística.

**Corrección frente a la auditoría previa:** en el estado actual, entity-mentions.ts y reviewed-descriptive-references.ts importan project-unicode-view.ts y mantienen mapas de offsets. La atribución previa de Intl.Segmenter a esos dos módulos ya no es correcta. pronoun-antecedents.ts también migró en el commit e4dcd0b6. Este inventario no afirma que todas las APIs runtime se hayan eliminado del paquete.

## 6. Procedencia, autoría y revisión

Resultado de la inspección:

- No se encontraron imports de paquetes de terceros para estas tablas ni archivos de corpus externos asociados a ellas en los módulos descritos.
- La implementación y sus literales están versionados dentro del código de Área 2.
- No existe aún un manifiesto por tabla que registre persona creadora, fecha de redacción, fundamento semántico, ejemplos gold, idioma/variante revisados y evidencia de adjudicación.
- Por tanto, el estado de revisión de los ocho grupos lingüísticos se considera **pendiente**. El hecho de estar dentro del repositorio no equivale a aprobación humana. En este corte hay diez consumidores que ya usan la vista Unicode propia: entity-mentions.ts, reviewed-descriptive-references.ts, pronoun-antecedents.ts, narrative-object-event-mentions.ts, literary-narrative-provider.ts, narrative-action-relation-candidates.ts, narrative-action-relation-graph.ts, narrative-action-relation-review.ts, implicit-subject-candidates.ts y verbal-ellipsis-candidates.ts (solo claves de preposición).
- Las tablas técnicas Unicode también requieren un procedimiento de revisión de rangos y vectores internos; mientras tanto mantienen los límites declarados en las APIs.

No se deben agregar nuevas entradas a estas tablas ni elevar su cobertura sin actualizar este inventario, la evidencia de origen, las pruebas por variante y el estado de revisión.

## 7. Dependencias y lockfile

2/package.json declara cero dependencias directas de runtime y TypeScript como única devDependency. No se encontró lockfile (package-lock.json/npm-shrinkwrap.json) en 2/. Esto deja el árbol transitivo de las herramientas de desarrollo sin fijar; la auditoría estática no certifica las versiones exactas instaladas ni cada dependencia transitoria. No se agrega un lockfile generado sin una resolución controlada y revisada.

## 8. Próximas tareas OWN-02-02

1. Completar vectores gold propios para descomposición, case-fold, turco, marcas combinantes y offsets por escritura.
2. Implementar ordenación canónica de marcas con una tabla interna acotada y evidencia explícita; no afirmar NFC/NFD completo.
3. Migrar gradualmente los cinco módulos que conservan normalize()/toLocaleLowerCase() para claves de texto, con pruebas de equivalencia y offsets por idioma; no reemplazar a ciegas las operaciones NFD.
4. Inventariar cada tabla con evidencia de autoría, idioma/variante, revisión humana y límites.
5. Mantener los extractores como parciales donde no hay tablas/gold; no extrapolar listas a los 30 idiomas.

**OWN-02-01 permanece PARCIALMENTE CERRADA:** el manifiesto directo y las pruebas estáticas de imports/procesos/red están cubiertos; siguen abiertos el árbol transitivo no fijado y la evidencia independiente de procedencia/revisión de las tablas. OWN-02-02 permanece en progreso. No se abre interpretación ni se altera G-DATA-30/G-EXTRACT-30.


## 9. Migraciones adicionales OWN-02-02 — 0.12.61/0.12.62 (2026-12-01)

Se migraron cinco consumidores adicionales además de entity-mentions, reviewed-descriptive-references y pronoun-antecedents:

- narrative-object-event-mentions: deduplicación de frases del lexicón/markers por idioma.
- literary-narrative-provider: deduplicación de marcadores de contexto.
- narrative-action-relation-candidates: comparación de excerpt y actionPhrase.
- narrative-action-relation-review: validación de frase revisada y evidencia.
- narrative-action-relation-graph: comprobación de evidencia antes de proyectar la arista.
- implicit-subject-candidates: comparación de verbos, coordinadores y subordinadores sobre una vista reversible; remapea coincidencias al texto original.
- verbal-ellipsis-candidates: normalización de claves de preposición por idioma.

En total, **10 consumidores** usan la vista propia para alguna función de clave/validación. La búsqueda literal basada en expresiones regulares aún conserva sus reglas y limitaciones. No se declara eliminación global de regex runtime, NFC/NFD completo ni UAX #29 completo.

El comparador de narrative-graph-envelope.ts queda pendiente: el envelope valida frases sin transportar idioma de origen. No se debe aplicar la vista dependiente de idioma hasta ampliar y versionar ese contrato con pruebas de los dos productores/consumidores.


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
