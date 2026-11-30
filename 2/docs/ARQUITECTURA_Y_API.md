# Arquitectura y API — Inteligencia Narrativa

**Paquete:** motor-literario-narrative-intelligence  
**Versión actual:** 0.5.0  
**Contrato de integración:** 1.0.0  
**Runtime:** TypeScript compilado a JavaScript ESM, sin servicios remotos.

## 1. Objetivo de esta versión

La versión 0.1.0 ofrece una capacidad estrecha y verificable: localizar las formas canónicas y alias de entidades ya registradas dentro de una instantánea documental del mismo proyecto. No pretende ser todavía un extractor general de personajes, lugares, objetos, eventos o relaciones.

La operación pública principal es discoverEntityMentions. Devuelve hallazgos con evidencia literal y estado supported o ambiguous. Los homónimos permanecen como candidatos simultáneos; nunca se fusionan fichas.

## 2. Estructura

- src/contracts.ts: tipos serializables alineados semánticamente con el contrato compartido.
- src/evidence.ts: validación de instantáneas, solicitudes, límites y evidencia UTF-16.
- src/entity-mentions.ts: normalización Unicode, búsqueda exacta y vinculación a catálogo.
- src/adapter.ts: adaptador público de narrative-intelligence.
- src/index.ts: única entrada pública.
- tests/entity-mentions.test.mjs: pruebas reproducibles sobre el build ESM.
- docs/: auditoría, diseño y registro técnico del área.

## 3. Evidencia y offsets

Los offsets start/end son unidades UTF-16 sobre DocumentSnapshot.text; start es inclusivo y end exclusivo. No se normaliza ni reescribe el texto fuente. Para comparar formas nominales, se normalizan segmentos de grafema a NFC y minúsculas; un mapa conserva los rangos UTF-16 originales de cada unidad normalizada. El excerpt de cada evidencia se obtiene de la cadena original, no de la forma normalizada.

Toda evidencia vigente debe:
- pertenecer al documentId y revision exactos de la instantánea;
- tener un intervalo seguro, no vacío y dentro del texto;
- respetar el límite de fragmento;
- coincidir exactamente con text.slice(start, end);
- no estar marcada como stale.

Una evidencia histórica o de otra revisión no respalda una afirmación de la revisión actual.

## 4. Resolución de nombres

Se indexan canonicalName y aliases del catálogo dentro del mismo projectId. La búsqueda:
- es literal, Unicode y sensible a límites de palabra;
- ordena primero las formas más largas para evitar que una forma corta eclipse un nombre compuesto;
- agrupa formas normalizadas compartidas y conserva todos sus entityId;
- deduplica el mismo ID cuando una forma figura como nombre y alias;
- ordena candidatos y resultados de forma determinista.

Una coincidencia única produce status supported. Una forma vinculada a dos o más IDs produce status ambiguous. No se usa similitud fonética, distancia de edición, embeddings, inferencia contextual ni fusión automática. No se detectan nombres nuevos que no estén en el catálogo.

## 5. Límites de recursos

| Recurso | Límite |
|---|---:|
| Texto de una instantánea | 2.000.000 unidades UTF-16 |
| Fragmento de evidencia | 10.000 unidades UTF-16 |
| Entidades del catálogo | 5.000 |
| Alias por entidad | 100 |
| Longitud de cada forma nominal | 160 unidades UTF-16 |
| Formas nominales globales | 10.000 |
| Longitud del patrón compilado | 250.000 unidades |
| Hallazgos por llamada | 10.000 |

Al alcanzar maxMentions, el resultado pasa a partial e incluye advertencia y omisión explícitas. La cantidad de coincidencias posteriores no se calcula. Los límites no sustituyen un presupuesto de tiempo del anfitrión.

## 6. Adaptador

NarrativeIntelligenceAdapter declara areaId narrative-intelligence, version 0.1.0 y contractVersion 1.0.0. Solo anuncia entity-mention-linking.exact-catalog. Su validateRequest comprueba la estructura común y rechaza operaciones que esta versión no implementa.

El anfitrión debe invocar discoverEntityMentions únicamente como respuesta a una operación solicitada. La carga de documentos no inicia este análisis de forma autónoma.

## 7. Limitaciones conocidas

- El catálogo de entrada es una referencia de entidades ya construida; esta capacidad no genera fichas.
- La coincidencia nominal no resuelve pronombres, sujetos omitidos, descripciones, hablantes ni correferencia.
- No interpreta el rol de la entidad en una oración y no deduce acciones, relaciones, tiempo o causalidad.
- Una forma ambigua se conserva; la decisión exige revisión o una capa posterior.
- Se requiere Intl.Segmenter para mantener el mapeo de grafemas/offsets durante la normalización Unicode.
- El paquete todavía requiere ejecución de typecheck y pruebas en Node 22 o superior.

