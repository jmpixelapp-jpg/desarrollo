# Estado de desarrollo: análisis literario e inteligencia narrativa

**Implementación:** `base de datos/Motor-Literario/typescript/`  
**Módulo central:** `src/literary-analysis.ts`  
**Rama de trabajo:** `main`  
**Última actualización documentada:** 29 de noviembre de 2026

Este documento es el registro técnico vivo del alcance, las garantías, los límites y las tandas de trabajo del análisis literario y la inteligencia narrativa de ideas. Debe actualizarse en cada tanda que cambie contratos, comportamiento, pruebas o límites. No sustituye los contratos TypeScript ni los tests: explica qué existe, qué significa y qué falta verificar.

La arquitectura completa del producto y las reglas permanentes de desarrollo están definidas en [ARQUITECTURA_Y_DIRECCION_DEL_DESARROLLO.md](../ARQUITECTURA_Y_DIRECCION_DEL_DESARROLLO.md). Este documento es el registro específico del dominio literario/narrativo y no amplía por sí solo el alcance de la arquitectura objetivo.

## 1. Objetivo y principios

El motor aporta análisis literario local, reproducible y explicable sobre el manuscrito y el conocimiento narrativo explícito del proyecto. Debe ayudar al escritor a observar estructura, ritmo, recurrencias, relaciones y evolución editorial, sin apropiarse de decisiones creativas.

Principios obligatorios:

- TypeScript/JavaScript es la implementación de producto. No ampliar los prototipos Rust históricos.
- No incorporar servicios remotos ni motores lingüísticos de terceros en tiempo de ejecución.
- No modificar el manuscrito ni convertir una sugerencia en una decisión editorial automática.
- No inventar relaciones causales, cronologías, participantes, escenas o hechos que no estén declarados o respaldados por evidencia.
- Diferenciar siempre ausencia comprobada, dato desconocido, muestra incompleta y truncamiento por presupuesto.
- Mantener aislamiento por proyecto y conservar la procedencia de los datos.
- Hacer los resultados deterministas para una misma instantánea, y proteger la caché frente a mutaciones del consumidor.

## 2. Alcance implementado

### 2.1 Análisis descriptivo del manuscrito

El módulo `src/literary-analysis.ts` expone análisis de fragmentos y documentos con rangos UTF-16. Entre las familias de señales implementadas se encuentran:

- Ritmo: longitud media y mediana de oraciones y párrafos, dispersión, bandas de longitud, cambios entre oraciones y perfiles por escena.
- Diálogo: detección de formatos reconocidos, proporción y densidad, segmentos y párrafos dialogados, bloques mixtos y comparaciones entre escenas. No atribuye hablantes cuando no hay evidencia explícita.
- Escenas: solo se segmentan a partir de encabezados o separadores explícitos; no se infieren escenas por cambios de contenido.
- Voz y gramática: señales de primera, segunda y tercera persona, por escena y en el agregado, con exclusión de diálogo reconocido y muestras con offsets. No identifican por sí solas al narrador.
- Ecos y recurrencias: repeticiones literales, aperturas, anáforas bajo reglas explícitas y vocabulario sensorial reconocible.
- Personajes y acontecimientos: menciones nominales no ambiguas, participación declarada, evidencias vinculadas a documento y revisión, perfiles por escena y trayectorias integradas. Mención, participación y evidencia de atributos permanecen como conceptos distintos.
- Cronología y causalidad: se muestran únicamente referencias temporales, conectores y participantes explícitos; los candidatos requieren revisión y no se convierten automáticamente en hechos persistentes.

Los resultados conservan rangos UTF-16 para permitir que el anfitrión navegue a la evidencia. Las métricas descriptivas no equivalen a una evaluación estética ni a una interpretación semántica completa.

### 2.2 Catálogo e inteligencia estructural de ideas

El resultado `ideaGraph` analiza el catálogo global del proyecto cuando el adaptador permite obtenerlo. El modo heredado `character-linked-fallback` se declara por separado y nunca se presenta como catálogo exhaustivo.

El contrato `LiteraryIdeaGraphAnalysis` incluye, entre otras, estas dimensiones:

- Alcance, exhaustividad, cantidad de ideas y cantidad de ideas omitidas.
- Distribución por estado editorial (`IDEA`, `incorporated`, `discarded`) y perfiles de transición entre estados.
- Consistencia entre el estado vigente y el historial visible: ideas consistentes, divergentes, desconocidas, verificables y cobertura de verificación.
- Referencias explícitas totales, incluidas, fuera del snapshot y ausentes de un catálogo de proyecto que sí sea completo.
- Referencias recíprocas, auto-referencias, nodos fuente, terminales, bifurcaciones, convergencias y nodos aislados.
- Componentes débiles, componentes fuertemente conexos, ciclos, puntos de articulación y muestras limitadas.
- Distancia dirigida mínima hasta un terminal y cobertura de alcanzabilidad terminal dentro del snapshot.
- Convergencia a dos saltos, destinos compartidos/exclusivos y estado explícito de completitud del cálculo.

Las relaciones del grafo son exclusivamente las declaradas en `relatedIdeaIds`. Una arista no significa causalidad, dependencia, orden temporal, equivalencia semántica ni aprobación editorial.

### 2.3 Semántica de las referencias y del snapshot

Cada referencia se clasifica según el alcance real recibido:

- `included-in-snapshot`: origen y destino están presentes.
- `not-in-snapshot`: destino no está en el snapshot, pero el catálogo puede estar incompleto.
- `missing-from-project`: destino ausente de un catálogo de proyecto declarado completo.

`projectCatalogComplete` solo es verdadero con `catalogScope === "project"` y cero ideas omitidas. No se debe interpretar un destino externo al snapshot como inexistente cuando la muestra es parcial.

Las referencias repetidas siguen siendo aristas explícitas y cuentan en los totales de referencias. Las métricas de vecindad, ramas y convergencia usan destinos únicos cuando así lo define el contrato. Las auto-referencias se cuentan por separado y también constituyen ciclos unitarios; no se confunden con pares recíprocos entre dos ideas distintas.

Los nodos terminales y las distancias se definen dentro del snapshot. Un nodo sin salidas internas puede ser terminal dentro de la muestra aunque conserve referencias externas; el resultado no afirma que sea terminal en todo el proyecto si el catálogo es incompleto.

### 2.4 Historial editorial

Los perfiles por idea resumen los cambios de estado visibles, los retornos a estados anteriores, los motivos y las marcas temporales comparables. Los registros omitidos reducen lo que puede afirmarse: los conteos derivados del historial visible se interpretan como mínimos cuando el historial está truncado.

Las marcas temporales válidas son finitas y no negativas. La consistencia entre estado vigente e historial se informa como `consistent`, `mismatch` o `unknown`; no se repara silenciosamente una divergencia ni se inventa una transición ausente.

### 2.5 Resonancia léxica entre ideas

El grafo incluye `lexicalResonances`, una capa descriptiva separada de las aristas explícitas. Usa normalización Unicode, vocabularios funcionales por idioma, frecuencia documental adaptativa, límites por idea y un presupuesto agregado de texto. La implementación admite varias lenguas mediante sus listas de palabras funcionales.

La resonancia exige solapamiento literal suficiente y presenta medidas de similitud y muestras limitadas. No lematiza ni demuestra sinonimia, intención, equivalencia, continuidad temática o causalidad. Nunca crea ni modifica `relatedIdeaIds`.

## 3. Algoritmos, determinismo y protección de recursos

- Los IDs se ordenan de forma canónica antes de construir el grafo. Las permutaciones del catálogo y de las listas de referencias no deben alterar el resultado.
- La estructura usa índices numéricos y listas de adyacencia; las componentes fuertemente conexas se calculan con recorrido iterativo para evitar desbordamientos de pila en grafos profundos.
- Las componentes débiles se calculan ignorando la dirección. Los puntos de articulación se calculan sobre esa estructura no dirigida.
- La alcanzabilidad mínima a terminales se obtiene mediante recorrido inverso multi-origen.
- El análisis de convergencia a dos saltos tiene un presupuesto de **1.000.000 de expansiones**. Si se excede, `twoHopConvergenceAnalysisStatus` pasa a `truncated-by-work-budget`. En ese caso los contadores de convergencia son parciales y no deben presentarse como totales completos.
- Se conservan hasta **5.000 muestras de referencias**, **100 muestras de ciclos** y **100 muestras de componentes débiles**; los totales globales y contadores de omitidos se mantienen separados de las muestras.
- La memoización estructural se limita a snapshots de hasta **2.000 ideas** y hasta **2.000.000 de unidades UTF-16 de texto**. La clave incluye el alcance, las omisiones y los registros completos de ideas. Si se supera el límite, no se usa esa caché.
- La caché devuelve copias profundas mediante `structuredClone`; mutar una respuesta anterior no debe contaminar llamadas posteriores.
- El presupuesto agregado público de texto léxico es `MAX_LITERARY_IDEA_LEXICAL_TEXT_UNITS = 2_000_000` unidades UTF-16. El resultado debe distinguir texto omitido por presupuesto de texto sin contenido.

Los límites anteriores son parte del contrato operativo: al cambiar uno, actualizar este documento y los tests que lo cubren.

## 4. Sincronización y persistencia de ideas

La sincronización del catálogo no debe sobrescribir decisiones concurrentes:

- Las escrituras de ideas usan comparación y escritura condicional por versión (CAS), con reintentos acotados ante conflictos compatibles.
- Las mutaciones dentro de una instancia se serializan; las operaciones idempotentes no deben duplicar efectos.
- Los vínculos a fichas y a otras ideas se revalidan contra el catálogo durable, incluso después de un conflicto CAS.
- Las sustituciones conjuntas de vínculos comparan contra una instantánea base explícita y rechazan una base obsoleta en vez de borrar cambios concurrentes.
- Las bajas permiten limpiar referencias heredadas a destinos eliminados; las altas no aceptan destinos que otra instancia haya eliminado.
- Las decisiones editoriales concurrentes incompatibles no se fusionan automáticamente.
- Las respuestas públicas entregan copias aisladas y no exponen referencias mutables a las cachés internas.

El motor analiza y sincroniza conocimiento declarado; no debe transformar similitud léxica en enlaces persistentes.

## 5. Cobertura de pruebas añadida para el grafo

El archivo `typescript/tests/literary-analysis-graph-determinism.test.mjs` concentra pruebas de contrato para el grafo. Las tandas recientes incluyen:

| Área | Garantía cubierta |
|---|---|
| Determinismo | Permutar ideas y referencias conserva el resultado canónico. |
| Caché | Mutar respuestas anteriores no contamina snapshots posteriores. |
| Invalidación | Cambios en referencias y alcance invalidan la instantánea memoizada. |
| Catálogo parcial/completo | Se distingue un destino omitido de uno ausente del proyecto. |
| Historial | Se prueban reversiones, marcas temporales, truncamiento y divergencias entre estado e historial. |
| Referencias repetidas | Los totales de aristas se distinguen de vecinos únicos. |
| Auto-referencias | Se cuentan ciclos unitarios sin inflar pares recíprocos. |
| Terminales | Se comprueba distancia mínima y cobertura dentro del snapshot. |
| Componentes | Se verifican componentes débiles desconectados y puntos de articulación. |
| Muestras acotadas | Con 103 componentes y 103 ciclos se mantienen los totales, 100 muestras y 3 omitidos. |
| Dos saltos | Se comprueban destinos compartidos/exclusivos, deduplicación y conservación de ciclos. |
| Presupuesto de dos saltos | Un catálogo sintético de 1.503 ideas fuerza el límite de 1.000.000 de expansiones y comprueba el estado de truncamiento y los agregados de las fuentes completas anteriores. |
| Catálogo vacío | Se comprueban los contadores cero, las colecciones vacías y la cobertura terminal neutral de 1 para un snapshot sin nodos. |
| Offsets Unicode | Un fragmento con emojis antes de las evidencias comprueba que los offsets absolutos de las recurrencias siguen la semántica UTF-16 de JavaScript y respetan el desplazamiento base. |
| Evidencia de acontecimientos y revisiones | Se verifica el anclaje UTF-16 absoluto con prefijos Unicode, el desplazamiento base, y la exclusión de evidencias obsoletas o de otra revisión al construir candidatos de dependencia. |
| Sincronización por lote y eliminación concurrente de destinos | Una carrera entre la validación y la escritura CAS elimina el destino (idea o ficha); el lote debe abortar y preservar la modificación concurrente del registro de origen, sin guardar vínculos colgantes. |
| Aislamiento de proyectos en vínculos por lote | Un identificador de destino existente únicamente en otro proyecto no se considera válido, tanto para ideas como para fichas; la operación rechaza ambos casos sin escribir. |
| Recuperación explícita tras conflicto CAS en lote | La primera sincronización rechaza una instantánea obsoleta y conserva la mutación concurrente; tras refrescar el catálogo, una segunda llamada con la nueva instantánea aplica el lote sin perder el estado ni el historial editorial concurrentes. |
| Operaciones paralelas sobre registros distintos | Dos instancias del anfitrión sincronizan ideas de origen distintas en paralelo; ambas escrituras CAS se confirman y cada conjunto de vínculos permanece aislado en su registro. |
| Conflicto entre lotes sobre el mismo registro | Dos instancias intentan reemplazar simultáneamente los vínculos de la misma idea a partir de la misma instantánea; exactamente una escritura prevalece y la otra operación falla por conflicto CAS, sin sobrescritura silenciosa. |
| Contrato transaccional IndexedDB de referencias | Pruebas estáticas de la implementación verifican que la lectura CAS y las validaciones de ideas/fichas se ejecutan dentro del mismo alcance `readwrite`, que el `put` espera todas las comprobaciones y que una referencia inválida aborta la transacción. Estas pruebas inspeccionan el código fuente; no sustituyen una prueba de integración con IndexedDB real. |
| Persistencia IndexedDB nativa de ideas | Una prueba de integración abre el almacén real del adaptador, intenta guardar una referencia inexistente y comprueba que el registro original permanece intacto; después confirma un vínculo válido y rechaza una escritura basada en una instantánea CAS obsoleta. Se omite explícitamente si el runtime no proporciona IndexedDB nativo. |
| CAS concurrente en IndexedDB nativo | Dos instancias independientes intentan guardar ediciones distintas de la misma idea a partir de la misma versión; se exige exactamente un commit, un conflicto CAS y un único estado durable ganador. |
| Agotamiento de reintentos CAS de vínculos | Inyecta tres conflictos consecutivos de otras instancias, verifica que la mutación local no sobrescribe ninguno, que el límite de tres intentos se respeta y que la siguiente lectura recarga el estado durable tras el último conflicto. |
| Eliminación concurrente del destino durante un reintento | Simula que una idea o ficha destino desaparece justo cuando otra instancia modifica la idea de origen. Tras el conflicto CAS, el motor recarga el catálogo, rechaza el alta y conserva la modificación concurrente sin persistir una referencia colgante. |
| Integridad y atomicidad de referencias en IndexedDB nativo | Una misma escritura combina un destino de entidad válido con un destino idea inválido: la transacción aborta y conserva intacta la idea. También se rechazan ideas destino inexistentes o pertenecientes a otro proyecto; el guardado combinado de destinos válidos del mismo proyecto sí se confirma. |
| Snapshot parcial y referencias externas repetidas | Comprueba que cada arista explícita se contabiliza, que los destinos ausentes no se clasifican como inexistentes del proyecto cuando hay ideas omitidas y que la alineación de estados permanece desconocida. También confirma que los estados observados como mixtos conservan esa conclusión aunque existan destinos fuera del snapshot. |
| Truncamiento exacto de muestras de referencias | Construye 5.001 referencias externas y verifica que el grafo conserva los contadores completos, expone exactamente 5.000 muestras, informa una omitida y marca `referencesTruncated` sin clasificar destinos externos como ausentes del proyecto en un snapshot parcial. |
| Truncamiento de cronología de acontecimientos | Construye 202 puntos y 201 transiciones; verifica que se conservan los totales, se exponen exactamente 200 muestras por colección y se informan dos puntos y una transición omitidos. |
| Muestras de identificadores en puntos temporales | Construye 55 acontecimientos en un mismo punto y verifica que el total permanece en 55, se exponen 50 identificadores ordenados y se informa que cinco quedaron fuera de la muestra. |
| Memoria de muestras de evidencia temporal | El constructor mantiene durante la agregación solo las 20 mejores evidencias ordenadas, sin acumular la colección completa; una prueba invierte 200 evidencias y verifica que el top 20 sigue siendo determinista, y una auditoría estática protege el límite de memoria. |
| Evidencia de acontecimientos por escena | Una escena con 35 rangos de evidencia para un acontecimiento conserva el contador completo, expone solo las 20 primeras muestras ordenadas y marca el truncamiento; la acumulación intermedia también queda limitada a 20. |
| Memoria de evolución de atributos | Los buckets locales por escena y por punto temporal se ordenan in situ; la auditoría estática impide reintroducir copias completas de las colecciones de aserciones antes de limitar las muestras visibles. |
| Localización de escenas para afirmaciones | La asignación de evidencia a escenas explícitas usa búsqueda binaria sobre los rangos ordenados, reduciendo la búsqueda por afirmación de lineal a logarítmica; una regresión con 1.200 escenas y una auditoría estática protegen el comportamiento. |
| Snapshots dispersos de evolución de atributos | Cada perfil materializa únicamente las escenas con afirmaciones y ordena sus índices explícitamente, evitando recorrer todas las escenas por cada combinación personaje/atributo; una regresión invierte las afirmaciones y verifica que el resultado conserve el orden documental. |
| Continuidad de eventos entre documentos | Se indexan acontecimientos por ID y se cuentan evidencias activas externas mediante un recorrido incremental, sin `flatMap` ni arreglos intermedios; la auditoría estática protege el recorrido y la búsqueda por ID. |
| Truncamiento de resonancias léxicas | Genera 102 pares candidatos independientes y verifica que el motor conserva el total, expone las 100 mejores resonancias y declara dos pares omitidos. |
| Truncamiento de términos compartidos | Construye una resonancia con 15 términos comunes y verifica que la muestra conserva 12, informa tres omitidos y mantiene frecuencias literales de ambos textos. |
| Presupuesto léxico de ideas omitidas por el anfitrión | Verifica que las ideas marcadas `textOmitted: budget` se contabilizan como omitidas, no como ideas sin texto, no consumen presupuesto de tokenización y no impiden analizar ideas posteriores incluidas en la misma instantánea. |
| Presupuesto agregado de texto léxico | Auditoría estática conjunta del anfitrión y analizador comprueba que el texto de ideas enlazadas también reserva presupuesto, porque se incorpora al grafo desde `knownIdeas`, aunque no se duplique en el catálogo global. |
| Límite léxico agregado en el anfitrión | Una prueba de integración crea 21 ideas de 100.000 unidades UTF-16, una enlazada a personaje; exige que el texto enlazado reserve su parte del presupuesto, que se analicen exactamente 20 ideas y que el total tokenizado no supere 2.000.000. Pendiente de ejecución en el entorno del proyecto. |

Estas pruebas describen contratos, no demuestran por sí mismas que la suite se haya ejecutado. La verificación automatizada completa se realiza desde `typescript/` con `npm test`, que primero compila, valida el esquema y almacenamiento, y después ejecuta las suites Node. También existen `npm run typecheck`, `npm run build` y `npm run bench`.

## 6. Registro de tandas recientes

Registro de commits de la línea de trabajo del análisis de ideas en `main`:

- `890c37f`: prueba de determinismo del grafo.
- `ef9ffe5`: protección de caché frente a mutaciones de respuestas.
- `06fbe8d`: invalidación de caché por cambios de referencia y alcance completo/parcial.
- `9f474ed`, `c8e0631`, `4979890`, `35d65b3`: historial de estados, timestamps, reversiones, truncamiento y consistencia agregada.
- `d486467`: referencias repetidas y separación entre aristas y destinos únicos.
- `151647e`: resolución de referencias según catálogo completo/parcial y perfiles por estado.
- `3e0f3db`: auto-referencias, ciclos unitarios y pares recíprocos.
- `45e9e91`: distancia a terminales y cobertura de alcanzabilidad.
- `4353945`: puntos de articulación en componentes débiles desconectados.
- `95d8f50`: límites de muestras de componentes y ciclos con totales y omitidos.
- `b681a9c`: deduplicación de caminos de dos saltos y preservación de ciclos en el fixture de prueba.
- `0974302`: invariantes del catálogo vacío y métricas de cobertura.
- `492753b`: prueba de estrés que fuerza el presupuesto de un millón de expansiones de convergencia a dos saltos.
- `997b810`: incorpora la regresión de offsets UTF-16 absolutos tras caracteres Unicode suplementarios en evidencias entre escenas.
- `39d73c9`: corrige el fixture Unicode para separar escenas con saltos de línea reales, de modo que el test ejercite efectivamente la segmentación explícita.
- `2be9631`: verifica anclajes de evidencia de acontecimientos con offsets absolutos UTF-16 y excluye evidencia marcada obsoleta o perteneciente a otra revisión.
- `8603f7b`: cubre la desaparición concurrente de destinos (idea y ficha) durante la sincronización por lote y comprueba que el CAS no sobrescriba la actualización concurrente ni persista vínculos colgantes.
- `25a1291`: verifica que una idea o ficha con el mismo ID en otro proyecto no pueda convertirse en destino de un vínculo del proyecto activo.
- `9f6802a`: prueba que una sincronización rechazada por CAS puede reintentarse explícitamente con la instantánea refrescada y preservar los cambios editoriales concurrentes.
- `0235361`: comprueba que dos instancias pueden sincronizar en paralelo ideas de origen distintas sin mezclar ni perder sus vínculos.
- `41bc0dd`: comprueba que dos lotes concurrentes sobre la misma idea no se pisan: uno confirma y el otro recibe un conflicto de versión.
- `00196e6`: añade auditorías de contrato para el alcance transaccional IndexedDB, la barrera previa al `put`, el aborto ante referencias inválidas y la inclusión del almacén de entidades.
- `424f3d6`: incorpora una prueba de integración con IndexedDB nativo para comprobar rollback de referencias inválidas, persistencia de vínculos válidos y rechazo de CAS obsoleto.
- `60b0282`: añade una carrera real entre dos instancias IndexedDB que comprueba que dos CAS simultáneos sobre la misma idea producen un único ganador durable.

Los hashes anteriores son referencias abreviadas; cada cambio debe revisarse en su commit de GitHub para conocer su diff exacto. El trabajo concurrente de otros colaboradores puede intercalar commits en `main`; no atribuir esos cambios a esta línea de trabajo.

- `02f03a5`: amplía la integración IndexedDB nativa para comprobar referencias a ideas inexistentes, aislamiento de IDs entre proyectos y aceptación de destinos válidos del mismo proyecto.
- `e4f0870`: amplía la integración IndexedDB para probar el carácter atómico de una escritura que combina referencias a entidades e ideas: un destino idea inválido revierte también el vínculo de entidad válido.

