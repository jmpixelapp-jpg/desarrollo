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


## 12. Detección de cláusulas relativas

La operación pública es discoverRelativeClauseCandidates; la operación del adaptador es relative-clause-candidates y la capacidad anunciada es relative-clause-candidates.explicit-incises.

Entrada:
- snapshot: instantánea completa, idioma y revisión.
- entities: catálogo de personajes y otras entidades del mismo proyecto.
- maxCandidates: máximo de resultados (2.000 por defecto, 5.000 máximo).
- maxClauseLength: longitud máxima del inciso (240 por defecto, 600 máximo).
- maxAnchorMentions: máximo de menciones de ancla procesadas (10.000 máximo).

Se consideran conectores iniciales por idioma:
- Español: que, quien/quienes, cuyo/cuya/cuyos/cuyas, el/la/los/las cual(es), lo cual, donde, cuando y como.
- Portugués: que, quem, cujo/cuja/cujos/cujas, o/a/os/as qual(es), onde, quando y como.
- Inglés: that, who/whom/whose, which, where, when, whoever y whomever.
- Idioma und: unión de las listas anteriores.

El inciso debe estar delimitado por coma, raya em, raya en o paréntesis; el conector debe aparecer inmediatamente después del delimitador (se toleran espacios) y debe encontrarse una forma verbal finita reconocible en patrones léxicos. No se admiten cierres ausentes, cruce de punto, punto y coma o salto de línea, ni incisos por encima del límite configurado.

Cada hallazgo conserva evidencia textual independiente para:
1. La mención ancla exacta y todos sus candidatos nominales.
2. El conector relativo literal.
3. El inciso completo desde el conector hasta antes del delimitador de cierre.

Si el nombre ancla pertenece a varias entidades, el estado es ambiguous y se conservan todos los IDs. Si es único, el estado es candidate. El valor reviewStatus permanece candidate en ambos casos. Nunca se extraen hechos, rasgos, acciones ni relaciones automáticamente a partir del inciso.

La detección de forma verbal es una heurística léxica, no un parser sintáctico. Quedan fuera las cláusulas restrictivas sin delimitadores, las relativas sin antecedente nominal en el catálogo, los sujetos compartidos y las referencias elípticas. Las coincidencias se apoyan en la detección nominal existente; las omisiones del límite de menciones de ancla se propagan como estado partial.