## 8. Compatibilidad

Los tipos comunes siguen el contrato 1.0.0. No se modifica la copia del contrato ni ningún archivo externo a la carpeta 2.


## 9. Propuestas de menciones descriptivas

La operación discoverDescriptiveMentionCandidates localiza aposiciones nominales inmediatamente posteriores a menciones detectadas por el catálogo de entidades. Acepta artículos españoles, portugueses e ingleses y un conjunto acotado de conectores nominales. Para evitar tomar una oración principal como descripción, exige que la frase quede delimitada por coma o raya.

Cada hallazgo incluye dos evidencias independientes: el nombre/alias que sirve de ancla y la frase descriptiva propuesta. Un único anclaje produce estado candidate; varios IDs que comparten la forma nominal producen ambiguous. La carga incorpora reviewStatus candidate. No se guarda el descriptor, no se convierte en alias y no se presenta como atributo confirmado.

El matcher usa una expresión regular sticky posicionada en el offset del ancla mediante lastIndex; evita crear una copia del sufijo restante para cada mención. El límite por defecto es de 2.000 propuestas y el máximo configurable es 5.000. Si se excede, la respuesta pasa a partial e informa de advertencias y omisiones. La operación del adaptador es descriptive-mention-candidates, con capacidad descriptive-mention-candidates.apposition.

Fuera de alcance de esta versión: descripciones sin ancla nominal, adjetivos predicativos, cláusulas relativas, perfiles de descripciones previamente revisadas y resolución de correferencia.


## 10. Vinculación de perfiles descriptivos previamente aprobados

La operación discoverReviewedDescriptiveReferences busca menciones de etiquetas de perfil que hayan sido aprobadas de forma explícita. Cada etiqueta lleva review.status=approved, un reviewId, reviewedAt y sourceEvidence. El texto aprobado debe coincidir exactamente con el excerpt de esa evidencia. El llamador proporciona sourceSnapshots para instantáneas históricas; la instantánea objetivo se incorpora automáticamente. Se verifica documento, revisión, offsets, vigencia y fragmento literal antes de crear el índice.

Las etiquetas se normalizan a NFC, minúsculas y espacios simples. El texto objetivo se normaliza por grafema, manteniendo un mapa a offsets UTF-16 absolutos del texto original. La coincidencia exige límites Unicode de palabra. Varias etiquetas del mismo texto que pertenezcan a diferentes personajes producen un hallazgo ambiguous con todos los IDs. Una única identidad produce candidate; nunca se da por confirmada la correferencia en el capítulo actual.

Límites: 5.000 perfiles/personajes por llamada; 100 etiquetas por perfil; 20.000 etiquetas agregadas; 500 instantáneas de procedencia; 25.000.000 unidades UTF-16 agregadas de procedencia; 120 unidades UTF-16 por etiqueta; patrón máximo de 250.000 unidades; 2.000 menciones por defecto y 5.000 máximo configurable. El estado partial incluye advertencias y omisiones cuando se alcanza el máximo.

La capacidad del adaptador es descriptive-reference-linking.approved-profiles; operación descriptive-reference-linking. No se infieren paráfrasis, flexiones, pronombres ni relaciones contextuales. Las revisiones aprobadas solo autorizan usar el perfil como fuente candidata; no convierten automáticamente cada coincidencia posterior en identidad confirmada.


### Variantes morfológicas aprobadas

`ApprovedDescriptiveLabel` conserva sus campos originales y admite el arreglo opcional `variants`. Cada `ApprovedDescriptiveVariant` incluye `text`, `sourceEvidence`, `review` y `dimensions`. La variante es una forma literal diferente, no una regla de transformación. La revisión de la variante debe estar aprobada y tener su propio `reviewId` y `reviewedAt`; la evidencia debe coincidir exactamente con una instantánea del proyecto.

Las dimensiones admitidas son `gender`, `number`, `degree`, `person`, `tense` y `other`. Se exige al menos una dimensión sin duplicados. El resultado identifica `formKind` como `base` o `inflectional-variant`; la variante incluye `variantOfReviewId`, `variationDimensions`, su propia `reviewId` y `profileEvidence`. La coincidencia nueva sigue siendo candidate o ambiguous.

Límites: 20 variantes por forma base; 100 formas aprobadas por perfil contando formas base y variantes; 20.000 formas aprobadas globales. Los IDs de revisión no se pueden reutilizar dentro de un perfil. Las formas normalizadas duplicadas se rechazan. No se generan flexiones, no se aplican reglas lingüísticas, ni se infieren paráfrasis o sinónimos.

## 11. Evaluación de antecedentes pronominales