- `1e155b1`: añade regresión del grafo para referencias externas repetidas en snapshots parciales, verificando contadores por arista y semántica de incertidumbre.
- `808b7aa`: añade el caso mixto de alineación de estados: destinos incluidos con estados diferentes mantienen `mixed-status` aunque haya además referencias no resueltas en un catálogo parcial.
- `b8e59a5`: añade una regresión del análisis léxico para comprobar la contabilidad de ideas omitidas por presupuesto y la conservación de resonancias entre ideas que sí fueron analizadas.
- `dcecf54`: cubre el agotamiento de los tres intentos CAS de un vínculo, preservación de las tres mutaciones concurrentes y recarga posterior de la caché.
- `40f3a10`: verifica que las altas de vínculos a ideas y fichas se vuelven a validar si el destino desaparece durante el conflicto CAS; `d0c6913` ajusta el recuento de lecturas de catálogo de la prueba.
- `69cfe64`: añade una regresión de 5.001 referencias para comprobar el límite exacto de 5.000 muestras y la separación entre contadores completos y muestras truncadas.
- `389411d`: añade una regresión de cronología con 202 puntos y 201 transiciones para comprobar el límite de 200 muestras y los contadores de omisiones.
- `eaa2614`: añade una regresión del límite de cien resonancias léxicas con 102 pares candidatos y dos omitidos.
- `e42b287`: verifica que cada resonancia contabiliza términos compartidos más allá de su muestra de doce y conserva las frecuencias de los términos expuestos.
- `f3e23fe`: cambio intermedio de contabilidad del presupuesto léxico, posteriormente revertido al comprobar que el analizador incorpora las ideas enlazadas desde `knownIdeas`.
- `8efd07c`: restaura la reserva presupuestaria para textos enlazados, que también entran en el grafo léxico aunque no se dupliquen en el catálogo global.
- `845b2bc`: amplía la auditoría estática para verificar conjuntamente la reserva del anfitrión y la incorporación del texto enlazado al grafo.
- `62881c6`: añade una prueba de integración del anfitrión con 21 textos de 100.000 unidades para forzar el límite agregado de dos millones.
- `d4f714d`: ajusta la longitud exacta del fixture de estrés a 100.000 unidades UTF-16 por idea.
- `4e73f4f`: completa el store de documentos de prueba para que la integración ejercite `analyzeLiteraryDocument` a través del anfitrión.
- `56cb870`: añade cobertura del límite de 50 identificadores de acontecimientos por punto de cronología, manteniendo el contador total y el número omitido.
- `e22b6c5`: corrige el separador de escena del fixture de cronología para que el texto de prueba contenga un salto de línea real.
- `21793ad`: limita la memoria temporal del constructor de cronología a veinte muestras de evidencia por punto, manteniendo por separado los contadores completos.
- `1e626c4`: verifica que el top 20 de evidencias permanece ordenado y estable aunque las 200 evidencias lleguen en orden inverso.
- `79b380a`: añade auditoría estática del límite de acumulación de evidencia temporal.
- `d5faab8`: corrige el delimitador de función de la auditoría estática.
- `6b0767e`: limita la acumulación de evidencia coincidente por vínculo de escena a veinte rangos ordenados, sin perder el contador total.
- `b4a03f4`: añade una regresión con 35 rangos de evidencia en orden inverso.
- `6079eeb`: corrige el separador de líneas del fixture de escena.
- `29a3ef0`: añade auditoría estática del límite de veinte rangos durante la agregación.
- `8076c46`: corrige el delimitador de función de la auditoría estática de vínculos.
- `e4e7b66`: ordena in situ los buckets locales de aserciones por escena y por punto temporal, evitando copias completas innecesarias.
- `0ccc036`: añade auditoría estática para evitar regresiones que vuelvan a duplicar esos buckets.
- `5335e5b`: corrige el delimitador de la auditoría de evolución de atributos.
- `6693c59`: indexa acontecimientos por ID y cuenta evidencias externas directamente, evitando escanear el catálogo completo por cada decisión y materializar arreglos de evidencia.
- `95daff5`: añade una prueba de estrés autocontenida con cinco fuentes, quinientos intermediarios y quinientos destinos; cuatro fuentes completan un millón de expansiones y la quinta activa el truncamiento.
- `f9af2b0`: añade auditoría estática del recorrido acotado de continuidad entre documentos.
- `98f31e0`: corrige el delimitador de la auditoría de continuidad.
- `d79b5aa`: simplifica las aserciones estáticas de continuidad para comparar fragmentos literales del código.
- `2e4e5c1`: corrige los escapes de salto de línea en la auditoría estática.
- `88e2c09`: sustituye el recorrido lineal de escenas por afirmación de atributo por una búsqueda binaria sobre rangos documentales ordenados.
- `9d5f2c2`: añade una regresión funcional con 1.200 escenas y 1.200 afirmaciones para verificar la asignación y el orden de la evolución de atributos.
- `b3cb92b`: añade auditoría estática para impedir que la búsqueda binaria vuelva a convertirse en un recorrido lineal.
- `47de3f9` y `931ff61`: corrigen los separadores de escena del fixture y el límite de extracción de la auditoría.
- `f98295e`: los snapshots de evolución de atributos recorren solo las escenas con evidencia del perfil, en vez de escanear todas las escenas por cada atributo.
- `d7e789d`: invierte el orden de las afirmaciones en la regresión de 1.200 escenas y comprueba que los snapshots continúan ordenados documentalmente.
- `eb3b2e3`: añade auditoría estática para proteger la materialización dispersa y el orden de escenas.
- `6217c45`: corrige el delimitador de la auditoría de snapshots dispersos.
- `704c6fb`: añade cobertura de offsets UTF-16 en afirmaciones narrativas con nombres Unicode suplementarios y emoji.
- `eee3423`: comprueba los offsets de afirmaciones vinculadas a ideas y acontecimientos.
- `5956655`: verifica explícitamente que los offsets de afirmaciones usan unidades UTF-16, coherentes con los índices de JavaScript.
- `b3a8302`: corrige el fixture para usar saltos CRLF reales y comprobar el cálculo de rangos de evidencia.
- `87c57d4`: refuerza los límites Unicode al reconocer nombres narrativos, evitando coincidencias parciales dentro de palabras.
- `4461a68`: corrige el escape de expresiones regulares y los límites Unicode de los nombres.
- `ee0464d`: añade regresiones para evitar coincidencias parciales con marcas combinantes.
- `df1a10a`: corrige el fixture para incluir una marca combinante Unicode real, no una secuencia literal escapada.

Esta tanda se concentra en la integridad de la evidencia textual: los rangos deben permanecer en unidades UTF-16, respetar saltos LF/CRLF y no aceptar prefijos de nombres cuando el carácter siguiente sea una marca combinante. Los commits están publicados en `main`; no se atribuyen a esta tanda cambios de otras ramas ni se consideran validados por CI sin checks observables.
## 7. Pendientes y siguiente secuencia de trabajo

1. Ejecutar la prueba de estrés que fuerza el límite de un millón de expansiones de dos saltos y confirma `truncated-by-work-budget`; el fixture autocontenido comprueba que cuatro fuentes completan un millón de expansiones y que la quinta se interrumpe, conservando contadores parciales explícitos.
2. Completar casos límite adicionales de catálogo vacío, nodos sin referencias, referencias externas y snapshots con omisiones; ya hay cobertura para catálogo vacío, omisiones y referencias externas repetidas.
3. Auditar los presupuestos de memoria y tiempo de cada fase del análisis, no solo del grafo y del texto léxico; la reserva del presupuesto para ideas enlazadas ya tiene auditoría estática conjunta y una prueba de integración con 21 textos de 100.000 unidades UTF-16. La cronología y los vínculos de acontecimientos limitan sus muestras intermedias; la evolución de atributos localiza escenas en tiempo logarítmico por afirmación y materializa snapshots solo para escenas con evidencia; la continuidad entre documentos cuenta evidencias sin materializar colecciones y resuelve acontecimientos mediante un índice por ID. Falta ejecutar y medir las pruebas en el entorno del proyecto y continuar la auditoría de las demás colecciones públicas.
4. Revisar el comportamiento de muestras y truncamiento en cada colección pública: el grafo tiene regresión para 5.001 referencias y muestras exactas de componentes y ciclos; la cronología verifica 202 puntos y 201 transiciones con muestras de 200, 55 identificadores de eventos con muestra de 50 y 35 rangos de evidencia por vínculo con muestra de 20; las resonancias léxicas verifican 102 candidatos con muestras de 100 y 15 términos compartidos con muestras de 12; falta extender la auditoría sistemática a las demás colecciones públicas.
5. Ampliar las pruebas de sincronización concurrente de ideas: el agotamiento de tres intentos CAS y la eliminación de destinos durante un reintento ya tienen regresión; quedan intercalado de eliminaciones y escrituras de varios registros, y revalidación de catálogos cuando cambian repetidamente durante una operación.
6. Ampliar las pruebas de regresión de offsets UTF-16 por escena, evento y afirmación en cambios de revisión, rangos parciales y límites de fragmento. La extracción de afirmaciones ya tiene casos para emoji, nombres Unicode, marcas combinantes y CRLF; falta extender los casos a fragmentos concatenados y a cambios de revisión con evidencia parcialmente obsoleta.
7. Ejecutar y registrar `npm run typecheck`, `npm test` y `npm run bench` en un entorno de proyecto; no declarar verde una verificación sin resultados observables.
8. Validar la experiencia desde el programa anfitrión con manuscritos reales de prueba, manteniendo datos sintéticos o autorizados y confirmando que el motor nunca edita el texto por sí solo. Esta validación externa no se sustituye por las pruebas unitarias del motor.
9. Ejecutar la nueva prueba de IndexedDB nativo en Node 22.13 o superior y ampliar la integración a transacciones solapadas, orden de escrituras y carreras entre altas/bajas de entidades y guardados CAS; las pruebas añadidas cubren rollback, CAS obsoleto, CAS concurrente entre dos instancias y validación transaccional de destinos idea, pero no agotan los escenarios de altas/bajas concurrentes de entidades.

## 8. Estado de validación al actualizar este documento

La rama de trabajo sigue siendo `main`. `57e3d56efd6a6dc210d38990ef1f4643ad7d3dd4` es el HEAD de la tanda anterior. En los avances siguientes se publicaron `2f9a941` y `e650d12` (recuperación canónica del cursor y regresión IndexedDB), `ff73710` y `16c2312` (límites Unicode y pruebas de eventos), `56ae149` y `159351a` (captura Unicode de entidades/relaciones y límites de prefijo), `ee069fa` (tres regresiones adicionales), `dec152f` (documentación actualizada) y `768fbc9` (registro de validación). Las consultas de checks y workflows para los commits de código más recientes devolvieron colecciones vacías; por tanto, **los cambios y pruebas están publicados, pero no se declaran verificados**.

La PR #59 propone integrar la outbox saliente con mutaciones CAS y migrar IndexedDB DB27→DB28. Sigue en revisión y no equivale a sincronización multidispositivo completa: la descarga remota incremental, el cursor del servidor, la resolución de conflictos y el transporte autenticado siguen siendo responsabilidades pendientes.

La documentación debe seguir separando tres estados: implementación presente, cobertura de pruebas escrita y ejecución de pruebas confirmada. Son evidencias distintas.


### Tanda 26-11-2026 — idempotencia canónica del replay de dominio

- `narrative-sync-domain-handlers.ts` compara ahora los snapshots existentes y entrantes mediante `areNarrativeSyncPayloadsEquivalent`, que canonicaliza el JSON por orden de claves, en lugar de depender del orden de inserción de `JSON.stringify`.
- La corrección se aplica a los cinco handlers de upsert: ideas, afirmaciones, relaciones, acontecimientos y entidades.
- Un replay cuyo contenido JSON es equivalente no vuelve a ejecutar la escritura CAS por una mera diferencia en el orden de propiedades. Esto evita escrituras innecesarias y conserva la idempotencia tras reintentos y recuperación de operaciones.
- Se añadió una regresión de `idea-upsert` que invierte deliberadamente el orden de las propiedades y comprueba que no se invoca la escritura.
- Commits publicados en `main`: `bffa0bd` (implementación) y `d466c34` (regresión).
- **Validación pendiente:** el cambio y la prueba están publicados; todavía no se declara que typecheck, build o suite completa hayan pasado hasta observar GitHub Actions o ejecutar las órdenes en el entorno Node del proyecto.

### Tanda 26-11-2026 — recuperación durable e integridad de nombres Unicode

**Frente A — sincronización y recuperación**
- `applyCursorRecoveryProposal` compara la instantánea releída del diario mediante `areNarrativeSyncPayloadsEquivalent`, evitando falsos cambios de diario por el mero orden de propiedades JSON.
- Se añadió una prueba con IndexedDB simulado que reordena deliberadamente las propiedades del registro persistido y exige que la recuperación lo reconozca como `already-consistent`.
- Esto complementa la comparación canónica de los cinco handlers de dominio y cierra otra ruta de comparación sensible al orden de claves.

**Frente B — análisis de acontecimientos y continuidad de personajes**
- Los límites de nombre de `unicodeNamePattern` incluyen ahora `\\p{M}` además de letras, números y guion bajo. Una marca combinante ya no permite que el nombre base coincida falsamente como prefijo.
- Se incorporaron siete regresiones: límites de participantes, contradicciones vitales, extracción de entidades, extracción de relaciones, aceptación de nombres descompuestos y rechazo de prefijos falsos.
- La corrección conserva el texto original y los offsets UTF-16; la normalización se limita a comparar identidades, nunca modifica el manuscrito.

**Frentes en curso**
- La PR #59 trabaja en la integración de la outbox saliente con mutaciones CAS y migración IndexedDB DB27→DB28; sigue separada de la descarga remota y de la resolución de conflictos.
- Continúan pendientes la reconciliación de escrituras concurrentes entre dispositivos, el transporte autenticado proporcionado por el anfitrión y las pruebas de integración extremo a extremo.
- La suite completa, typecheck, build y benchmarks deben ejecutarse y observarse antes de marcar estos avances como verificados.


**Extensión del frente Unicode:** los extractores de entidades y relaciones también incluyen marcas combinantes dentro de los nombres y las tratan como parte de los límites. Así se evita que `Ana` se asocie falsamente a `Ana` seguido de una marca combinante y se permite reconocer el nombre descompuesto completo.


### Tanda 26-11-2026 — primera capa de ingesta estructural de libros

**Objetivo del frente:** reforzar la adquisición de información desde el texto real de las obras, antes de ampliar el grafo, la causalidad o la sincronización.

- Se añadió `typescript/src/narrative-book-ingestion.ts` y se exportó desde `src/index.ts`.
- La API `ingestNarrativeBookText` recibe texto ya decodificado e identidad de proyecto/documento/revisión; produce capítulos, párrafos, clasificación inicial de narración/diálogo/mixto y señales candidatas de acciones, referencias temporales, marcadores causales y contrastes.
- Cada capítulo y señal conserva evidencia literal, documento, revisión y offsets UTF-16 absolutos. Se admiten offsets base para texto que procede de fragmentos de un documento mayor.
- Los límites de entrada y salida son explícitos: 5.000.000 unidades UTF-16, 2.000 capítulos, 100.000 párrafos y 20.000 señales. El resultado declara omisiones y truncamiento.
- Las señales no se elevan automáticamente a hechos: no asignan agente, participante, identidad de personaje, causa confirmada ni fecha absoluta.
- Se añadió `tests/narrative-book-ingestion.test.mjs` con casos de capítulos, evidencia/offsets, marcadores, cautela semántica, límites y determinismo.
- Se documentó el alcance, garantías, límites y hoja de ruta en `INGESTA_Y_COMPRENSION_ESTRUCTURAL_DE_LIBROS.md`; el README de TypeScript enlaza esa guía.
- Commits publicados en `main`: `1f2bcfb` (módulo), `1d68923` (pruebas), `67ada3e` (documentación inicial), `409ce93` (exportación), `7bf443f` (límites de párrafo), `d73bffe` (enlace README) y `ce5756c` (ajuste de regresión de offsets).

**Validación:** la prueba automatizada está escrita, pero no se declara ejecutada. No se dispone todavía de resultado observable de `npm run typecheck`, `npm run build` o `npm test` para esta tanda. Los adaptadores binarios EPUB/PDF/DOCX y OCR no forman parte de esta entrega: la API actual ingiere texto ya decodificado.

**Siguiente trabajo prioritario:** conectar adaptadores reales de lectura de formatos con un mapa de procedencia entre texto extraído y ubicación original; después, resolver menciones y referencias entre párrafos, construir acontecimientos con roles explícitos, y contrastar continuidad y causalidad entre capítulos sin perder evidencia ni incertidumbre.


### Tanda 26-11-2026 — lector TXT/Markdown, encabezados Markdown y precisión de señales

- Se añadió `readNarrativeBookFile(file)` al módulo `narrative-book-ingestion.ts`: lectura de archivos TXT y Markdown mediante `arrayBuffer` y `TextDecoder` nativos, UTF-8 estricto, comprobación de extensión/MIME, rechazo de NUL y límite de 20 MB.
- La segmentación de capítulos reconoce encabezados Markdown con uno a seis signos `#` y conserva el título sin el prefijo de formato.
- Los extractores de acciones del módulo de ingesta usan límites Unicode de letras/marcas/números; esto evita perder verbos españoles con terminaciones acentuadas por el comportamiento ASCII de `\\b` en JavaScript.
- La extracción de observaciones mantiene el orden de los verbos por sus offsets exactos de evidencia de acción, no por orden alfabético de etiquetas.
- Las pruebas de ingesta cubren capítulos, párrafos, offsets, señales candidatas, determinismo, lectura TXT/Markdown, encabezados Markdown, MIME y UTF-8 inválido.
- Commits de esta extensión publicados en `main`: `721a4d2` (lector de archivos), `595667f` (validación NUL), `2e472d9` (pruebas de lector), `ed6ba50` (corrección de pruebas), `ed14a00` (límites Unicode de acciones), `f1a8593` (límites Unicode de observaciones), `f4f3c0d` (orden por offsets), `d06ed8c` y `1c78237` (encabezados Markdown), `d3d931e` y `94b1230` (regresiones Markdown), `06ef12b` y `ce669da` (documentación).
- **Verificación observada en GitHub Actions, ejecución 2753:** `Type-check` completado correctamente; compilación Vite completada; las pruebas específicas nuevas de ingesta estructural, TXT/Markdown y validación UTF-8 pasaron. La suite general registró 949 aprobadas y 39 fallidas de 988; por tanto, no se declara `npm test` verde. Los fallos incluyen rutas de entidades, relaciones, acontecimientos y proyecciones narrativas tras cambios concurrentes en `narrative-knowledge.ts`; ese frente requiere diagnóstico coordinado y no se considera resuelto por esta tanda.

**Pendiente inmediato:** revisar junto con la línea de extracción de entidades el conjunto de 39 regresiones de la ejecución 2753, sin sobrescribir trabajo concurrente; mantener el lector TXT/Markdown y el analizador estructural aislados; después diseñar adaptadores EPUB/PDF/DOCX con procedencia por bloque y página antes de añadir inferencias narrativas de mayor nivel.


### Tanda 26-11-2026 — integración de ingesta con observaciones ligadas a entidades

- `NarrativeBookIngestionInput.entities` acepta fichas previamente identificadas del mismo proyecto; la validación rechaza entidades de otros libros.
- `ingestNarrativeBookText` ahora devuelve `observations`: acciones detectadas en frases que mencionan personajes conocidos, con candidatos pronominales, roles no confirmados y evidencia exacta del verbo.
- `observationStatus` distingue `extracted`, `no-entities` y `omitted-text-budget`. El descubrimiento de observaciones respeta el presupuesto de 2.000.000 unidades UTF-16 del extractor; no presenta una muestra parcial como análisis completo.
- Se añadieron regresiones de extremo a extremo para «Ana cruzó el puente», offsets absolutos del verbo, asociación con la ficha de Ana y aislamiento de entidades por proyecto.
- Se ajustó `HostEngineApi.extractNarrativeKnowledge` para diferenciar fragmentos de edición en vivo de extracciones completas: el flujo incremental aplaza nombres que todavía terminan en el borde del fragmento, mientras la extracción completa puede aceptar el último nombre del documento. El centinela de borde no se conserva en la evidencia publicada.
- Commits de código y pruebas: `fc51727` (observaciones vinculadas), `9b580a1` (pruebas), `7d87458` (protección de nombres parciales en edición viva). Documentación: `288158c`, `f287202` y `a110eec`.
- **Verificación:** en la ejecución 2767, TypeScript y build pasaron; 990 de 991 pruebas pasaron y la única regresión restante era la conservación de nombres incompletos durante edición viva. Se publicó la corrección `7d87458`; la ejecución 2768 está en curso y debe confirmar el resultado antes de declarar la suite completa verde.

**Siguiente frente:** completar el diagnóstico de extracción de entidades con la línea de trabajo paralela sin sobrescribirla; después, implementar adaptadores EPUB/PDF/DOCX con trazabilidad de página, sección y bloque, y ampliar la resolución de participantes, causalidad y continuidad entre capítulos.


### Tanda adicional 26-11-2026 — corrección de dos regresiones de extracción

La ejecución 2775 de CI permitió aislar dos defectos concretos, no relacionados con la ingesta de archivos:

1. **Límite Unicode en acciones:** dos expresiones regulares (acciones `cruzar` y `abrir`) tenían barras invertidas duplicadas en clases Unicode. El motor podía aceptar prefijos incompletos de verbos; por ejemplo, la forma infinitiva podía perder la `r` final y clasificarse incorrectamente. Se normalizaron las clases a propiedades Unicode reales (`\\p{L}`, `\\p{M}`, `\\p{N}`) y se comprobó que no quedan expresiones con el escape duplicado.
2. **Nombre parcial al abrir documento:** el análisis inicial de snapshots recuperados trataba el final del snapshot como un límite definitivo de palabra. Ahora el flujo de recuperación aplaza la entidad que toca el borde final, igual que el análisis de edición viva, para no persistir un nombre mientras el escritor aún lo está completando.

- Commits publicados: `de73579` (límites Unicode de señales de acción) y `511e1d9` (aplazamiento de nombres terminales en recuperación).
- Diagnóstico de CI 2775: Type-check correcto; 995 pruebas aprobadas y 2 fallidas. Los dos casos fallidos se vincularon a los defectos anteriores.
- La ejecución 2778, sobre el primer commit correctivo, está en curso; la ejecución 2779, que incluye ambas correcciones, está en cola. No se afirma todavía que la suite completa esté verde.

**Criterio de aceptación inmediato:** Type-check, build, pruebas completas y benchmark de edición viva deben finalizar sin regresiones antes de pasar a nuevos formatos. Mantener la regla de no convertir una forma verbal en fecha cronológica y no persistir nombres incompletos en bordes de fragmentos.


### Tanda 26-11-2026 — alcance correcto de la negación en señales de acción

- Se reemplazó la detección por proximidad fija de 36 caracteres por una detección acotada a la cláusula/oración actual. Así, «Ana no cruzó. Pedro llegó» conserva «cruzó» como negada y «llegó» como afirmada; una negación anterior no contamina la siguiente acción.
- La negación solo modifica la polaridad de señales de tipo acción. Los marcadores temporales, causales y de contraste no heredan una polaridad negativa por mera cercanía.
- Se añadió una prueba de regresión con acción negada, acción afirmada en la oración siguiente y otra acción negada con «nunca».
- La guía de ingesta documenta el alcance de polaridad y su prueba.
- Commits: `9489407` (lógica de alcance), `2470f36` (prueba de regresión), `13841e4` (documentación).
- GitHub Actions inició ejecuciones 2782 (cambio de lógica), 2783 (pruebas) y 2784 (documentación). En la última consulta, 2782 y 2783 estaban instalando Chromium y aún no habían llegado a Type-check ni a la suite; 2784 estaba en preparación. No se declara validación verde hasta ver sus conclusiones.

**Siguiente paso:** ampliar cobertura verbal del español con pruebas positivas y negativas (presente, pretérito, imperfecto, futuro, infinitivo y formas compuestas) sin introducir coincidencias parciales; después abordar extracción de menciones y participantes con separación entre personaje mencionado y sujeto/ agente gramatical.


### Tanda 26-11-2026 — ampliación de cobertura verbal y pruebas contra prefijos espurios

- Se amplió el reconocimiento léxico de acciones de llegada y movimiento para incluir formas frecuentes del presente, pretérito, imperfecto, futuro, infinitivo, gerundio y participio en verbos regulares seleccionados.
- La ampliación conserva límites Unicode de palabra, por lo que formas nominales como «caminante» y «llegada» no deben confundirse con las acciones «camina» y «llegará».
- Se añadió una prueba con «Ana camina», «Mañana llegará» y los falsos positivos potenciales «caminante/llegada».
- Se mantiene el alcance de negación por cláusula implementado en la tanda anterior.
- Commits: `7322eb4` (cobertura verbal), `5d24d0e` (prueba de tiempos y límites), `21dd464` (documentación).
- CI: las ejecuciones 2782–2784 estaban en curso o cola antes de esta tanda; las nuevas modificaciones generan validaciones posteriores. La suite completa aún no se declara aprobada.

**Límite explícito:** el inventario verbal sigue siendo léxico y parcial, no un analizador morfológico completo del español. No se debe inferir el tiempo de la historia solo a partir de una forma verbal aislada. La siguiente ampliación debe incluir pruebas por verbo y variedad, así como resolución contextual de sujeto y participantes.


### Tanda 26-11-2026 — corrección de falsos positivos en menciones de personajes

- El análisis de CI 2784 encontró dos regresiones en referencias pronominales. La causa raíz estaba en `includesName`: una expresión regular construida desde una cadena usaba `\\p` con escape insuficiente, por lo que JavaScript no interpretaba las propiedades Unicode como límites de letra.
- Efecto reproducible: el nombre «Ana» podía coincidir dentro de «ventana». Esto podía asociar falsamente una acción al personaje Ana y, en consecuencia, impedir que «Ella» se conservara como referencia pronominal pendiente.
- Se corrigió el escape de la expresión regular construida dinámicamente, de forma que el motor recibe las propiedades Unicode reales `\\p{L}`, `\\p{M}` y `\\p{N}`.
- Se añadió una regresión explícita para «La ventana se abrió» y se espera que los dos casos de pronombres vuelvan a conservar candidatos de antecedente sin resolverlos automáticamente.
- Commits: `db82b9e` (primer intento de corrección), `1edc636` (escape final correcto), `f2883f4` (prueba anti-subcadena), `e39c227` (documentación). El commit `db82b9e` fue seguido por `1edc636` porque la primera escritura dejó un literal de plantilla mal formado; la versión vigente es la segunda.
- CI 2784: Type-check correcto; 996 pruebas aprobadas y 2 fallidas, ambas de pronombres, lo que permitió aislar esta causa. La suite del commit correctivo y la nueva prueba anti-subcadena están pendientes de CI.

**Implicación de calidad:** el reconocimiento de entidades debe ser por token Unicode, nunca por subcadena; los pronombres deben permanecer referencias sin resolver hasta que un componente contextual aporte evidencia suficiente. Esta regla es prioritaria para evitar contaminación del grafo narrativo.


### Verificación incremental de la corrección de menciones — ejecución 2795

- La ejecución 2795, correspondiente al commit `1edc636`, superó Type-check.
- En la última consulta, el paso «Build and run automated tests» seguía en ejecución; por tanto, todavía no hay conclusión sobre las pruebas completas ni sobre el benchmark.
- La ejecución 2794 corresponde al commit intermedio `db82b9e`, que falló Type-check por un literal de plantilla mal formado. Ese commit fue corregido inmediatamente en `1edc636`; no es la versión vigente.


### Tanda adicional — corrección de regresiones en el clasificador de señales de ingesta

- El análisis de la ejecución 2795 (commit `1edc636`) mostró que los cambios de polaridad y ampliación verbal no estaban aplicados en el módulo que realmente produce las señales de ingesta: `narrative-book-ingestion.ts`. La lógica anterior seguía usando una ventana fija de 36 caracteres y un inventario verbal limitado a formas de pasado.
- Se corrigió el módulo efectivo: la negación de acciones ahora se limita a la cláusula/oración precedente, y no modifica señales temporales/causales/contrastivas por proximidad.
- Se ampliaron los patrones de llegada y movimiento en la ingesta, incluyendo presente, pretérito, imperfecto, futuro, infinitivo, gerundio y participio en verbos seleccionados, con límites Unicode de palabra.
- Commit correctivo: `4fb98f9`.
- La ejecución 2800 se generó para este commit y estaba en cola en la última consulta. No se afirma aún que Type-check, pruebas ni benchmark hayan pasado.
- Las ejecuciones 2795–2799 fallaron en distintas pruebas: 2795 tuvo dos fallos de negación y reconocimiento de formas verbales; 2796–2798/2799 incluyen validaciones de los cambios de límites Unicode de nombres. Las correcciones se están consolidando por separado para no confundir el estado de cada rama de validación.

**Criterio antes de ampliar formatos o añadir más heurísticas:** conseguir que la suite completa y el benchmark pasen con el clasificador de ingesta efectivo, no solo con el módulo auxiliar de observaciones.


### Validación recuperada y ampliación de tiempo futuro — 26-11-2026

- La ejecución 2800 (commit `4fb98f9`) terminó con éxito en todos sus pasos: instalación de Chromium, Type-check, build/pruebas automatizadas y benchmark de edición en vivo.
- La ejecución 2801 (commit `00c4425`, documentación del arreglo) también terminó con éxito.
- Se identificó una inconsistencia entre la ingesta de señales generales y la extracción de observaciones ligadas a personajes: la segunda no reconocía formas futuras ni disponía de una categoría de tiempo gramatical `future`.
- Se añadió `future` al tipo `grammaticalTense`, su clasificación morfológica y formas futuras seleccionadas de `cruzar`, `llegar`, `caminar` y `entrar`.
- Se añadió una prueba de regresión para «Ana cruzará», «Ana llegará», «Ana caminará» y «Ana entrará», comprobando acción, superficie, personaje y tiempo gramatical.
- Se documentó expresamente que futuro gramatical no equivale a hecho sucedido ni a fecha cronológica.
- Commits de esta ampliación: `d6e6583` (código), `06e6de5` (pruebas), `4e903ad` (documentación).
- Las ejecuciones 2802, 2803 y 2804 estaban en curso/cola durante la última consulta; no se declara aún validada esta ampliación.

**Próxima tarea técnica:** extender la extracción de formas futuras a los verbos de mayor frecuencia con pruebas morfológicas, y separar explícitamente futuro, condicional, obligación, deseo y predicción cuando la evidencia lingüística lo permita. Después, reforzar los vínculos entre acciones para que un marcador explícito no baste por sí solo para afirmar causalidad.


### Verificación de futuro gramatical y endurecimiento de vínculos — 26-11-2026

- La ejecución 2803 (commit `06e6de5`) terminó correctamente: Type-check, build, pruebas automatizadas y benchmark de edición en vivo aprobados para la ampliación del futuro en observaciones.
- La ejecución 2804 (commit `4e903ad`) terminó correctamente para la documentación correspondiente.
- Se endureció la validación de `discoverNarrativeActionLinks`: ahora comprueba que cada observación tenga evidencia de acción presente, offsets enteros y coherentes, fragmento literal coincidente, documento/revisión correctos e ID único.
- Se añadió una prueba para entradas con `actionEvidence` ausente y para IDs duplicados. El contrato es devolver un error de validación controlado, no una excepción interna de acceso a propiedades.
- Commits de endurecimiento: `213bdc5` (validación), `fa23b37` (pruebas), `c56a1df` (documentación).
- Las ejecuciones 2809 y 2810, para el endurecimiento y su prueba, seguían en curso en la última consulta. No se declara todavía validado ese último cambio.


### Ampliación del futuro verbal y corrección de fixtures — 26-11-2026

- Se amplió la detección de futuro de las observaciones vinculadas a personajes a partir de los infinitivos del inventario de acciones, con las terminaciones regulares del futuro simple y los radicales irregulares frecuentes de `decir` (`dir-`) y `salir` (`saldr-`).
- Se añadieron pruebas para «abrirá», «responderá», «dirá», «saldrá» y «protegerá», además de un control para evitar coincidencias dentro de palabras más largas.
- Durante la implementación, las ejecuciones 2817 y 2818 detectaron un fragmento de código residual mal formado en la construcción de la expresión futura. Se eliminó ese fragmento en el commit `4436e52`; no se da por validada esta ampliación hasta que CI complete el Type-check y las pruebas.
- La ejecución 2815 mostró un fallo independiente en un fixture de acontecimientos: el test contenía los dos caracteres literales `\\n` en vez de un salto de línea real, por lo que el parser no podía separar la declaración de personaje y la etiqueta de acontecimiento. Corregido en `38373ee`.
- Commits de esta tanda: `db9c668` (primera ampliación, reemplazada por la corrección), `cabe5c6` (reparación parcial), `4436e52` (eliminación del fragmento residual), `dcd94b6` (pruebas futuras), `38373ee` (fixture) y `e45586e` (documentación de extracción).
- Se mantienen como requisitos: límites Unicode de palabra, evidencia literal y offsets UTF-16; tiempo futuro es forma verbal y no prueba que el acontecimiento haya ocurrido.


**Actualización de seguimiento de CI:** las ejecuciones 2819 y 2820 también fallaron en Type-check por el fragmento residual de la expresión futura (error de cadena sin cerrar en la línea 80); ambas corresponden a commits anteriores a la limpieza definitiva. La limpieza está en `4436e52`, cuya ejecución 2821 seguía en validación al actualizar esta nota. La corrección del fixture de salto de línea está en `38373ee`; todavía no debe considerarse verificada de forma aislada hasta disponer de una ejecución completa posterior.


### Futuro verbal generalizado y evidencia de menciones de entidades — 26-11-2026

- La ejecución 2821 (`4436e52`) terminó correctamente: Type-check, build/pruebas automatizadas y benchmark de edición en vivo aprobados. Esta ejecución incluye las pruebas de formas futuras regulares e irregulares frecuentes añadidas en `dcd94b6`.
- Se amplió la extracción de futuro a todo el inventario de acciones mediante formas regulares derivadas del infinitivo y radicales irregulares para «decir» y «salir». Se conservan límites Unicode para evitar coincidencias como prefijos.
- Se añadió `entityMentionEvidence` a las observaciones: primera mención literal por entidad y frase, con ID, tipo y offsets exactos. No se infiere con ello quién actúa, recibe, posee o se dirige a un objeto/lugar.
- Pruebas nuevas verifican evidencia exacta para personaje y objeto, alias de entidad y offsets de la primera coincidencia.
- Commits de la nueva fase de evidencia de menciones: `4729747a` (implementación), `eb06bf9` (pruebas), `9429f62` (documentación).
- Las ejecuciones 2828, 2829 y 2830 se encontraban en curso/cola al registrar este avance. La evidencia de menciones todavía no se declara validada por CI.


### Agente explícito en voz pasiva — 26-11-2026

- La nueva prueba de evidencia de menciones reveló una regresión ya presente en el bloque de análisis de voz pasiva: en «Ana fue encontrada por Bruno», el sujeto paciente se reconocía, pero el complemento agente no.
- Las ejecuciones 2829 y 2831 fallaron con 1011/1012 pruebas aprobadas. El Type-check fue correcto; el único fallo fue `passiveAgentCandidate` indefinido en la prueba «identifica un agente explícito en pasiva sin confundirlo con el sujeto paciente».
- Causa raíz: la expresión regular del complemento agente tenía escapados duplicados (`\\\\b`, `\\\\s`, `\\\\p`) en un literal regex, por lo que buscaba barras invertidas literales en vez de límites de palabra y clases Unicode.
- Corregido en `65ec76b`: el patrón ahora usa límites y clases Unicode efectivos y reconoce el nombre propio conocido tras «por».
- La documentación funcional se amplió en `5e8fa37`.
- Ejecuciones 2834–2837 estaban en curso o cola en la última consulta. La corrección no se considera validada hasta que una ejecución posterior apruebe toda la suite.
- La prueba negativa «por un desconocido» se conserva: no se debe inventar agente si el complemento no coincide con una entidad registrada.


### Complemento personal explícito — 26-11-2026

- La ejecución 2836 (commit `4a65ae2c`) pasó Type-check y falló dos pruebas nuevas de extracción del complemento personal, con 1012/1014 pruebas aprobadas.
- La causa fue un patrón regex con escapes duplicados en un literal regex, equivalente a la regresión del patrón de agente pasivo.
- Corregido en `b83640a`: el patrón «verbo + a + nombre propio» usa ahora espacios y clases Unicode reales, y sigue exigiendo coincidencia única con una entidad conocida.
- La prueba positiva «Ana encontró a Bruno» comprueba el complemento posterior al verbo; la prueba de control «Bruno encontró a Ana» comprueba que no se asigna Bruno como objeto por aparecer antes del verbo.
- La documentación funcional se actualizó en `9ba40a2`.
- La corrección queda pendiente de CI completa; no se contabiliza como validada hasta que pase Type-check, las pruebas y el benchmark.


### Corrección del complemento personal y adquisición UTF-8 — 26-11-2026

- El run 2836 falló en dos pruebas nuevas de complemento personal (1012/1014); Type-check había pasado. La causa fue un literal regex con escapes duplicados en el patrón «verbo + a + nombre».
- Corregido en `b83640a`, conservando la exigencia de entidad conocida única y evidencia literal; las pruebas distinguen «Ana encontró a Bruno» de «Bruno encontró a Ana».
- Documentación funcional actualizada en `9ba40a2`.
- Mejora adicional de adquisición: `737b91d` hace que la segmentación ignore un BOM UTF-8 inicial al reconocer encabezados Markdown/TXT, sin alterar el texto devuelto ni desplazar los offsets originales.
- Prueba de regresión añadida en `f414c53`: verifica el encabezado tras BOM y que el offset de «llegó» sigue coincidiendo con el texto fuente.
- Documentación de BOM y offsets actualizada en `d6eabd0`.
- Runs 2839–2841 cubrían la corrección del complemento personal y documentación; la nueva prueba de BOM y el cambio de segmentación se sometieron a CI en runs posteriores, todavía sin resultado final en el momento de registrar esta nota.


### Precisión de prueba: sujeto activo y objeto personal — 26-11-2026

- La corrección del patrón personal ya detectaba correctamente «a Ana» en «Bruno encontró a Ana», pero la prueba negativa conservaba una expectativa contradictoria: exigía que no hubiera sujeto gramatical candidato, aunque «Bruno» está explícitamente antes del verbo y cumple el patrón activo.
- No se debilitó la extracción. Se corrigió la prueba en `ae52a39` para exigir ambos datos: Bruno como sujeto gramatical activo candidato y Ana como complemento personal explícito con marcador «a».
- Así se comprueba la separación que interesa al motor: el rol gramatical de sujeto y el complemento personal no se confunden ni se intercambian.
- La validación completa de esta revisión y de la ingesta con BOM UTF-8 sigue pendiente de los runs 2844–2847.






#### Verificación incremental de la primera capa de trayectoria

- Runs 2865–2869: completaron satisfactoriamente Type-check, build y pruebas automatizadas en los commits de detección de destinatario y módulo inicial de transiciones. Los runs 2867–2869 incluyen el módulo y las pruebas básicas; 2867 terminó además benchmark con éxito.
- Se endureció la validación del nuevo módulo: cada evidencia debe pertenecer al documento/revisión, tener rango UTF-16 de longitud exacta y, para el verbo, coincidir con la superficie de acción y quedar dentro del contexto. Código `53f3119`; prueba de rango inconsistente `be28675`.
- Documentación de esta garantía: `70de1aa`.
- Run 2875 corresponde a la última tanda con validación reforzada y seguía en cola al actualizar este registro. No se declara validada hasta que complete todos los pasos.



#### Regresión detectada y corrección del extractor — 26-11-2026

- Runs 2871–2878 fallaron por una regresión en el patrón de objeto directo: al ampliar el reconocimiento del receptor, se restringió indebidamente el objeto a un patrón con «a». Los logs señalaron pérdida de extracción en «Ana perdió la Espada Solar» y «Ana entregó la Espada Solar a Bruno».
- Corrección publicada en `da706b5`: restaura el patrón nominal con artículo para el objeto, manteniendo el reconocimiento del destinatario posterior al objeto. El candidato dirigido `transfers-to` conserva sujeto, objeto, receptor y evidencia separada; se excluye cuando la acción está negada o los roles son ambiguos.
- Se detectó además que el fragmento de contexto de una observación podía abarcar toda la línea, pero sus offsets describían solo la oración. Corrección en `303cc32`: los offsets ahora corresponden al fragmento de línea conservado. Prueba multi-oración en `648df19`.
- Documentación de rangos de contexto en `8758fd8`.
- Runs 2880–2882 están en curso/cola para validar la restauración del objeto, las relaciones dirigidas, la validación de evidencia y el contexto de varias oraciones. No declarar la tanda final aprobada antes de CI completa.





**Actualización de CI:** el run 2905 (`8989b47c`) ya completó Type-check y compilación/pruebas con éxito; el benchmark seguía en ejecución al registrar esta nota. El run 2907 (`dde46924`), que incluye los fixtures de evidencia contextual corregidos, ya superó Type-check y estaba ejecutando las pruebas. La tanda final no se marca como completamente validada hasta que termine el benchmark de la revisión más reciente.

**Incidencia detectada y corregida durante CI:** los primeros runs de la nueva corroboración fallaron en Type-check porque TypeScript no estrechaba los elementos obtenidos por índice dentro del bucle. Se añadió una guarda explícita para ambos elementos (`8989b47c`). También se endureció la validación para exigir que la evidencia específica de acción/objeto/participantes esté contenida literalmente en el contexto de origen (`6fdcae4a`), y se ajustaron los fixtures para representar offsets coherentes (`d6f97d0f`). La nueva revisión sigue pendiente de CI completa.