La operación pública `discoverPronounAntecedentCandidates` recibe referencias pronominales ya identificadas por una capa anterior. Cada referencia contiene `role` (`speaker` o `addressee`), `pronoun`, `resolutionStatus: "unresolved"` y evidencia exacta del texto de la revisión actual. Este módulo no escanea texto para descubrir pronombres ni sustituye al productor de referencias.

El módulo valida el pronombre contra un vocabulario acotado por idioma:
- Español: él, ella, ellos, ellas, le, les, lo, la, los, las.
- Portugués: ele, ela, eles, elas, lhe, lhes, o, a, os, as.
- Inglés: he, she, they, him, her, them, it, its.
- Idioma und: unión de los vocabularios anteriores.

Para cada referencia obtiene menciones nominales exactas del catálogo de entidades, descarta entidades que no sean character y considera solo las menciones anteriores del mismo párrafo. Se limita a 1.200 unidades UTF-16 por defecto y 20.000 como máximo configurable. De cada personaje conserva la mención más próxima. Los candidatos se ordenan por distancia ascendente y luego por ID estable.

Estados:
- `candidate`: una entidad con mención nominal anterior.
- `ambiguous`: dos o más entidades posibles.
- `insufficient-evidence`: ninguna mención elegible.
- `resolutionStatus` permanece siempre en `not-confirmed`; la compatibilidad gramatical permanece en `not-assessed`.

Límites: máximo 5.000 referencias y 5.000 evaluaciones por llamada. El truncamiento declara estado partial, warning y número exacto de referencias omitidas. Se rechazan evidencias duplicadas, de otra revisión, stale o con excerpt no literal.

La capacidad de adaptador es `pronoun-antecedent-candidates.explicit-references`; la operación es `pronoun-antecedent-candidates`. No se infieren género, número, persona, función sintáctica, paráfrasis ni correferencia. El anfitrión debe aportar referencias explícitas creadas por un detector previo; este paquete solo evalúa antecedentes nominales candidatos.


## 12. Detección de cláusulas relativas parentéticas y restrictivas

La operación pública es `discoverRelativeClauseCandidates`; la operación del adaptador es `relative-clause-candidates`. Se conserva la capacidad anterior `relative-clause-candidates.explicit-incises` y se anuncia además `relative-clause-candidates.parenthetical-and-restrictive`.

Entrada:
- `snapshot`: instantánea documental, idioma y revisión.
- `entities`: catálogo de entidades del mismo proyecto. La mención nominal literal sirve de ancla.
- `maxCandidates`: 2.000 por defecto, 5.000 máximo.
- `maxClauseLength`: 240 unidades UTF-16 por defecto, 600 máximo.
- `maxAnchorMentions`: 10.000 máximo.

Los resultados añaden `clauseType`, con valores `parenthetical` o `restrictive`. `openingDelimiter` conserva la coma, raya o paréntesis cuando existe; para una relativa restrictiva sin apertura explícita vale `null`. Cada resultado mantiene `reviewStatus: "candidate"`, independientemente de que la identidad del ancla sea única o ambigua.

### Perfiles iniciales

Los conectores se ordenan por longitud para preferir primero las expresiones más específicas. La lista es un inventario inicial y no una gramática completa.

- **Español:** `que`, `quien/quienes`, `cuyo/cuya/cuyos/cuyas`, `el/la/los/las que`, `el/la/los/las cual(es)`, `lo cual`, `de la que`, `con la que`, `por la que`, `sobre la que`, `en los que`, `de los cuales`, `a quien`, `donde`, `cuando` y `como`.
- **Portugués:** `que`, `quem`, `cujo/cuja/cujos/cujas`, `o/a/os/as que`, `o/a/os/as qual(is)`, `com quem`, `de quem`, `para quem`, `com o/a qual`, `em que`, `onde`, `quando` y `como`.
- **Inglés:** `that`, `who/whom/whose`, `which`, `where`, `when`, `why`, `to/with/from/of/by/about whom`, `in/on/at/for which`, `whoever`, `whomever`, `whatever` y `whichever`.

No se combinan los inventarios cuando `language` es `und`. En ese caso, el extractor devuelve `partial`, sin hallazgos y con advertencia/omisión explícitas. Primero se debe determinar el idioma y la variante.

### Cláusulas parentéticas

Se aceptan coma, raya em, raya en o paréntesis como delimitador inicial y su correspondiente cierre. El conector debe aparecer inmediatamente después (con espacios horizontales opcionales), debe haber al menos una forma verbal finita reconocible y no se puede cruzar un punto, punto y coma o salto de línea. Se conservan tres evidencias independientes:
1. La mención nominal exacta que sirve de ancla y todos sus candidatos.
2. El conector literal.
3. El inciso desde el conector hasta antes del delimitador de cierre.

### Subconjunto conservador de cláusulas restrictivas

También se examina una relativa sin delimitador cuando un conector reconocido sigue al ancla, separado por espacios horizontales. El segmento debe contener al menos dos formas verbales finitas reconocibles antes de puntuación de límite o salto de línea. La primera forma se toma como predicado de la relativa y la siguiente como estimación del predicado principal. En inglés se agrupan algunas secuencias auxiliares + participio para evitar que se confundan con dos predicados.

La detección se abstiene cuando encuentra un coordinador inmediatamente antes del segundo predicado o un marcador de otra cláusula entre los dos predicados. El límite se estima antes del segundo predicado y se mantiene como candidato. Esta regla es deliberadamente conservadora: puede omitir estructuras correctas y no garantiza que el primer verbo pertenezca a la relativa ni que el segundo pertenezca a la principal.

### Estados, evidencia y límites

Si el ancla coincide con varias entidades, el hallazgo es `ambiguous` y conserva todos los IDs; con una sola entidad es `candidate`. Los estados nunca confirman correferencia ni contenido narrativo. Las evidencias conservan offsets UTF-16 de la revisión recibida y sus fragmentos deben coincidir literalmente con el texto.

La detección de verbos es léxica y limitada a los perfiles experimentales ES/PT/EN; no es un parser sintáctico ni demuestra cobertura integral de esos idiomas. No cubre de forma fiable coordinaciones internas, subordinación compleja, sujetos compartidos, elipsis, relativos sin conector listado, relativas con verbo no reconocido ni anclas que no estén en el catálogo. Los límites de candidatos, longitud y menciones se mantienen; cualquier truncamiento se comunica mediante `partial`, advertencias y omisiones.

El contenido detectado no se convierte en atributo, acción, relación, hecho ni canon confirmado. La aprobación humana es un paso posterior e independiente.


## 13. Candidatos de sujeto compartido en predicados coordinados

La operación pública es `discoverSharedSubjectCandidates`; la operación del adaptador es `shared-subject-candidates`; la capacidad anunciada es `shared-subject-candidates.coordinated-predicates`.

Entrada:
- `snapshot`: instantánea documental, idioma y revisión.
- `entities`: catálogo de entidades del mismo proyecto. Solo se consideran anclas cuyo tipo sea `character`, `person` o `personaje`.
- `maxCandidates`: 1.000 por defecto, 3.000 máximo.
- `maxAnchorMentions`: 10.000 máximo, heredado del vinculador nominal.
- `maxSentenceLength`: 1.200 unidades UTF-16 por defecto, 10.000 máximo; mínimo permitido 80.

### Patrón aceptado

Se propone un sujeto compartido únicamente cuando se cumplen todas estas condiciones:

1. El nombre o alias catalogado aparece como primer elemento léxico de la oración (se toleran espacios y marcas de apertura de cita).
2. El primer verbo finito reconocido sigue al nombre, separado solo por espacios horizontales.
3. Un segundo verbo finito reconocido está coordinado con el anterior mediante una conjunción incluida en el perfil lingüístico.
4. Después de la conjunción solo hay espacios horizontales antes del siguiente verbo. Por tanto, si hay un sujeto nominal o pronombre explícito en esa posición, no se propone el vínculo.
5. Los predicados permanecen dentro de la misma oración, sin cruzar los límites de puntuación o salto de línea usados por el segmentador conservador.

El inventario de verbos y conjunciones es cerrado y experimental para español, portugués e inglés. Puede ampliarse con fixtures por variante; no se transfieren reglas a otros idiomas. Si `language` vale `und`, la operación devuelve `partial`, sin hallazgos y con la razón de abstención.

### Evidencia y estado

Cada candidato conserva:
- evidencia del nombre/alias que aporta el sujeto explícito;
- evidencia independiente de cada predicado coordinado;
- evidencia independiente de cada conjunción.

La identidad del sujeto procede del catálogo. Los homónimos de persona permanecen en estado `ambiguous` y conservan todos sus IDs. Un único ID produce estado `candidate`, nunca `supported`. El resultado incluye `subjectOfFirstPredicate: "explicit-anchor"` y `subjectOfFollowingPredicates: "omitted-at-predicate-onset"`; esta última etiqueta describe la posición textual, no una correferencia sintáctica demostrada.

### Límites y abstenciones

Este módulo no analiza árboles sintácticos ni detecta libremente verbos. Solo reconoce formas de una lista acotada; un verbo no incluido causa una omisión. La restricción de que el verbo siga inmediatamente a la conjunción evita muchas estructuras con sujeto explícito, pero no demuestra que el mismo participante sea el sujeto semántico de todos los predicados. Un nombre nuevo ausente del catálogo, una oración con sujeto elíptico no coordinado, una construcción con clíticos/adverbios entre conjunción y verbo, o una forma verbal no listada puede quedar fuera o requerir revisión.