**Validación confirmada de la auditoría base:** run 2935 (`87e5d57a`) completó Type-check, build/pruebas automatizadas y benchmark con éxito. Esta revisión incluye el escáner determinista de frases, la validación literal de evidencias y el recorrido lineal de cobertura. La prueba adicional de límite de cola añadida después (`2db5a6d8)) permanece en ejecución en run 2939, por lo que ese último caso aún no se da por validado.

**Incidencias detectadas por CI y correcciones aplicadas:** la primera ejecución reveló que la evidencia histórica de acontecimientos declarados conserva el rango del rótulo pero el excerpt de la línea completa. La integración de auditoría ahora construye el fragmento exacto desde los offsets originales antes de validar. También se sustituyó la segmentación regex por un recorrido determinista UTF-16 para manejar puntuación, CRLF y líneas sin puntuación, y se optimizó la cobertura con un barrido de evidencias ordenadas. Se añadieron pruebas para colas limitadas y omisiones contabilizadas. Los runs iniciales con fallos no se consideran validación; la revisión posterior sigue pendiente de CI completa.

**Auditoría de cobertura ampliada:** `extractionAudit` ahora recibe evidencias adicionales de estados de personajes y transiciones de ubicación. Separa el subtotal de acciones/acontecimientos del subtotal de otros extractores y calcula `coverageRatio` sobre la unión de evidencias, evitando marcar como pendiente una frase ya cubierta por otro tipo de extracción. La cola de revisión solo incluye frases sin evidencia de ningún extractor integrado. Añadida prueba específica de esta distinción. Cambios pendientes de CI.

**Cobertura espacial ampliada:** se reconocen además los verbos explícitos `pasar por`, `atravesar` y `recorrer`, junto con `cruzar`; se admiten artículos y contracciones del español (`del`, `de la`, `por el`). Las pruebas detectaron y corrigieron un escape incorrecto en el patrón de espacios para complementos directos. La corrección está incluida en run 2985 aprobado.

### Referencias temporales explícitas y relativas — 26-11-2026

- Nuevo `narrative-temporal-reference-discovery.ts`: extrae fechas ISO, fechas escritas en español, años, fechas numéricas ambiguas, relaciones de orden, duraciones, franjas del día y horas.
- Valida fechas de calendario y normaliza solo valores inequívocos. Las fechas numéricas con orden día/mes no establecido quedan ambiguas; las referencias relativas requieren ancla y no se convierten en fechas absolutas.
- Integrado en la ingesta como `temporalReferences` y `temporalReferenceStatus`, y en la auditoría global con evidencias exactas.
- Añadidas pruebas unitarias para fechas válidas/imposibles, ambigüedad numérica, referencias relativas, dirección de duraciones, franjas horarias y offsets, además de integración con ingesta. En run 3031 (`83ba3087`) Type-check y las pruebas temporales (incluida integración) pasaron; el workflow completo quedó en fallo por una prueba ajena de `live-author-monitor-textarea-source.test.mjs` (resincronización de textarea, línea 348), no por el extractor temporal.

- Ampliación posterior: se reconocen duraciones acumuladas (`desde hace`), referencias futuras (`dentro de`) y cantidades cardinales frecuentes hasta cien; todas permanecen relativas y exigen ancla antes de cualquier resolución absoluta. Se incorporan pruebas específicas para distinguir duración, pasado y futuro.

- Nueva ampliación: referencias deícticas (`ayer`, `anteayer`, `hoy`, `pasado mañana`), duraciones desde segundos hasta siglos y plazos introducidos por `en`, `dentro de`, `hace`, `durante` y `a lo largo de`. Las relaciones deícticas conservan la necesidad de ancla narrativa; `hoy` permanece sin dirección temporal y no se convierte en fecha absoluta.

### Presencia explícita de personajes en ubicaciones — 26-11-2026

- Nuevo `narrative-location-presence-discovery.ts`: extrae afirmaciones copulativas/perceptuales/modalizadas de presencia («Ana está en el castillo», «Ana parece estar cerca del puerto»), con personaje y lugar explícitos y no ambiguos.
- Conserva evidencia separada de personaje, predicado, relación locativa, lugar y afirmación completa; distingue negación, futuro y condicional.
- Integrado en la ingesta como `locationPresenceCandidates` y en la auditoría global mediante evidencia de afirmación. Añadidas pruebas unitarias y de integración.
- Limitación explícita: exige un único personaje nombrado por oración; no resuelve pronombres, sujetos coordinados ni ubicación actual consolidada. Los tiempos desconocidos quedan como `unresolved`.
- CI: run 3012 (`bc259a1c`) y run 3013 (`d6acd627`) completaron Type-check, build/pruebas automatizadas y benchmark. La revisión detectó y corrigió el orden de cálculo de offsets para la negación y la conservación de puntuación terminal en la evidencia.

### Trayectorias espaciales entre capítulos — 26-11-2026

- Nuevo módulo `typescript/src/narrative-location-trajectory.ts`: agrupa movimientos por personaje, ordena por secuencia editorial explícita y señala secuencias candidatas de salida seguida de llegada.
- Conserva referencias de origen/destino, evidencias de ambos movimientos y capítulos intermedios sin candidatos. No inventa rutas, distancias, continuidad de viaje ni ubicación actual.
- Añadidas pruebas de orden editorial, secuencias, exclusión de negación/futuro, identidades distintas, evidencia fuera de contexto y órdenes duplicados.
- Exportación pública añadida. Run 2987 (`4429e2ba`) completó Type-check, build/pruebas y benchmark con éxito; run 2988 (`359268a8`) validó la exportación pública con el mismo flujo.

**Validación de la capa anterior:** run 2985 (`6bfdc887`) completó Type-check, build/pruebas y benchmark con éxito. Incluye auditoría de cobertura global, extracción de movimientos y sus controles de evidencia. La auditoría usa la mención exacta del lugar, no el contexto completo de línea, para no marcar frases vecinas como cubiertas indebidamente.

### Estados explícitos de personajes y movimientos espaciales — 26-11-2026

- Añadido `narrative-character-state-discovery.ts`: propone estados copulativos explícitos de personajes, con polaridad, tiempo verbal, aspecto, modo de afirmación y evidencias separadas para identidad, predicado y afirmación.
- La CI detectó una regresión real: el patrón de espacios se había serializado como una barra invertida literal, por lo que no reconocía la separación entre nombre y cópula. Se corrigió en `7a704321`; run 2946 completó Type-check, build/pruebas y benchmark. La normalización Unicode NFC/NFD y el control de nombres ambiguos se añadieron después; run 2948 completó correctamente esos cambios.
- Añadido `narrative-location-transition-discovery.ts` y su exportación pública. La ingesta ahora devuelve `locationTransitionCandidates` para llegada, salida, entrada, tránsito y regreso cuando hay una entidad de tipo `location` y una preposición explícita verificable.
- Se añadieron pruebas unitarias de transiciones, negación, futuro, preposiciones incompatibles y evidencia fuera de contexto, además de una prueba de integración de ingesta. Estas últimas modificaciones están pendientes de CI completa.
- Ninguna trayectoria de ubicación consolida la ubicación actual del personaje ni calcula rutas, distancias o geografía.

### Auditoría exhaustiva de cobertura de extracción — 26-11-2026

- Nuevo módulo `typescript/src/narrative-extraction-audit.ts` (`53cb115c`): localiza frases del texto fuente que no se solapan con evidencia de acciones o acontecimientos extraídos.
- La ingesta devuelve `extractionAudit` con conteos, ratio de cobertura, fragmentos pendientes, offsets absolutos, control de revisión y límites de salida (`cc2ce3c3`).
- Exportación pública: `c2ec8292`. Pruebas: `b464bf39` y `a8da3d8b`. Se excluyen encabezados estructurales para evitar falsos pendientes; la evidencia se valida contra el texto exacto (`b04203dd`, `24e664b1`, `55bf8c4c`).
- La documentación deja claro que la cobertura mide únicamente el alcance de los extractores existentes; no equivale a comprensión semántica completa.
- La revisión actual de código, pruebas y documentación todavía debe superar Type-check, pruebas y benchmark en CI antes de considerarse validada.

### Corroboración de transferencias entre capítulos — 26-11-2026

- Se confirmó que los runs 2885–2894 terminaron correctamente, incluyendo Type-check, compilación/pruebas y benchmark en los flujos correspondientes. En particular, el run 2894 (`09004672`) valida la documentación de la tanda anterior; los runs 2887–2890 cubren módulos/exports previos.
- Se amplió `narrative-object-trajectory.ts` (`6420ea7e`) para detectar un vínculo candidato entre dos transiciones consecutivas del mismo objeto: entrega afirmada a un destinatario explícito y recepción afirmada posterior por ese mismo destinatario.
- La salida `continuitySignals` conserva IDs de ambas transiciones y las dos evidencias textuales. No consolida posesión ni afirma que el traspaso se haya consumado.
- Se añadieron pruebas de corroboración positiva y de exclusión de entrega negada, prospectiva y destinatario divergente (`04ec1124`). Documentación funcional: `5d1ae67a`.
- La nueva tanda de código y pruebas (commits posteriores a `6420ea7e`) está pendiente de su ejecución completa en CI. No debe considerarse validada hasta que Type-check, pruebas y benchmark concluyan correctamente.

### Trayectorias de objetos entre capítulos — 26-11-2026

- Runs 2881 (`303cc32b`) y 2882 (`648df19c`) terminaron con Type-check, compilación/pruebas y benchmark aprobados. Esto valida la corrección de offsets del contexto de observación y la prueba de varias oraciones en una misma línea.
- Se añadió `narrative-object-trajectory.ts` (`972f2a34`) y su exportación pública (`af875b99`). La función `buildNarrativeObjectTrajectories` agrupa por ID de objeto y ordena mediante `documentOrder` editorial explícito; usa offsets para ordenar acontecimientos dentro del capítulo.
- La salida conserva cada transición original y enumera documentos intermedios sin transición candidata. No afirma que el objeto esté ausente de esos documentos ni deduce posesión, causalidad, custodia o ubicación.
- Validaciones: orden editorial con IDs y posiciones únicas, evidencia literal con rango UTF-16 consistente, contexto de documento/revisión y rechazo de revisiones mezcladas por capítulo.
- Pruebas añadidas en `55488058`; documentación funcional en `353f78de`.
- Runs 2885 (`5a89371d`) y 2886 (`cdd84419`) ya habían superado Type-check al momento de la consulta; el primero seguía en benchmark y el segundo en pruebas. La validación de la nueva trayectoria y sus pruebas queda pendiente de CI completa.

### Trayectoria de objetos: primera capa funcional — 26-11-2026

- Run 2859 (commit `7f514c7`) completó correctamente Type-check, build/pruebas automatizadas y benchmark. La corrección de la prueba BOM quedó validada.
- Runs 2860 y 2861 finalizaron correctamente sus pasos de Type-check, build/pruebas y benchmark; sus ejecuciones estaban completando el cierre del job al consultarlas.
- Se amplió el reconocimiento del destinatario para construcciones como «Ana entregó la Espada Solar a Bruno»: ahora puede identificar «a + personaje» después de un sintagma nominal de objeto explícito. Cambio `c15b6e1`; prueba `fb6c57c`.
- Nuevo módulo `narrative-object-state-discovery.ts` (`58d229d`), exportado desde el índice (`b5df7b8`). Propone cuatro transiciones revisables: `discovered`, `lost`, `transferred`, `received`. Conserva referencias de evidencia de acción, objeto, actor, receptor y contexto.
- Salvaguardas: no consolida posesión ni ubicación; no inventa emisor de una recepción ni receptor de una pérdida; las negaciones quedan como `not-applied`, los futuros como `prospective`; rechaza evidencia obsoleta o de otra revisión.
- Pruebas específicas agregadas en `f7398c4`; documentación funcional en `ef9793f`.
- El módulo nuevo y la extensión de destinatario aún requieren CI completa. No declarar esta última tanda validada hasta que el run del commit final complete Type-check, build/pruebas y benchmark.

### Evidencia de objeto gramatical y correcciones de adquisición — 26-11-2026

- Se añadió `grammaticalObjectCandidate` en `6099af6`: para una entidad `kind: "object"`, propone objeto gramatical solo si el nombre conocido aparece inmediatamente después del verbo con patrón nominal explícito (p. ej. «Ana perdió la Espada Solar»). Conserva evidencia y offsets; no afirma posesión ni pérdida/transferencia efectiva.
- Pruebas positivas y negativas añadidas en `9abaa67`: objeto conocido tras el verbo y ausencia de marcador nominal.
- La corrección del complemento personal se publicó en `124067c`: patrón de espacios y preposición «a» ya no tiene escapes duplicados. La prueba negativa adicional se añadió en `f9dd049`.
- Se hizo explícita la preservación del BOM en `8510519` mediante `TextDecoder(..., { ignoreBOM: true })`. La prueba inicial confundía el inicio del contexto probatorio del párrafo con el offset exacto del verbo (el campo `evidence` conserva el párrafo, no solo el verbo). Corregido en `7f514c7`: calcula el offset del verbo dentro del fragmento de evidencia y lo compara con la fuente original.
- Documentación funcional del objeto gramatical en `3d84432`.
- Runs 2856–2858 detectaron únicamente el test de offset del BOM; los runs previos de complemento personal y objeto gramatical también estaban atravesados por ese fallo de prueba. La revisión `7f514c7` queda pendiente de CI completa (run 2859 y posteriores); no se declara validada todavía.


## Detección ampliada de conectores entre acciones

El módulo `src/narrative-action-link-discovery.ts` amplía el inventario de marcadores discursivos españoles que pueden aparecer entre dos observaciones de acción consecutivas. La ampliación cubre:

- **Temporales:** «a continuación», «acto seguido», «poco después», «mucho después», «al instante», «de inmediato», «al mismo tiempo», «simultáneamente» y referencias de continuidad como «esa misma tarde».
- **Causales:** «por culpa de», «gracias a», «a raíz de», «por esta/esa razón», «de ahí que» y «como resultado», además de los conectores ya reconocidos.
- **Adversativos y concesivos:** «aun así», «a pesar de ello», «pese a ello» y «con todo».

**Garantías de interpretación:** cada resultado sigue siendo un vínculo candidato; el tipo del marcador describe la señal textual y no establece por sí solo la dirección de causa/efecto, la simultaneidad real ni la cronología objetiva. La evidencia conserva offsets UTF-16 y el fragmento exacto del texto. No se generan vínculos si falta un marcador explícito, si las acciones se solapan o si el espacio entre ellas supera el límite configurado.

**Cobertura de pruebas añadida:** conectores temporales, causales y concesivos compuestos; comprobación de evidencia literal; y comprobación de que los marcadores causales no crean campos automáticos de causa o efecto. La ejecución efectiva de CI debe verificarse en GitHub Actions y no se presume por el mero hecho de añadir los casos.


### Corrección de límites Unicode en el reconocimiento verbal

Se corrigieron tres expresiones léxicas del detector de acciones (`atravesar`, `pasar` y `recorrer`) que tenían escapado incorrectamente el límite Unicode dentro de literales de expresión regular. La corrección evita que una forma verbal se extraiga como subcadena pegada a letras de otra palabra, incluidas letras acentuadas o caracteres como «ñ». Se añadieron pruebas positivas para formas verbales completas y negativas para coincidencias incrustadas en palabras. Esta mejora afecta directamente a la precisión de la adquisición de acciones; no amplía ni confirma roles semánticos.

## Ampliación de morfología verbal irregular y separación de auxiliares

**Cambio incorporado:** se amplió `narrative-observation-discovery.ts` con patrones explícitos para formas irregulares de `hacer`, `venir`, `ver` y `poner`. Se reconocen formas de pretérito como `hizo`, `vino`, `vio` y `puso`, además de imperfectos, presentes, infinitivos, gerundios y participios incluidos en el inventario.

**Criterio de extracción:** el inventario se limita a verbos léxicos de acontecimiento o percepción. No se añadieron `ser`, `estar` ni `haber` como acciones, ni verbos modales como `poder` y `querer` como acontecimientos independientes. En construcciones como «Ana había llegado», se conserva «llegado» como verbo léxico y no se genera una acción adicional para «había».

**Clasificación temporal:** las formas irregulares de pretérito añadidas reciben la etiqueta gramatical `past-preterite`; los participios mantienen `participle`. Esta etiqueta describe morfología verbal y no establece por sí sola la fecha ni el orden de los acontecimientos.

**Regresión añadida:** pruebas para las cuatro familias irregulares, evidencia literal y offsets de la forma detectada, clasificación de pretérito, exclusión de auxiliares/modales y conservación del verbo léxico en una perífrasis con `haber`.

**Límite conocido:** el extractor continúa siendo léxico y basado en patrones. No equivale a un analizador morfosintáctico completo; homografía, elipsis, coordinación compleja, perífrasis aspectuales y variantes dialectales requieren etapas adicionales y revisión basada en evidencia. Los candidatos siguen marcados para revisión y no se promueven a hechos narrativos confirmados.

**Validación CI:** las ejecuciones recientes del workflow de TypeScript terminan en `failure`. La información accesible confirma el fallo del paso «Build and run automated tests», pero todavía no expone el detalle de la salida que permita atribuirlo a estos cambios. Por tanto, esta ampliación está registrada y cubierta por pruebas añadidas, pero no se declara validada por CI hasta obtener una ejecución satisfactoria.

## Detección de negación a través de auxiliares

**Problema corregido:** la polaridad anterior solo reconocía una negación inmediatamente antes de la forma verbal. Por ello, construcciones como «Ana no había llegado» o «Ana no pudo abrir» podían quedar marcadas como afirmadas cuando el marcador negativo estaba separado del verbo léxico por un auxiliar.

**Cambio incorporado:** se añadió una comprobación acotada de la secuencia anterior a la acción. Reconoce `no`, `nunca` o `jamás` seguidos por una cadena limitada de auxiliares/modales frecuentes (`haber`, `estar`, formas de `ser`, `poder` y `querer`). La ventana se limita a tres formas auxiliares contiguas y no busca negaciones arbitrariamente lejos dentro de la oración.

**Protección de alcance:** la negación se evalúa por separado para cada verbo. En «Ana dijo que no había llegado», la acción matriz `decir` permanece afirmada y `llegar` queda negada. La polaridad negativa también impide construir relaciones dirigidas de transferencia o interacción como si el acontecimiento hubiera ocurrido. La detección del sujeto activo también admite las cadenas auxiliares acotadas, por lo que no se pierde la atribución gramatical de Ana en «Ana no había llegado» o «Ana no pudo abrir».

**Pruebas añadidas:** negación en «no había llegado», «no pudo abrir» y alcance diferenciado entre verbo matriz y subordinado.

**Límite conocido:** no se pretende resolver todavía el alcance de negación en coordinaciones complejas, discurso indirecto libre, dobles negaciones dialectales ni construcciones como «no llegó a abrir». Esos casos requieren análisis de cláusulas y perífrasis más profundo; no deben resolverse ampliando indiscriminadamente una expresión regular.

## Ampliación de estados de personaje y construcciones perceptuales

**Frente trabajado:** se amplió el módulo existente `narrative-character-state-discovery.ts`, separado del extractor de acciones. Esta separación es deliberada: «Ana abrió la puerta» es una acción; «Ana estaba herida» es una afirmación de estado. No deben convertirse en el mismo tipo de dato.

**Vocabulario añadido:** se incorporaron estados cognitivos `confused` y `disoriented`, y estados emocionales `worried`, `hopeful`, `sad`, `happy` y `surprised`, con variantes de género y número cuando corresponde. Se conserva la categoría del estado para permitir análisis posterior por dimensión física, vital, cognitiva, emocional, social o locativa.

**Nuevas construcciones de atribución:** además de cópulas como «estar» y «permanecer», se reconocen «se siente», «se sentía», «se sintió», «se ve», «se veía» y «se mostraba». Estas formas se registran como afirmaciones perceptuales, no como observaciones objetivas confirmadas. Se conserva la forma temporal gramatical disponible y la evidencia literal del predicado.

**Pruebas añadidas:** estados nuevos en construcciones copulativas y perceptuales; comprobación de categoría, tiempo, modo de afirmación y fragmentos de evidencia; regresiones negativas para adjetivos aislados o asociados a acciones sin cópula.

**Límite de interpretación:** «se siente preocupada» es una atribución textual del estado emocional, no una verdad psicológica externa. El extractor no deduce emociones a partir de diálogo, acciones, signos de puntuación ni contexto implícito. Los candidatos continúan sujetos a revisión y no sustituyen el texto fuente.

## Reconstrucción de trayectorias de estados de personajes

**Nuevo módulo:** `typescript/src/narrative-character-state-transition-discovery.ts`. Se añadió una etapa posterior al descubrimiento de estados explícitos. Recibe candidatos ya extraídos y propone transiciones sin modificar ni confirmar los estados originales.

**Transiciones diferenciadas:**
- `ceased`: una afirmación positiva previa del mismo estado va seguida de una afirmación negativa explícita.
- `reappeared`: una afirmación negativa previa va seguida de una afirmación positiva.
- `reaffirmed`: el mismo estado se vuelve a afirmar.
- `remained-negated`: dos afirmaciones consecutivas del mismo estado permanecen negadas.
- `recurred`: el texto contiene un marcador aspectual explícito de recurrencia («volvió a estar»), incluso si no se dispone de la primera aparición en el fragmento procesado.

**Regla de orden y alcance:** solo se comparan menciones del mismo personaje y estado dentro del mismo documento y revisión. No se infiere cronología entre capítulos/documentos ni entre revisiones distintas: para ello hace falta una secuencia de lectura fiable y una política explícita de reconciliación de versiones.

**Evidencia:** cada transición conserva el ID y la evidencia del candidato anterior (cuando existe), el candidato actual y la evidencia exacta de este último. No se fabrica un fragmento continuo que una dos citas separadas ni se asigna a una cita un rango de offsets que no le corresponde.

**Corrección de identidad entre revisiones:** los identificadores heredados de candidatos de estado pueden repetirse entre revisiones del mismo documento porque identifican ubicación y tipo de estado. El validador de trayectorias ahora distingue identidad por documento + revisión + ID de candidato. Así puede recibir revisiones distintas sin confundirlas con duplicados, pero sigue rechazando la repetición del mismo candidato dentro de una misma revisión. También verifica que la evidencia específica del estado esté contenida dentro de la evidencia de la afirmación.

**Validación de entrada:** se rechazan candidatos duplicados, ajenos al proyecto, con documento/revisión inconsistentes o con evidencia obsoleta/inválida. Las salidas permanecen en estado `candidate`, con límite explícito de resultados.

**Pruebas añadidas:** cese tras afirmación positiva, recurrencia marcada explícitamente, reaparición tras negación, aislamiento entre documentos/revisiones, separación por personaje y tipo de estado, y rechazo de duplicados/evidencia incompatible.

**Validación CI de esta etapa:** la ejecución GitHub Actions del commit `ad652ee00559e935cf36983c92eb2eba511df4b5` terminó correctamente con `success` para el workflow de compilación TypeScript y pruebas automatizadas. Esta ejecución incluye el módulo de trayectorias, su exportación y las pruebas de separación entre documentos y revisiones. La documentación de la corrección también se ha actualizado después de esa validación.

**Límite conocido:** el módulo propone relaciones locales entre afirmaciones; no demuestra causalidad médica, psicológica ni narrativa, ni decide por sí mismo si una negación expresa un cambio real, una creencia de un personaje o una afirmación de un narrador no fiable. La atribución de fuente/enunciador y el orden global entre capítulos siguen siendo tareas pendientes.

## Vínculos entre acciones y estados de personajes

**Nuevo módulo:** `typescript/src/narrative-action-state-link-discovery.ts`. Añade una capa que conecta candidatos de acción del extractor de observaciones con afirmaciones explícitas de estado de personajes.

**Criterios de propuesta:**
- Las acciones y estados deben pertenecer al mismo proyecto, documento y revisión.
- La evidencia literal del verbo y del predicado de estado se valida contra el texto recibido, incluyendo offsets absolutos UTF-16 y `baseOffset`.
- Debe existir un rol local explícito en la acción: sujeto gramatical candidato, objeto personal explícito, agente de una pasiva o destinatario de una interacción dirigida que corresponda a la entidad del estado. La mera mención del personaje en la misma oración no basta.
- Un marcador causal explícito debe aparecer entre la evidencia verbal y la evidencia del estado, con una distancia máxima acotada.
- Se conserva si la acción aparece antes o después de la mención del estado, sin convertir esa posición en una dirección causal confirmada.

**Marcadores causales:** incluye conectores como `porque`, `ya que`, `debido a`, `a causa de`, `por culpa de`, `gracias a`, `a raíz de`, `por eso`, `por lo tanto`, `como resultado` y `en consecuencia`.

**Salida:** cada candidato conserva los IDs de la acción y de la afirmación de estado, la entidad asociada, la base de asociación, el marcador y su evidencia exacta, la posición relativa de ambas menciones y las evidencias originales de acción y estado. La salida queda en estado `candidate`.

**Pruebas añadidas:** marcador causal con el estado antes y después de la acción, rechazo de mera proximidad sin conector, aislamiento de personajes sin rol explícito en la acción y asociación mediante objeto personal explícito, offsets UTF-16 con prefijo y emoji, evidencia que no coincide con el texto y candidatos duplicados.

**Validación de la nueva capa:** en la ejecución CI `45784878036`, la comprobación de tipos pasó y las pruebas específicas de esta capa (incluidos los dos órdenes de mención, el rol personal explícito, los offsets con prefijo Unicode y los rechazos negativos) terminaron correctamente. La ejecución global no quedó verde: cinco pruebas ajenas a este módulo fallaron en integración del monitor/editor y persistencia IndexedDB. Por tanto, se registra el éxito de las pruebas propias sin presentar el conjunto completo del repositorio como aprobado.

**Límite semántico:** el módulo identifica una asociación textual con marcador causal, no demuestra causalidad real ni decide si el narrador informa un hecho, expresa una hipótesis o reproduce la creencia de un personaje. Tampoco asigna agente, paciente o beneficiario por mera mención. La revisión humana y la atribución de enunciador siguen siendo necesarias.

## Cadenas de acontecimientos entre párrafos

**Nuevo módulo:** `typescript/src/narrative-event-chain-discovery.ts`. Amplía la reconstrucción de vínculos entre acciones sucesivas para no limitarla a los conectores encontrados a corta distancia. Examina el puente textual entre observaciones consecutivas y admite una separación máxima de 5.000 unidades UTF-16.

**Criterio de enlace:** solo considera acciones consecutivas en el orden textual y exige encontrar un marcador explícito temporal, causal o adversativo entre sus evidencias verbales. No salta acciones intermedias para fabricar una relación entre acciones no adyacentes. El límite de salida es de 500 enlaces por llamada.

**Información conservada:** IDs de las dos acciones, tipo y forma literal del marcador, evidencia exacta del marcador, evidencia íntegra del texto intermedio, cantidad de saltos de párrafo, longitud del puente, revisión y documento. También informa qué personajes aparecen nombrados en ambas acciones, pero esa coincidencia se presenta como mención compartida y nunca como papel sintáctico o participante semántico confirmado.

**Marcadores:** temporales (`después`, `luego`, `posteriormente`, `al día siguiente`, entre otros), causales (`porque`, `debido a`, `por eso`, `como resultado`, etc.) y de contraste (`sin embargo`, `aunque`, `en cambio`, etc.). Se conserva la categoría: un conector causal no equivale a causalidad demostrada.

**Validación:** se rechazan observaciones de otro proyecto/documento/revisión, IDs repetidos y evidencias cuyo fragmento no coincide exactamente con el texto. Los offsets absolutos UTF-16 se validan con `baseOffset`, incluidos prefijos con emoji.

**Pruebas añadidas:** enlaces temporales entre párrafos, clasificación causal y adversativa, ausencia de enlace por mera proximidad, no saltar una acción intermedia, personajes no compartidos, offsets absolutos y rechazo de evidencias manipuladas o revisiones ajenas.

**Validación CI de cadenas de acontecimientos:** ejecución `45785439588` finalizada con éxito. Pasaron la comprobación de tipos, la compilación y las pruebas automatizadas, así como el benchmark de edición en vivo. La validación corresponde al estado del repositorio en el commit `edca68bfc94f870f2058c0cbfef8ad9cae94738f`.

**Límites:** el módulo reconstruye continuidad textual explícita, no una cronología absoluta del mundo narrado. El orden de aparición es orden del discurso; puede diferir del orden de los hechos en analepsis, prolepsis, recuerdos o relatos insertos. Los marcadores se registran como señales del texto y requieren validación narrativa.

**Exportación:** el módulo y el extractor de enlaces entre acciones se exportan desde `src/index.ts` para que estén disponibles en el punto público de entrada del motor.

## Recuperación de antecedentes pronominales a larga distancia

**Nuevo módulo:** `typescript/src/narrative-pronoun-reference-discovery.ts`. Complementa la detección local de pronombres que ya existía en el extractor de observaciones. La capa nueva examina el contexto textual anterior hasta 5.000 unidades UTF-16 por defecto (configurable hasta 50.000) para recuperar menciones nominales previas de entidades conocidas, incluso si están separadas por varios párrafos.

**Pronombres cubiertos en esta primera etapa:** `él`, `ella`, `ellos`, `ellas`, `usted` y `ustedes` cuando aparecen al inicio de una oración. Se limita deliberadamente a formas personales inequívocas en esa posición para no confundir determinantes posesivos, artículos o usos de otras categorías.

**Candidatos:** se recupera la última mención explícita de cada entidad dentro de la ventana y se ordenan por distancia al pronombre. El resultado distingue `single-candidate`, `ambiguous` y `no-antecedent`. Un candidato único no significa correferencia demostrada: la cercanía solo ordena la inspección. No se inventa concordancia de género o número porque el modelo actual de entidades no contiene atributos gramaticales validados para ello. Tampoco se fusionan entidades ni se reescriben observaciones originales.

**Evidencia:** cada pronombre y antecedente conserva su fragmento literal, documento, revisión y offsets absolutos UTF-16. Se admiten alias explícitos; no se usan similitud ortográfica ni nombres posteriores al pronombre.

**Pruebas añadidas:** antecedente a través de varios párrafos, candidatos múltiples ordenados por recencia, prohibición de resolución automática por proximidad, ausencia de antecedente fuera de ventana, exclusión de menciones posteriores, offsets con emoji, alias y validación de entidades duplicadas o de otro proyecto.

**Límites pendientes:** esta etapa no resuelve pronombres oblicuos (`lo/la/le`), reflexivos (`se`), posesivos, relativos ni referencias implícitas sin pronombre. Tampoco interpreta diálogos, cambios de hablante, género gramatical, número, sujeto elíptico, perspectiva narrativa ni entidades fuera del catálogo conocido. Esas señales requieren análisis sintáctico, discursivo y de voz narrativa antes de cualquier resolución automática.

**Validación CI:** aprobada en GitHub Actions, ejecución `45786182555`: instalación de Chromium, type-check, compilación, conjunto automatizado y benchmark finalizaron correctamente.



## Descubrimiento de hablantes en discurso directo

**Nuevo módulo:** `typescript/src/narrative-dialogue-speaker-discovery.ts`. Añade una capa específica para localizar intervenciones de discurso directo y recuperar atribuciones explícitas de hablante desde el propio texto. Reconoce citas con comillas angulares (`« »`), comillas curvas (`“ ”`), comillas rectas (`" "`), y líneas iniciadas con raya de diálogo (`—`).

**Criterio de atribución:** una intervención solo recibe candidatos de hablante cuando la etiqueta contigua contiene simultáneamente un verbo de habla reconocido y una mención explícita de una entidad conocida de tipo personaje. Se contemplan etiquetas antes y después de la cita y atribuciones de cierre en líneas con raya. Los objetos, lugares y demás entidades no se consideran hablantes. Si aparecen varios personajes en la etiqueta, el resultado es `ambiguous`; si no hay verbo de habla y nombre vinculados, es `unattributed`. Los nombres introducidos como complementos por `a`, `para` o `hacia` no se tratan como sujeto hablante. Nunca se asigna automáticamente el turno por alternancia, proximidad de párrafos, presencia en escena ni por aparecer el personaje dentro de sus propias palabras.

**Evidencia:** cada segmento conserva texto literal de la intervención y el fragmento completo que la delimita; además registra la mención nominal del posible hablante, la forma verbal de habla y el fragmento de atribución. Los offsets son absolutos UTF-16 y admiten `baseOffset`. La capa devuelve candidatos revisables, no hechos de diálogo confirmados.

**Límites deliberados:** esta primera versión reconoce discurso directo delimitado y etiquetas locales. No resuelve narración indirecta, estilo indirecto libre, voces sin nombre, alias no registrados, intervenciones sin delimitadores, identificación por contexto conversacional, destinatarios implícitos, ironía ni cambios de hablante deducidos por turnos. La lista de verbos de habla es léxica y ampliable; no sustituye un análisis sintáctico completo. Las citas anidadas y convenciones tipográficas no contempladas requieren revisión.

**Pruebas añadidas:** atribución anterior y posterior a citas, etiqueta con varios personajes, abstención sin etiqueta, intervención con raya, offsets UTF-16 con emoji, límites y validación de entidades, exclusión de verbos dentro del contenido citado, separación entre hablante y destinatario, reconocimiento de verbos adicionales y exclusión de objetos/lugares como hablantes.

**Validación CI:** aprobada en GitHub Actions, ejecución `45787774176`: instalación de Chromium, type-check, compilación, conjunto automatizado y benchmark finalizaron correctamente.


## Recuperación conservadora de sujetos omitidos

**Nuevo módulo:** `typescript/src/narrative-elliptical-subject-discovery.ts`. Añade una capa de continuidad referencial para acciones cuyo sujeto no fue identificado por el extractor de observaciones. Su propósito no es adivinar automáticamente el sujeto elíptico, sino generar una hipótesis revisable cuando existe un anclaje textual inmediato y explícito.

**Regla de recuperación:** considera dos observaciones de acción consecutivas del mismo documento y revisión. La observación anterior debe tener un sujeto gramatical candidato explícito en voz activa; la observación actual no debe tener sujeto gramatical ni mencionar personajes por nombre. Entre ambas evidencias no puede haber otro nombre de personaje registrado ni un salto de párrafo. No se propagan sujetos a través de una hipótesis anterior: cada candidato debe apoyarse en un sujeto explícito original.

**Resultado:** conserva el ID de la observación actual, el personaje candidato, la evidencia del sujeto antecedente, las dos acciones y la distancia textual. El estado siempre es `candidate`; no se reescribe la observación, no se declara agente confirmado y no se interpreta concordancia de género o número. La ausencia de menciones intermedias solo aumenta la continuidad textual, no demuestra continuidad semántica.

**Límites deliberados:** esta primera versión no resuelve cambios de foco, coordinación compleja, diálogo, sujetos de primera o segunda persona, verbos no finitos, sujetos colectivos ni continuidad a través de párrafos. Si aparece otro personaje entre acciones, si el sujeto anterior es pasivo o si la acción intermedia carece de sujeto explícito, se abstiene. Tampoco convierte una hipótesis en anclaje para la siguiente acción.

**Presupuesto:** distancia predeterminada de 300 unidades UTF-16, configurable hasta 2.000; texto máximo de 2.000.000 unidades; máximo 2.000 candidatos. Se exige coherencia de proyecto, documento, revisión y rangos absolutos UTF-16.

**Pruebas añadidas:** continuidad después de sujeto activo explícito, no propagación desde hipótesis, abstención ante personaje intermedio, salto de párrafo, límite de distancia, offsets con emoji, revisión/documento incorrectos y límites de coincidencia de nombres completos.

**Validación CI:** aprobada en GitHub Actions, ejecución `45789179406`, commit `8d45f091`: type-check, compilación, suite completa de 1.179 pruebas (1.179 aprobadas, 0 fallidas) y benchmark finalizaron correctamente. La ejecución también incluyó el módulo de referencias descriptivas y su exportación.


## Descubrimiento de referencias descriptivas de personajes

**Nuevo módulo:** `typescript/src/narrative-descriptive-reference-discovery.ts`. Recupera menciones literales como «el anciano», «la viajera» o «el guardián» únicamente cuando esa descripción ya está registrada en un perfil de personaje y dispone de evidencia de procedencia. No crea descripciones a partir de rasgos inferidos ni decide que un descriptor genérico pertenece al personaje más cercano.

**Entrada:** perfiles descriptivos explícitos por ID de personaje. Cada etiqueta incluye su texto literal y una `TextEvidence` de origen (documento, revisión, rango y fragmento). Los perfiles solo pueden apuntar a personajes del mismo proyecto; una etiqueta sustentada por evidencia marcada `stale` se omite.

**Resultado:** cada aparición literal incluye su evidencia en el documento actual, las fichas candidatas y la evidencia que respalda cada etiqueta. Si una misma expresión está registrada para dos personajes, el estado es `ambiguous`; nunca se escoge uno por proximidad, género gramatical o frecuencia. El resultado permanece en `candidate` y no fusiona identidades ni modifica las fichas.

**Alcance semántico:** la capa reconoce coincidencias exactas de etiquetas registradas, con límites Unicode y sin aceptar coincidencias parciales dentro de otras palabras. No deduce parentescos a partir de «su hermano», posesión, edad, género, aspecto, profesión ni relaciones sociales. Esas expresiones requieren que el descriptor o relación esté registrado y respaldado previamente. La variación morfológica (por ejemplo, «anciano/anciana») debe declararse como etiquetas distintas; no se genera por heurística.

**Presupuesto:** texto máximo 2.000.000 unidades UTF-16; hasta 2.000 perfiles; 100 etiquetas por perfil; 120 unidades por etiqueta; 5.000 resultados como máximo y 2.000 por defecto. Los offsets de las menciones son absolutos UTF-16 y aceptan `baseOffset`.

**Pruebas añadidas:** etiqueta literal única, descriptor compartido ambiguo, ausencia de etiqueta registrada, coincidencia parcial, offsets con emoji, evidencia obsoleta, exclusión de entidades no-personaje, proyecto/perfiles duplicados, evidencia inválida, límites de salida y preservación de procedencia.

**Validación CI:** aprobada en GitHub Actions, ejecución `45789179406`, commit `8d45f091`: instalación de Chromium, type-check, compilación, conjunto completo de pruebas automatizadas y benchmark finalizaron correctamente.

## Descubrimiento de relaciones explícitas entre personajes

**Nuevo módulo:** `typescript/src/narrative-relationship-discovery.ts`. Recupera candidatos de relaciones narrativas expresadas mediante construcciones nominales explícitas como «Ana es hermana de Bruno» y descripciones registradas como «el hermano de Ana». Se integra con los perfiles descriptivos previamente revisados: la expresión relacional solo identifica a un personaje si esa descripción ya está vinculada a una ficha con evidencia.

**Relaciones cubiertas inicialmente:** parentesco parental (`parent-of`), filiación (`child-of`), hermandad (`sibling-of`), matrimonio (`spouse-of`), amistad (`friend-of`), enemistad (`enemy-of`) y acompañamiento (`companion-of`). La dirección se conserva desde el personaje descrito o nombrado hacia la entidad complementaria; las relaciones simétricas mantienen su etiqueta relacional, no se duplican como hechos inversos.

**Evidencia:** se preservan por separado la expresión relacional, la mención de la entidad de origen y la mención de la entidad destino, con documento, revisión y offsets UTF-16 absolutos. Los resultados son siempre candidatos revisables; no modifican fichas ni consolidan entidades. Cuando una misma expresión y destino pueden corresponder a más de un personaje descrito, se marca la ambigüedad.

**Abstenciones deliberadas:** no se resuelve «su hermano», «su hija» o «su amigo» sin antecedente posesivo previamente desambiguado. Tampoco se infiere parentesco por cercanía, género, apellido compartido, convivencia o contexto. Los perfiles con evidencia obsoleta no autorizan asociaciones.

**Presupuesto:** texto máximo 2.000.000 unidades UTF-16; 1.000 resultados por defecto y 3.000 como máximo; offsets absolutos con `baseOffset`.

**Pruebas añadidas:** relación explícita entre dos nombres, descriptor respaldado por perfil, abstención ante posesivo no resuelto, ausencia de perfil, autorrelación, offsets con emoji, evidencia obsoleta, entidades de otro proyecto, perfiles duplicados y límite de resultados.

**Validación CI:** pendiente de type-check, compilación, suite automatizada y benchmark de la exportación actual. No considerar aprobada hasta que la ejecución finalice correctamente.


## 7. Tanda: segmentación conservadora compartida para auditorías

**Fecha:** 29 de noviembre de 2026  
**Rama:** `main`  
**Implementación:** `typescript/src/narrative-text-segmentation.ts`

Se incorpora un segmentador compartido de oraciones para evitar que las auditorías global y por dominio utilicen reglas distintas al contar pasajes cubiertos y no cubiertos.

### Comportamiento

- Conserva offsets UTF-16 sobre el texto original; no normaliza ni reescribe el manuscrito.
- Evita separar decimales como `3.14`.
- Reconoce abreviaturas frecuentes en español e inglés y evita cortar iniciales personales como `J. R.`.
- Agrupa secuencias de puntos, interrogaciones y exclamaciones; mantiene comillas y cierres tipográficos al final del segmento.
- Reconoce saltos LF y CRLF sin generar segmentos vacíos.
- Acepta un límite explícito de segmentos y valida sus argumentos.
- Se integra tanto en `narrative-extraction-audit.ts` como en `narrative-domain-extraction-audit.ts`; ambas auditorías comparten ahora los mismos límites de oración.

### Garantías y límites

La segmentación es deliberadamente conservadora y determinista. No resuelve todos los casos de puntuación literaria: abreviaturas ambiguas al final de oración, citas con puntuación editorial compleja, prosa experimental y fragmentos deliberadamente agramaticales pueden requerir revisión. Los segmentos sirven para medir cobertura de los extractores, no para afirmar que cada segmento sea una oración semántica completa.

No se modifica el manuscrito, no se confirma ninguna entidad o acontecimiento y no se activa ningún análisis automático en segundo plano.

### Pruebas añadidas

`typescript/tests/narrative-text-segmentation.test.mjs` cubre decimales, abreviaturas, iniciales, elipsis, comillas, offsets con emoji, saltos LF/CRLF, límites de resultados e integración entre ambas auditorías. La suite completa y el typecheck deben considerarse pendientes hasta que una ejecución CI asociada a estos commits los confirme.

### Commits de esta tanda

- `623dc4e`: añade el segmentador compartido.
- `2d5ca12`: añade pruebas específicas.
- `d87a097`, `ee842f3`: integra el segmentador en auditorías global y por dominio.
- `1f70eae`: exporta el módulo desde el índice público.
- `0b04085`, `cbbebd0`, `2bb7bcc`, `2e52efe`: corrige escapes de expresiones regulares y fixtures, y preserva el reconocimiento de encabezados estructurales.
- `1dec042`: añade pruebas de integración que exigen conteos idénticos entre auditorías.



## 8. Tanda: robustez de lectura TXT/Markdown y fidelidad de estructura

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-book-ingestion.ts`  
**Pruebas:** `typescript/tests/narrative-book-ingestion.test.mjs` y `typescript/tests/narrative-text-segmentation.test.mjs`

Se amplía la capa real de lectura y preparación del contenido existente. El alcance de esta tanda sigue siendo TXT/Markdown; no se ha presentado como un lector EPUB/PDF/DOCX ni como OCR.

### Lector de archivos

- La entrada acepta opcionalmente `stream(): ReadableStream<Uint8Array>`. Cuando está disponible, el lector consume y copia bloques secuencialmente, controla el máximo de 20 MB durante la lectura, cancela al excederlo y libera el reader.
- Si el flujo no existe, conserva la ruta `arrayBuffer()`; valida el tamaño después de recibir el buffer y antes de decodificarlo. Un tamaño declarado excesivo se rechaza antes de abrir o materializar el archivo.
- Detecta BOM UTF-8, UTF-16LE y UTF-16BE. Acepta Windows-1252 (y sus alias declarados) cuando el MIME incluye charset.
- Rechaza charset no reconocido, conflicto entre charset declarado y BOM, secuencias inválidas en modo fatal, MIME incompatible, bytes nulos y extensiones que no sean TXT/Markdown.
- Conserva el nombre, MIME normalizado por extensión, tamaño original en bytes y texto decodificado. La marca BOM permanece en el texto; la segmentación estructural elimina la marca inicial al calcular los rangos de la primera línea.

### Estructura y rendimiento

- La construcción de párrafos toma el texto original entre el inicio y final de las líneas agrupadas, por lo que `paragraph.text` conserva CRLF/LF y coincide literalmente con el rango de origen.
- La distribución de líneas a capítulos usa un cursor único y monótono, evitando recorrer toda la colección de líneas en cada capítulo.
- `coverage.omittedParagraphs` registra párrafos no materializados por el máximo global. `coverage.truncated` se activa por omisiones efectivas de párrafos/señales o por omisión de análisis léxico, no por alcanzar exactamente el límite sin omitir datos.

### Segmentación de oraciones

El módulo compartido `narrative-text-segmentation.ts` ahora trata un salto simple como ajuste de línea y un separador en blanco como límite de párrafo. Esto evita inflar el número de segmentos en textos copiados con saltos tipográficos. El segmento conserva offsets UTF-16 del texto recibido y ambas auditorías siguen consumiendo el mismo servicio.

### Nuevas pruebas

- Lectura UTF-16LE y UTF-16BE con BOM.
- Lectura Windows-1252 declarada en MIME.
- Lectura por flujo dividido en varios bloques, verificando que no se llama `arrayBuffer()`.
- Rechazo de tamaño declarado superior al límite antes de abrir el flujo.
- Texto del párrafo igual al `slice` literal de la fuente con CRLF.
- Oración continuada a través de un salto simple y conteo uniforme en ambas auditorías.

### Validación

Los archivos de implementación, pruebas y documentación están publicados. No se ha obtenido evidencia de ejecución de `npm run typecheck`, `npm run build` o `npm test` en este entorno; la tanda queda **pendiente de validación ejecutada** hasta que se corran esos comandos.

### Límites no cubiertos

La lectura sigue sin admitir EPUB, PDF digital, PDF escaneado, OCR, DOCX, imágenes, reconstrucción de columnas, notas ni coordenadas de página. Esos adaptadores continúan dentro de P0 de la arquitectura rectora.




## 9. Tanda: lectura EPUB y despacho unificado de libros

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-zip-container.ts`, `narrative-epub-ingestion.ts`, `narrative-book-file-ingestion.ts`  
**Pruebas:** `tests/narrative-epub-ingestion.test.mjs` y `tests/narrative-book-file-ingestion.test.mjs`

Se añade la primera lectura de libros estructurados a través de EPUB. El flujo opera localmente y reutiliza el lector ZIP común; el resultado se integra en la ingesta narrativa ya existente.

### ZIP seguro y acotado

- Lectura en memoria sin extracción en disco.
- Validación del directorio central, referencias locales, nombres de entrada, rutas ascendentes/absolutas, entradas duplicadas y cabeceras locales.
- Soporte STORE y DEFLATE sin procesar; rechazo de ZIP64, multidisco, cifrado y métodos desconocidos.
- Presupuestos: 20.000 entradas, 120 MB descomprimidos globales, 30 MB por entrada y ratio 250:1.
- CRC-32, longitudes descomprimidas y tamaños/cabeceras locales se verifican antes de aceptar el contenido.
- DEFLATE se consume por flujo y se detiene al exceder la longitud declarada o el presupuesto por entrada.
- La lista conserva el orden físico de los encabezados locales, independientemente del orden del directorio central.

### EPUB y origen del contenido

- Comprueba mimetype como primera entrada física y sin compresión.
- Lee META-INF/container.xml; admite varios rootfiles y prefiere el tipo de paquete OPF declarado.
- Resuelve recursos internos de forma relativa al paquete y rechaza rutas que escapan del ZIP, referencias externas y rutas malformadas.
- Lee título, idioma e identificador de metadata, manifest y spine.
- Reconstruye recursos XHTML/HTML en el orden lineal del spine, no por orden alfabético de archivos ni por orden del directorio ZIP.
- Cuenta, pero no incorpora a la secuencia principal, los elementos linear="no".
- Extrae bloques de encabezado, párrafo, lista, cita, tabla y contenedores estructurales; conserva IDs, archivo XHTML y offsets UTF-16 del marcado fuente.
- Omite head, scripts, estilos, navegación, SVG y plantillas; incorpora texto alternativo de imágenes cuando está presente.
- Conserva saltos de página EPUB explícitos y los relaciona con el offset UTF-16 del siguiente bloque en el texto lineal.

Las referencias del XHTML son de granularidad de bloque, no una correlación carácter por carácter. El motor no reconstruye CSS ni la paginación visual exacta del dispositivo lector. No extrae texto de imágenes, diagramas ni SVG.

### Importación común

ingestNarrativeBookFile recibe proyecto, documento, revisión y archivo. Despacha EPUB o TXT/Markdown al lector correspondiente y pasa el texto resultante al mismo ingestNarrativeBookText. Devuelve conjuntamente la fuente original, el resultado de ingesta y las referencias de procedencia. La operación no desencadena motores especializados ajenos a la importación.

### Pruebas nuevas

- Directorio central deliberadamente reordenado frente a las entradas físicas.
- Comprobación de CRC-32 y rechazo de bytes alterados.
- Rootfile entre varias rendiciones y lectura de metadata OPF.
- Orden del spine, omisión de secciones no lineales, extracción de XHTML, texto alternativo y filtrado de scripts/estilos.
- Rutas ascendentes del OPF y del propio ZIP.
- Mapeo de fuentes y saltos de página a posiciones lineales.
- Despacho TXT/EPUB e integración con el ingestor compartido.

**Validación de ejecución:** pendiente. Los archivos fueron publicados; no se obtuvo un resultado CI verificable de typecheck, build o suite automatizada para esta tanda.

**Fuera del alcance de esta tanda:** DOCX, PDF digital, PDF escaneado, OCR y reconstrucción espacial. Siguen pendientes dentro de P0.





## 10. Tanda: primera lectura de PDF digital

**Fecha:** 29 de noviembre de 2026  
**Módulo:** `typescript/src/narrative-pdf-ingestion.ts`  
**Pruebas:** `typescript/tests/narrative-pdf-ingestion.test.mjs`  
**Integración:** `ingestNarrativeBookFile`

Se crea un lector de PDF digital propio y se conecta al mismo importador que TXT/Markdown, EPUB y DOCX. No ejecuta OCR, no modifica el manuscrito ni activa análisis literarios adicionales.

### Cobertura implementada

- Parseo de objetos indirectos, nombres, arrays, diccionarios, referencias, cadenas literales y hexadecimales.
- Recuperación de objetos dentro de ObjStm y traversal del árbol Catalog/Pages/Kids.
- Streams sin filtro, FlateDecode, ASCIIHexDecode, ASCII85Decode y RunLengthDecode; predictores TIFF/PNG de 8 bits.
- Presupuestos de objetos, páginas, stream individual y datos descomprimidos globales.
- Rechazo de documentos cifrados detectados en trailer/diccionarios.
- Lectura de referencias Content, recursos heredados y fuentes WinAnsi/MacRoman/Type0.
- Lectura CMap ToUnicode mediante bfchar y bfrange.
- Interpretación de operadores de texto BT/ET, Tf, Tm, Td/TD, T*, TL, Tc/Tw/Tz, Tj/TJ y comillas.
- Agrupación aproximada por línea y orden geométrico, coordenadas X/Y, páginas, referencia al objeto de contenido y rangos de texto.
- Lectura de Title y Lang cuando el PDF los declara.
- Advertencias por fuentes sin mapeo Unicode, posibles columnas, RTL/vertical, streams no admitidos, Form XObjects, anotaciones y páginas sin texto digital.

### Pruebas agregadas

- Texto por página con fuentes WinAnsi, coordenadas y dos líneas.
- ToUnicode de fuente Type0 comprimido con FlateDecode.
- Catálogo y árbol de páginas dentro de ObjStm.
- Rechazo de IDs duplicados en un object stream.
- Detección de cifrado declarado en trailer.
- Rechazo explícito de archivo sin capa de texto con indicación de OCR.
- Despacho por el importador común y offsets absolutos ajustados por baseOffset.

### Limitaciones explícitas

El lector solo trabaja con la capa de texto digital. No hace OCR ni obtiene texto de imágenes. No reconstruye de manera fiable columnas, tablas, layouts complejos, anotaciones, campos, formularios XObject, fuentes Type3, toda codificación de fuente, todos los filtros PDF ni transformaciones de texto rotadas. Las anchuras y alturas son aproximadas y el orden espacial puede ser ambiguo en páginas multicolumna. Cuando detecta problemas conocidos devuelve advertencias y marca el resultado parcial.

### Validación

Los módulos y tests están publicados. El workflow de GitHub Actions existente cubre typecheck, npm test y benchmark para cambios del motor; no he obtenido todavía un estado/check run exitoso asociado a esta tanda. La validación de compilación y ejecución sigue pendiente hasta que el workflow finalice y se revisen sus logs.




## 11. Tanda: procedencia y límites para texto auxiliar PDF

**Fecha:** 29 de noviembre de 2026  
**Implementación:** typescript/src/narrative-pdf-ingestion.ts  
**Pruebas:** typescript/tests/narrative-pdf-ingestion.test.mjs

Se amplía el lector PDF para distinguir de manera explícita tres procedencias de fragmentos:

- page-content: texto extraído de los streams de contenido impresos de la página.
- form-xobject: texto recuperado desde un Form XObject invocado dentro del contenido de página. Se aplica la matriz de transformación del formulario y la matriz de invocación disponible; la geometría resultante sigue siendo aproximada.
- annotation: texto auxiliar recuperado desde anotaciones y campos/widgets AcroForm, incluidas notas textuales, títulos/asuntos y valores de campos cuando son accesibles.

Cada referencia pública expone sourceKind además de página, objeto indirecto, coordenadas, anchura/altura estimadas, tamaño de fuente y rango del texto lineal. De esta forma, los informes y análisis posteriores podrán excluir o presentar por separado notas y valores de formularios sin tratarlos como prosa impresa.

### Integridad de las referencias y extracción de formularios

- La resolución de referencias indirectas comprueba tanto número de objeto como generación.
- /Contents admite un stream directo, referencia a stream, array directo o referencia indirecta a un array de streams.
- Los Form XObjects se recorren hasta una profundidad limitada, con detección de ciclos, recursos/fuentes propios y matrices de transformación compuestas.
- Los widgets de página recuperan su rectángulo disponible y la cadena de nombres/valor heredada de su jerarquía de campo.
- Los campos AcroForm sin widget de página se incorporan como contenido auxiliar sin coordenada visual; se emite una advertencia explícita.
- Los streams de imagen inline se omiten para evitar que sus bytes sean interpretados como operadores de texto posteriores.

### Presupuestos adicionales

Además de límites de objetos, páginas y bytes descomprimidos, el lector limita globalmente:
- 1.000.000 de fragmentos de texto.
- 5.000.000 de operadores de contenido.
- 100.000 anotaciones/widgets.
- 500.000 invocaciones de XObject.
- 4.096 nodos en el recorrido de campos AcroForm.
- 16 niveles de anidamiento de formularios XObject.

La agrupación de fragmentos de texto en líneas usa el orden vertical previo y compara únicamente contra la línea actual candidata, evitando recorrer todas las líneas existentes por cada fragmento.

### Pruebas añadidas o reforzadas

- Verificación de sourceKind en referencias de página, formulario XObject y anotación/campo.
- Recuperación de nota de texto y valor de widget.
- Recuperación de texto de Form XObject con transformación geométrica.
- Resolución de /Contents como referencia indirecta a array de streams.
- Omisión de bytes de imagen inline y continuidad del texto posterior.
- Rechazo de ObjStm con IDs u offsets duplicados, desordenados o fuera de rango.

### Límites que se mantienen

La salida de Form XObjects y anotaciones sigue siendo parcial: el lector no resuelve toda la apariencia gráfica de widgets, interacciones, clipping, orden de lectura, jerarquía completa de campos ni coordenadas visuales exactas. Estos fragmentos no deben mezclarse con page-content sin conservar sourceKind. No hay OCR ni extracción de texto contenido en imágenes.

### Estado de validación

Los cambios y tests están publicados. No se ha confirmado una ejecución CI de typecheck, build o npm test para esta tanda; la validación automatizada continúa pendiente de revisar el resultado del workflow.




## 12. Tanda: separación del texto impreso y contenido auxiliar de PDF

**Fecha:** 29 de noviembre de 2026  
**Módulos:** typescript/src/narrative-pdf-ingestion.ts y typescript/src/narrative-book-file-ingestion.ts  
**Pruebas:** tests/narrative-pdf-ingestion.test.mjs

Las anotaciones, notas y valores de campos PDF se siguen recuperando, pero ya no se concatenan al flujo textual que se envía al ingestor narrativo. Esto evita que una nota editorial o un valor de formulario sea confundido con una frase impresa en la obra.

### Contrato de salida

- NarrativePdfTextSource.text contiene la capa digital de texto de las páginas y el texto de Form XObjects que pudo recuperarse.
- NarrativePdfTextSource.sourceReferences contiene referencias correspondientes a esa secuencia de texto, con sourceKind page-content o form-xobject.
- NarrativePdfTextSource.auxiliaryContent contiene bloques annotation y acroform, cada uno con texto y sus propias referencias sourceKind annotation.
- Los offsets de auxiliaryContent son locales al bloque auxiliar; no son offsets de NarrativePdfTextSource.text ni del manuscrito lineal.
- NarrativeBookFileIngestionResult propaga auxiliaryContent sin enviarlo a ingestNarrativeBookText. Los demás formatos devuelven una colección vacía por ahora.

### Límites y presupuestos

- Las notas de texto, asuntos/títulos y valores de widgets/campos se recuperan cuando el paquete PDF contiene cadenas accesibles.
- Los campos AcroForm sin widget de página se exponen como contenido auxiliar de documento, sin coordenadas visuales.
- Los formularios XObject permanecen en la secuencia de página cuando el texto puede recuperarse; su recorte y apariencia final siguen siendo aproximados.
- Límites globales adicionales: 100.000 anotaciones/widgets y 500.000 invocaciones XObject, además de los límites de operadores y fragmentos de texto.
- La extracción no afirma que los valores auxiliares estén impresos en el PDF.

### Pruebas

Se añadió un caso que verifica que una anotación puede recuperarse dentro de auxiliaryContent, mientras que el texto, los párrafos y sourceLength de la ingesta narrativa solo contienen el manuscrito digital impreso. También se verifican las etiquetas de procedencia de texto de página, formularios XObject y anotaciones.

### Validación

Los cambios y tests están publicados. No se ha confirmado ejecución CI satisfactoria de typecheck, build o npm test para esta tanda; la verificación automatizada continúa pendiente.




## 13. Tanda: navegación PDF como evidencia estructurada

**Fecha:** 29 de noviembre de 2026  
**Implementación:** typescript/src/narrative-pdf-ingestion.ts y typescript/src/narrative-book-file-ingestion.ts  
**Pruebas:** tests/narrative-pdf-ingestion.test.mjs

El lector añade navigationReferences para anotar destinos de enlaces PDF sin abrir ni ejecutar acciones:

- Destinos internos directos: resuelve referencia a página mediante el árbol de páginas y conserva rectángulo, número de objeto y página destino.
- Destinos con nombre: busca en el Name Tree Dests y en el diccionario legado Catalog/Dests.
- Destinos no resueltos: conserva el nombre de destino cuando existe, pero no inventa una página de llegada. El tipo es unresolved.
- URI externas: conserva el literal URI y rectángulo con tipo external. No ejecuta GenUI.openUrl, no realiza peticiones ni activa Launch/JavaScript/GoToR.

El importador común expone navigationReferences al anfitrión. Esta colección no forma parte del manuscrito lineal ni se entrega a ingestNarrativeBookText. La lectura del PDF no navega a ningún enlace.

### Pruebas incorporadas

- Resolución de enlace interno con destino directo a objeto de página.
- Resolución de destino nombrado por árbol de nombres.
- Conservación de destino inexistente como unresolved.
- Conservación de URI externa como metadato inerte.
- Propagación de navigationReferences por ingestNarrativeBookFile.

### Validación

El código y los tests están publicados. No se ha confirmado un estado exitoso de CI ni una ejecución local de typecheck/build/test para esta tanda; la validación sigue pendiente.


## 14. Tanda: reconciliación entre marcadores PDF y capítulos detectados

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-pdf-outline-reconciliation.ts`  
**Pruebas:** `typescript/tests/narrative-pdf-outline-reconciliation.test.mjs`

Se incorpora una auditoría pura para contrastar el esquema editorial explícito del PDF (`outline`) con los capítulos obtenidos por `ingestNarrativeBookText`. Se exporta desde `src/index.ts` y puede invocarse con `reconcileNarrativePdfOutline({ outline, chapters, sourceReferences })`.

### Qué compara y qué devuelve

- Normaliza títulos solo para comparación: mayúsculas/minúsculas, espacios, puntuación y diacríticos. Conserva intactas las cadenas originales.
- Reconoce ordinales romanos y arábigos explícitos y señala contradicciones cuando el resto del título ofrece evidencia de alineación.
- Usa similitud de tokens para proponer correspondencias aproximadas, con confianza y evidencia textual; no trata la similitud como identidad.
- Alinea las dos secuencias respetando su orden y penalizando huecos, para reducir cruces causados por títulos repetidos.
- Detecta marcadores sin capítulo textual alineado, capítulos sin marcador, diferencias de título, ordinales discrepantes, destinos no resueltos y destinos repetidos.
- Si recibe referencias PDF con offsets y páginas, estima el rango de páginas que cubre cada capítulo y contrasta el destino del marcador con ese rango.
- Si no hay referencias de página, declara que la ubicación no pudo validarse; no inventa una relación entre página y capítulo.
- Distingue la ausencia total de esquema (`no-outline`), la ausencia de capítulos (`no-chapters`) y la entrada vacía (`insufficient-input`).

### Garantías y límites

- La función no cambia el manuscrito, los capítulos, el esquema PDF, offsets ni persistencia. No fusiona, elimina ni reordena unidades.
- Los títulos genéricos o repetidos no se consideran prueba suficiente por sí solos; la alineación conserva el orden y la evidencia de cada pareja.
- La coincidencia por tokens es heurística y debe presentarse como candidata revisable, no como una conclusión editorial.
- Un destino PDF no resuelto se informa incluso si el título del marcador coincide con un capítulo textual.
- La reconciliación no se ejecuta al cargar un libro ni por temporizador. El anfitrión debe invocarla únicamente como consecuencia de una solicitud explícita del usuario (por ejemplo, un botón de «Comparar estructura editorial»).
- Este commit incorpora el motor de comparación y su API; no añade todavía un botón ni una invocación automática al flujo de ingesta. El anfitrión conserva el control de cuándo solicitar la auditoría.

### Pruebas incorporadas

Se añadieron casos para coincidencia exacta, normalización de tildes/espacios/mayúsculas, ordinales discrepantes, elementos ausentes en ambos sentidos, títulos repetidos, destinos repetidos y no resueltos, evidencia de páginas ausente, estados sin datos y validación de entradas. También se comprueba que la comparación no muta los datos recibidos.

### Validación pendiente

Los archivos y las pruebas están publicados en `main`. No se ha ejecutado aquí `npm test`, `typecheck` ni `build`; tampoco se afirma que CI haya validado esta tanda. La ejecución automatizada debe confirmarse en GitHub Actions.


## 15. Tanda: detección estructural ampliada de encabezados literarios

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-book-ingestion.ts`  
**Pruebas:** `typescript/tests/narrative-book-ingestion.test.mjs`

Se amplía la detección de divisiones editoriales para no depender únicamente de los rótulos «Capítulo», «Parte» o «Prólogo». La detección ahora contempla:

- Divisiones explícitas: capítulo, parte, libro, sección, acto y escena, en español e inglés, con ordinales romanos, arábigos o escritos.
- Partes con ordinal antes o después del sustantivo: «PRIMERA PARTE», «PARTE PRIMERA», «SECOND PART».
- Rótulos preliminares y finales: prólogo, epílogo, introducción, interludio, conclusión y apéndice.
- Numeración editorial autónoma: «I. El comienzo», «1) La partida», «2 — El regreso».
- Encabezados tipográficos aislados en mayúsculas, cuando están separados del texto anterior y posterior por líneas en blanco.

### Criterio de prudencia

No se promueve cualquier línea breve a capítulo. Los formatos no explícitos deben cumplir condiciones de aislamiento, longitud y forma tipográfica. Una frase narrativa ordinaria como «La noche cayó.» no se convierte en una división estructural. Los encabezados convencionales siguen teniendo prioridad y se conserva el texto original del rótulo.

Los encabezados inferidos por numeración o tipografía siguen siendo una heurística de segmentación: un manuscrito puede usar esos formatos dentro de listas, documentos ficticios o recursos estilísticos. La segmentación automática debe considerarse una hipótesis revisable, no una verdad editorial. No se reescribe el contenido ni se activa ninguna operación autónoma.

### Pruebas incorporadas

Se añadieron casos para primera/segunda parte, ordinal romano, numeración arábiga, escena, acto y sección, además de un control negativo para frases narrativas breves. Se mantienen los tests existentes sobre offsets, BOM, CRLF/LF y reconstrucción exacta de párrafos.

### Validación pendiente

Código, pruebas y documentación publicados. No se ejecutó aquí `npm test`, `typecheck` ni `build`; tampoco hay confirmación de CI para esta tanda. La validación automatizada sigue pendiente.


### Ampliación de la tanda 15: marcadores estructurales jerárquicos

La detección ya no aplana partes, libros, actos y escenas como si todos fueran capítulos. El resultado de `ingestNarrativeBookText` expone ahora `structuralMarkers`, una colección independiente con:

- `kind`: `chapter`, `part`, `book`, `section`, `act`, `scene`, `prologue`, `epilogue`, `introduction`, `interlude`, `conclusion`, `appendix`, `numbered-heading` o `typographic-heading`.
- `title`, offsets absolutos UTF-16 `start/end`, `confidence` y explicación `evidence`.
- IDs deterministas ligados a documento, revisión e índice de detección.

Solo los marcadores de nivel de capítulo (capítulos, secciones principales, prólogo/epílogo y encabezados numerados o tipográficos) crean límites en `chapters`. Partes, libros, actos y escenas se conservan como marcadores estructurales y no fragmentan artificialmente la lista de capítulos. Si existe contenido antes del primer encabezado de capítulo, se conserva en una unidad inicial identificada como «Contenido previo al primer encabezado»; no se descarta silenciosamente.

La detección de marcadores está limitada a 10.000 elementos por ingesta. `structuralMarkerStatus` informa `complete` o `limit-reached`, y `coverage.truncated` refleja el límite. No se presenta una colección truncada como completa.

Los tests actualizados comprueban la separación entre partes/actos/escenas y capítulos, la conservación del contenido anterior al primer capítulo, los offsets absolutos y el estado de integridad de la colección.

## 16. Tanda: inferencia conservadora de estructura editorial no explícita

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-structure-inference.ts`  
**Pruebas:** `typescript/tests/narrative-structure-inference.test.mjs`

Se incorpora `inferNarrativeStructure({ text, baseOffset?, maxCandidates? })`, API pura e independiente que localiza señales editoriales sin clasificarlas como capítulos confirmados.

- Detecta separadores ornamentales aislados.
- Reconoce encabezados numerados arábigos o romanos aislados y solo eleva a secuencia los grupos de al menos dos ordinales consecutivos.
- Propone rótulos breves en mayúsculas aislados con confianza baja.
- Conserva texto, offsets UTF-16 absolutos, tipo, confianza, evidencia y posición ordinal.
- Limita la entrada a 5.000.000 unidades y la salida a 5.000 candidatos.

**Garantías:** no se conecta a la ingesta, no se ejecuta al cargar el libro y no cambia capítulos, párrafos ni manuscrito. El anfitrión debe invocarla solo tras una acción explícita del usuario. Una secuencia numerada puede ser una lista o documento ficticio; los separadores pueden representar escenas o pausas. El texto plano no revela de forma fiable centrado, tamaño tipográfico o paginación visual. Todo resultado es una hipótesis revisable.

**Validación:** se agregaron pruebas de secuencias, ordinales aislados, números en prosa, separadores, mayúsculas, offsets, límites y no mutación. No se ejecutaron aquí `npm test`, `typecheck` ni `build`, y no se afirma validación CI.

### Ampliación de la tanda 16: contexto de límites y segmentación de secuencias

La inferencia conserva ahora, para cada separador ornamental, fragmentos de contexto inmediatamente anterior y posterior (hasta 240 caracteres por lado) y señales léxicas tentativas:

- Presencia de texto en ambos lados.
- Posibles marcadores temporales en el bloque posterior (por ejemplo, «al día siguiente», «más tarde» o «mientras tanto»).
- Posibles marcadores de cambio de lugar o foco (por ejemplo, «en otra parte», «lejos de allí» o equivalentes ingleses).

Estas señales no confirman un cambio de escena: se devuelven como evidencia contextual para revisión. El motor no deduce una localización ni una cronología a partir de una sola expresión.

La agrupación de encabezados numerados se limita ahora al mismo tramo estructural: un separador ornamental o un rótulo tipográfico aislado interrumpe la secuencia. La confianza de estas secuencias se reduce a 0,66 y se advierte explícitamente que también podrían ser listas. Se agregaron pruebas para contexto anterior/posterior, indicios temporales y reinicio de secuencia.

**Precaución:** la segmentación de párrafos se aproxima mediante líneas en blanco. Los formatos de origen pueden perder espaciado o estilos durante la extracción; por ello, la evidencia contextual sigue siendo heurística y no debe usarse como límite definitivo.

La validación de ordinales rechaza el cero y las formas romanas no canónicas; se incluyen casos de prueba para romanos válidos consecutivos y formas mal construidas.

## 17. Tanda: inferencia conservadora de posibles transiciones entre escenas

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-scene-transition-inference.ts`  
**Pruebas:** `typescript/tests/narrative-scene-transition-inference.test.mjs`

Se incorpora `inferNarrativeSceneTransitions({ blocks, maxTransitions? })`, una API pura que compara bloques narrativos adyacentes y devuelve candidatos revisables. El módulo se exporta desde `src/index.ts`.

### Evidencias consideradas

- Separador editorial explícito entre dos bloques, si el llamador proporciona su texto y offsets.
- Indicadores léxicos tentativos de salto temporal en español, inglés y portugués.
- Indicadores léxicos tentativos de desplazamiento o cambio espacial en esos idiomas.
- Contraste entre IDs de personajes resueltos en ambos bloques.
- Contraste entre IDs de lugares resueltos en ambos bloques.

Los contrastes de entidades solo se consideran cuando **ambos** bloques contienen colecciones no vacías y resueltas. La falta de mención de un personaje o lugar no se interpreta como desaparición, salida ni cambio de escena. Una mención nueva tampoco demuestra por sí sola que haya ocurrido una transición.

### Contrato y garantías

- Cada candidato conserva IDs de los bloques anterior y posterior, offset UTF-16, señales concretas, confianza, clasificación, explicación y limitaciones.
- La confianza es una puntuación heurística para ordenar/revisar candidatos; no es una probabilidad estadística ni está calibrada con un corpus etiquetado.
- Se distingue entre límite editorial explícito, indicio contextual y señal débil basada únicamente en contraste de entidades.
- Los separadores no se equiparan automáticamente a escenas: pueden representar pausas o divisiones tipográficas.
- Los indicios temporales/espaciales no resuelven cronología absoluta, causalidad, continuidad de acción ni localización real.
- No analiza todavía cambios de focalización, tiempo verbal ni continuidad semántica de acciones.
- No confirma escenas, no modifica el texto ni la segmentación de capítulos/párrafos y no persiste decisiones.
- No se conecta a la ingesta ni se ejecuta al cargar el libro. El anfitrión debe invocarlo únicamente por una solicitud explícita del usuario.
- La API recibe bloques ya segmentados; la calidad y procedencia de esos límites condicionan la interpretación.

### Límites de recursos y validación de entrada

- Máximo 1.000 bloques por solicitud.
- Máximo 2.000.000 de unidades UTF-16 sumadas entre los bloques.
- Máximo 999 candidatos por llamada, configurable a un límite inferior.
- Valida IDs únicos, offsets ordenados, longitud literal coherente, IDs de entidades no duplicados y offsets/texto de separadores.
- No muta las colecciones ni el texto recibidos.

### Pruebas incorporadas

Se agregan casos de salto temporal, cambio espacial en tres idiomas, separador explícito, contraste de personajes/lugares, ausencia de menciones, combinación de señales, offsets con caracteres suplementarios, no mutación, validación de entradas, ausencia de indicios y truncamiento por presupuesto.

### Validación pendiente

Los archivos están publicados en `main`. No se afirma que `npm test`, `typecheck` o `build` se hayan ejecutado. Debe revisarse el workflow de GitHub Actions y sus logs antes de declarar validación automatizada satisfactoria.

## 18. Tanda: evaluación integrada de continuidad entre bloques narrativos

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-scene-continuity-assessment.ts`  
**Pruebas:** `typescript/tests/narrative-scene-continuity-assessment.test.mjs`

Se incorpora `assessNarrativeSceneContinuity(...)`, una capa de integración que consume resultados ya producidos por los analizadores de observaciones/acciones, cadenas de acontecimientos, transiciones de ubicación y referencias temporales. No vuelve a extraer esos datos ni duplica sus reglas léxicas.

### Qué cruza

- Acciones que los bloques adyacentes contienen según sus offsets de evidencia.
- Enlaces entre acciones de ambos bloques ya descubiertos por `discoverNarrativeEventChainLinks`, conservando si el marcador era temporal, causal o de contraste.
- Personajes mencionados en acciones de ambos bloques, sin convertir una mención compartida en presencia física continua.
- Movimientos vinculados a lugares descubiertos por `discoverNarrativeLocationTransitionCandidates`, conservando `effectStatus` para distinguir candidatos, acciones prospectivas, negaciones y casos no resueltos.
- Referencias temporales del bloque posterior, sin resolver fechas relativas que todavía carezcan de ancla.

### Estados de evaluación

- `linked-evidence`: existe un enlace textual candidato entre acciones de los dos bloques.
- `movement-evidence`: existe un candidato de movimiento con efecto marcado como candidato.
- `unlinked-actions`: hay acciones a ambos lados pero no se encontró un enlace textual.
- `insufficient-evidence`: hay indicios parciales sin un enlace suficiente.

Los estados son etiquetas de revisión, no diagnósticos definitivos de continuidad o ruptura narrativa. Si dos acciones no tienen enlace detectado, el resultado dice **laguna de evidencia / continuidad sin resolver**; nunca afirma que la trama se interrumpió, que una acción fue abandonada o que existe un cabo suelto.

### Integridad y límites

- Cada evidencia debe pertenecer al mismo proyecto, documento y revisión y coincidir literalmente con el texto recibido.
- IDs de bloques, acciones, enlaces, movimientos y referencias temporales se validan para evitar duplicados.
- Los bloques deben estar ordenados y sus offsets dentro del texto fuente.
- Máximo 1.000 bloques, 2.000.000 de unidades UTF-16 y 10.000 observaciones por solicitud.
- Máximo conjunto de 2.000 enlaces, movimientos y referencias temporales; el máximo de evaluaciones es 999.
- No muta el texto, no modifica la segmentación y no confirma cierres de tramas ni escenas.
- No se conecta a la carga del libro ni se ejecuta en segundo plano. La aplicación debe invocarlo mediante una acción explícita.

### Pruebas incorporadas

Casos de enlace temporal entre bloques, personajes compartidos, acciones sin enlace, movimiento explícito, referencias temporales relativas no resueltas, ausencia de evidencia, validación de IDs/offsets/evidencia y truncamiento por límite.

### Validación pendiente

La incorporación en `main` no equivale a una ejecución de pruebas. No se afirma que `npm test`, `typecheck` o `build` se hayan ejecutado. Se debe verificar CI y, especialmente, la integración del módulo en el artefacto compilado `dist/motor-literario.js`.

## 19. Tanda: auditoría conservadora de hilos narrativos abiertos

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-open-thread-audit.ts`  
**Pruebas:** `typescript/tests/narrative-open-thread-audit.test.mjs`

Se incorpora `auditNarrativeOpenThreads(...)`, una capa de integración para evaluar el estado probatorio de hilos narrativos previamente identificados. Se apoya en evidencias aportadas por analizadores existentes o asociadas durante una revisión explícita. No vuelve a detectar preguntas, conflictos, metas, promesas, amenazas, compromisos, misterios ni objetos.

### Contrato de entrada

Cada hilo incluye identidad estable, tipo y rótulo, junto con evidencias explícitas. Cada evidencia conserva:
- Rol: apertura, desarrollo, resolución parcial, resolución o contradicción.
- Fragmento literal verificable con documento, revisión y offsets UTF-16.
- Orden editorial del capítulo suministrado por el proyecto y rótulo opcional.
- Nota opcional que explica por qué se asoció al hilo.

La agrupación semántica de evidencias en un mismo hilo corresponde al extractor que las produce o a una asociación revisada. Este módulo no une fragmentos por similitud de palabras, nombres o embeddings, ni deduce que dos preguntas parecidas sean la misma pregunta.

### Estados resultantes

- `possible-resolution`: se aportó evidencia etiquetada como resolución; no equivale a cierre confirmado.
- `partial-resolution`: hay una resolución parcial o señales parciales y completas cuyo alcance debe revisarse.
- `contradictory-evidence`: hay una contradicción o reapertura asociada; requiere inspección.
- `unresolved-candidate`: hay apertura, pero no se aportó evidencia de resolución verificable.
- `insufficient-evidence`: no se aportó evidencia de apertura suficiente para evaluar el hilo.

La contradicción tiene prioridad sobre una resolución candidata porque puede indicar que el cierre fue aparente, falso o posteriormente revertido. El resultado incluye las evidencias separadas por rol, primer/último orden de capítulo y los órdenes intermedios sin evidencia asociada.

### Garantías y límites

- Toda evidencia debe coincidir literalmente con el texto fuente y pertenecer al mismo documento y revisión.
- Se rechazan IDs de hilo repetidos, IDs de evidencia repetidos dentro del hilo, roles desconocidos, offsets inválidos y datos editoriales mal formados.
- Límites: 2.000.000 unidades UTF-16; 5.000 hilos de entrada; 500 evidencias por hilo; 1.000 hilos evaluados por llamada (configurable a un límite inferior).
- Los capítulos intermedios sin evidencia se registran como intervalos no cubiertos; no se afirma que el objeto, personaje, conflicto o pregunta esté ausente de esos capítulos.
- Una etiqueta de resolución puede corresponder a ironía, engaño, resolución provisional o una interpretación errónea. La revisión humana sigue siendo necesaria.
- No determina automáticamente cabos sueltos, abandono narrativo ni cierre definitivo.
- Es una API pura: no modifica manuscrito, entidades ni estados persistidos, no se conecta a la ingesta y no se ejecuta al cargar el libro. La aplicación debe invocarla solo tras una acción explícita del usuario.

### Pruebas incorporadas

Se agregan casos para resolución candidata, resolución parcial, hilo sin resolución, contradicción posterior, capítulos intermedios sin cobertura, validación de evidencia literal/revisión/IDs, offsets y límites con estado de truncamiento.

### Validación pendiente

Los archivos fuente, pruebas y exportación están publicados en `main`. No se ejecutaron localmente `npm test`, `typecheck` ni `build`; tampoco se afirma que el CI haya validado esta tanda. La suite importa `dist/motor-literario.js`, por lo que la incorporación al bundle debe comprobarse mediante el build real del proyecto.

## 20. Tanda: descubrimiento de compromisos y actos de habla prospectivos

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-commitment-discovery.ts`  
**Pruebas:** `typescript/tests/narrative-commitment-discovery.test.mjs`

Se incorpora `discoverNarrativeCommitments(...)`, un extractor léxico independiente que devuelve `{ candidates, status, scannedSegments }` para que el llamador pueda detectar cobertura incompleta para detectar expresiones explícitas de promesa, juramento, amenaza, advertencia, oferta y compromiso. Reconoce patrones en español, inglés y portugués.

### Información recuperada

Cada candidato contiene:
- Tipo de acto y forma verbal literal que lo dispara.
- Emisor candidato y destinatario candidato, con estado `resolved`, `ambiguous` o `unresolved`.
- Evidencia de la mención de cada participante cuando se resuelve.
- Contenido lingüístico posterior al acto, cuando existe.
- Señal de condición explícita (por ejemplo, «si», «a menos que», «unless» o «provided that»).
- Polaridad afirmada/negada y evidencia literal de negación.
- Modalidad: compromiso explícito, condicional o negado.
- Marco de diálogo/cita, narración reportada o atribución incierta.
- Evidencia completa de la oración, revisión y offsets UTF-16.

La atribución del hablante prioriza verbos explícitos de habla anteriores al acto (por ejemplo, «Ana le dijo a Luis: “Te prometo…”») para no confundir al destinatario con el emisor. También reconoce un destinatario expresado tras el verbo del acto («Ana prometió a Luis…») o en la atribución de diálogo («Ana le dijo a Luis…»). Cuando las señales no bastan, conserva participantes sin resolver o ambiguos; no fuerza una identidad.

### Garantías y límites

- Las entidades de participantes deben ser personajes ya registrados en el mismo proyecto. Se comparan nombres canónicos y alias literales; no se fusionan identidades ni se usa similitud difusa.
- Los resultados son candidatos lingüísticos, no compromisos confirmados en el mundo narrado.
- Detectar «prometió» no demuestra que el personaje haya cumplido la promesa; detectar «amenazó» tampoco demuestra que haya ejecutado la amenaza.
- La condición se registra como señal textual, no se evalúa como verdadera o falsa.
- La negación se limita a marcadores locales inmediatamente anteriores al acto; construcciones complejas, negación irónica, alcance sintáctico y doble negación pueden requerir revisión.
- El análisis de contenido es una extracción de fragmento posterior al marcador, no una interpretación semántica completa de la proposición.
- La detección de destinatarios se limita a construcciones locales con preposiciones explícitas y a atribuciones de habla reconocidas. Pronombres como «le», «te» o «se» no se resuelven automáticamente como entidades.
- La separación de oraciones es conservadora y puede no reconstruir correctamente abreviaturas, diálogo partido entre párrafos, citas anidadas o actos que continúan en otra oración.
- Límites: 2.000.000 unidades UTF-16, 10.000 entidades, 100 alias por entidad, 256 caracteres por nombre, 30.000 segmentos y 500 candidatos. Si se supera el límite de segmentos o candidatos, el resultado informa `status: "limit-reached"` y devuelve el número de segmentos inspeccionados; no oculta el truncamiento.
- No modifica el manuscrito, no persiste estados y no se conecta a la ingesta automática. Solo debe ejecutarse ante una acción explícita del usuario.

### Pruebas incorporadas

Se incluyen pruebas para promesa con emisor/destinatario, diálogo citado, atribución de hablante frente a destinatario, amenazas, advertencias, ofertas, compromisos, condiciones, negación, hablante sin resolver, identidades ambiguas, alias, offsets absolutos, validación de entidades y ausencia de falsos positivos en verbos ordinarios.

### Validación pendiente

El módulo, su suite y su exportación se han publicado en `main`. No se ejecutaron localmente `npm test`, `typecheck` ni `build`. Las pruebas importan `dist/motor-literario.js`; el build del proyecto debe regenerar el artefacto antes de poder ejecutarlas. No se afirma que CI haya pasado.

## 21. Tanda: descubrimiento de preguntas y respuestas narrativas

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-question-response-discovery.ts`  
**Pruebas:** `typescript/tests/narrative-question-response-discovery.test.mjs`

Se incorpora `discoverNarrativeQuestionsAndResponses(...)`, un extractor independiente que devuelve candidatos de preguntas e intervenciones de respuesta con evidencia literal, offsets UTF-16, documento, revisión, disparador y marco textual.

### Qué detecta

- Preguntas directas identificadas por signos de interrogación.
- Preguntas indirectas mediante verbos y construcciones explícitas como «preguntó si», «quiso saber qué» o equivalentes reconocidos en inglés y portugués.
- Auto-preguntas y señales retóricas como candidatos que requieren revisión; no se decide automáticamente su función literaria.
- Solicitudes explícitas y directivas reportadas (pedir, solicitar, rogar; ordenar, mandar, exigir, instruir), separadas de las preguntas.\n- Intervenciones con marcadores explícitos de respuesta, contestación o réplica.
- Señales léxicas específicas de respuesta parcial, evasiva, negativa, aclaratoria y de no respuesta explícitamente narrada.

Cada resultado es de tipo `question`, `request` o `response`. Las solicitudes explícitas y directivas se distinguen de las preguntas; las subclases describen la señal lingüística observada, no una conclusión sobre la intención real del personaje ni sobre la suficiencia semántica de una respuesta. El marco distingue diálogo/cita, narración reportada y atribución incierta.

### Asociación y garantías

- El módulo no empareja preguntas y respuestas por cercanía, orden, personaje mencionado ni semejanza temática. Todos los candidatos salen con `associationStatus: "not-assessed"`.
- La proximidad entre una pregunta y un «respondió» no demuestra que la respuesta conteste esa pregunta. Una futura capa de asociación deberá exigir evidencia explícita de referencia, turno o revisión humana.
- La ausencia de una respuesta detectada no significa que la pregunta quede sin contestar: el texto puede contener una respuesta implícita, no reconocida o situada fuera de la ventana analizada.
- Se evita clasificar el adverbio aislado «no» como respuesta negativa: se exigen marcadores más específicos de negación, rechazo o contradicción. Esto reduce falsos positivos en frases narrativas como «no sabía dónde estaba».\n- Una respuesta marcada como negativa no implica necesariamente que el personaje haya contestado el contenido de la pregunta; una evasión o silencio solo se registra cuando el texto lo expresa.
- Las preguntas retóricas, auto-preguntas, interrogativas anidadas, ironía, diálogo fragmentado y signos de interrogación usados con intención expresiva requieren revisión.
- El extractor no vuelve a resolver hablantes ni identidades; para ello existen analizadores separados. Tampoco evalúa verdad, coherencia factual ni cumplimiento de compromisos.

### Límites y ejecución

- Máximo 2.000.000 unidades UTF-16 por entrada, 30.000 segmentos y 1.000 candidatos por llamada (configurable a un límite inferior).
- Devuelve `status: "limit-reached"` cuando se excede el presupuesto y conserva `scannedSegments` para hacer visible la cobertura.
- Conserva offsets absolutos mediante `baseOffset`; las evidencias deben contrastarse con la misma revisión del documento.
- API pura: no modifica el manuscrito, no persiste resultados, no se conecta a la carga del libro y no se ejecuta automáticamente. La aplicación solo debe invocarla ante una acción explícita del usuario.

### Pruebas incorporadas

La suite cubre preguntas directas e indirectas, auto-preguntas, señales retóricas, respuestas directas, parciales, evasivas, negativas y aclaratorias, ausencia de respuesta detectada, ausencia de asociación por proximidad, offsets absolutos, validaciones y límites.

### Validación pendiente

El código, los tests y la exportación están publicados en `main`. No se ejecutaron localmente `npm test`, `typecheck` ni `build`; los tests importan `dist/motor-literario.js`, por lo que necesitan el build del paquete. No se afirma que CI haya pasado.

## 22. Tanda: asociación probatoria de preguntas, solicitudes y respuestas

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-question-response-association.ts`  
**Pruebas:** `typescript/tests/narrative-question-response-association.test.mjs`

Se incorpora `associateNarrativeQuestionsAndResponses(...)`, una capa independiente que consume candidatos ya descubiertos y propuestas explícitas de relación. No vuelve a extraer preguntas ni respuestas: valida y formaliza asociaciones que proceden de una referencia textual explícita o de una revisión humana.

### Contrato de asociación

Cada propuesta contiene:
- ID único de propuesta.
- Uno o varios IDs candidatos de pregunta/solicitud.
- ID del candidato de respuesta.
- Tipo de relación: `answers-question`, `clarifies-question`, `responds-to-request` o `refuses-request`.
- Procedencia: `text-explicit-reference` o `human-reviewed`.
- Evidencia literal que documenta la referencia o la decisión revisada.

Una propuesta con exactamente un destino compatible produce `associated`. Si contiene más de un destino posible, produce `ambiguous`, conserva todos los IDs y no selecciona uno. La ambigüedad no se resuelve por orden, proximidad, similitud de contenido ni identidad del hablante.

### Validaciones e integridad

- Los candidatos deben tener IDs únicos y pertenecer al mismo proyecto, documento y revisión de la solicitud.
- La evidencia principal y el disparador de cada candidato, además de la evidencia de cada propuesta, deben coincidir literalmente con el texto recibido.
- Los offsets son UTF-16 absolutos; `baseOffset` permite validar fragmentos de una ventana del documento.
- Se rechazan evidencias obsoletas, rangos fuera de la ventana, fragmentos inexactos, candidatos inexistentes, destinos de tipo incompatible, propuestas duplicadas y asociaciones entre revisiones/documentos distintos.
- La relación debe ser compatible con el tipo de destino: las relaciones de respuesta a solicitud requieren un candidato `request`; las relaciones de pregunta requieren `question`.
- Límites: 2.000.000 unidades UTF-16, 5.000 candidatos, 2.000 propuestas por entrada, 20 destinos alternativos por propuesta y un máximo configurable de propuestas procesadas. El truncamiento se informa mediante `status: "limit-reached"`.

### Lo que deliberadamente no concluye

- No crea propuestas automáticamente ni busca asociaciones por proximidad.
- `text-explicit-reference` indica que el llamador aporta una referencia textual explícita; este módulo verifica su evidencia literal, pero no interpreta por sí solo la sintaxis de la referencia.
- `human-reviewed` conserva la procedencia de una decisión humana; no la convierte en verdad narrativa objetiva.
- `semanticSufficiency` y `fulfillmentStatus` permanecen en `not-assessed`: asociar una respuesta no demuestra que sea suficiente, verdadera o completa, ni que una solicitud haya sido cumplida.
- No modifica candidatos, manuscrito, segmentación ni estados persistidos. No se conecta a la carga del libro y solo debe invocarse mediante una acción explícita del usuario.

### Pruebas incorporadas

La suite cubre asociación explícita, ambigüedad entre varias preguntas, procedencia de revisión humana, ausencia de asociación por proximidad, evidencia literal incorrecta, aislamiento de documento/revisión, IDs inexistentes y duplicados, incompatibilidad de tipos, offsets UTF-16 con desplazamiento base, truncamiento y no mutación de entradas.

### Validación pendiente

El código, los tests y la exportación están publicados en `main`. No se ejecutaron localmente `npm test`, `typecheck` ni `build`. La suite importa `dist/motor-literario.js` y requiere el build del paquete. No se afirma que CI haya pasado.

## 23. Tanda: descubrimiento de referencias explícitas a preguntas y solicitudes

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-question-response-reference-discovery.ts`  
**Pruebas:** `typescript/tests/narrative-question-response-reference-discovery.test.mjs`

Se incorpora `discoverNarrativeQuestionResponseReferences(...)`, una capa que busca expresiones explícitas que remiten a una pregunta o solicitud anterior y genera propuestas revisables compatibles con la capa de asociación de la sección 22.

### Referencias reconocidas

Se incluyen patrones conservadores en español, inglés y portugués:
- Referencias de respuesta a preguntas: «en respuesta a tu pregunta», «respecto a lo que me preguntaste», «sobre tu pregunta», «in answer to your question», «as you asked», «em resposta à sua pergunta».
- Referencias aclaratorias: «para aclarar tu pregunta», «to clarify your question» y equivalentes.
- Referencias a solicitudes: «en respuesta a tu petición», «respecto a lo que me pediste», «in response to your request», «como você solicitou».
- Rechazos explícitos: «rechazo tu solicitud», «cannot comply with your request» y equivalentes.

### Cómo evita asociaciones inventadas

- Una expresión de referencia por sí sola no demuestra qué pregunta concreta se está contestando.
- El módulo recoge todos los candidatos del tipo compatible de la revisión suministrada. Si hay más de uno, devuelve `ambiguous-target` y no elige por cercanía, orden, tema ni hablante.
- Si no hay destino compatible, devuelve `unresolved-target`.
- Si no existe exactamente un candidato de respuesta en el mismo segmento textual que contiene la referencia, devuelve `missing-response-candidate`.
- Solo produce una propuesta `proposal-ready` cuando hay un único destino compatible y un único candidato de respuesta en el segmento. La propuesta conserva procedencia `text-explicit-reference`, pero sigue siendo candidata: la capa de asociación debe validarla y el anfitrión debe permitir revisión.
- No convierte una respuesta en suficiente, verdadera o completa, ni determina que una solicitud se haya cumplido.
- No utiliza proximidad entre preguntas y respuestas para establecer vínculos.

### Integridad y límites

- Valida IDs únicos, proyecto, documento y revisión de todos los candidatos, así como evidencia literal vigente de cada candidato.
- Conserva evidencia de la expresión referencial con offsets UTF-16 absolutos y admite `baseOffset`.
- Máximo 2.000.000 unidades UTF-16, 5.000 candidatos, 30.000 segmentos y 1.000 referencias por llamada.
- El resultado informa `complete` o `limit-reached`; alcanzar el presupuesto de referencias se trata como posible truncamiento, no como cobertura completa.
- API pura: no altera manuscrito, candidatos ni persistencia. No se conecta a la ingesta y solo debe ejecutarse por una acción explícita del usuario.

### Pruebas incorporadas

Se prueban referencias a preguntas y solicitudes, ambigüedad con varios destinos, patrones en tres idiomas, ausencia de asociación por un simple «respondió», ausencia de candidato de respuesta, destino no disponible, evidencia/revisión inválidas, offsets Unicode con desplazamiento base, límite de resultados y no mutación.

### Validación pendiente

El código, la suite y la exportación están publicados en `main`. No se ejecutaron localmente `npm test`, `typecheck` ni `build`; las pruebas importan `dist/motor-literario.js` y requieren compilar el paquete. No se afirma que CI haya pasado.


## 24. Tanda: resolución de participantes de preguntas, solicitudes y respuestas

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-dialogue-participant-resolution.ts`  
**Pruebas:** `typescript/tests/narrative-dialogue-participant-resolution.test.mjs`

Se incorpora `resolveNarrativeDialogueParticipants(...)`, una capa que combina candidatos de preguntas/solicitudes/respuestas con segmentos y atribuciones explícitas del descubridor de hablantes. Su finalidad es separar con precisión tres cuestiones: quién emite la intervención, a quién se dirige y qué intervención textual se está clasificando. También resuelve atribuciones narradas indirectamente cuando el verbo de habla y el nombre del emisor aparecen en una construcción gramatical explícita anterior al verbo, por ejemplo «Ana preguntó si Bruno regresaría» o «Luis respondió que no sabía».

### Contrato de participantes

- Produce asignaciones candidatas para cada intervención recibida; no vuelve a descubrir preguntas, respuestas ni segmentos de diálogo.
- En diálogo directo, el emisor procede exclusivamente de los candidatos de hablante del segmento coincidente. En discurso indirecto se acepta únicamente un nombre ligado inmediatamente al verbo de habla. No se deduce por el personaje mencionado, por el turno anterior ni por alternancia.
- El destinatario solo se propone cuando la etiqueta de atribución contiene un nombre de personaje precedido explícitamente por una relación como «a», «para» o «hacia», y existe un verbo de habla reconocido en esa atribución. Antes de buscar destinatarios se enmascaran las palabras pronunciadas, para que «Ana preguntó: “¿Has visto a Bruno?”» no convierta a Bruno en destinatario por aparecer dentro de la pregunta.
- La evidencia distingue el nombre del destinatario y el verbo de habla; el emisor y el destinatario se devuelven en colecciones y roles separados.
- Para preguntas, el disparador debe estar dentro de las palabras pronunciadas. Las solicitudes pueden vincularse por un disparador dentro del diálogo o por un verbo de petición en la etiqueta explícita de atribución, siempre que la evidencia abarque las palabras pronunciadas. Para respuestas, el disparador debe estar en la etiqueta de atribución explícita y la evidencia debe solaparse con las palabras del segmento. Así se evita vincular una pregunta posterior a una cita anterior solo porque ambas aparecen en la misma oración.
- Más de un segmento compatible o más de un personaje posible conserva el estado `ambiguous`. Una etiqueta ausente o sin nombre de personaje produce `unresolved`; una intervención sin segmento de diálogo reconocido se marca `not-dialogue`.
- Una respuesta dirigida a un personaje no demuestra que ese personaje haya formulado la pregunta previa. Tampoco demuestra que la respuesta sea suficiente o que la solicitud se haya cumplido.
- En intervenciones narradas indirectamente, la evidencia del emisor se limita a un nombre de personaje inmediatamente ligado al verbo de habla; el destinatario solo se propone si aparece como complemento explícito «a/para/hacia + personaje» después del verbo. Un personaje dentro de una subordinada («Ana preguntó si Bruno regresaría») no se convierte en destinatario. Si el sujeto parece coordinado («Ana y Bruno respondieron»), el módulo no elige solo al último nombre: deja el emisor sin resolver hasta disponer de un análisis sintáctico más sólido.
- El resultado identifica la procedencia con `participantSource`: `direct-dialogue`, `narrator-reported` o `unresolved`. `narrator-reported` en el estado de participante indica atribución reportada por el narrador, no una confirmación editorial.
- Los vocativos explícitos al inicio de la intervención («Bruno, ¿vienes?») pueden proponer al destinatario con evidencia literal del nombre.
- Los pronombres personales y clíticos de destinatario cercanos al verbo de habla en discurso indirecto se conservan como `unresolvedPronounReferences`, con rol y evidencia literal. No se convierten en IDs de personajes porque el modelo de entidades actual no almacena género, número ni antecedentes gramaticales validados. La resolución de «él/ella/le/les» queda pendiente de un módulo de correferencia con candidatos y evidencia propios.
- Los sujetos omitidos («Preguntó si volvería») mantienen la intervención como narrada por el narrador, pero el emisor queda sin resolver. No se hereda el último personaje mencionado.
- Un verbo de habla que aparece dentro de las palabras citadas no se trata como etiqueta del narrador. La capa evita así atribuciones espurias cuando el diálogo contiene frases como «¿Él respondió?».

### Integridad y límites

- Valida IDs únicos, aislamiento por proyecto, documento y revisión, y evidencia literal vigente de intervenciones, disparadores, segmentos, atribuciones y participantes.
- Conserva offsets UTF-16 absolutos y admite `baseOffset` para ventanas de texto.
- Límites por llamada: 2.000.000 unidades UTF-16, 5.000 intervenciones, 5.000 segmentos, 10.000 entidades y 5.000 asignaciones. Si la cantidad de asignaciones excede el máximo solicitado, informa `limit-reached`.
- No modifica el manuscrito, entidades, candidatos ni segmentos. No se conecta a la ingesta ni se ejecuta al cargar un libro; debe invocarse mediante una acción explícita del usuario.

### Pruebas incorporadas

La suite cubre emisor y destinatario diferenciados en preguntas y respuestas, atribuciones no resueltas, múltiples hablantes, ausencia de destinatario explícito, preguntas/respuestas/solicitudes narradas indirectamente, español y portugués, vocativos explícitos, referencias pronominales no resueltas («él», «le»), sujetos omitidos, verbos de habla dentro de citas, complementos indirectos explícitos frente a sujetos subordinados, construcciones invertidas y sujetos coordinados ambiguos, varios verbos de habla en una oración, validación de revisión/evidencia, offsets UTF-16 con emoji, límite de asignaciones y no mutación.

### Validación pendiente

El módulo, sus pruebas y la exportación se publican en `main`. No se ejecutaron localmente `npm test`, `typecheck` ni `build`; las pruebas importan `dist/motor-literario.js` y requieren compilar el paquete. No se afirma que CI haya pasado.

## 25. Tanda: descubrimiento conservador de antecedentes pronominales

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-pronoun-antecedent-discovery.ts`  
**Pruebas:** `typescript/tests/narrative-pronoun-antecedent-discovery.test.mjs`

Se incorpora `discoverNarrativePronounAntecedents(...)`, una capa independiente que consume referencias pronominales ya detectadas y enumera menciones anteriores de personajes que podrían funcionar como antecedentes. No vuelve a descubrir pronombres ni altera las asignaciones de hablantes y destinatarios.

### Contrato y prudencia de resolución

- Acepta referencias de rol `speaker` o `addressee` y pronombres de tercera persona admitidos en español, portugués e inglés: formas tónicas, sujeto y clíticos frecuentes.
- Busca menciones explícitas de nombres canónicos y alias de personajes anteriores al pronombre, dentro del mismo párrafo y de una ventana configurable. No busca hacia adelante ni cruza párrafos.
- Conserva como máximo la mención anterior más cercana por entidad, con evidencia literal y distancia UTF-16. Varias entidades mencionadas permanecen como candidatos distintos.
- `candidateStatus` diferencia `single-candidate`, `ambiguous` y `unresolved`. Incluso un único candidato no se declara antecedente confirmado: `resolutionStatus` permanece `not-confirmed`.
- `grammaticalCompatibility` queda explícitamente `not-assessed`: el modelo actual de `NarrativeEntity` no contiene género gramatical, número, persona ni rasgos sintácticos confirmados. Por ello, la capa no descarta ni confirma personajes basándose en nombres, estereotipos o género supuesto.
- El rol del pronombre se conserva como dato de la capa anterior; no se infiere que el antecedente haya sido emisor o destinatario por el mero hecho de aparecer en el contexto.
- Los resultados son propuestas revisables y no fusionan entidades, no modifican conocimiento narrativo y no resuelven automáticamente referencias.

### Integridad, límites y ejecución

- Valida aislamiento por proyecto, documento y revisión; IDs de entidades únicos; pronombres admitidos y evidencia literal vigente.
- Conserva offsets UTF-16 absolutos y admite `baseOffset`.
- Límites: 2.000.000 unidades UTF-16, 5.000 referencias, 10.000 entidades, ventana de búsqueda de hasta 20.000 unidades y 5.000 evaluaciones por llamada.
- El presupuesto truncado devuelve `limit-reached`; no presenta el subconjunto como cobertura completa.
- Función pura: no se conecta a la carga del libro ni se ejecuta automáticamente. El anfitrión debe invocarla solo como consecuencia de una acción explícita del usuario.

### Pruebas incorporadas

Se cubren antecedente único sin confirmación, dos personajes candidatos, límite de párrafo, exclusión de entidades no-personaje, offsets UTF-16 con emoji y desplazamiento base, evidencia no coincidente, límite de resultados y no mutación.

### Validación pendiente

El módulo y su suite están publicados en `main`; la exportación pública se incorpora en `src/index.ts`. No se ejecutaron localmente `npm test`, `typecheck` ni `build`. La suite importa `dist/motor-literario.js`, por lo que requiere compilar el paquete antes de ejecutarse. No se afirma que CI haya pasado.


## 26. Tanda: evaluación de compatibilidad gramatical de antecedentes pronominales

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-pronoun-grammatical-compatibility.ts`  
**Pruebas:** `typescript/tests/narrative-pronoun-grammatical-compatibility.test.mjs`

Se incorpora `assessNarrativePronounGrammaticalCompatibility(...)`, una capa que compara los rasgos gramaticales de un pronombre y los perfiles validados que el anfitrión vincula a entidades candidatas producidas por `discoverNarrativePronounAntecedents(...)`.

### Separación semántica fundamental

- Los perfiles describen la concordancia gramatical de una expresión referencial vinculada a una entidad; no describen sexo, identidad de género, personalidad ni atributos permanentes del personaje.
- Los rasgos admitidos son género gramatical (`masculine`, `feminine`, `neuter`, `common`) y número (`singular`, `plural`).
- Cada perfil debe proceder de evidencia textual explícita o de revisión humana y estar marcado `validated`. Su evidencia literal debe corresponder al mismo documento y revisión.
- La morfología del pronombre también debe ser aportada por una capa previa o por el anfitrión; este módulo no vuelve a detectar ni adivina los rasgos a partir de la grafía.
- No se deduce género o número de nombres propios, alias, terminaciones de nombres ni estereotipos. Tampoco se equipara el género gramatical de expresiones como «la persona» o «el personaje» con el género del individuo referido.

### Evaluación

- `compatible`: al menos un rasgo disponible coincide y ninguno de los rasgos comparados contradice.
- `incompatible`: al menos un rasgo gramatical comparable contradice.
- `insufficient-evidence`: existe perfil, pero no hay rasgos comparables entre pronombre y perfil.
- `unprofiled`: la entidad candidata carece de perfil validado.
- Solo se comparan rasgos presentes en ambos lados; los datos ausentes nunca se completan por inferencia.
- Si existen perfiles duplicados para una misma entidad, se rechaza la entrada. No se elige arbitrariamente uno ni se mezclan perfiles contradictorios.
- Una incompatibilidad gramatical es evidencia para revisión, no una decisión universal de identidad: los usos figurados, el habla no estándar, la concordancia semántica y las diferencias dialectales pueden requerir análisis lingüístico adicional.
- Incluso cuando un candidato resulta compatible, `resolutionStatus` permanece `not-confirmed`. La compatibilidad no demuestra correferencia y no reordena ni elimina candidatos.

### Integridad, límites y ejecución

- Valida aislamiento por proyecto, documento y revisión, IDs de evaluaciones, perfiles y morfología, y coincidencia literal de todas las evidencias con el texto vigente.
- Conserva offsets UTF-16 absolutos y admite `baseOffset`.
- Límites: 2.000.000 unidades UTF-16, 5.000 evaluaciones, 5.000 entradas morfológicas, 10.000 perfiles y 5.000 evaluaciones procesadas por llamada.
- Informa `limit-reached` si el máximo de evaluaciones deja entradas sin procesar.
- Es una función pura: no modifica el manuscrito, entidades, candidatos ni perfiles; no persiste resultados, no se conecta a la ingesta y no se ejecuta al cargar el libro. El anfitrión solo debe invocarla tras una acción explícita del usuario.

### Pruebas incorporadas

La suite cubre concordancia coincidente, contradicción de género, comparación parcial, ausencia de morfología, ausencia de perfil, permanencia del estado no confirmado, evidencia textual incorrecta, perfiles duplicados, perfiles no validados, offsets UTF-16 con emoji y desplazamiento base, truncamiento y no mutación.

### Validación pendiente

El módulo, las pruebas y la exportación pública están publicados en `main`. No se ejecutaron localmente `npm test`, `typecheck` ni `build`. Los tests importan `dist/motor-literario.js` y requieren compilar el paquete antes de ejecutarse. No se afirma que CI haya pasado.


## 27. Tanda: contexto sintáctico de referencias pronominales

**Fecha:** 29 de noviembre de 2026  
**Implementación:** `typescript/src/narrative-pronoun-syntactic-context.ts`  
**Pruebas:** `typescript/tests/narrative-pronoun-syntactic-context.test.mjs`

Se incorpora `assessNarrativePronounSyntacticContext(...)`, que añade a las propuestas de antecedentes un contexto sintáctico aportado por un analizador validado o por revisión humana.

### Funciones sintácticas representables

- Sujeto (`subject`).
- Objeto directo (`direct-object`).
- Objeto indirecto (`indirect-object`).
- Reflexivo (`reflexive`).
- Posesivo (`possessive`).
- Oblicuo (`oblique`).
- Vocativo (`vocative`).
- Desconocido (`unknown`).

La función se anota por separado para el pronombre y para la mención antecedente. El módulo no deduce que un antecedente sea sujeto u objeto por su posición lineal ni por la presencia de una preposición.

### Relaciones estructurales

Se aceptan relaciones de cláusula previamente validadas: misma cláusula, matriz hacia subordinada, subordinada hacia matriz, cláusulas coordinadas, cláusulas separadas o relación desconocida.

El resultado distingue contexto de misma cláusula, contexto entre cláusulas, coordinación y contexto desconocido. No reconstruye árboles sintácticos ni crea límites de cláusula por heurísticas locales. Los IDs de cláusula y oración pueden conservarse en las anotaciones de origen para que el anfitrión audite la decisión.

### Reflexividad y límites lingüísticos

- Cuando el pronombre está anotado como reflexivo, el resultado marca `requires-specialized-binding-analysis`.
- No aplica reglas universales de ligamiento: la teoría de binding depende del idioma, la construcción, el dominio sintáctico, el tipo de pronombre y el contexto discursivo.
- No descarta antecedentes por estar en otra cláusula, ni considera que compartir cláusula baste para validar una referencia.
- La coordinación se conserva como dato estructural; no se confunde con subordinación ni se usa como prueba de identidad.
- La función sintáctica del antecedente no determina por sí sola la función sintáctica del pronombre.

### Integridad y ejecución

- Cada anotación y relación debe estar validada y declarar procedencia `validated-parser` o `human-reviewed`.
- Verifica que las evidencias del pronombre y de las menciones coincidan literalmente con la revisión vigente del documento.
- Valida pertenencia de las evaluaciones al mismo proyecto, documento y revisión, así como duplicados de anotaciones y relaciones.
- Comprueba además que cada anotación sintáctica y cada relación de cláusulas esté vinculada a un pronombre y a un antecedente que realmente aparecen en las evaluaciones recibidas; rechaza anotaciones huérfanas.
- Conserva offsets UTF-16 absolutos y admite `baseOffset`.
- Límites: 2.000.000 unidades UTF-16, 5.000 evaluaciones y 20.000 anotaciones/relaciones de cada colección.
- Devuelve `limit-reached` cuando no procesa todas las evaluaciones solicitadas.
- No modifica candidatos, manuscrito, perfiles gramaticales ni conocimiento narrativo. No se ejecuta durante la carga del libro; requiere una acción explícita del usuario.

### Pruebas incorporadas

La suite cubre funciones distintas para pronombre y antecedente, relaciones entre cláusulas, coordinación, subordinación, reflexividad pendiente de análisis especializado, datos ausentes, evidencia literal inválida, anotaciones no validadas, anotaciones huérfanas o relaciones ajenas a los candidatos, duplicados, offsets UTF-16 con prefijo suplementario, límite de evaluaciones y no mutación.

### Validación pendiente

El módulo, las pruebas, la exportación pública y esta documentación están publicados en `main`. No se ejecutaron localmente `npm test`, `typecheck` ni `build`; la suite importa `dist/motor-literario.js` y requiere compilar el paquete antes de ejecutarse. No se afirma que CI haya pasado.


## 28. Endurecimiento de la recuperación de sujetos omitidos

**Fecha:** 29 de noviembre de 2026  
**Módulo existente reforzado:** `typescript/src/narrative-elliptical-subject-discovery.ts`  
**Suite ampliada:** `typescript/tests/narrative-elliptical-subject-discovery.test.mjs`

Esta tanda no crea un segundo detector: refuerza la recuperación conservadora de continuidad de sujeto ya existente.

### Validación de evidencia y contexto

- Ahora verifica que la evidencia completa de cada observación, la evidencia de la acción y la evidencia del sujeto antecedente pertenezcan al documento y revisión solicitados, tengan offsets UTF-16 válidos y coincidan literalmente con el fragmento del manuscrito.
- La evidencia de la acción y del sujeto debe estar contenida en la observación correspondiente.
- La superficie literal de la acción debe coincidir con su evidencia exacta; el sujeto antecedente debe comenzar en el inicio de la observación y coincidir con el nombre canónico o alias de la entidad personaje.
- Las listas de personajes mencionados, la mención única y los IDs de entidades se contrastan para rechazar metadatos contradictorios; las referencias pronominales deben quedar dentro de su observación. La forma del pronombre debe coincidir con su evidencia literal y sus candidatos deben ser entidades de tipo personaje.
- El sujeto candidato debe referir a una entidad registrada y aparecer entre los personajes mencionados por la observación antecedente.
- Rechaza IDs de observación duplicados, referencias pronominales mal formadas y referencias a entidades inexistentes.
- Valida límites de cantidad de observaciones, entidades, alias y longitud de nombres.

### Prevención de atribuciones débiles

- No propone continuidad cuando la acción actual contiene referencias pronominales pendientes de resolución.
- No usa verbos en infinitivo, gerundio, participio ni formas de tiempo desconocido como si fueran nuevas cláusulas finitas.
- No propaga el sujeto a través de marcos de creencia, memoria, deseo, discurso referido o hipótesis: ambas observaciones deben estar en marco `narrator-asserted`.
- Mantiene la exigencia de sujeto antecedente explícito en voz activa y no permite que una hipótesis anterior se convierta en evidencia para la siguiente.
- La falta de una mención nominal intermedia continúa siendo solo una señal de continuidad textual, nunca prueba de identidad o agencia.

### Límites que permanecen abiertos

Esta capa todavía no es un parser de sujetos tácitos. No resuelve coordinación compleja, cambios de foco narrativo, sujeto compartido entre cláusulas, primera/segunda persona, sujetos colectivos, morfología verbal por persona/número ni elipsis en diálogo. Tampoco detecta por sí sola todos los verbos finitos omitidos: depende de las observaciones de acción aportadas por el extractor. Esas situaciones deben permanecer sin resolver hasta disponer de análisis lingüístico validado.

### Pruebas y validación

La suite contiene 21 pruebas y cubre continuidad conservadora, no propagación desde hipótesis, menciones intermedias, separadores LF/CRLF/Unicode, offsets UTF-16, referencias pronominales pendientes o mal formadas, formas no finitas, marcos epistémicos, evidencia de sujeto que no coincide con la entidad, sujetos no mencionados, metadatos contradictorios, IDs duplicados y evidencia de acción fuera de su observación. Las pruebas importan `dist/motor-literario.js`; requieren build previo.

No se ejecutaron localmente `npm test`, `typecheck` ni `build`. No se declara validación CI satisfactoria para esta tanda.


## 29. Concordancia morfológica verbal y compatibilidad de sujetos candidatos

**Fecha:** 29 de noviembre de 2026  
**Módulo nuevo:** `typescript/src/narrative-verb-subject-compatibility.ts`  
**Suite:** `typescript/tests/narrative-verb-subject-compatibility.test.mjs`  
**Idiomas contemplados en las anotaciones:** español (`es`), portugués (`pt`) e inglés (`en`).

### Objetivo y separación de responsabilidades

Esta capa añade una representación explícita de persona, número, modo, tiempo, voz, idioma, oración y cláusula para una forma verbal. Recibe anotaciones que ya deben proceder de un parser validado o de revisión humana. **No es un conjugador ni un parser morfológico automático** y no deduce rasgos mediante sufijos o coincidencias superficiales.

La función pública `assessNarrativeVerbSubjectCompatibility(input)` compara los rasgos validados del verbo con perfiles gramaticales validados de menciones candidatas. Los perfiles pueden proceder de una cláusula anterior: la concordancia entre cláusulas puede descartar candidatos, pero nunca demuestra correferencia.

### Resultados

- `compatible`: persona y número coinciden; significa únicamente compatibilidad morfológica.
- `incompatible`: persona, número o ambos no coinciden.
- `insufficient-evidence`: falta persona/número o la anotación morfológica es desconocida.
- `not-applicable`: imperativo o forma no finita; requiere otro análisis.

Cada resultado conserva evidencia literal del verbo y de la mención candidata, y mantiene `resolutionStatus: not-confirmed`. No selecciona al último personaje mencionado, no crea sujetos tácitos, no convierte la primera persona plural en un grupo de personajes conocido y no asigna destinatarios de imperativos.

### Reglas de seguridad lingüística

- Persona y número son rasgos de la ocurrencia gramatical anotada, no propiedades permanentes de la identidad del personaje.
- La morfología de un verbo no basta para identificar quién habla, a quién se habla o quién ejecuta una acción.
- Los imperativos se derivan al análisis de destinatario; no se interpretan como sujetos narrativos omitidos.
- Infinitivos, gerundios y participios no se evalúan como verbos finitos.
- Las anotaciones desconocidas no se convierten en compatibilidad.
- No se imponen reglas de sujeto nulo de español/portugués ni de sujeto expreso de inglés como atajos para resolver identidades. Esas diferencias requieren una futura capa de realización del sujeto y análisis de cláusulas.
- Los offsets son UTF-16 absolutos y se verifican contra el texto, documento y revisión exactos.

### Integración y límites pendientes

El módulo se exporta desde `src/index.ts`, pero todavía no sustituye ni modifica el extractor de observaciones. La capa de extracción debe producir anotaciones morfológicas con procedencia validada antes de invocar esta evaluación, siempre como consecuencia de una petición explícita del usuario.

Pendiente para próximas tandas: integrar un proveedor/parser multilingüe real, modelar sujetos explícitos y nulos por cláusula, controlar coordinación y subordinación, distinguir control de infinitivos, sujetos impersonales, pasivas y construcciones con `se`, y enlazar la evaluación de concordancia con el descubrimiento de candidatos sin convertir compatibilidad en resolución.

### Pruebas y validación

La suite incorpora 22 pruebas: concordancia y discordancia de persona/número, rasgos ausentes o desconocidos, formas no finitas, imperativos, perfiles de antecedentes entre cláusulas, ejemplos de español/portugués/inglés, offsets UTF-16, evidencia no coincidente, anotaciones no validadas, revisiones incorrectas, IDs duplicados, ausencia de candidatos, no mutación y rechazo de comparaciones entre perfiles anotados en idiomas distintos.

Las pruebas importan `dist/motor-literario.js` y requieren build previo. No se ejecutaron localmente `npm test`, `typecheck` ni `build`; no se declara validación CI satisfactoria.


## 30. Aislamiento lingüístico en la concordancia de sujetos candidatos

**Fecha:** 29 de noviembre de 2026  
**Módulo reforzado:** `typescript/src/narrative-verb-subject-compatibility.ts`  
**Suite ampliada:** `typescript/tests/narrative-verb-subject-compatibility.test.mjs`

### Problema abordado

La evaluación anterior comparaba persona y número sin exigir que la anotación del candidato y la forma verbal pertenecieran al mismo idioma. En documentos multilingües, una coincidencia numérica de rasgos entre anotaciones de idiomas distintos no constituye una comparación lingüística válida: las categorías pueden tener realizaciones y distribuciones diferentes.

### Cambio implementado

- Cada `NarrativeSubjectAgreementProfile` declara ahora `language` (`es`, `pt` o `en`).
- La validación rechaza perfiles sin un código de idioma admitido.
- Antes de comparar persona y número, el evaluador verifica que el idioma del perfil coincida con el de la anotación verbal.
- Ante idiomas distintos devuelve `insufficient-evidence` con motivo `language-mismatch`; no declara incompatibilidad ni compatibilidad.
- La salida conserva `resolutionStatus: not-confirmed`; la concordancia sigue sin confirmar correferencia.
- La utilidad de pruebas asigna explícitamente el idioma del verbo a los perfiles de ejemplo, salvo cuando una prueba solicita deliberadamente un idioma diferente.

### Prueba añadida

Se incorpora una regresión que enfrenta una forma verbal inglesa con un perfil de sujeto español y exige `insufficient-evidence/language-mismatch`. La suite pasa a 22 pruebas declaradas.

### Límites y validación

Este cambio no añade un parser morfológico ni detecta automáticamente cambios de idioma dentro de una oración. El idioma debe proceder de anotaciones validadas; los segmentos multilingües deben llegar ya delimitados por la capa lingüística superior. No se ejecutaron localmente `npm test`, `typecheck` ni `build`; la validación automatizada continúa pendiente.