No se extraen acciones, roles semánticos, causalidad ni hechos confirmados. No se actualiza el catálogo ni el manuscrito. Los resultados deben consumirse como candidatos de estructura y no como coreferencia resuelta.


## 14. Candidatos de elipsis verbal por gapping preposicional

La operación pública es `discoverVerbalEllipsisCandidates`; la operación del adaptador es `verbal-ellipsis-candidates`; la capacidad anunciada es `verbal-ellipsis-candidates.prepositional-gapping`.

**Identificador de backlog:** `2-NAR-005-VERBAL-GAPPING-01`.

### Alcance inicial

Se reconoce exclusivamente un patrón experimental de gapping en el que:
1. Una mención catalogada de persona inicia la oración.
2. Un verbo finito reconocido sigue a esa mención, separado solo por espacios horizontales.
3. El primer miembro tiene un complemento que comienza con una preposición reconocida.
4. Una conjunción coordinante precede inmediatamente a una segunda mención catalogada de persona.
5. La segunda persona va seguida inmediatamente (se permiten espacios y coma) por otra preposición con la misma clave normalizada.
6. Ambos complementos contienen texto léxico y no se reconoce otro verbo finito después del sujeto del segundo miembro.

Ejemplos ilustrativos del patrón: «Ana fue al mercado y Bruno a la tienda»; «Ana foi ao mercado e Bruno à loja»; «Ana went to the market and Bruno to the store». Se normalizan contracciones de preposición para comparar estructura, pero la evidencia conserva la forma literal original («al»/«a», «ao»/«à»).

### Evidencia y tratamiento

Cada candidato incluye evidencia separada del primer sujeto, predicado explícito antecedente, preposición y complemento del primer miembro, conjunción, segundo sujeto, preposición paralela y complemento del segundo miembro. `possiblePredicateAntecedent` contiene exclusivamente la forma verbal explícita observada.

`omittedPredicateEvidence` siempre vale `null`: no existe un fragmento literal de texto para el material omitido. `reconstructionStatus` permanece `not-reconstructed`; la operación no inserta el verbo ni afirma que la elipsis esté demostrada. Homónimos en cualquiera de los dos sujetos producen `ambiguous` y retienen todos los IDs.

### Idiomas, límites y abstención

Inventarios iniciales cerrados para español, portugués e inglés. No implica cobertura completa de esos idiomas ni compatibilidad con otros perfiles. Cuando `language` es `und`, la operación devuelve `partial`, sin hallazgos y con advertencias/omisiones. Los presupuestos limitan candidatos, menciones y longitud de oración; el agotamiento se informa.

No se cubre el gapping sin complemento preposicional paralelo, la coordinación nominal/verbal de otros tipos, la elipsis en diálogo, las construcciones con sujeto omitido no catalogado, ni relaciones sintácticas entre cláusulas. La repetición de una preposición es una señal estructural débil y puede aparecer sin elipsis; la ausencia de un verbo listado tampoco demuestra que el texto lo omita. Para reducir falsos positivos, el detector se abstiene si el complemento contiene otra mención de persona del catálogo, si aparece una tercera persona después del segundo sujeto o si reconoce varios verbos en el primer miembro. El resultado siempre requiere revisión.


## 15. Candidatos de sujeto gramatical implícito de primera persona

La operación pública es `discoverImplicitSubjectCandidates`; la operación del adaptador es `implicit-subject-candidates`; la capacidad anunciada es `implicit-subject-candidates.first-person-onset`.

**ID del subentregable:** `2-NAR-005-IMPLICIT-SUBJECT-FIRST-PERSON-01`.

### Patrón cubierto

Detecta únicamente formas finitas enumeradas de primera persona singular o plural como primera palabra léxica de una oración en español o portugués. Se permiten espacios iniciales y marcas tipográficas de apertura de cita/paréntesis. La búsqueda se limita a los inventarios versionados dentro de `FIRST_PERSON_FORMS`; no genera conjugaciones productivas.

La forma se normaliza a NFC/minúsculas solo para su comparación. La evidencia conserva el token original exacto y los offsets UTF-16 de la instantánea, incluso cuando el acento de entrada está descompuesto.

### Interpretación sin resolver identidad

Cada hallazgo permanece en estado `candidate` y contiene:
- persona gramatical: `first`;
- número gramatical: `singular` o `plural`;
- rol deíctico: `speaker` o `speaker-group`;
- `referentEntityIds: []` y `referentResolution: "unresolved"`;
- evidencia literal del verbo y offset estimado del slot de sujeto no expresado.

El módulo no asigna «yo» o «nosotros» a narrador, autor o personaje. En plural tampoco identifica a los integrantes del grupo. La salida describe una señal morfológica candidata, no una entidad resuelta.

### Idiomas y abstenciones

Los perfiles iniciales cubren solo español y portugués. Para inglés y `und` se devuelve `partial`, sin hallazgos y con advertencias/omisiones explícitas. No se detectan primera persona precedida por adverbios («Ayer llegué»), sujetos omitidos de segunda/tercera persona, imperativos, subordinadas ni verbos fuera de la lista.

Se excluyeron deliberadamente del inventario tres formas ambiguas: español `di` (imperativo de `decir`), portugués `ri` (imperativo de `rir`) y `vi` en ambos idiomas, por su posible lectura como número romano al comienzo de un título/apartado. Añadir formas exige fixtures que prueben su discriminación morfológica y contextual.

Una forma verbal inicial puede aparecer en un título, cita, fragmento o uso metalingüístico. Por ello, la detección no confirma que una oración completa tenga sujeto nulo ni resuelve su referente. La evaluación humana y un análisis sintáctico son necesarios antes de elevar el estado.


## 16. Adaptador de entrada del modelo canónico TXT/Markdown

**ID:** `2-NAR-002-CANONICAL-DOCUMENT-ADAPTER-01`  
**Contrato de entrada:** `canonical-text-document.v1.0.0`  
**API:** `adaptCanonicalTextDocument(input)`  
**Ubicación:** `src/canonical-document-adapter.ts`

El adaptador consume por estructura de datos el modelo canónico 1.0.0 de documento TXT/Markdown y lo convierte en la `DocumentSnapshot` local de Inteligencia Narrativa. Mantiene además un índice inmutable de nodos, el orden de lectura, los metadatos de origen, el mapa byte↔UTF-16, la integridad, incidencias y procedencia. No importa ni ejecuta código de Carpeta 1: los tipos wire se declaran localmente y se validan en tiempo de ejecución.

### Conversión y procedencia

- Identidad `projectId`, `documentId` y `revision`: copia exacta; no genera ni reemplaza IDs.
- Texto: se conserva literalmente, sin normalización, corrección, reconstrucción ni truncamiento.
- Formato: acepta únicamente `txt` y `md`; no renombra formatos no compatibles.
- Fuente: conserva nombre de archivo como metadato, codificación, BOM, byteLength, longitud UTF-16, líneas y checkpoints de offset map.
- Estructura: conserva ID, tipo, orden preorden, relación padre/hijos, rangos, extractos, rangos de línea, atributos declarados y readingOrder.
- Integridad: recalcula nodos, bloques, separadores, ítems, unidades cubiertas y no cubiertas; rechaza contadores incoherentes.
- Incidencias: conserva cada issue y el contador `omittedIssues`; un origen parcial permanece parcial.
- Procedencia: retiene versiones del modelo/segmentador y declara `adapterVersion` propia.

### Idioma y semántica

El modelo canónico 1.0.0 no incluye idioma. El consumidor debe pasar `language` explícitamente (`es`, `pt`, `en` o `und` de acuerdo con el contrato local 1.0.0). Si no lo proporciona, el adaptador usa `und`, añade advertencia y etiqueta `languageSource: "unavailable"`. Nunca adivina el idioma a partir del archivo o del texto. Los códigos fuera de la enumeración vigente se rechazan; ampliar a los otros idiomas requiere coordinación y versionado del contrato compartido, no coerción local.

Tampoco interpreta encabezados como capítulos, escenas, partes ni volúmenes. Los nodos `heading` siguen siendo encabezados estructurales; su significado editorial queda abierto.

### Validaciones y presupuestos

- Esquema canónico y contrato: exactamente `1.0.0`.
- Texto consumible por el paquete: máximo 2.000.000 unidades UTF-16. Si el modelo de origen supera el límite de Carpeta 2, se rechaza completo; no se trunca.
- Nodos: 50.000 por defecto; configurables hasta 100.000. Superar el presupuesto rechaza la entrada y no elimina nodos silenciosamente.
- Incidencias: máximo 10.000; puntos de control byte↔UTF-16: máximo 262.146.
- Verifica encoding/BOM/mapa, monotonicidad y extremos de checkpoints, pares sustitutos, extractos exactos, IDs únicos, orden preorden, enlaces padre/hijo, contención de rangos, atributos según tipo, lectura terminal y contadores de integridad.
- Los objetos devueltos se clonan y congelan; nunca se modifica el modelo de origen.

### API de integración

`NarrativeIntelligenceAdapter.getInputContracts()` anuncia `canonical-text-document.v1.0.0` separado de las capacidades/operaciones narrativas. La conversión de entrada es una preparación de datos del paquete; no se incorpora como operación de análisis especializada ni se exige una solicitud narrativa adicional para preservar el contrato de ingesta. Las operaciones de análisis siguen requiriendo autorización propia del coordinador.

### Límites y verificación

La compatibilidad declarada es con la forma wire del modelo documental 1.0.0 para TXT/Markdown, no una integración de extremo a extremo certificada. El adaptador valida copias de esa forma y sus invariantes, pero todavía falta ejecutar pruebas cruzadas con el generador real de Carpeta 1 y acordar la entrada de idioma. La suite contiene 42 casos definidos, no ejecutados. La validación estructural comprueba líneas reales, recorrido preorden completo y orden de lectura exacto.

Carpeta 1 publica `CanonicalBookModel` 1.0.0, con nodos `book/volume/part/chapter/document` y referencias compactas. `adaptCanonicalBook(input)` adapta el árbol junto con el conjunto completo de modelos documentales. Contrasta cada `documentRef` con el snapshot adaptado y conserva la jerarquía, la procedencia y el `readingOrder` explícitos. No se infieren capítulos, volúmenes ni escenas.


## 17. Adaptador de libro canónico multi-documento

**ID:** `2-NAR-002-CANONICAL-BOOK-ADAPTER-01`  
**API pública:** `adaptCanonicalBook(input)`  
**Módulo:** `src/canonical-book-adapter.ts`  
**Esquema de libro / contrato:** `1.0.0 / 1.0.0`  
**Adaptador de Área 2:** `0.1.0` (paquete `0.11.0`).

### Entrada

Recibe `CanonicalBookModel` 1.0.0 y la lista de modelos documentales canónicos que sus referencias utilizan. Cada entrada documental puede incluir `language`; si se omite, el adaptador documental asigna `und` y advierte que el idioma no está disponible. No se ejecuta detección de idioma.

El modelo de libro no contiene el texto; la lista `documents` es obligatoria y debe contener exactamente un modelo por cada nodo `document`. El adaptador no descarga documentos, no importa código de Área 1 ni reconstruye modelos ausentes.

### Salida

Devuelve identidad/revisión del libro, título si fue declarado, árbol inmutable, `readingOrder`, documentos ya adaptados en el orden editorial y contadores agregados. Cada entrada documental conserva el nodo padre, su orden, título opcional y resultado completo de `adaptCanonicalTextDocument`. Los textos no se concatenan ni se duplican en una cadena de libro.

### Validaciones estrictas

- Esquema/contrato de libro 1.0.0 e identidad exacta `projectId/bookId/revision`; root ID derivado y comprobado.
- Un único nodo raíz `book`; IDs únicos y versionados para contenedores y documentos; una referencia documental por `documentId`.
- Todos y solo los documentos referenciados deben suministrarse; proyecto aislado y revisión, raíz, esquema, estado, formato, bytes y longitud UTF-16 deben coincidir exactamente con cada `documentRef`.
- Contenedores `volume/part/chapter` con título no vacío y procedencia `source-metadata` o `user-declared`; la procedencia debe apuntar a un documento suministrado. La evidencia opcional debe coincidir con el texto literal y respetar límites UTF-16.
- Jerarquía permitida: libro→volumen/parte/capítulo/documento; volumen→parte/capítulo/documento; parte→capítulo/documento; capítulo→documento.
- Orden de hermanos entero, explícito, único y ascendente; array de nodos en preorden real; `readingOrder` exactamente igual a los documentos recorridos.
- Contadores `documentCount/containerCount/nodeCount/completeDocuments/partialDocuments` y estado global coherentes con las referencias.
- Arrays dispersos y accesores se rechazan; entrada no se modifica y las salidas se congelan.

### Presupuestos del adaptador

| Recurso | Predeterminado | Máximo configurable |
|---|---:|---:|
| Documentos | 1.000 | 10.000 |
| Contenedores | 10.000 | 250.000 |
| Nodos totales | 50.001 | 260.001 |
| Texto agregado UTF-16 | 25.000.000 | 100.000.000 |

Los límites son más conservadores que los máximos wire del constructor de libro de Área 1. Se aplican antes de la expansión. Si se supera cualquiera, el adaptador rechaza sin truncar, omitir nodos ni reducir el conjunto documental.

### Estado, procedencia y límites

Un documento parcial hace parcial el libro. También se conserva un estado global partial cuando el constructor EPUB ha omitido recursos no lineales aunque todos los documentos lineales referenciados estén completos; el esquema de libro 1.0.0 no declara por sí solo la causa, así que el adaptador añade una omisión de causa no detallada y no la inventa. Las advertencias y omisiones documentales se prefijan con su documentId para mantener su origen. Los contenedores y títulos se aceptan solo si están presentes en el modelo; no se inventan jerarquías a partir de encabezados. La aceptación estructural no certifica que el TOC/locator sea semánticamente correcto; eso depende de la evidencia/procedencia del constructor y la revisión del usuario.

### Verificación

La suite añadida define 42 pruebas para jerarquía, orden, orden de entrada independiente, referencias exactas, referencias faltantes/extra/duplicadas, proyecto y revisión, procedencia y offsets UTF-16, estados parciales, IDs, contadores, presupuestos, idioma, mutabilidad y determinismo. No se ejecutaron en esta sesión. Falta validar el paquete completo y ejecutar una prueba cruzada en el mismo snapshot con el constructor real de Área 1.


## 18. Adaptador de resultado EPUB canónico de Carpeta 1

**ID:** 2-NAR-002-CANONICAL-EPUB-IMPORT-ADAPTER-01  
**API pública:** adaptCanonicalEpubImport(input)  
**Módulo:** src/canonical-epub-import-adapter.ts  
**Contrato de entrada:** canonical-epub-import.v1.0.0  
**Adaptador de Área 2:** 0.1.0 (paquete 0.12.0).

### Entrada y responsabilidad

Recibe el resultado serializable CanonicalEpubImportResult 1.0.0 producido por el importador EPUB de Carpeta 1: el libro canónico, los documentos TXT derivados por recurso lineal del spine, metadatos spine, referencias al XHTML, saltos de página, separadores entre capítulos, metadatos del archivo y omisiones/advertencias.

El adaptador no importa código de Carpeta 1, no abre ni descomprime ZIP, no analiza XHTML y no vuelve a reconstruir texto. Delega la validación del libro/documentos a adaptCanonicalBook y valida los metadatos EPUB restantes contra esos mismos snapshots.

### Salida preservada

- Libro adaptado y documentos en orden editorial del spine.
- Metadatos de archivo EPUB: nombre, MIME, bytes, título, idioma declarado e identificador.
- Referencias spine: índice, IDREF/manifest, href/ruta, tipo de media, título, evidencia de título, rango global y correspondencia con root ID/longitud/bytes UTF-8 del documento derivado.
- Referencias XHTML: offsets locales al documento, excerpt exacto, ruta, spineIndex, ID de elemento, tipo de bloque y offsets de marcado en UTF-16.
- Saltos de página: offset local de texto, etiqueta, ID y offset UTF-16 de marcado.
- Separadores entre capítulos: offsets en el texto combinado EPUB, marcados explícitamente como combined-epub-text; nunca se reutilizan como evidencia de un documento individual.

### Validación y estados

El conjunto de documentos debe coincidir exactamente con spineDocuments y con los nodos document del libro. Se comprueban raíz, longitud de texto y bytes UTF-8 derivados, rango global y orden del spine, correspondencia de título/evidencia, referencias XHTML y sus extractos, offsets de marcado (reinician por cada recurso), saltos de página, separadores exactos entre rangos globales, omisiones y advertencias. La evidencia de títulos matched-in-text debe coincidir con la primera línea completa que iguala exactamente el título literal; una subcadena dentro de una oración no es suficiente. metadata-only exige ausencia de coincidencia de línea completa y no puede llevar evidencia ficticia.

El idioma de fuente se utiliza solo cuando coincide exactamente con el enum compartido (es/pt/en/und). Tags como en-US no se convierten automáticamente: se conserva el tag declarado y el documento recibe und, con advertencia. El consumidor puede suministrar overrides explícitos por documentId.

Un resultado EPUB partial por recursos no lineales omitidos permanece partial aun si los documentos lineales están completos. El constructor de libro 1.0.0 también puede expresar partial con contadores 0 documentos parciales; el adaptador permite esa causa global solo como estado no desglosado, la registra como omisión no detallada y nunca la convierte en parcialidad documental.

### Presupuestos

| Recurso | Predeterminado | Máximo configurable |
|---|---:|---:|
| Documentos spine | 2.000 | 2.000 |
| Referencias XHTML | 250.000 | 250.000 |
| Saltos de página | 100.000 | 100.000 |
| Separadores | 2.000 | 2.000 |
| Texto derivado total UTF-16 | 25.000.000 | 100.000.000 |

El origen EPUB se valida contra el máximo de 20.000.000 bytes del adaptador de Carpeta 1. Se rechaza sin truncamiento si los límites se exceden.

### Verificación y límite de integración

La suite añadida contiene 26 pruebas definidas para bundle completo/partial, omisiones no lineales, referencias, títulos, offsets locales/globales, reinicio de offsets XHTML por recurso, saltos de página, idiomas, separadores, presupuestos, inmutabilidad y determinismo. El fixture reproduce la forma wire y las convenciones observadas en los tests públicos de Carpeta 1, pero no ejecuta buildCanonicalEpubImport durante esta sesión. Por tanto, sigue pendiente la prueba cruzada en runtime con el constructor real y la suite completa del paquete; las 23 pruebas están escritas, no ejecutadas.
